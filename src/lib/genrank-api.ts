import fs from 'node:fs';
import {extractAftercareMention,type AftercareField} from './aftercare';
import {extractReceiptItems,type ReceiptItem} from './receipt';
import path from 'node:path';
import {
  hasBirthYearParityMention,
  hasCancerCopayTenPercentMention,
  hasNationalCheckupMention,
  makeCleanExcerpt,
} from './answers-data';
import { extractCenters, buildItemStats, type EvidenceItemId, type ItemStat } from './item-evidence';

/** GenRank.com 공식 API v2 (https://www.genrank.com/api/v2/docs.md) */
export const GENRANK_API_BASE = 'https://www.genrank.com/api/v2';
/** 한 번에 질문 11개를 받는 엔드포인트. 키 한도(하루 100회)를 아끼려고 이 호출 하나만 쓴다. */
export const GENRANK_BULK_PATH = '/questions/results';
/** ISR·데이터 캐시 주기: 1시간(하루 최대 24회 호출, 키 한도 100회 안에서 라이브 호출 증빙을 자주 남긴다).
 *  페이지·라우트의 `export const revalidate`는 상수를 import할 수 없어 같은 값 3600을 직접 적는다. */
export const GENRANK_REVALIDATE_SECONDS = 3600;
export const GENRANK_TIMEOUT_MS = 8000;

export type GenrankDataStatus = 'live' | 'snapshot-no-key' | 'snapshot-error' | 'snapshot-empty';

interface RawResponse {
  model_id?: string;
  measured_at?: string;
  week_start?: string;
  response_text?: string;
  status?: string;
}

export interface BulkResultsResponse {
  meta?: { week_start?: string; generated_at?: string };
  results?: Array<{
    question?: { slug?: string; text?: string; status?: string };
    week_start?: string;
    models?: Array<{ model_id?: string; name?: string }>;
    responses?: RawResponse[];
  }>;
  missing?: string[];
}

export interface LiveAnswer {
  modelId: string;
  receiptItems: ReceiptItem[];
  receiptCenters: string[];
  aftercareMentions: AftercareField[];
  modelName: string;
  measuredAt: string;
  excerpt: string;
  hasNationalCheckup: boolean;
}

export interface LiveQuestion {
  slug: string;
  title: string;
  weekStart: string;
  genrankUrl: string;
  answers: LiveAnswer[];
  withNationalCheckup: number;
  withBirthYearParity: number;
  withCancerCopay10: number;
  /** 고시 판정 항목별로 센 이 질문의 답 통계(item-evidence.ts). 판정 카드와 같은 화면에서 대조한다. */
  itemStats: Record<EvidenceItemId, ItemStat>;
}

export interface GenrankLiveData {
  status: GenrankDataStatus;
  /** 출처: GenRank API 응답이면 live, 저장본이면 fallback */
  source: 'live' | 'fallback';
  /** 화면 배지는 live / 저장본의 원인을 구분한다 (기계 상태는 source·status, 상세 이유는 message) */
  statusLabel: string;
  /** GenRank API 호출에 걸린 시간(ms). 호출하지 않은 폴백(키 없음)은 0 */
  latencyMs: number;
  message: string;
  /** 가장 최근 측정 주(일요일, YYYY-MM-DD) */
  latestWeek: string;
  /** 다음 측정 주 시작일 = latestWeek + 7일 */
  nextWeek: string;
  /** 저장본의 최신 측정 주. latestWeek와 다르면 새 측정 주가 반영된 것이다. */
  snapshotWeek: string;
  checkedAt: string;
  endpoint: string;
  questions: LiveQuestion[];
  totals: {
    answers: number;
    withNationalCheckup: number;
    withBirthYearParity: number;
    withCancerCopay10: number;
  };
}

export function genrankQuestionUrl(slug: string): string {
  return `https://www.genrank.com/ko-kr/q/${slug}`;
}

