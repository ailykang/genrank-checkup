import rawSnapshot from '../../data/hira-nonpayment-2024.json';

export type HiraTierKey = 'clinic' | 'hospital' | 'general_hospital' | 'tertiary';

export interface HiraTierPrice {
  min: number | null;
  max: number | null;
  avg: number | null;
  median: number | null;
}

export interface HiraCodeRecord {
  npayCd: string;
  midCategory: string;
  subCategory: string;
  detailCategory: string;
  tiers: Record<HiraTierKey, HiraTierPrice>;
}

export interface HiraTierMeta {
  key: HiraTierKey;
  label: string;
  institutionCount: number;
}

export interface HiraSourceMeta {
  title: string;
  org: string;
  approvalNo: string;
  notice: string;
  reportPeriod: string;
  publishedDate: string;
  snapshotExtractedAt: string;
  scopeRegion: string;
  scopeInstitutions: string;
  definitions: {
    median: string;
    min: string;
    max: string;
    avg: string;
  };
  sourceUrl: string;
  fileUrl: string;
  fileSha256: string;
  openApiPortalUrl: string;
}

export interface HiraSnapshot {
  source: HiraSourceMeta;
  tiers: HiraTierMeta[];
  codes: HiraCodeRecord[];
}

export type AddonMappingStatus = 'matched' | 'mismatch' | 'unlisted';

export interface AddonCostItem {
  id: string;
  /** GenRank answers-data.ts 의 PAID_ITEM_DEFINITIONS 키와 연결 */
  genrankPaidKey: string;
  /** 화면 표시 이름 */
  label: string;
  /** 전화 질문 문구에 넣을 짧은 검사명 */
  phoneLabel: string;
  /** 주요 카드에 기본 노출할지(나머지는 접기 안에 정리) */
  featured: boolean;
  /** 국가검진과 구분되는 이유 */
  whyPaid: string;
  status: AddonMappingStatus;
  /** 공식 HIRA 비급여 코드 (status === 'matched' 일 때만 존재) */
  npayCd?: string;
  /** 심평원 공식 분류명 또는 합산 제외 사유 */
  mappingNote: string;
  /** 참고용 코드가 별도로 존재하지만 검사 종류가 달라 합산에서 제외한 경우 */
  referenceOnlyNpayCd?: string;
}

export const HIRA_SNAPSHOT: HiraSnapshot = rawSnapshot as HiraSnapshot;

export const HIRA_CODE_MAP: ReadonlyMap<string, HiraCodeRecord> = new Map(
  HIRA_SNAPSHOT.codes.map((c) => [c.npayCd, c])
);

export const DEFAULT_HIRA_TIER: HiraTierKey = 'general_hospital';

export const DEFAULT_SELECTED_ADDON_IDS: readonly string[] = [
  'sleep-gastro',
  'us-abdomen',
];

/**
 * GenRank AI 답 231편에서 자주 권하는 추가 검사 항목과
 * 건강보험심사평가원 2024년 공식 비급여 통계표(592개 행위)의 1:1 매핑.
 *
 * 원칙:
 * - 임의 추정 금액·하드코딩 금지
 * - 공식 코드가 1:1 일치하는 항목만 status='matched'로 합산 허용
 * - 비공개/미등재/검사 종류 불일치(예: 대장내시경 검사 자체 비용 vs 진정비)는
 *   0원 취급하지 않고 status='mismatch'|'unlisted'로 합산에서 완전 제외
 */
