import fs from 'node:fs';
import path from 'node:path';
import {extractAftercareMention,type AftercareField} from './aftercare';

export type RawAnswerTuple = [string, string, string];

export interface PaidItemDefinition {
  key: string;
  label: string;
  whyPaid: string;
  pattern: RegExp;
}

export const PAID_ITEM_DEFINITIONS: readonly PaidItemDefinition[] = [
  {
    key: 'sleep-endoscopy',
    label: '수면내시경 (진정 비용)',
    whyPaid: '국가 위암검진은 내시경 검사비 기준이며 수면(진정) 약제·관리료는 병원별 자비입니다.',
    pattern: /수면\s*(위|대장|위·대장)?\s*내시경|의식하\s*진정|진정\s*(내시경|비용|관리료)|수면비/,
  },
  {
    key: 'colonoscopy-screening',
    label: '대장내시경 (바로 선택 시)',
    whyPaid: '국가 대장암검진은 분변잠혈검사가 먼저이며, 양성일 때만 대장내시경이 0원입니다.',
    pattern: /대장\s*내시경|위·?대장\s*내시경/,
  },
  {
    key: 'ultrasound',
    label: '갑상선·유방·복부·부인과·경동맥 초음파',
    whyPaid: '간암 고위험군 간초음파(10%)를 제외한 일반·여성·갑상선·경동맥 초음파는 국가검진 표에 없습니다.',
    pattern: /(갑상선|유방|복부|골반|부인과|자궁|난소|경동맥|심장)?\s*초음파/,
  },
  {
    key: 'brain-mri-mra',
    label: '뇌 MRI · 뇌 MRA',
    whyPaid: '국가검진 표에 없는 비급여 정밀 영상검사로 병원별 수십만 원 이상 자비가 듭니다.',
    pattern: /뇌\s*MRI|뇌\s*MRA|뇌혈관\s*MRA|자기공명영상|\bMRI\b|\bMRA\b/i,
  },
  {
    key: 'heart-ct-echo',
    label: '관상동맥 CT · 심장 초음파 · 운동부하검사',
    whyPaid: '국가검진 표에 없는 심혈관 선택 정밀검사입니다.',
    pattern: /심장\s*초음파|관상동맥\s*(석회화\s*)?CT|심장\s*(혈관|칼슘|석회화)?\s*(수치\s*)?CT|운동부하/i,
  },
  {
    key: 'pet-ct',
    label: 'PET-CT (전신 암 영상)',
    whyPaid: '국가암검진 항목이 아니며 고가의 선택 비급여 검사입니다.',
    pattern: /PET[\s-]*CT/i,
  },
  {
    key: 'tumor-marker-gene',
    label: '종양표지자 · 암유전자 검사',
    whyPaid: '간암 고위험군 혈청알파태아단백 외 종양표지자·유전자 검사는 국가검진에 포함되지 않습니다.',
    pattern: /종양\s*표지자|암\s*표지자|난소암\s*표지자|암\s*유전자|유전자\s*검사/,
  },
  {
    key: 'low-dose-chest-ct',
    label: '저선량 흉부 CT (비고위험군)',
    whyPaid: '54~74세 폐암 고위험군(홀수년 출생)만 국가 폐암검진 10% 대상이며, 그 외는 자비입니다.',
    pattern: /저선량\s*(흉부|폐)?\s*(MD)?CT|폐\s*(MD)?CT|흉부\s*CT/i,
  },
  {
    key: 'hormone-amh',
    label: '여성호르몬 · AMH(난소나이) 검사',
    whyPaid: '국가검진 표에 없는 선택 혈액검사입니다.',
    pattern: /(여성|갱년기)\s*호르몬|\bAMH\b|난소\s*나이/,
  },
] as const;

export const NATIONAL_CHECKUP_REGEX =
  /(국가|공단)[^.\n]{0,8}(검진|암)|(건강보험|국민건강)[^.\n]{0,12}검진|일반\s?(건강\s?)?검진/;

export const BIRTH_YEAR_PARITY_REGEX =
  /(짝수|홀수)\s*(년|년도|연도|출생)|출생\s*연도.{0,15}(짝수|홀수|짝·?홀)|(짝·?홀수?|홀·?짝수?)\s*(년|년도|연도|출생|제|기준)/;

export const CANCER_COPAY_10_REGEX =
  /(본인\s*부담|자부담).{0,25}10\s*%|10\s*%.{0,25}(본인\s*부담|자부담|암\s*검진)|암\s*검진.{0,30}10\s*%|10\s*%만?\s*본인/;

export function hasNationalCheckupMention(text: string): boolean {
  return NATIONAL_CHECKUP_REGEX.test(text);
}

export function hasBirthYearParityMention(text: string): boolean {
  return BIRTH_YEAR_PARITY_REGEX.test(text);
}

