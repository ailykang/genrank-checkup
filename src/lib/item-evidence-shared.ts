// 브라우저 번들에서도 쓰는 순수 부분(파일 읽기·정규식 의존 없음). 답 본문을 세는 서버 부분은 item-evidence.ts.

export const EVIDENCE_ITEM_IDS = [
  'general-checkup',
  'cancer-stomach',
  'cancer-colorectal',
  'cancer-breast',
  'cancer-cervical',
  'cancer-liver',
  'cancer-lung',
] as const;
export type EvidenceItemId = (typeof EVIDENCE_ITEM_IDS)[number];

/** 항목마다 먼저 볼 GenRank 질문. 나이 조건으로 질문을 더한다(evidenceSlugs). */
const ITEM_QUESTIONS: Record<EvidenceItemId, readonly string[]> = {
  'general-checkup': ['health-checkup-best-general', 'screening-centers-corporate-employee-checkups-ko'],
  'cancer-stomach': ['health-checkup-best-endoscopy'],
  'cancer-colorectal': ['health-checkup-best-endoscopy'],
  'cancer-breast': ['health-checkup-best-women-checkup'],
  'cancer-cervical': ['health-checkup-best-women-checkup'],
  'cancer-liver': ['health-checkup-best-cancer-checkup'],
  'cancer-lung': ['health-checkup-best-cancer-checkup'],
};
const PARENTS_QUESTION = 'health-checkup-best-parents-checkup';

export function isEvidenceItemId(id: string): id is EvidenceItemId {
  return (EVIDENCE_ITEM_IDS as readonly string[]).includes(id);
}

/** 사용자 조건(2027년 연 나이)에 맞는 질문 slug. 60세 이상이면 "부모님 모시고 가기 좋은 센터" 질문을 더한다. */
export function evidenceSlugs(itemId: EvidenceItemId, age: number): string[] {
  return age >= 60 ? [...ITEM_QUESTIONS[itemId], PARENTS_QUESTION] : [...ITEM_QUESTIONS[itemId]];
}

export interface ItemStat {
  /** 이 질문의 정상 답 수(모델 수) */
  answers: number;
  /** 이 항목의 검사를 말한 답 */
  exam: number;
  /** 그 중 국가·공단·일반검진 말이 있는 답 */
  national: number;
  /** 그 중 본인부담 10%를 말한 답 */
  copay10: number;
  /** 이 항목 검사를 말한 답에 나온 병원·센터 이름 → 답 수 */
  centers: Record<string, number>;
}

export interface ItemEvidence {
  slugs: string[];
  answers: number;
  exam: number;
  national: number;
  copay10: number;
  /** 국가·공단 검진 말 없이 이 검사만 권한 답 = 누락 */
  omitted: number;
  topCenters: Array<{ name: string; count: number }>;
}

/** 고른 질문들의 통계를 합쳐 한 항목 카드에 쓸 수치로 만든다. 같은 질문이 둘이어도 답을 더한다. */
export function combineEvidence(
  itemId: EvidenceItemId,
  slugs: readonly string[],
  statsBySlug: Readonly<Record<string, Partial<Record<EvidenceItemId, ItemStat>>>>
): ItemEvidence | null {
  const used = slugs.filter((s) => statsBySlug[s]?.[itemId]);
  if (used.length === 0) return null;
  const total: ItemEvidence = { slugs: used, answers: 0, exam: 0, national: 0, copay10: 0, omitted: 0, topCenters: [] };
  const centers = new Map<string, number>();
  for (const slug of used) {
    const stat = statsBySlug[slug][itemId] as ItemStat;
    total.answers += stat.answers;
    total.exam += stat.exam;
    total.national += stat.national;
    total.copay10 += stat.copay10;
    for (const [name, count] of Object.entries(stat.centers)) centers.set(name, (centers.get(name) ?? 0) + count);
  }
  total.omitted = total.exam - total.national;
  total.topCenters = [...centers.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ko'))
    .slice(0, 3)
    .map(([name, count]) => ({ name, count }));
  return total;
}

/**
 * 접힘 요약에서 분모 오독을 막기 위해
 * '전체 조사 답 수 → 해당 검사 권고 답 수 → 0원(국가검진)/10% 언급 답 수' 3단계를 한 줄에 명시한다.
 */
export function formatEvidenceShortHook(
  evidence: Pick<ItemEvidence, 'answers' | 'exam' | 'national' | 'copay10'>,
  bucket: 'free' | 'copay10'
): string {
  if (evidence.exam === 0) {
    return `${evidence.answers}편 조사 · 언급 0편`;
  }
  const mentioned = bucket === 'copay10' ? evidence.copay10 : evidence.national;
  const label = bucket === 'copay10' ? '10%' : '0원';
  return `${evidence.answers}편 조사 · 언급 ${evidence.exam} · ${label} ${mentioned}`;
}
