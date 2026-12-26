export type Sex = 'male' | 'female';

export interface CheckupInput {
  birthYear: number;
  sex: Sex;
  isNonOfficeWorker: boolean;
  isHighRiskLiverOrLung: boolean;
}

export type CostBucket = 'free' | 'copay10' | 'not_eligible';

export interface CheckupItem {
  id: string;
  name: string;
  category: 'general' | 'general_extra' | 'cancer';
  bucket: CostBucket;
  costLabel: string;
  cycleLabel: string;
  detail: string;
  reason: string;
}

export interface CheckupEvaluation {
  targetYear: number;
  birthYear: number;
  age: number;
  sex: Sex;
  isOddBirthYear: boolean;
  isAdultEligible: boolean;
  generalEligible: boolean;
  freeItems: CheckupItem[];
  copay10Items: CheckupItem[];
  notEligibleItems: CheckupItem[];
  generalExtraItems: CheckupItem[];
  commonTests: readonly string[];
  dyslipidemiaNote: string;
  copayExemptionNote: string;
  disclaimer: string;
}

export const TARGET_YEAR = 2027;
export const MIN_BIRTH_YEAR = 1920;
export const MAX_BIRTH_YEAR = 2010;

export const DISCLAIMER_TEXT =
  '2026년 12월에 확인한 현행 기준을 2027년에 적용한 것입니다. 2027년에 기준이 바뀔 수 있으니 국민건강보험공단 대상 조회로 확정하세요. 의료 조언이 아닙니다.';

export const COPAY_EXEMPTION_TEXT =
  '건강보험료 하위 50%·의료급여 수급권자는 10% 항목도 0원입니다.';

export const DYSLIPIDEMIA_NOTE =
  '이상지질혈증(콜레스테롤): 대상 여부는 공단 조회에서 확인';

export const GENERAL_COMMON_TESTS = [
  '진찰·상담',
  '신체계측',
  '시력·청력',
  '혈압',
  '흉부 X선',
  '혈색소',
  '공복혈당',
  'AST·ALT·γ-GTP',
  '크레아티닌·e-GFR',
  '요검사',
  '구강검진',
] as const;

export const CONFIRMED_METRICS = {
  headlineQuote: 'AI 답 231편 중 2027년 내 검진 대상을 알려준 답은 0편',
  questionCount: 11,
  uniqueAnswerCount: 231,
  weekRangeLabel: '2026-09-27~2026-12-20',
  withoutNationalCheckupCount: 95,
  birthYearParityMentionCount: 5,
  cancerCopayTenPercentCount: 2,
  toldMy2027EligibilityCount: 0,
} as const;

