import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildIcsContent, buildPhoneScript, evaluateCheckup2027 } from '../src/lib/checkup-rules';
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

  it('병원 전화 질문은 선택한 추가 검사 목록과 1:1로 일치하며 체크 해제·추가 시 즉시 반영된다', () => {
    const input = {
      birthYear: 1977,
      sex: 'female' as const,
      isNonOfficeWorker: false,
      isHighRiskLiverOrLung: false,
    };
    const ev = evaluateCheckup2027(input);

    // 1) 기본 2건 선택 시 2건 모두 명시 (위 수면내시경 + 상복부 초음파)
    const withDefault2 = buildPhoneScript(input, ev, ['위 수면내시경 진정 비용', '상복부 초음파']);
    assert.ok(withDefault2.includes('선택한 2건(위 수면내시경 진정 비용, 상복부 초음파)'));
    assert.equal(withDefault2.split('수면').length - 1, 1);

    // 2) 위 수면내시경 체크 해제 -> 1건(상복부 초음파)만 남고 '수면' 문구가 완전히 사라진다
    const uncheckedSleep = buildPhoneScript(input, ev, ['상복부 초음파']);
    assert.ok(uncheckedSleep.includes('선택한 1건(상복부 초음파)'));
    assert.ok(!uncheckedSleep.includes('수면'));

    // 3) 추가 선택(3건) -> 3건 모두 1:1 명시
    const withAddons3 = buildPhoneScript(input, ev, [
      '위 수면내시경 진정 비용',
      '상복부 초음파',
      'PET-CT',
    ]);
    assert.ok(withAddons3.includes('선택한 3건(위 수면내시경 진정 비용, 상복부 초음파, PET-CT)'));
    assert.equal(withAddons3.split('수면').length - 1, 1);

    // 4) 전부 해제([]) -> 추가 검사 문구 및 수면 문구 모두 없음
    const withEmpty = buildPhoneScript(input, ev, []);
    assert.ok(!withEmpty.includes('추가로'));
    assert.ok(!withEmpty.includes('수면'));

    // 5) 추가 검사 선택기를 쓰지 않는 2인자 호출은 기존 위암 대상 기본 질문 유지
    const legacy = buildPhoneScript(input, ev);
    assert.ok(legacy.includes('위내시경 수면'));
  });

  it('캘린더(.ics) 메모에도 선택한 추가 검사가 1:1로 반영된다', () => {
    const input = {
      birthYear: 1977,
      sex: 'female' as const,
      isNonOfficeWorker: false,
      isHighRiskLiverOrLung: false,
    };
    const ev = evaluateCheckup2027(input);
    const icsWith2 = buildIcsContent(input, ev, 3, '', ['위 수면내시경 진정 비용', '상복부 초음파']);
    assert.ok(icsWith2.includes('선택한 2건(위 수면내시경 진정 비용\\, 상복부 초음파)'));

    const icsWith0 = buildIcsContent(input, ev, 3, '', []);
    assert.ok(!icsWith0.includes('추가로 선택한'));
    assert.ok(!icsWith0.includes('수면'));
  });
});
