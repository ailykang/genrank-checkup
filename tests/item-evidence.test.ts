import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildItemStats,
  combineEvidence,
  evidenceSlugs,
  extractCenters,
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
});
