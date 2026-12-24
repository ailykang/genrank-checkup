import { hasCancerCopayTenPercentMention, hasNationalCheckupMention } from './answers-data';
import { EVIDENCE_ITEM_IDS, type EvidenceItemId, type ItemStat } from './item-evidence-shared';

export * from './item-evidence-shared';

/**
 * 고시 판정 항목(checkup-rules.ts 의 id)마다 "AI 답이 이 검사를 얼마나 말했나"를 센다(서버 전용: 정규식·답 본문).
 * 입력은 GenRank API(또는 저장본)의 질문별 모델 답 본문이고, 결과는 숫자와 센터 이름뿐이라 화면으로 그대로 보낸다.
 * 단어 검사이므로 문맥을 해석하지 않는다(/methodology 의 한계와 같다).
 */
const EXAM_PATTERN: Record<EvidenceItemId, RegExp> = {
  'general-checkup': /일반\s*(건강\s*)?검진|공통\s*검사|기본\s*검진|혈압|혈당/,
  'cancer-stomach': /위암|위\s*내시경|위내시경|위\s*조영/,
  'cancer-colorectal': /대장암|대장\s*내시경|대장내시경|분변\s*잠혈/,
  'cancer-breast': /유방암|유방\s*(촬영|X-?선|초음파|검진)|맘모그래피/i,
  'cancer-cervical': /자궁경부|자궁\s*경부|팹\s*스미어|세포\s*검사|\bPap\b/i,
  'cancer-liver': /간암|간\s*초음파|알파태아|\bAFP\b/i,
  'cancer-lung': /폐암|저선량|폐\s*CT|흉부\s*CT/i,
};

const GENERIC_CENTER = new Set([
  '병원', '종합병원', '대학병원', '상급종합병원', '전문병원', '대형병원', '지역병원', '건강검진센터', '종합검진센터',
  '검진센터', '건강증진센터', '의료원', '메디컬센터', '검진기관', '지정병원', '건강검진병원',
]);
const CENTER_PATTERN = /[가-힣A-Za-z0-9]{2,12}(?:병원|의료원|검진센터|건강증진센터|메디컬센터)/g;
const BAD_CENTER_PART = /(있는|하는|받는|좋은|많은|추천|위한|가까운|근처|지점|전국|주요|일반|지정)/;

/** 답 본문에서 구체적인 병원·센터 이름만 뽑는다(일반 명사는 제외). 한 답에서 같은 이름은 한 번만 센다. */
export function extractCenters(text: string): string[] {
  const found = new Set<string>();
  for (const m of text.match(CENTER_PATTERN) ?? []) {
    if (GENERIC_CENTER.has(m) || BAD_CENTER_PART.test(m)) continue;
    found.add(m);
  }
  return [...found];
}

/** 질문 하나의 답 본문들로 항목별 통계를 만든다. */
export function buildItemStats(texts: readonly string[]): Record<EvidenceItemId, ItemStat> {
  const out = {} as Record<EvidenceItemId, ItemStat>;
  for (const id of EVIDENCE_ITEM_IDS) {
    const stat: ItemStat = { answers: texts.length, exam: 0, national: 0, copay10: 0, centers: {} };
    for (const text of texts) {
      if (!EXAM_PATTERN[id].test(text)) continue;
      stat.exam += 1;
      if (hasNationalCheckupMention(text)) stat.national += 1;
      if (hasCancerCopayTenPercentMention(text)) stat.copay10 += 1;
      for (const center of extractCenters(text)) stat.centers[center] = (stat.centers[center] ?? 0) + 1;
    }
    out[id] = stat;
  }
  return out;
}