export const ADDON_COST_CATALOG: readonly AddonCostItem[] = [
  {
    id: 'sleep-gastro',
    genrankPaidKey: 'sleep-endoscopy',
    label: '위 수면내시경 (진정 환자관리료)',
    phoneLabel: '위 수면내시경 진정 비용',
    featured: true,
    whyPaid:
      '국가 위암검진은 내시경 검사비 기준이며, 수면(진정) 환자관리료·약제비는 별도 자비입니다.',
    status: 'matched',
    npayCd: 'EA0020000',
    mappingNote:
      '진정내시경 환자관리료 Ⅱ (나761 상부소화관내시경 기준 · 진정 약제비 및 내시경 검사 자체 비용 별도)',
  },
  {
    id: 'us-abdomen',
    genrankPaidKey: 'ultrasound',
    label: '상복부 초음파 (간·담낭·췌장 등)',
    phoneLabel: '상복부 초음파',
    featured: true,
    whyPaid:
      '간암 고위험군 간초음파(10%) 외 일반 검진 목적 상복부 초음파는 비급여 자비입니다.',
    status: 'matched',
    npayCd: 'EB4410000',
    mappingNote: '진단초음파 > 복부-복부 초음파 > 간·담낭·담도·비장·췌장-일반',
  },
  {
    id: 'us-thyroid',
    genrankPaidKey: 'ultrasound',
    label: '갑상선·부갑상선 초음파',
    phoneLabel: '갑상선 초음파',
    featured: true,
    whyPaid: '국가검진 표에 없는 선택 초음파 항목입니다.',
    status: 'matched',
    npayCd: 'EB4140000',
    mappingNote: '진단초음파 > 두경부-경부 초음파 > 갑상선·부갑상선',
  },
  {
    id: 'us-breast',
    genrankPaidKey: 'ultrasound',
    label: '유방·액와부 초음파 (일반)',
    phoneLabel: '유방 초음파',
    featured: true,
    whyPaid:
      '국가 유방암검진은 유방촬영술(X선) 기준이며, 유방 초음파는 별도 자비입니다.',
    status: 'matched',
    npayCd: 'EB4210000',
    mappingNote: '진단초음파 > 흉부-유방·액와부 초음파 > 일반',
  },
  {
    id: 'mri-brain',
    genrankPaidKey: 'brain-mri-mra',
    label: '뇌 MRI (일반)',
    phoneLabel: '뇌 MRI',
    featured: true,
    whyPaid: '국가검진 표에 없는 비급여 정밀 영상검사입니다.',
    status: 'matched',
    npayCd: 'HE1010001',
    mappingNote: '자기공명영상진단료(MRI-기본검사) > 뇌 > 일반',
  },
  {
    id: 'mra-brain',
    genrankPaidKey: 'brain-mri-mra',
    label: '뇌혈관 MRA (일반)',
    phoneLabel: '뇌혈관 MRA',
    featured: false,
    whyPaid: '국가검진 표에 없는 비급여 뇌혈관 자기공명영상 검사입니다.',
    status: 'matched',
    npayCd: 'HE1350001',
    mappingNote: '자기공명영상진단료(MRI-기본검사) > 혈관-뇌혈관 > 일반',
  },
  {
    id: 'echo-heart',
    genrankPaidKey: 'heart-ct-echo',
    label: '심장 초음파 (경흉부 일반)',
    phoneLabel: '심장 초음파',
    featured: false,
    whyPaid:
      '국가검진 표에 없는 심혈관 선택 검사입니다. (관상동맥 CT·운동부하 심전도는 공개 대상 아님으로 합산 제외)',
    status: 'matched',
    npayCd: 'EB4320000',
    mappingNote: '진단초음파 > 심장-경흉부 심초음파 > 일반',
  },
  {
    id: 'us-carotid',
    genrankPaidKey: 'ultrasound',
    label: '경동맥 도플러 초음파',
    phoneLabel: '경동맥 초음파',
    featured: false,
    whyPaid: '국가검진 표에 없는 혈관 선택 초음파 검사입니다.',
    status: 'matched',
    npayCd: 'EB4820000',
    mappingNote: '진단초음파 > 혈관-두개외 혈관 도플러 초음파 > 경동맥',
  },
  {
    id: 'us-gyne',
    genrankPaidKey: 'ultrasound',
    label: '여성생식기(부인과) 초음파 (일반)',
    phoneLabel: '부인과 초음파',
    featured: false,
    whyPaid:
      '국가 자궁경부암검진은 자궁경부세포검사 기준이며, 부인과 초음파는 별도 자비입니다.',
    status: 'matched',
    npayCd: 'EB4550001',
    mappingNote: '진단초음파 > 복부-여성생식기 초음파 > 일반',
  },
  {
    id: 'amh-blood',
    genrankPaidKey: 'hormone-amh',
    label: 'AMH(난소나이) 혈액검사',
    phoneLabel: 'AMH(난소나이) 검사',
    featured: false,
    whyPaid:
      '국가검진 표에 없는 선택 혈액검사입니다. (일반 여성호르몬 패널은 별도 항목으로 합산 미포함)',
    status: 'matched',
    npayCd: 'D37300000',
    mappingNote: '검체 검사료 > 항뮬러관호르몬[정밀면역검사]',
  },
  // ── 합산 제외 항목 (0원 취급 금지, 비공개·검사 종류 불일치 투명 표기) ──
  {
    id: 'colonoscopy-exam',
    genrankPaidKey: 'colonoscopy-screening',
    label: '대장내시경 (분변검사 없이 바로 선택 시 · 검사 자체 비용)',
    phoneLabel: '대장내시경 검사·수면 비용',
    featured: false,
    whyPaid:
      '국가 대장암검진은 50세 이상 분변잠혈검사 우선(양성 시 내시경 0원)이며, 선별 대장내시경 바로 선택 시 자비가 듭니다.',
    status: 'mismatch',
    referenceOnlyNpayCd: 'EA0030000',
    mappingNote:
      '검사 종류 불일치로 합산 제외: HIRA 2024 공개 항목에는 대장내시경 검사 자체 비용이 없고, 별도 진정 환자관리료 Ⅲ(EA0030000)만 공개되어 있습니다.',
  },
  {
    id: 'coronary-ct',
    genrankPaidKey: 'heart-ct-echo',
    label: '관상동맥 CT · 운동부하 심전도',
    phoneLabel: '관상동맥 CT',
    featured: false,
    whyPaid: '국가검진 표에 없는 심혈관 선택 정밀검사입니다.',
    status: 'unlisted',
    mappingNote:
      '비급여 공개 대상 아님(합산 제외): HIRA 2024 비급여 공개 623항목에 검진용 관상동맥 CT·운동부하 심전도가 포함되지 않습니다.',
  },
  {
    id: 'pet-ct-exam',
    genrankPaidKey: 'pet-ct',
    label: 'PET-CT (전신 암 영상)',
    phoneLabel: 'PET-CT',
    featured: false,
    whyPaid: '국가암검진 항목이 아닌 선택 비급여 영상검사입니다.',
    status: 'unlisted',
    mappingNote:
      '비급여 공개 대상 아님(합산 제외): HIRA 2024 비급여 공개 623항목에 PET-CT가 없어 추정 금액을 넣지 않았습니다.',
  },
  {
    id: 'low-dose-chest-ct-exam',
    genrankPaidKey: 'low-dose-chest-ct',
    label: '저선량 흉부 CT (비고위험군)',
    phoneLabel: '저선량 흉부 CT',
    featured: false,
    whyPaid:
      '54~74세 폐암 고위험군(홀수년 출생)만 국가 폐암검진 10% 대상이며, 그 외는 자비입니다.',
    status: 'unlisted',
    mappingNote:
      '비급여 공개 대상 아님(합산 제외): HIRA 2024 비급여 공개 623항목에 저선량 흉부 CT가 포함되지 않습니다.',
  },
  {
    id: 'tumor-marker-gene-exam',
    genrankPaidKey: 'tumor-marker-gene',
    label: '종양표지자 · 암유전자 검사',
    phoneLabel: '종양표지자·암유전자 검사',
    featured: false,
    whyPaid:
      '간암 고위험군 혈청알파태아단백 외 종양표지자·유전자 검사는 국가검진 표에 없습니다.',
    status: 'mismatch',
    mappingNote:
      '검사 종류 불일치로 합산 제외: HIRA 공개 항목은 특정 분자병리 단일 기법 기준이어서 일반 검진 종양표지자·암유전자 패널과 일치하지 않습니다.',
  },
] as const;