export function buildBulkUrl(slugs: readonly string[]): string {
  const params = new URLSearchParams({ slugs: slugs.join(','), language: 'ko' });
  return `${GENRANK_API_BASE}${GENRANK_BULK_PATH}?${params.toString()}`;
}

export function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return '';
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** 응답 본문을 화면용 요약으로 바꾼다. status가 ok가 아니거나 본문이 빈 답은 버린다. */
export function summarizeBulkResults(raw: BulkResultsResponse): {
  latestWeek: string;
  questions: LiveQuestion[];
} {
  const questions: LiveQuestion[] = [];
  for (const result of raw.results ?? []) {
    const slug = result.question?.slug;
    if (!slug) continue;
    const nameById = new Map((result.models ?? []).map((m) => [m.model_id ?? '', m.name ?? '']));
    const weekStart = result.week_start ?? '';
    const okResponses = (result.responses ?? []).filter(
      (r) => (r.status ?? 'ok') === 'ok' && (r.response_text ?? '').trim() !== ''
    );
    const texts = okResponses.map((r) => r.response_text ?? '');
    questions.push({
      slug,
      title: result.question?.text ?? slug,
      weekStart,
      genrankUrl: genrankQuestionUrl(slug),
      answers: okResponses.map((r) => ({
        modelId: r.model_id ?? "",
        aftercareMentions: extractAftercareMention(r.response_text ?? ""),
        receiptCenters: extractCenters(r.response_text ?? "").slice(0,8),
        receiptItems: extractReceiptItems(r.response_text ?? ""),
        modelName: nameById.get(r.model_id ?? '') || r.model_id || '모델 미상',
        measuredAt: r.measured_at ?? '',
        excerpt: makeCleanExcerpt(r.response_text ?? '', 160),
        hasNationalCheckup: hasNationalCheckupMention(r.response_text ?? ''),
      })),
      withNationalCheckup: texts.filter(hasNationalCheckupMention).length,
      withBirthYearParity: texts.filter(hasBirthYearParityMention).length,
      withCancerCopay10: texts.filter(hasCancerCopayTenPercentMention).length,
      itemStats: buildItemStats(texts),
    });
  }
  const latestWeek = questions.map((q) => q.weekStart).sort().at(-1) ?? '';
  return { latestWeek, questions };
}

const STATUS_LABEL: Record<GenrankDataStatus, string> = {
  live: 'LIVE · GenRank API',
  'snapshot-no-key': '저장본 · 실시간 미연결',
  'snapshot-error': '저장본 · 실시간 오류',
  'snapshot-empty': '저장본 · 실시간 응답 없음',
};

function toLiveData(
  status: GenrankDataStatus,
  message: string,
  raw: BulkResultsResponse,
  snapshotWeek: string,
  slugs: readonly string[],
  latencyMs: number
): GenrankLiveData {
  const { latestWeek, questions } = summarizeBulkResults(raw);
  const answers = questions.flatMap((q) => q.answers);
  return {
    status,
    source: status === 'live' ? 'live' : 'fallback',
    statusLabel: STATUS_LABEL[status],
    latencyMs,
    message,
    latestWeek,
    nextWeek: latestWeek ? addDays(latestWeek, 7) : '',
    snapshotWeek,
    checkedAt: new Date().toISOString(),
    endpoint: `GET ${GENRANK_API_BASE}${GENRANK_BULK_PATH}?slugs=…(${slugs.length}개)&language=ko`,
    questions,
    totals: {
      answers: answers.length,
      withNationalCheckup: questions.reduce((n, q) => n + q.withNationalCheckup, 0),
      withBirthYearParity: questions.reduce((n, q) => n + q.withBirthYearParity, 0),
      withCancerCopay10: questions.reduce((n, q) => n + q.withCancerCopay10, 0),
    },
  };
}

