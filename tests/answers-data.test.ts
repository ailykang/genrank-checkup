import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  extractPaidItemsMentioned,
  hasBirthYearParityMention,
  hasCancerCopayTenPercentMention,
  hasNationalCheckupMention,
  loadAnswersDataset,
  makeCleanExcerpt,
} from '../src/lib/answers-data';

describe('GenRank AI 답 데이터 분석 (단어 검사)', () => {
  it('단어 검사 규칙이 핵심 표현과 오탐 경계를 구분한다', () => {
    assert.equal(hasNationalCheckupMention('국가건강검진 지정 기관을 찾으세요'), true);
    assert.equal(hasNationalCheckupMention('공단검진은 무료입니다'), true);
    assert.equal(hasNationalCheckupMention('종합검진 패키지 가격 비교'), false);

    assert.equal(hasBirthYearParityMention('출생연도 끝자리가 짝수인 분이 대상'), true);
    assert.equal(hasBirthYearParityMention('2026년은 짝수년도이며 짝수년 출생자 대상'), true);
    // 병원 토요일 홀수 주 운영은 출생연도 홀짝이 아님
    assert.equal(hasBirthYearParityMention('토요일은 홀수 주에만 운영합니다'), false);

    assert.equal(hasCancerCopayTenPercentMention('국가암검진 본인부담금 10%입니다'), true);
    assert.equal(hasCancerCopayTenPercentMention('패키지 최대 10% 할인'), false);

    const paid = extractPaidItemsMentioned(
      '위 수면내시경과 뇌 MRI, 경동맥 초음파, PET-CT를 추천합니다'
    );
    assert.ok(paid.includes('sleep-endoscopy'));
    assert.ok(paid.includes('brain-mri-mra'));
    assert.ok(paid.includes('ultrasound'));
    assert.ok(paid.includes('pet-ct'));

    const excerpt = makeCleanExcerpt('**[강조 표시 시작]** [링크](https://example.com) 본문 [1]', 50);
    assert.ok(!excerpt.includes('강조 표시'));
    assert.ok(!excerpt.includes('https://'));
  });

  it('실제 data/answers.json에서 질문 11개·고유 답 231편·측정 주 범위를 재현한다', () => {
    const summary = loadAnswersDataset();

    assert.equal(summary.totalAnswers, 231);
    assert.equal(summary.questionCount, 11);
    assert.equal(summary.weekRange.min, '2026-09-27');
    assert.equal(summary.weekRange.max, '2026-12-20');
    assert.equal(
      summary.withNationalCheckup + summary.withoutNationalCheckup,
      summary.totalAnswers
    );
    assert.equal(summary.withoutNationalCheckup, 95);
    assert.equal(summary.withBirthYearParity, 5);
    assert.equal(summary.withCancerCopay10, 2);

    for (const q of summary.questions) {
      assert.ok(q.slug.length > 0);
      assert.ok(q.title.length > 0);
      assert.ok(q.genrankUrl.startsWith('https://www.genrank.com/ko-kr/q/'));
      assert.ok(q.totalAnswers > 0);
      assert.ok(q.weeks.length > 0);
    }

    // SPEC 기준(95편)과 코드 단어 검사 결과를 투명하게 출력
    console.log(
      `[단어 검사 검증] 전체 ${summary.totalAnswers}편 중 국가검진·공단검진 미언급=${summary.withoutNationalCheckup}편 (SPEC 확정 95편), 홀짝=${summary.withBirthYearParity}편 (SPEC 5편), 10%=${summary.withCancerCopay10}편 (SPEC 2편)`
    );
  });
});