export const HIRA_ESTIMATE_DISCLAIMER =
  '합계는 선택한 공개 매칭 항목의 건강보험심사평가원 2024년 종별 중간금액 단순 합산 예시이며, 실제 병원 청구액·패키지 할인·약제비·의학적 필요 여부와 다릅니다.';

export function getHiraPriceForItem(
  item: AddonCostItem,
  tier: HiraTierKey
): HiraTierPrice | null {
  if (item.status !== 'matched' || !item.npayCd) return null;
  const record = HIRA_CODE_MAP.get(item.npayCd);
  if (!record) return null;
  const price = record.tiers[tier];
  if (!price || price.median === null) return null;
  return price;
}

export function getReferenceOnlyPrice(
  item: AddonCostItem,
  tier: HiraTierKey
): { npayCd: string; price: HiraTierPrice } | null {
  if (!item.referenceOnlyNpayCd) return null;
  const record = HIRA_CODE_MAP.get(item.referenceOnlyNpayCd);
  if (!record) return null;
  const price = record.tiers[tier];
  if (!price || price.median === null) return null;
  return { npayCd: item.referenceOnlyNpayCd, price };
}

export interface AddonCostSummary {
  tier: HiraTierKey;
  tierLabel: string;
  tierInstitutionCount: number;
  selectedMatchedItems: Array<{ item: AddonCostItem; price: HiraTierPrice }>;
  selectedExcludedItems: AddonCostItem[];
  /** 공개 매칭 항목이 1개 이상 선택된 경우에만 합산 숫자, 아니면 null (0원 오해 방지) */
  totalMedian: number | null;
  totalMin: number | null;
  totalMax: number | null;
  phoneAddonLabels: string[];
}

