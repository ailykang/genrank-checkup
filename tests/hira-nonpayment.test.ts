import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildPhoneScript, evaluateCheckup2027 } from '../src/lib/checkup-rules';
import {
  ADDON_COST_CATALOG,
  HIRA_CODE_MAP,
  HIRA_SNAPSHOT,
  calculateAddonCostSummary,
  formatKrw,
  getHiraPriceForItem,
} from '../src/lib/hira-nonpayment';

describe('심평원 2024 비급여 진료비용 스냅샷 및 합산 로직', () => {
  it('공식 HIRA 출처 메타데이터와 4개 종별, 11개 항목 코드가 온전하다', () => {
    assert.equal(HIRA_SNAPSHOT.source.approvalNo, '국가승인통계 제354006호');
    assert.ok(HIRA_SNAPSHOT.source.sourceUrl.includes('repository.hira.or.kr/handle/2019.oak/3423'));
    assert.equal(HIRA_SNAPSHOT.tiers.length, 4);
    assert.equal(HIRA_SNAPSHOT.codes.length, 11);

    for (const item of ADDON_COST_CATALOG) {
      if (item.status === 'matched') {
        assert.ok(item.npayCd, `${item.id}에 npayCd 누락`);
        const rec = HIRA_CODE_MAP.get(item.npayCd);
        assert.ok(rec, `${item.npayCd}가 스냅샷에 없음`);
        for (const tier of ['clinic', 'hospital', 'general_hospital', 'tertiary'] as const) {
          const p = getHiraPriceForItem(item, tier);
          assert.ok(p && p.median !== null && p.median > 0, `${item.npayCd}/${tier} 중간값 누락`);
          assert.ok(p.min !== null && p.max !== null && p.min <= p.median && p.median <= p.max);
        }
      } else {
        assert.equal(item.npayCd, undefined, `제외 항목 ${item.id}는 합산용 npayCd를 갖지 않아야 함`);
        assert.equal(getHiraPriceForItem(item, 'general_hospital'), null);
      }
    }
  });

  it('선택한 공개 매칭 항목만 종별 중간값·최소~최대 범위로 정확히 합산한다', () => {
    // 종합병원: 위 수면 진정 관리료 EA0020000 (70,000 / 30,000~210,000) + 상복부 초음파 EB4410000 (130,000 / 46,400~290,000)
    const gh = calculateAddonCostSummary(['sleep-gastro', 'us-abdomen'], 'general_hospital');
    assert.equal(gh.selectedMatchedItems.length, 2);
    assert.equal(gh.selectedExcludedItems.length, 0);
    assert.equal(gh.totalMedian, 200000);
    assert.equal(gh.totalMin, 76400);
    assert.equal(gh.totalMax, 500000);
    assert.equal(formatKrw(gh.totalMedian), '200,000원');

    // 의원: 50,000 + 70,000 = 120,000
    const clinic = calculateAddonCostSummary(['sleep-gastro', 'us-abdomen'], 'clinic');
    assert.equal(clinic.totalMedian, 120000);
    assert.equal(clinic.totalMin, 10000);
    assert.equal(clinic.totalMax, 450000);

    // 상급종합병원: 뇌 MRI HE1010001 (770,000) + 뇌 MRA HE1350001 (689,745)
    const tertiary = calculateAddonCostSummary(['mri-brain', 'mra-brain'], 'tertiary');
    assert.equal(tertiary.totalMedian, 1459745);
  });

  it('미공개·검사 종류 불일치 항목은 0원 취급하지 않고 합산에서 완전 제외한다', () => {
    const onlyExcluded = calculateAddonCostSummary(['colonoscopy-exam', 'pet-ct-exam'], 'general_hospital');
    assert.equal(onlyExcluded.selectedMatchedItems.length, 0);
    assert.equal(onlyExcluded.selectedExcludedItems.length, 2);
    assert.equal(onlyExcluded.totalMedian, null);
    assert.equal(onlyExcluded.totalMin, null);
    assert.equal(onlyExcluded.totalMax, null);
    assert.deepEqual(onlyExcluded.phoneAddonLabels, ['대장내시경 검사·수면 비용', 'PET-CT']);

    // 매칭 항목 + 제외 항목 혼합 시 매칭 항목 금액만 합산
    const mixed = calculateAddonCostSummary(['sleep-gastro', 'colonoscopy-exam'], 'general_hospital');
    assert.equal(mixed.selectedMatchedItems.length, 1);
    assert.equal(mixed.selectedExcludedItems.length, 1);
    assert.equal(mixed.totalMedian, 70000);
  });

  it('선택이 비어 있으면 합계는 0원이 아니라 null이다', () => {
    const empty = calculateAddonCostSummary([], 'general_hospital');
    assert.equal(empty.totalMedian, null);
    assert.equal(empty.phoneAddonLabels.length, 0);
  });

  it('병원 전화 질문은 추가 검사 미선택 시 기존 문구를 유지하고 선택 시 항목을 반영한다', () => {
    const input = {
      birthYear: 1977,
      sex: 'female' as const,
      isNonOfficeWorker: false,
      isHighRiskLiverOrLung: false,
    };
    const ev = evaluateCheckup2027(input);
    const base = buildPhoneScript(input, ev);
    const withEmpty = buildPhoneScript(input, ev, []);
    assert.equal(base, withEmpty);
    assert.ok(!base.includes('추가로'));

    const withAddons = buildPhoneScript(input, ev, ['위 수면내시경 진정 비용', '상복부 초음파', 'PET-CT']);
    assert.ok(withAddons.startsWith(base));
    // 위암 대상일 때 기본 문구에 이미 수면 진정 비용이 있으므로 중복 기재하지 않는다
    assert.equal(withAddons.split('수면').length - 1, 1);
    assert.ok(withAddons.includes('상복부 초음파, PET-CT'));
    assert.ok(withAddons.includes('비급여 비용'));
  });
});
