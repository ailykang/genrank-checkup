import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  AGE_GROUPS,
  COPAY_EXEMPTION_TEXT,
  DISCLAIMER_TEXT,
  DYSLIPIDEMIA_NOTE,
  GENERAL_COMMON_TESTS,
  buildIcsContent,
  buildPhoneScript,
  evaluateCheckup2027,
} from '../src/lib/checkup-rules';

function idsOf(items: Array<{ id: string }>): string[] {
  return items.map((i) => i.id);
}

describe('2027년 국가건강검진 판정 규칙 (경계값 검증)', () => {
  it('20세 미만(2008년생, 19세)은 비사무직·고위험군을 체크해도 모든 정기 검진 대상이 아니다', () => {
    const res = evaluateCheckup2027({
      birthYear: 2008,
      sex: 'female',
      isNonOfficeWorker: true,
      isHighRiskLiverOrLung: true,
    });

    assert.equal(res.age, 19);
    assert.equal(res.isAdultEligible, false);
    assert.equal(res.generalEligible, false);
    assert.equal(res.freeItems.length, 0);
    assert.equal(res.copay10Items.length, 0);
    assert.equal(res.generalExtraItems.length, 0);
    assert.ok(idsOf(res.notEligibleItems).includes('general-checkup'));
    assert.ok(idsOf(res.notEligibleItems).includes('cancer-cervical'));
  });

  it('20세 홀수년 여성(2007년생)은 일반검진·자궁경부암 0원, 우울증·조기정신증 추가 대상이다', () => {
    const res = evaluateCheckup2027({
      birthYear: 2007,
      sex: 'female',
      isNonOfficeWorker: false,
      isHighRiskLiverOrLung: false,
    });

    assert.equal(res.age, 20);
    assert.equal(res.isOddBirthYear, true);
    assert.deepEqual(idsOf(res.freeItems), ['general-checkup', 'cancer-cervical']);
    assert.equal(res.copay10Items.length, 0);
    assert.ok(idsOf(res.generalExtraItems).includes('extra-depression'));
    assert.ok(idsOf(res.generalExtraItems).includes('extra-early-psychosis'));
  });

  it('20세 홀수년 남성(2007년생)은 자궁경부암·유방암에서 제외된다', () => {
    const res = evaluateCheckup2027({
      birthYear: 2007,
      sex: 'male',
      isNonOfficeWorker: false,
      isHighRiskLiverOrLung: false,
    });

    assert.deepEqual(idsOf(res.freeItems), ['general-checkup']);
    assert.ok(idsOf(res.notEligibleItems).includes('cancer-cervical'));
    assert.ok(idsOf(res.notEligibleItems).includes('cancer-breast'));
  });

  it('40세 홀수년(1987년생) 경계: 위암(10%)·여성 유방암(10%)·B형간염·생활습관·치면세균막·우울증(40~49세 구간에 1회)', () => {
    const female = evaluateCheckup2027({
      birthYear: 1987,
      sex: 'female',
      isNonOfficeWorker: false,
      isHighRiskLiverOrLung: false,
    });

    assert.equal(female.age, 40);
    assert.deepEqual(idsOf(female.freeItems), ['general-checkup', 'cancer-cervical']);
    assert.deepEqual(idsOf(female.copay10Items), ['cancer-stomach', 'cancer-breast']);
    assert.ok(idsOf(female.generalExtraItems).includes('extra-hep-b'));
    assert.ok(idsOf(female.generalExtraItems).includes('extra-lifestyle'));
    assert.ok(idsOf(female.generalExtraItems).includes('extra-plaque'));
    const dep = female.generalExtraItems.find((i) => i.id === 'extra-depression');
    assert.ok(dep?.cycleLabel.includes('구간에 1회'));

    const male = evaluateCheckup2027({
      birthYear: 1987,
      sex: 'male',
      isNonOfficeWorker: false,
      isHighRiskLiverOrLung: false,
    });
    assert.deepEqual(idsOf(male.copay10Items), ['cancer-stomach']);
    assert.ok(idsOf(male.notEligibleItems).includes('cancer-breast'));
  });

  it('39세(1988년생)는 고위험군이어도 위암·간암(40세 이상) 대상이 아니다', () => {
    const res = evaluateCheckup2027({
      birthYear: 1988,
      sex: 'male',
      isNonOfficeWorker: false,
      isHighRiskLiverOrLung: true,
    });

    assert.equal(res.age, 39);
    assert.equal(res.freeItems.length, 0);
    assert.equal(res.copay10Items.length, 0);
    assert.ok(idsOf(res.notEligibleItems).includes('cancer-stomach'));
    assert.ok(idsOf(res.notEligibleItems).includes('cancer-liver'));
  });

  it('41세 짝수년(1986년생) + 비사무직 + 고위험군: 일반검진(0원)과 간암(10%, 홀짝 무관)만 대상, 위암·유방암·자궁경부암 제외', () => {
    const res = evaluateCheckup2027({
      birthYear: 1986,
      sex: 'female',
      isNonOfficeWorker: true,
      isHighRiskLiverOrLung: true,
    });

    assert.equal(res.age, 41);
    assert.equal(res.isOddBirthYear, false);
    assert.equal(res.generalEligible, true);
    assert.deepEqual(idsOf(res.freeItems), ['general-checkup']);
    assert.deepEqual(idsOf(res.copay10Items), ['cancer-liver']);
    assert.ok(idsOf(res.notEligibleItems).includes('cancer-stomach'));
    assert.ok(idsOf(res.notEligibleItems).includes('cancer-breast'));
    assert.ok(idsOf(res.notEligibleItems).includes('cancer-cervical'));
  });

  it('50세 경계: 50세(1977)와 51세 짝수년(1976)은 대장암 0원 대상, 49세(1978)는 제외', () => {
    const age50 = evaluateCheckup2027({
      birthYear: 1977,
      sex: 'male',
      isNonOfficeWorker: false,
      isHighRiskLiverOrLung: false,
    });
    assert.ok(idsOf(age50.freeItems).includes('cancer-colorectal'));
    assert.ok(idsOf(age50.generalExtraItems).includes('extra-lifestyle'));

    const age51Even = evaluateCheckup2027({
      birthYear: 1976,
      sex: 'male',
      isNonOfficeWorker: false,
      isHighRiskLiverOrLung: false,
    });
    assert.deepEqual(idsOf(age51Even.freeItems), ['cancer-colorectal']);
    assert.ok(idsOf(age51Even.notEligibleItems).includes('general-checkup'));
    assert.ok(idsOf(age51Even.notEligibleItems).includes('cancer-stomach'));

    const age49 = evaluateCheckup2027({
      birthYear: 1978,
      sex: 'male',
      isNonOfficeWorker: false,
      isHighRiskLiverOrLung: false,
    });
    assert.ok(idsOf(age49.notEligibleItems).includes('cancer-colorectal'));
  });

  it('54~74세 폐암 고위험군 + 골밀도(여 54·60·66세) 경계 검증', () => {
    // 54세 홀수년(1973) 여성 고위험군 -> 폐암 10%, 간암 10%, 골밀도
    const age54Female = evaluateCheckup2027({
      birthYear: 1973,
      sex: 'female',
      isNonOfficeWorker: false,
      isHighRiskLiverOrLung: true,
    });
    assert.equal(age54Female.age, 54);
    assert.ok(idsOf(age54Female.copay10Items).includes('cancer-lung'));
    assert.ok(idsOf(age54Female.copay10Items).includes('cancer-liver'));
    assert.ok(idsOf(age54Female.generalExtraItems).includes('extra-bone-density'));

    // 54세 남성 -> 골밀도 제외
    const age54Male = evaluateCheckup2027({
      birthYear: 1973,
      sex: 'male',
      isNonOfficeWorker: false,
      isHighRiskLiverOrLung: true,
    });
    assert.ok(!idsOf(age54Male.generalExtraItems).includes('extra-bone-density'));

    // 55세 짝수년(1972) 고위험군 -> 폐암 제외(홀짝), 간암 포함(6개월)
    const age55Even = evaluateCheckup2027({
      birthYear: 1972,
      sex: 'male',
      isNonOfficeWorker: false,
      isHighRiskLiverOrLung: true,
    });
    assert.ok(idsOf(age55Even.notEligibleItems).includes('cancer-lung'));
    assert.ok(idsOf(age55Even.copay10Items).includes('cancer-liver'));

    // 74세 홀수년(1953) 고위험군 -> 폐암 포함
    const age74 = evaluateCheckup2027({
      birthYear: 1953,
      sex: 'male',
      isNonOfficeWorker: false,
      isHighRiskLiverOrLung: true,
    });
    assert.equal(age74.age, 74);
    assert.ok(idsOf(age74.copay10Items).includes('cancer-lung'));

    // 76세 홀수년(1951) 고위험군 -> 폐암 제외 (74세 초과)
    const age76 = evaluateCheckup2027({
      birthYear: 1951,
      sex: 'male',
      isNonOfficeWorker: false,
      isHighRiskLiverOrLung: true,
    });
    assert.equal(age76.age, 76);
    assert.ok(idsOf(age76.notEligibleItems).includes('cancer-lung'));
  });

  it('56세·66세·80세 성·연령 추가 항목 및 고지 문구 검증', () => {
    const age56 = evaluateCheckup2027({
      birthYear: 1971,
      sex: 'male',
      isNonOfficeWorker: false,
      isHighRiskLiverOrLung: false,
    });
    assert.ok(idsOf(age56.generalExtraItems).includes('extra-hep-c'));
    assert.ok(idsOf(age56.generalExtraItems).includes('extra-lung-function'));

    const age66Female = evaluateCheckup2027({
      birthYear: 1961,
      sex: 'female',
      isNonOfficeWorker: false,
      isHighRiskLiverOrLung: false,
    });
    assert.ok(idsOf(age66Female.generalExtraItems).includes('extra-bone-density'));
    assert.ok(idsOf(age66Female.generalExtraItems).includes('extra-lung-function'));
    assert.ok(idsOf(age66Female.generalExtraItems).includes('extra-cognitive'));
    assert.ok(idsOf(age66Female.generalExtraItems).includes('extra-elderly-physical'));

    const age80 = evaluateCheckup2027({
      birthYear: 1947,
      sex: 'male',
      isNonOfficeWorker: false,
      isHighRiskLiverOrLung: false,
    });
    assert.ok(idsOf(age80.generalExtraItems).includes('extra-elderly-physical'));
    assert.ok(idsOf(age80.generalExtraItems).includes('extra-cognitive'));
    assert.ok(!idsOf(age80.generalExtraItems).includes('extra-depression'));

    assert.equal(age80.commonTests.length, GENERAL_COMMON_TESTS.length);
    assert.equal(age80.dyslipidemiaNote, DYSLIPIDEMIA_NOTE);
    assert.equal(age80.copayExemptionNote, COPAY_EXEMPTION_TEXT);
    assert.equal(age80.disclaimer, DISCLAIMER_TEXT);
  });

  it('전화 한 줄 질문, .ics 생성, 연령·성별 14개 그룹 확인', () => {
    const input = {
      birthYear: 1977,
      sex: 'female' as const,
      isNonOfficeWorker: false,
      isHighRiskLiverOrLung: false,
    };
    const ev = evaluateCheckup2027(input);
    const script = buildPhoneScript(input, ev);
    assert.ok(script.includes('1977년생'));
    assert.ok(script.includes('위내시경 수면'));

    const ics = buildIcsContent(input, ev, 3);
    assert.ok(ics.includes('BEGIN:VCALENDAR'));
    assert.ok(ics.includes('DTSTART;VALUE=DATE:20270315'));
    assert.ok(ics.includes('BEGIN:VALARM'));
    assert.ok(ics.includes('END:VCALENDAR'));
    assert.ok(ics.includes('1577-1000'), '공단 전화번호가 일정 메모에 들어간다');
    assert.ok(ics.includes('검진 예약 잊지 않기'));
    // 가족 일정은 별명이 제목에 붙고 UID가 사람마다 달라 캘린더에서 서로 덮어쓰지 않는다
    const momInput = { ...input, birthYear: 1961, sex: 'female' as const };
    const momIcs = buildIcsContent(momInput, evaluateCheckup2027(momInput), 3, '엄마');
    assert.ok(momIcs.includes('[엄마]'));
    const uid = (text: string) => /UID:(.+)/.exec(text)?.[1];
    assert.notEqual(uid(ics), uid(momIcs));
    assert.ok(momIcs.split('\r\n').every((line) => !line.includes('\n')), '줄바꿈은 CRLF만 쓴다');

    assert.equal(AGE_GROUPS.length, 14);
  });
});