export function calculateAddonCostSummary(
  selectedIds: Iterable<string>,
  tier: HiraTierKey = DEFAULT_HIRA_TIER
): AddonCostSummary {
  const idSet = new Set(selectedIds);
  const tierMeta =
    HIRA_SNAPSHOT.tiers.find((t) => t.key === tier) ?? HIRA_SNAPSHOT.tiers[2];

  const selectedMatchedItems: Array<{ item: AddonCostItem; price: HiraTierPrice }> = [];
  const selectedExcludedItems: AddonCostItem[] = [];
  const phoneAddonLabels: string[] = [];

  for (const item of ADDON_COST_CATALOG) {
    if (!idSet.has(item.id)) continue;
    phoneAddonLabels.push(item.phoneLabel);
    const price = getHiraPriceForItem(item, tier);
    if (price && price.median !== null) {
      selectedMatchedItems.push({ item, price });
    } else {
      selectedExcludedItems.push(item);
    }
  }

  if (selectedMatchedItems.length === 0) {
    return {
      tier: tierMeta.key,
      tierLabel: tierMeta.label,
      tierInstitutionCount: tierMeta.institutionCount,
      selectedMatchedItems,
      selectedExcludedItems,
      totalMedian: null,
      totalMin: null,
      totalMax: null,
      phoneAddonLabels,
    };
  }

  let totalMedian = 0;
  let totalMin = 0;
  let totalMax = 0;
  let hasAllMin = true;
  let hasAllMax = true;

  for (const { price } of selectedMatchedItems) {
    totalMedian += price.median ?? 0;
    if (price.min === null) {
      hasAllMin = false;
    } else {
      totalMin += price.min;
    }
    if (price.max === null) {
      hasAllMax = false;
    } else {
      totalMax += price.max;
    }
  }

  return {
    tier: tierMeta.key,
    tierLabel: tierMeta.label,
    tierInstitutionCount: tierMeta.institutionCount,
    selectedMatchedItems,
    selectedExcludedItems,
    totalMedian,
    totalMin: hasAllMin ? totalMin : null,
    totalMax: hasAllMax ? totalMax : null,
    phoneAddonLabels,
  };
}

export function formatKrw(amount: number): string {
  return `${amount.toLocaleString('ko-KR')}원`;
}

export function formatKrwCompact(amount: number): string {
  if (amount >= 10000 && amount % 10000 === 0) {
    return `${(amount / 10000).toLocaleString('ko-KR')}만 원`;
  }
  return formatKrw(amount);
}