export function hasCancerCopayTenPercentMention(text: string): boolean {
  return CANCER_COPAY_10_REGEX.test(text);
}

export function extractPaidItemsMentioned(text: string): string[] {
  const keys: string[] = [];
  for (const item of PAID_ITEM_DEFINITIONS) {
    if (item.pattern.test(text)) {
      keys.push(item.key);
    }
  }
  return keys;
}

export function makeCleanExcerpt(text: string, maxLength = 210): string {
  const cleaned = text
    .replace(/\[강조 표시 시작\]/g, '')
    .replace(/\[강조 표시 끝\]/g, '')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '$1')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/\\([()[\]\-*~_#])/g, '$1')
    .replace(/[*#_>`|]/g, ' ')
    .replace(/\[[0-9,\s.]+\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (cleaned.length <= maxLength) {
    return cleaned;
  }
  return `${cleaned.slice(0, maxLength).trimEnd()}…`;
}

export interface AnalyzedAnswer {
  index: number;
  slug: string;
  week: string;
  excerpt: string;
  hasNationalCheckup: boolean;
  hasBirthYearParity: boolean;
  hasCancerCopay10: boolean;
  paidItemKeys: string[];
  aftercareMentions: AftercareField[];
}

export interface PaidItemCount {
  key: string;
  label: string;
  whyPaid: string;
  count: number;
}

export interface QuestionSummary {
  slug: string;
  title: string;
  genrankUrl: string;
  totalAnswers: number;
  weeks: string[];
  withNationalCheckup: number;
  withoutNationalCheckup: number;
  withBirthYearParity: number;
  withCancerCopay10: number;
  searchTerms: string[];
  paidItems: PaidItemCount[];
  aftercareCounts: Record<AftercareField,number>;
  excerpts: Array<{
    week: string;
    excerpt: string;
    hasNationalCheckup: boolean;
    hasBirthYearParity: boolean;
    hasCancerCopay10: boolean;
  }>;
}

export interface AnswersDatasetSummary {
  totalAnswers: number;
  questionCount: number;
  weeks: string[];
  weekRange: {
    min: string;
    max: string;
  };
  withNationalCheckup: number;
  withoutNationalCheckup: number;
  withBirthYearParity: number;
  withCancerCopay10: number;
  paidItemCounts: PaidItemCount[];
  questions: QuestionSummary[];
}

interface RawQuestionsFile {
  results?: Array<{
    question?: {
      id?: string;
      slug?: string;
      text?: string;
    };
  }>;
}

let cachedSummary: AnswersDatasetSummary | null = null;

export function analyzeAnswersData(
  rawAnswers: RawAnswerTuple[],
  titleBySlug: Map<string, string>,
  orderedSlugs: string[]
): AnswersDatasetSummary {
  const analyzed: AnalyzedAnswer[] = rawAnswers.map(([text, slug, week], idx) => ({
    index: idx,
    slug,
    week,
    excerpt: makeCleanExcerpt(text, 200),
    hasNationalCheckup: hasNationalCheckupMention(text),
    hasBirthYearParity: hasBirthYearParityMention(text),
    hasCancerCopay10: hasCancerCopayTenPercentMention(text),
    paidItemKeys: extractPaidItemsMentioned(text),
    aftercareMentions: extractAftercareMention(text),
  }));

  const weekSet = new Set<string>();
  const globalPaidCounts = new Map<string, number>();
  const bySlug = new Map<string, AnalyzedAnswer[]>();

  let withNationalCheckup = 0;
  let withBirthYearParity = 0;
  let withCancerCopay10 = 0;

  for (const ans of analyzed) {
    weekSet.add(ans.week);
    if (ans.hasNationalCheckup) withNationalCheckup += 1;
    if (ans.hasBirthYearParity) withBirthYearParity += 1;
    if (ans.hasCancerCopay10) withCancerCopay10 += 1;

    for (const key of ans.paidItemKeys) {
      globalPaidCounts.set(key, (globalPaidCounts.get(key) ?? 0) + 1);
    }

    const list = bySlug.get(ans.slug) ?? [];
    list.push(ans);
    bySlug.set(ans.slug, list);
  }

  const allSlugs: string[] = [];
  const seenSlugs = new Set<string>();
  for (const slug of orderedSlugs) {
    if (!seenSlugs.has(slug) && bySlug.has(slug)) {
      seenSlugs.add(slug);
      allSlugs.push(slug);
    }
  }
  for (const slug of bySlug.keys()) {
    if (!seenSlugs.has(slug)) {
      seenSlugs.add(slug);
      allSlugs.push(slug);
    }
  }

  const questions: QuestionSummary[] = allSlugs.map((slug) => {
    const items = bySlug.get(slug) ?? [];
    const qWeeks = Array.from(new Set(items.map((i) => i.week))).sort();
    const qWithNat = items.filter((i) => i.hasNationalCheckup).length;
    const qWithParity = items.filter((i) => i.hasBirthYearParity).length;
    const qWithCopay = items.filter((i) => i.hasCancerCopay10).length;

    const qPaidMap = new Map<string, number>();
    for (const item of items) {
      for (const k of item.paidItemKeys) {
        qPaidMap.set(k, (qPaidMap.get(k) ?? 0) + 1);
      }
    }

    const paidItems: PaidItemCount[] = PAID_ITEM_DEFINITIONS.map((def) => ({
      key: def.key,
      label: def.label,
      whyPaid: def.whyPaid,
      count: qPaidMap.get(def.key) ?? 0,
    }))
      .filter((p) => p.count > 0)
      .sort((a, b) => b.count - a.count);

    // Pick diverse short excerpts (latest week first, up to 6 excerpts)
    const sortedForExcerpts = [...items].sort((a, b) => b.week.localeCompare(a.week));
    const excerpts = sortedForExcerpts.slice(0, 6).map((item) => ({
      week: item.week,
      excerpt: item.excerpt,
      hasNationalCheckup: item.hasNationalCheckup,
      hasBirthYearParity: item.hasBirthYearParity,
      hasCancerCopay10: item.hasCancerCopay10,
    }));

    return {
      slug,
      title: titleBySlug.get(slug) ?? slug,
      genrankUrl: `https://www.genrank.com/ko-kr/q/${slug}`,
      totalAnswers: items.length,
      weeks: qWeeks,
      withNationalCheckup: qWithNat,
      withoutNationalCheckup: items.length - qWithNat,
      withBirthYearParity: qWithParity,
      withCancerCopay10: qWithCopay,
      searchTerms: ['위내시경','대장내시경','수면내시경','내시경','혈액검사','일반건강검진','종합검진','초음파','MRI','CT','위암','대장암','유방암','폐암','간암','자궁경부암','골밀도','분변잠혈검사','가격','비용','보험','실손','예약','토요일'].filter(term=>items.some(i=>rawAnswers[i.index][0].toLowerCase().replace(/\s+/g,'').includes(term.toLowerCase()))),
      paidItems,
      aftercareCounts: {docs:items.filter(i=>i.aftercareMentions.includes("docs")).length,results:items.filter(i=>i.aftercareMentions.includes("results")).length,claim:items.filter(i=>i.aftercareMentions.includes("claim")).length},
      excerpts,
    };
  });

  const sortedWeeks = Array.from(weekSet).sort();
  const paidItemCounts: PaidItemCount[] = PAID_ITEM_DEFINITIONS.map((def) => ({
    key: def.key,
    label: def.label,
    whyPaid: def.whyPaid,
    count: globalPaidCounts.get(def.key) ?? 0,
  })).sort((a, b) => b.count - a.count);

  return {
    totalAnswers: analyzed.length,
    questionCount: questions.length,
    weeks: sortedWeeks,
    weekRange: {
      min: sortedWeeks[0] ?? '',
      max: sortedWeeks[sortedWeeks.length - 1] ?? '',
    },
    withNationalCheckup,
    withoutNationalCheckup: analyzed.length - withNationalCheckup,
    withBirthYearParity,
    withCancerCopay10,
    paidItemCounts,
    questions,
  };
}

export function loadAnswersDataset(dataDir?: string): AnswersDatasetSummary {
  if (!dataDir && cachedSummary) {
    return cachedSummary;
  }

  const baseDir = dataDir ?? path.join(process.cwd(), 'data');
  const answersPath = path.join(baseDir, 'answers.json');
  const questionsPath = path.join(baseDir, 'questions.raw.json');

  const rawAnswers = JSON.parse(
    fs.readFileSync(answersPath, 'utf8')
  ) as RawAnswerTuple[];
  const rawQuestions = JSON.parse(
    fs.readFileSync(questionsPath, 'utf8')
  ) as RawQuestionsFile;

  const titleBySlug = new Map<string, string>();
  const orderedSlugs: string[] = [];

  for (const entry of rawQuestions.results ?? []) {
    const slug = entry.question?.slug;
    const text = entry.question?.text;
    if (slug && text && !titleBySlug.has(slug)) {
      titleBySlug.set(slug, text);
      orderedSlugs.push(slug);
    }
  }

  const summary = analyzeAnswersData(rawAnswers, titleBySlug, orderedSlugs);
  if (!dataDir) {
    cachedSummary = summary;
  }
  return summary;
}

export function findQuestionBySlug(slug: string): QuestionSummary | undefined {
  return loadAnswersDataset().questions.find((q) => q.slug === slug);
}