export const OFFICIAL_SOURCES = [
  {
    id: 'kdca-general',
    title: '일반건강검진 항목·홀짝 기준',
    org: '질병관리청 국가건강정보포털',
    url: 'https://health.kdca.go.kr/healthinfo/biz/health/gnrlzHealthInfo/gnrlzHealthInfo/gnrlzHealthInfoView.do?cntnts_sn=6671',
    note: '일반건강검진 공통 항목, 성·연령 추가 항목, 출생연도 홀짝 기준',
  },
  {
    id: 'nhis-decree',
    title: '국민건강보험법 시행령 제25조 (건강검진 주기)',
    org: '국가법령정보센터',
    url: 'https://www.law.go.kr',
    note: '2년 주기 및 비사무직 직장가입자 매년 검진 기준',
  },
  {
    id: 'cancer-copay',
    title: '암검진 실시기준(보건복지부고시 제2025-220호) 제10·11조',
    org: '보건복지부 · 국가법령정보센터',
    url: 'https://www.law.go.kr',
    note: '암검진 본인부담 10% 및 대장암·자궁경부암·건강보험료 하위 50%·의료급여 수급권자 0원 기준',
  },
  {
    id: 'ncc-cancer',
    title: '국가암검진 대상 나이·주기',
    org: '국가암정보센터',
    url: 'https://www.cancer.go.kr',
    note: '위암·유방암·간암·폐암·대장암·자궁경부암 대상 연령 및 검진 주기',
  },
  {
    id: 'data-institutions',
    title: '국가건강검진 지정 검진기관 현황 (2025-10-31 기준)',
    org: '공공데이터포털 (data.go.kr)',
    url: 'https://www.data.go.kr/data/15156506/fileData.do',
    note: '전국 17개 시도·시군구별 검진기관 명단 (전화·주소·토요일 운영 여부 미포함)',
  },
  {
    id: 'hira-nonpayment-2024',
    title: '2024년 비급여 진료비용 및 제증명수수료 통계(표) (국가승인통계 제354006호)',
    org: '건강보험심사평가원 (HIRA)',
    url: 'https://repository.hira.or.kr/handle/2019.oak/3423',
    note: '보건복지부 고시 제2023-274호 별표1 기준 전국 71,773개 병·의원(2024년 4~8월 보고, 2024년 8월 공표) 종별 최저·최고·평균·중간금액 스냅샷 (미공개·검사 종류 불일치 항목 합산 제외)',
  },
  {
    id: 'data-hira-openapi',
    title: '건강보험심사평가원 비급여진료비정보조회서비스 (오픈API 안내)',
    org: '공공데이터포털 (data.go.kr)',
    url: 'https://www.data.go.kr/data/15001700/openapi.do',
    note: '병원별·종별·지역별 비급여 진료비용 공개 표준 API (현재 정적 스냅샷으로 무키 동작)',
  },
  {
    id: 'genrank',
    title: '건강검진 분야 AI 답변 수집 데이터',
    org: 'GenRank',
    url: 'https://www.genrank.com',
    note: '질문 11개, 고유 답 231편, 측정 주 2026-09-27~2026-12-20',
  },
] as const;

export function getDepressionBandLabel(age: number): string | null {
  if (age >= 20 && age <= 34) return '20~34세';
  if (age >= 35 && age <= 39) return '35~39세';
  if (age >= 40 && age <= 49) return '40~49세';
  if (age >= 50 && age <= 59) return '50~59세';
  if (age >= 60 && age <= 69) return '60~69세';
  if (age >= 70 && age <= 79) return '70~79세';
  return null;
}