export interface FetchGenrankOptions {
  slugs: readonly string[];
  snapshot: BulkResultsResponse;
  apiKey?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

/**
 * GenRank API를 실제로 호출한다. 키가 없거나, 느리거나(시간 초과), 오류 상태이거나,
 * 결과가 비면 저장본으로 폴백하고 그 이유를 status·message로 돌려준다. 예외를 던지지 않는다.
 */
export async function fetchGenrankLive(options: FetchGenrankOptions): Promise<GenrankLiveData> {
  const { slugs, snapshot, apiKey, fetchImpl = fetch, timeoutMs = GENRANK_TIMEOUT_MS } = options;
  const snapshotWeek = summarizeBulkResults(snapshot).latestWeek;
  const started = Date.now();
  const elapsed = () => Date.now() - started;
  const fallback = (status: GenrankDataStatus, message: string, latencyMs = elapsed()) =>
    toLiveData(status, message, snapshot, snapshotWeek, slugs, latencyMs);

  const key = apiKey?.trim();
  if (!key) {
    return fallback(
      'snapshot-no-key',
      `GenRank API 키(GENRANK_API_KEY)가 설정되지 않아 저장본(측정 주 ${snapshotWeek})을 보여 줍니다.`,
      0 // 호출하지 않았으므로 지연 시간 없음
    );
  }

  try {
    const response = await fetchImpl(buildBulkUrl(slugs), {
      headers: { Authorization: `Bearer ${key}`, Accept: 'application/json' },
      signal: AbortSignal.timeout(timeoutMs),
      next: { revalidate: GENRANK_REVALIDATE_SECONDS, tags: ['genrank'] },
    } as RequestInit);
    if (!response.ok) {
      const reason =
        response.status === 429
          ? '호출 한도를 넘었습니다'
          : response.status === 401 || response.status === 403
            ? 'API 키가 거부되었습니다'
            : `응답 오류(HTTP ${response.status})`;
      return fallback('snapshot-error', `GenRank API ${reason}. 저장본(측정 주 ${snapshotWeek})을 보여 줍니다.`);
    }
    const body = (await response.json()) as BulkResultsResponse;
    const live = toLiveData('live', '', body, snapshotWeek, slugs, elapsed());
    if (live.totals.answers === 0) {
      return fallback('snapshot-empty', `GenRank API가 빈 결과를 보냈습니다. 저장본(측정 주 ${snapshotWeek})을 보여 줍니다.`);
    }
    live.message =
      live.latestWeek > snapshotWeek
        ? `GenRank API에서 새 측정 주 ${live.latestWeek}를 받았습니다(저장본 ${snapshotWeek}보다 최신).`
        : `GenRank API에서 받은 최신 측정 주 ${live.latestWeek}는 저장본과 같습니다.`;
    return live;
  } catch (error) {
    const timedOut = error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError');
    return fallback(
      'snapshot-error',
      `GenRank API ${timedOut ? `응답이 ${timeoutMs / 1000}초 안에 오지 않았습니다` : '연결에 실패했습니다'}. 저장본(측정 주 ${snapshotWeek})을 보여 줍니다.`
    );
  }
}

let snapshotCache: BulkResultsResponse | null = null;

/** 저장본: 마지막으로 받은 API 응답 그대로(data/questions.raw.json). 주간 동기화가 덮어쓴다. */
export function loadSnapshot(): BulkResultsResponse {
  snapshotCache ??= JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'data', 'questions.raw.json'), 'utf8')
  ) as BulkResultsResponse;
  return snapshotCache;
}

export function snapshotSlugs(snapshot: BulkResultsResponse): string[] {
  return (snapshot.results ?? []).map((r) => r.question?.slug).filter((s): s is string => Boolean(s));
}

/** 서버 렌더링·API Route에서 쓰는 진입점. 같은 URL이라 Next 데이터 캐시가 하루 한 번만 실제 호출한다. */
export function getGenrankLive(): Promise<GenrankLiveData> {
  const snapshot = loadSnapshot();
  return fetchGenrankLive({
    slugs: snapshotSlugs(snapshot),
    snapshot,
    apiKey: process.env.GENRANK_API_KEY,
  });
}
