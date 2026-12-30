import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildItemStats,
  combineEvidence,
  evidenceSlugs,
  extractCenters,
  formatEvidenceShortHook,
  isEvidenceItemId,
} from '../src/lib/item-evidence';
import { loadAnswersDataset } from '../src/lib/answers-data';
import { summarizeBulkResults, loadSnapshot } from '../src/lib/genrank-api';

const A = '위암 검진은 강북삼성병원과 서울아산병원 수면내시경이 좋습니다. 국가검진 대상은 공단에서 확인하세요.';
const B = '위내시경은 강북삼성병원이 잘합니다. 본인부담 10%로 받을 수 있습니다. 국가 암검진 대상입니다.';
const C = '대장내시경 중심으로 안내합니다. 추천하는 병원은 많습니다.';

describe('항목별 AI 답 통계', () => {
  it('항목 검사를 말한 답, 국가검진 언급, 10% 언급, 센터 이름을 센다', () => {
    const s = buildItemStats([A, B, C])['cancer-stomach'];
    assert.equal(s.answers, 3);
    assert.equal(s.exam, 2);
    assert.equal(s.national, 2);
    assert.equal(s.copay10, 1);
    assert.equal(s.centers['강북삼성병원'], 2);
    assert.equal(s.centers['서울아산병원'], 1);
  });

  it('일반 명사(병원·대학병원)와 문장 조각은 센터로 세지 않는다', () => {
    assert.deepEqual(extractCenters('대학병원과 종합병원, 추천하는병원, 서울대병원'), ['서울대병원']);
  });

  it('질문들의 통계를 합치고 TOP3를 많은 순·이름 순으로 정한다', () => {
    const stats = {
      q1: buildItemStats([A, B]),
      q2: buildItemStats([A]),
    };
    const e = combineEvidence('cancer-stomach', ['q1', 'q2', 'missing'], stats);
    assert.ok(e);
    assert.deepEqual(e.slugs, ['q1', 'q2']);
    assert.equal(e.answers, 3);
    assert.equal(e.exam, 3);
    assert.equal(e.omitted, e.exam - e.national);
    assert.equal(e.topCenters[0].name, '강북삼성병원');
    assert.equal(e.topCenters[0].count, 3);
    assert.ok(e.topCenters.length <= 3);
    assert.equal(combineEvidence('cancer-stomach', ['missing'], stats), null);
  });

  it('60세 이상이면 부모님 질문이 더해진다', () => {
    assert.ok(!evidenceSlugs('cancer-stomach', 59).includes('health-checkup-best-parents-checkup'));
    assert.ok(evidenceSlugs('cancer-stomach', 60).includes('health-checkup-best-parents-checkup'));
    assert.ok(isEvidenceItemId('cancer-lung'));
    assert.ok(!isEvidenceItemId('extra-hep-b'));
  });

  it('저장본(실제 GenRank 응답)에서 모든 질문·항목의 통계가 만들어지고 질문 slug가 판정 매핑과 맞는다', () => {
    const { questions } = summarizeBulkResults(loadSnapshot());
    assert.equal(questions.length, 11);
    const slugs = new Set(questions.map((q) => q.slug));
    for (const q of questions) {
      for (const item of Object.values(q.itemStats)) assert.ok(item.exam <= item.answers);
    }
    for (const id of ['cancer-stomach', 'cancer-breast', 'cancer-liver', 'general-checkup'] as const) {
      for (const slug of evidenceSlugs(id, 66)) assert.ok(slugs.has(slug), `${id}: ${slug}`);
    }
    const stomach = combineEvidence(
      'cancer-stomach',
      evidenceSlugs('cancer-stomach', 40),
      Object.fromEntries(questions.map((q) => [q.slug, q.itemStats]))
    );
    assert.ok(stomach && stomach.answers > 0);
  });

  it('질문 11개의 원문 주소는 모두 질문 slug 주소다(홈이 아니다)', () => {
    for (const q of loadAnswersDataset().questions) {
      assert.match(q.genrankUrl, /^https:\/\/www\.genrank\.com\/ko-kr\/q\/[a-z0-9-]+$/);
    }
  });

  it('항목별 요약 훅은 전체 조사 답 수·검사 명칭 언급 수·0원/10% 언급 수 분모 관계를 오독 없이 표기한다', () => {
    const { questions } = summarizeBulkResults(loadSnapshot());
    const statsBySlug = Object.fromEntries(questions.map((q) => [q.slug, q.itemStats]));

    // 50세 일반건강검진: 2개 질문 12편 조사 -> 6편 권고 -> 5편 국가검진(0원) 언급
    const general50 = combineEvidence('general-checkup', evidenceSlugs('general-checkup', 50), statsBySlug);
    assert.ok(general50);
    assert.equal(general50.answers, 12);
    assert.equal(general50.exam, 6);
    assert.equal(general50.national, 5);
    assert.equal(formatEvidenceShortHook(general50, 'free'), '12편 조사 · 언급 6 · 0원 5');

    // 50세 위암검진: 1개 질문 6편 조사 -> 4편 권고 -> 0편 10% 언급
    const stomach50 = combineEvidence('cancer-stomach', evidenceSlugs('cancer-stomach', 50), statsBySlug);
    assert.ok(stomach50);
    assert.equal(stomach50.answers, 6);
    assert.equal(stomach50.exam, 4);
    assert.equal(stomach50.copay10, 0);
    assert.equal(formatEvidenceShortHook(stomach50, 'copay10'), '6편 조사 · 언급 4 · 10% 0');

    // 검사 언급이 0편인 경우
    assert.equal(
      formatEvidenceShortHook({ answers: 8, exam: 0, national: 0, copay10: 0 }, 'free'),
      '8편 조사 · 언급 0편'
    );
  });
});