export function evaluateCheckup2027(input: CheckupInput): CheckupEvaluation {
  const birthYear = Math.trunc(input.birthYear);
  const age = TARGET_YEAR - birthYear;
  const isOddBirthYear = Math.abs(birthYear) % 2 === 1;
  const isAdultEligible = age >= 20;
  const generalEligible = isAdultEligible && (isOddBirthYear || input.isNonOfficeWorker);

  const freeItems: CheckupItem[] = [];
  const copay10Items: CheckupItem[] = [];
  const notEligibleItems: CheckupItem[] = [];
  const generalExtraItems: CheckupItem[] = [];

  // 1. 일반건강검진
  if (generalEligible) {
    const generalReason = isOddBirthYear
      ? '2027년은 홀수년이며 홀수년 출생자 정기 대상'
      : '짝수년 출생이지만 비사무직 직장가입자는 매년 대상';
    freeItems.push({
      id: 'general-checkup',
      name: '일반건강검진',
      category: 'general',
      bucket: 'free',
      costLabel: '0원',
      cycleLabel: input.isNonOfficeWorker ? '매년 (비사무직 직장가입자)' : '2년마다 (홀수년 출생)',
      detail: '공통 11개 항목(진찰·혈압·혈액·흉부 X선·요검사·구강검진 등)',
      reason: generalReason,
    });
  } else {
    notEligibleItems.push({
      id: 'general-checkup',
      name: '일반건강검진',
      category: 'general',
      bucket: 'not_eligible',
      costLabel: '2027년 대상 아님',
      cycleLabel: '2년마다 (홀수년 출생)',
      detail: '공통 11개 항목',
      reason: !isAdultEligible
        ? '20세 이상(2007년 이전 출생)부터 대상입니다.'
        : '짝수년 출생자는 2028년 정기 대상입니다. (비사무직 직장가입자는 매년)',
    });
  }

  // 2. 일반검진 성·연령 추가 항목 (일반검진 대상일 때만)
  if (generalEligible) {
    if (age === 40) {
      generalExtraItems.push({
        id: 'extra-hep-b',
        name: 'B형간염 검사',
        category: 'general_extra',
        bucket: 'free',
        costLabel: '0원',
        cycleLabel: '40세 1회',
        detail: '표면항원·표면항체 검사 (보균자·면역자 제외)',
        reason: '40세 일반검진 대상자 추가 항목',
      });
    }

    if (age === 56) {
      generalExtraItems.push({
        id: 'extra-hep-c',
        name: 'C형간염 항체검사',
        category: 'general_extra',
        bucket: 'free',
        costLabel: '0원',
        cycleLabel: '56세 1회',
        detail: 'C형간염 항체 선별검사',
        reason: '56세 일반검진 대상자 추가 항목',
      });
    }

    if (input.sex === 'female' && (age === 54 || age === 60 || age === 66)) {
      generalExtraItems.push({
        id: 'extra-bone-density',
        name: '골밀도 검사',
        category: 'general_extra',
        bucket: 'free',
        costLabel: '0원',
        cycleLabel: '여성 54·60·66세',
        detail: '골다공증 선별검사',
        reason: `여성 ${age}세 일반검진 대상자 추가 항목`,
      });
    }

    if (age === 56 || age === 66) {
      generalExtraItems.push({
        id: 'extra-lung-function',
        name: '폐기능 검사',
        category: 'general_extra',
        bucket: 'free',
        costLabel: '0원',
        cycleLabel: '56·66세',
        detail: '폐활량 등 호흡기 기능 확인',
        reason: `${age}세 일반검진 대상자 추가 항목`,
      });
    }

    if (age >= 66 && age % 2 === 0) {
      generalExtraItems.push({
        id: 'extra-cognitive',
        name: '인지기능장애 검사',
        category: 'general_extra',
        bucket: 'free',
        costLabel: '0원',
        cycleLabel: '66세 이상 2년마다',
        detail: 'KDSQ-C 선별 설문',
        reason: `${age}세(66세 이상 2년 주기) 일반검진 대상자 추가 항목`,
      });
    }

    const depressionBand = getDepressionBandLabel(age);
    if (depressionBand) {
      if (age >= 20 && age <= 34) {
        generalExtraItems.push({
          id: 'extra-depression',
          name: '정신건강검사(우울증)',
          category: 'general_extra',
          bucket: 'free',
          costLabel: '0원',
          cycleLabel: '20~34세 2년마다',
          detail: '우울증 선별검사(PHQ-9)',
          reason: isOddBirthYear
            ? '20~34세 2년마다 대상'
            : '20~34세 2년마다 대상 (전년도 미수검 시 해당)',
        });
      } else {
        generalExtraItems.push({
          id: 'extra-depression',
          name: '정신건강검사(우울증)',
          category: 'general_extra',
          bucket: 'free',
          costLabel: '0원',
          cycleLabel: `${depressionBand} 구간에 1회`,
          detail: '우울증 선별검사(PHQ-9), 해당 구간에 1회',
          reason: `${depressionBand} 구간에 1회 대상 (구간 내 미수검 시)`,
        });
      }
    }

    if (age >= 20 && age <= 34) {
      generalExtraItems.push({
        id: 'extra-early-psychosis',
        name: '조기정신증 검사',
        category: 'general_extra',
        bucket: 'free',
        costLabel: '0원',
        cycleLabel: '20~34세 2년마다',
        detail: '조기정신증 선별검사',
        reason: isOddBirthYear
          ? '20~34세 2년마다 대상'
          : '20~34세 2년마다 대상 (전년도 미수검 시 해당)',
      });
    }

    if (age === 40 || age === 50 || age === 60 || age === 70) {
      generalExtraItems.push({
        id: 'extra-lifestyle',
        name: '생활습관평가',
        category: 'general_extra',
        bucket: 'free',
        costLabel: '0원',
        cycleLabel: '40·50·60·70세',
        detail: '흡연·음주·운동·영양·비만 평가 및 상담',
        reason: `${age}세 일반검진 대상자 추가 항목`,
      });
    }

    if (age === 66 || age === 70 || age === 80) {
      generalExtraItems.push({
        id: 'extra-elderly-physical',
        name: '노인신체기능 검사',
        category: 'general_extra',
        bucket: 'free',
        costLabel: '0원',
        cycleLabel: '66·70·80세',
        detail: '낙상 위험·하지기능·배뇨장애 등 평가',
        reason: `${age}세 일반검진 대상자 추가 항목`,
      });
    }

    if (age === 40) {
      generalExtraItems.push({
        id: 'extra-plaque',
        name: '치면세균막 검사',
        category: 'general_extra',
        bucket: 'free',
        costLabel: '0원',
        cycleLabel: '40세 1회',
        detail: '구강검진 시 치면세균막 확인',
        reason: '40세 일반검진 대상자 추가 항목',
      });
    }
  }

  // 3. 대장암 (50세 이상, 매년, 홀짝 무관, 0원)
  if (age >= 50) {
    freeItems.push({
      id: 'cancer-colorectal',
      name: '대장암 검진',
      category: 'cancer',
      bucket: 'free',
      costLabel: '0원',
      cycleLabel: '매년 (홀짝 무관)',
      detail: '분변잠혈검사 우선 시행, 양성 판정 시 대장내시경 검사',
      reason: '50세 이상은 출생연도 홀짝과 무관하게 매년 대상',
    });
  } else {
    notEligibleItems.push({
      id: 'cancer-colorectal',
      name: '대장암 검진',
      category: 'cancer',
      bucket: 'not_eligible',
      costLabel: '2027년 대상 아님',
      cycleLabel: '50세 이상 매년',
      detail: '분변잠혈검사 후 양성 시 대장내시경',
      reason: `50세 이상 대상입니다. (2027년 연 나이 ${age}세)`,
    });
  }

  // 4. 자궁경부암 (여 20세 이상, 2년 홀짝, 0원)
  if (input.sex === 'female' && age >= 20 && isOddBirthYear) {
    freeItems.push({
      id: 'cancer-cervical',
      name: '자궁경부암 검진',
      category: 'cancer',
      bucket: 'free',
      costLabel: '0원',
      cycleLabel: '2년마다 (홀수년 출생)',
      detail: '자궁경부세포검사',
      reason: '여성 20세 이상 홀수년 출생자 대상',
    });
  } else {
    let reason = '여성 20세 이상 대상입니다.';
    if (input.sex === 'male') {
      reason = '여성 대상 검진입니다.';
    } else if (age < 20) {
      reason = `20세 이상 대상입니다. (2027년 연 나이 ${age}세)`;
    } else if (!isOddBirthYear) {
      reason = '짝수년 출생자는 2028년 대상입니다.';
    }
    notEligibleItems.push({
      id: 'cancer-cervical',
      name: '자궁경부암 검진',
      category: 'cancer',
      bucket: 'not_eligible',
      costLabel: '2027년 대상 아님',
      cycleLabel: '여 20세 이상 2년(홀짝)',
      detail: '자궁경부세포검사',
      reason,
    });
  }

  // 5. 위암 (40세 이상, 2년 홀짝, 10%)
  if (age >= 40 && isOddBirthYear) {
    copay10Items.push({
      id: 'cancer-stomach',
      name: '위암 검진',
      category: 'cancer',
      bucket: 'copay10',
      costLabel: '본인부담 10%',
      cycleLabel: '2년마다 (홀수년 출생)',
      detail: '위내시경(권장) 또는 위장조영검사 · 수면 진정비는 별도 자비',
      reason: '40세 이상 홀수년 출생자 대상',
    });
  } else {
    notEligibleItems.push({
      id: 'cancer-stomach',
      name: '위암 검진',
      category: 'cancer',
      bucket: 'not_eligible',
      costLabel: '2027년 대상 아님',
      cycleLabel: '40세 이상 2년(홀짝)',
      detail: '위내시경 또는 위장조영검사',
      reason:
        age < 40
          ? `40세 이상 대상입니다. (2027년 연 나이 ${age}세)`
          : '짝수년 출생자는 2028년 대상입니다.',
    });
  }

  // 6. 유방암 (여 40세 이상, 2년 홀짝, 10%)
  if (input.sex === 'female' && age >= 40 && isOddBirthYear) {
    copay10Items.push({
      id: 'cancer-breast',
      name: '유방암 검진',
      category: 'cancer',
      bucket: 'copay10',
      costLabel: '본인부담 10%',
      cycleLabel: '2년마다 (홀수년 출생)',
      detail: '유방촬영술(X선) · 유방초음파는 국가검진 미포함',
      reason: '여성 40세 이상 홀수년 출생자 대상',
    });
  } else {
    let reason = '여성 40세 이상 대상입니다.';
    if (input.sex === 'male') {
      reason = '여성 대상 검진입니다.';
    } else if (age < 40) {
      reason = `40세 이상 대상입니다. (2027년 연 나이 ${age}세)`;
    } else if (!isOddBirthYear) {
      reason = '짝수년 출생자는 2028년 대상입니다.';
    }
    notEligibleItems.push({
      id: 'cancer-breast',
      name: '유방암 검진',
      category: 'cancer',
      bucket: 'not_eligible',
      costLabel: '2027년 대상 아님',
      cycleLabel: '여 40세 이상 2년(홀짝)',
      detail: '유방촬영술(X선)',
      reason,
    });
  }

  // 7. 간암 (40세 이상 고위험군, 6개월 홀짝 무관, 10%)
  if (age >= 40 && input.isHighRiskLiverOrLung) {
    copay10Items.push({
      id: 'cancer-liver',
      name: '간암 검진',
      category: 'cancer',
      bucket: 'copay10',
      costLabel: '본인부담 10%',
      cycleLabel: '6개월마다 (홀짝 무관)',
      detail: '간초음파 + 혈청알파태아단백검사 (상·하반기 각 1회)',
      reason: '40세 이상 간암 고위험군은 홀짝과 무관하게 6개월마다 대상',
    });
  } else {
    notEligibleItems.push({
      id: 'cancer-liver',
      name: '간암 검진',
      category: 'cancer',
      bucket: 'not_eligible',
      costLabel: '2027년 대상 아님',
      cycleLabel: '40세 이상 고위험군 6개월',
      detail: '간초음파 + 혈청알파태아단백검사',
      reason:
        age < 40
          ? `40세 이상 고위험군 대상입니다. (2027년 연 나이 ${age}세)`
          : '간암 고위험군(간경변증, B·C형 간염 바이러스 항원 양성 등) 체크 시 대상',
    });
  }

  // 8. 폐암 (54~74세 고위험군, 2년 홀짝, 10%)
  if (age >= 54 && age <= 74 && input.isHighRiskLiverOrLung && isOddBirthYear) {
    copay10Items.push({
      id: 'cancer-lung',
      name: '폐암 검진',
      category: 'cancer',
      bucket: 'copay10',
      costLabel: '본인부담 10%',
      cycleLabel: '2년마다 (홀수년 출생)',
      detail: '저선량 흉부 CT',
      reason: '54~74세 폐암 고위험군(30갑년 이상 흡연력 등) 홀수년 출생자 대상',
    });
  } else {
    let reason = '54~74세 폐암 고위험군 대상입니다.';
    if (age < 54 || age > 74) {
      reason = `54~74세 고위험군 대상입니다. (2027년 연 나이 ${age}세)`;
    } else if (!input.isHighRiskLiverOrLung) {
      reason = '폐암 고위험군(30갑년 이상 흡연력 등) 체크 시 대상';
    } else if (!isOddBirthYear) {
      reason = '짝수년 출생자는 2028년 대상입니다.';
    }
    notEligibleItems.push({
      id: 'cancer-lung',
      name: '폐암 검진',
      category: 'cancer',
      bucket: 'not_eligible',
      costLabel: '2027년 대상 아님',
      cycleLabel: '54~74세 고위험군 2년(홀짝)',
      detail: '저선량 흉부 CT',
      reason,
    });
  }

  return {
    targetYear: TARGET_YEAR,
    birthYear,
    age,
    sex: input.sex,
    isOddBirthYear,
    isAdultEligible,
    generalEligible,
    freeItems,
    copay10Items,
    notEligibleItems,
    generalExtraItems,
    commonTests: GENERAL_COMMON_TESTS,
    dyslipidemiaNote: DYSLIPIDEMIA_NOTE,
    copayExemptionNote: COPAY_EXEMPTION_TEXT,
    disclaimer: DISCLAIMER_TEXT,
  };
}

export function buildPhoneScript(
  input: CheckupInput,
  evaluation: CheckupEvaluation,
  selectedAddons?: readonly string[]
): string {
  const activeNames = [
    ...evaluation.freeItems.map((i) => i.name),
    ...evaluation.copay10Items.map((i) => i.name),
  ];

  const hasStomach = evaluation.copay10Items.some((i) => i.id === 'cancer-stomach');
  const hasColorectal = evaluation.freeItems.some((i) => i.id === 'cancer-colorectal');
  const hasExplicitAddonList = selectedAddons !== undefined;

  const uniqueAddons = Array.from(
    new Set((selectedAddons ?? []).map((label) => label.trim()).filter(Boolean))
  );
  const addonSuffix =
    uniqueAddons.length > 0
      ? ` 추가로 선택한 ${uniqueAddons.length}건(${uniqueAddons.join(', ')})의 비급여 비용과 당일 함께 진행 가능한지도 확인 부탁드립니다.`
      : '';

  if (activeNames.length === 0) {
    if (!evaluation.isAdultEligible) {
      return `안녕하세요, ${input.birthYear}년생인데요. 2027년 공단 국가검진 대상 전이라 필요한 기본 검사만 따로 예약할 수 있는지, 비용과 예약 가능 일정을 여쭤봐도 될까요?${addonSuffix}`;
    }
    return `안녕하세요, ${input.birthYear}년생 짝수년 출생이라 2027년 정기 국가검진 대상이 아닌데요. 혹시 전년도 미수검 이월 검진이나 필요한 단품 검사만 따로 예약 가능한지 여쭤봐도 될까요?${addonSuffix}`;
  }

  const extraQuestionParts: string[] = [];

  if (hasStomach && !hasExplicitAddonList) {
    extraQuestionParts.push('위내시경 수면(진정) 추가 비용');
  }
  if (hasColorectal) {
    extraQuestionParts.push('대장암 분변 채변통 수령 방법');
  }
  extraQuestionParts.push('토요일 검진 가능 여부와 예약 일정');

  return `안녕하세요, ${input.birthYear}년생입니다. 2027년 국가검진으로 ${activeNames.join(', ')}을 여기서 한 번에 받을 수 있는지, ${extraQuestionParts.join('·')}을 여쭤봐도 될까요?${addonSuffix}`;
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

/** 국민건강보험공단 고객센터(검진 대상 조회). 기관 데이터에 전화번호가 없어 이 번호를 전화 버튼에 쓴다. */
export const NHIS_CALL_CENTER = { name: '국민건강보험공단 고객센터', display: '1577-1000', tel: 'tel:1577-1000' } as const;

export function buildIcsContent(
  input: CheckupInput,
  evaluation: CheckupEvaluation,
  month = 3,
  /** 가족 일정이면 별명. 제목에 붙고, UID가 사람마다 달라 캘린더에서 서로 덮어쓰지 않는다. */
  nickname = '',
  selectedAddons: readonly string[] = []
): string {
  const safeMonth = Math.min(12, Math.max(1, Math.trunc(month)));
  const mm = String(safeMonth).padStart(2, '0');
  const startDate = `${TARGET_YEAR}${mm}15`;
  const endDate = `${TARGET_YEAR}${mm}16`;

  const freeList = evaluation.freeItems.map((i) => i.name).join(', ') || '없음';
  const extraList = evaluation.generalExtraItems.map((i) => i.name).join(', ');
  const copayList = evaluation.copay10Items.map((i) => i.name).join(', ') || '없음';
  const script = buildPhoneScript(input, evaluation, selectedAddons);

  const descriptionLines = [
    `[2027년 검진 예약 확인 메모]`,
    `0원 항목: ${freeList}`,
    extraList ? `일반검진 추가 항목(0원): ${extraList}` : '',
    `10% 본인부담 항목: ${copayList} (${COPAY_EXEMPTION_TEXT})`,
    `전화 질문: ${script}`,
    `대상 조회: ${NHIS_CALL_CENTER.name} ${NHIS_CALL_CENTER.display}`,
    `안내: ${DISCLAIMER_TEXT}`,
  ].filter(Boolean);

  const who = `${input.birthYear}${input.sex === 'female' ? 'f' : 'm'}`;
  const uid = `checkup-${TARGET_YEAR}${mm}15-${who}@genrank-checkup.local`;
  const title = `${nickname ? `[${nickname}] ` : ''}검진 예약 잊지 않기: 2027년 국가건강검진 예약·공단 대상 조회`;
  const dtStamp = '20261223T000000Z';

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Before Checkup Call//2027 National Checkup//KO',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART;VALUE=DATE:${startDate}`,
    `DTEND;VALUE=DATE:${endDate}`,
    `SUMMARY:${escapeIcsText(title)}`,
    `DESCRIPTION:${escapeIcsText(descriptionLines.join('\n'))}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'TRIGGER:-P7D',
    `DESCRIPTION:${escapeIcsText('2027년 국가건강검진 대상 조회 및 병원 예약 전화하기')}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}

export interface AgeGroupSpec {
  slug: string;
  decade: number;
  sex: Sex;
  sexLabel: string;
  title: string;
  representativeOddBirthYear: number;
  representativeEvenBirthYear: number;
  oddBirthYearsIn2027: number[];
  evenBirthYearsIn2027: number[];
  milestoneNotes: string[];
}

export const AGE_GROUPS: readonly AgeGroupSpec[] = [20, 30, 40, 50, 60, 70, 80].flatMap(
  (decade) =>
    (['male', 'female'] as const).map((sex) => {
      const sexLabel = sex === 'male' ? '남성' : '여성';
      // 2027년 기준 연 나이 decade ~ decade+9 에 해당하는 출생연도
      const years: number[] = [];
      for (let age = decade; age <= decade + 9; age++) {
        years.push(TARGET_YEAR - age);
      }
      const oddBirthYearsIn2027 = years.filter((y) => y % 2 === 1);
      const evenBirthYearsIn2027 = years.filter((y) => y % 2 === 0);

      const milestoneNotes: string[] = [];
      if (decade === 20) {
        milestoneNotes.push('20~34세: 우울증·조기정신증 검사 2년마다 (일반검진 대상 시)');
        if (sex === 'female') {
          milestoneNotes.push('여성 20세 이상: 자궁경부암 검진 2년마다(홀수년 출생) 본인부담 0원');
        }
      } else if (decade === 30) {
        milestoneNotes.push('30~34세: 우울증·조기정신증 검사 2년마다 (일반검진 대상 시)');
        milestoneNotes.push('35~39세: 우울증 검사 구간에 1회 (일반검진 대상 시)');
        if (sex === 'female') {
          milestoneNotes.push('여성 20세 이상: 자궁경부암 검진 2년마다(홀수년 출생) 본인부담 0원');
        }
      } else if (decade === 40) {
        milestoneNotes.push('40세(1987년생): B형간염(보균자·면역자 제외), 생활습관평가, 치면세균막 검사');
        milestoneNotes.push('40세 이상 홀수년 출생: 위암 검진 10% (수면내시경 진정비는 별도)');
        if (sex === 'female') {
          milestoneNotes.push('여성 40세 이상 홀수년 출생: 유방암 검진 10% + 자궁경부암 검진 0원');
        }
        milestoneNotes.push('40세 이상 간암 고위험군: 6개월마다 간암 검진 10% (홀짝 무관)');
        milestoneNotes.push('40~49세: 우울증 검사 구간에 1회 (일반검진 대상 시)');
      } else if (decade === 50) {
        milestoneNotes.push('50세 이상(1977년 이전 출생): 대장암 검진 매년 0원 (홀짝 무관, 분변검사 우선)');
        milestoneNotes.push('50세(1977년생): 생활습관평가');
        if (sex === 'female') {
          milestoneNotes.push('여성 54세(1973년생): 골밀도 검사 (일반검진 대상 시)');
        }
        milestoneNotes.push('54세 이상 폐암 고위험군 홀수년 출생: 저선량 흉부 CT 10%');
        milestoneNotes.push('56세(1971년생): C형간염 항체검사, 폐기능 검사');
        milestoneNotes.push('50~59세: 우울증 검사 구간에 1회 (일반검진 대상 시)');
      } else if (decade === 60) {
        milestoneNotes.push('60세(1967년생): 생활습관평가' + (sex === 'female' ? ', 골밀도 검사' : ''));
        milestoneNotes.push(
          '66세(1961년생): 폐기능 검사, 노인신체기능 검사, 인지기능장애 검사(66세 이상 2년마다)' +
            (sex === 'female' ? ', 골밀도 검사' : '')
        );
        milestoneNotes.push('50세 이상 대장암 검진 매년 0원 · 54~74세 폐암 고위험군 홀수년 10%');
        milestoneNotes.push('60~69세: 우울증 검사 구간에 1회 (일반검진 대상 시)');
      } else if (decade === 70) {
        milestoneNotes.push('70세(1957년생): 생활습관평가, 노인신체기능 검사');
        milestoneNotes.push('66세 이상 2년마다(70·72·74·76·78세): 인지기능장애 검사');
        milestoneNotes.push('54~74세 폐암 고위험군 홀수년 출생(1953년생까지): 폐암 검진 10%');
        milestoneNotes.push('70~79세: 우울증 검사 구간에 1회 (일반검진 대상 시)');
      } else if (decade === 80) {
        milestoneNotes.push('80세(1947년생): 노인신체기능 검사');
        milestoneNotes.push('66세 이상 2년마다(80·82·84세 등): 인지기능장애 검사');
        milestoneNotes.push('50세 이상 대장암 검진 매년 0원 · 위암' + (sex === 'female' ? '·유방암 10%, 자궁경부암 0원' : ' 10%') + ' (홀수년 출생)');
        milestoneNotes.push('75세 이상은 국가 폐암 검진 대상 연령(54~74세)에서 제외됩니다.');
      }

      return {
        slug: `${decade}s-${sex}`,
        decade,
        sex,
        sexLabel,
        title: `${decade}대 ${sexLabel} 2027년 국가건강검진 대상`,
        representativeOddBirthYear: TARGET_YEAR - decade,
        representativeEvenBirthYear: TARGET_YEAR - (decade + 1),
        oddBirthYearsIn2027,
        evenBirthYearsIn2027,
        milestoneNotes,
      };
    })
);

export function findAgeGroup(slug: string): AgeGroupSpec | undefined {
  return AGE_GROUPS.find((g) => g.slug === slug);
}
