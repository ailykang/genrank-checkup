/**
 * 건강보험심사평가원(HIRA) 비급여진료비정보조회서비스 Open API 연동 준비 모듈 (서버 전용).
 *
 * - 공공데이터포털: https://www.data.go.kr/data/15001700/openapi.do
 * - 엔드포인트: https://apis.data.go.kr/B551182/nonPaymentDamtInfoService
 * - 인증키: process.env.HIRA_API_KEY (또는 DATA_GO_KR_SERVICE_KEY) — 서버 환경변수 전용,
 *   소스·클라이언트 번들·응답 JSON에 절대 포함하지 않는다.
 *
 * 원칙:
 * - 인증키 미발급·미승인 상태에서는 외부 API를 호출하지 않고 status='pending_key'를 반환한다.
 * - 최신 공식 API 수치가 검증되기 전에는 미검증 비용 숫자를 화면에 노출하지 않는다.
 */

export const HIRA_OPENAPI_BASE_URL =
  'https://apis.data.go.kr/B551182/nonPaymentDamtInfoService';

export const HIRA_OPENAPI_ENDPOINTS = {
  codeList: `${HIRA_OPENAPI_BASE_URL}/getNonPaymentItemCodeList`,
  classSummary: `${HIRA_OPENAPI_BASE_URL}/getNonPaymentItemClCdList`,
  regionSummary: `${HIRA_OPENAPI_BASE_URL}/getNonPaymentItemSidoCdList`,
} as const;

export type HiraApiStatus = 'pending_key' | 'verified_live' | 'fallback_unverified';

export interface HiraVerifiedTierCost {
  min: number | null;
  max: number | null;
  avg: number | null;
  median: number | null;
}

export interface HiraLiveReadiness {
  status: HiraApiStatus;
  /** 최신 공식 API 검증이 완료된 경우에만 true. false이면 UI에서 비용 숫자를 숨긴다. */
  allowPriceDisplay: boolean;
  statusLabel: string;
  endpointBase: string;
  portalUrl: string;
  checkedAt: string | null;
  verifiedYear: string | null;
  /** npayCd -> { clinic|hospital|general_hospital|tertiary -> HiraVerifiedTierCost } */
  verifiedPrices: Record<string, Record<string, HiraVerifiedTierCost>>;
}

export function getConfiguredHiraApiKey(
  env: Record<string, string | undefined> = process.env
): string | null {
  const raw = env.HIRA_API_KEY ?? env.DATA_GO_KR_SERVICE_KEY ?? '';
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * HIRA Open API 요청 URL을 조립한다.
 * 서비스 키는 반환 URL에 포함되므로 로그·응답·클라이언트에 노출하지 않고 서버 내부 fetch에만 사용한다.
 */
export function buildHiraClassSummaryUrl(
  npayCd: string,
  serviceKey: string,
  numOfRows = 20
): string {
  const params = new URLSearchParams({
    npayCd,
    pageNo: '1',
    numOfRows: String(numOfRows),
    _type: 'json',
  });
  // 공공데이터포털 serviceKey는 이미 URL 인코딩된 키와 원문 키가 혼재할 수 있어 안전 처리
  const encodedKey = serviceKey.includes('%')
    ? serviceKey
    : encodeURIComponent(serviceKey);
  return `${HIRA_OPENAPI_ENDPOINTS.classSummary}?serviceKey=${encodedKey}&${params.toString()}`;
}

export interface HiraRawClassItem {
  clCdNm?: string;
  minPrc?: string | number;
  maxPrc?: string | number;
  avgPrc?: string | number;
  midPrc?: string | number;
}

const TIER_LABEL_TO_KEY: Record<string, string> = {
  의원: 'clinic',
  병원: 'hospital',
  종합병원: 'general_hospital',
  상급종합: 'tertiary',
  상급종합병원: 'tertiary',
};

function toPositiveInt(v: string | number | undefined): number | null {
  if (v === undefined || v === null || v === '') return null;
  const n = Number(String(v).replace(/,/g, '').trim());
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n);
}

/**
 * HIRA getNonPaymentItemClCdList JSON 응답에서 종별(의원·병원·종합병원·상급종합) 수치를 정규화한다.
 */
export function parseHiraClassSummaryResponse(
  payload: unknown
): Record<string, HiraVerifiedTierCost> {
  const result: Record<string, HiraVerifiedTierCost> = {};
  const body = (payload as { response?: { body?: { items?: { item?: unknown } } } })
    ?.response?.body;
  const rawItems = body?.items?.item;
  const list: HiraRawClassItem[] = Array.isArray(rawItems)
    ? rawItems
    : rawItems && typeof rawItems === 'object'
      ? [rawItems as HiraRawClassItem]
      : [];

  for (const row of list) {
    const label = String(row.clCdNm ?? '').trim();
    const tierKey = TIER_LABEL_TO_KEY[label];
    if (!tierKey) continue;
    result[tierKey] = {
      min: toPositiveInt(row.minPrc),
      max: toPositiveInt(row.maxPrc),
      avg: toPositiveInt(row.avgPrc),
      median: toPositiveInt(row.midPrc),
    };
  }
  return result;
}

/**
 * 현재 런타임의 HIRA 최신 API 연동 준비 상태를 반환한다.
 * 키가 없으면 외부 호출 없이 pending_key(숫자 비노출) 상태를 즉시 반환한다.
 */
export function getHiraApiReadiness(
  env: Record<string, string | undefined> = process.env
): HiraLiveReadiness {
  const key = getConfiguredHiraApiKey(env);
  if (!key) {
    return {
      status: 'pending_key',
      allowPriceDisplay: false,
      statusLabel: '최신 심평원 API 키 연동 대기 중',
      endpointBase: HIRA_OPENAPI_BASE_URL,
      portalUrl: 'https://www.data.go.kr/data/15001700/openapi.do',
      checkedAt: null,
      verifiedYear: null,
      verifiedPrices: {},
    };
  }

  // 키가 있더라도 동기화 검증을 거친 최신 JSON이 별도 확인되기 전에는 안전하게 미검증 수치 비노출 유지
  return {
    status: 'fallback_unverified',
    allowPriceDisplay: false,
    statusLabel: '심평원 API 키 감지됨 · 최신 동기화 검증 대기',
    endpointBase: HIRA_OPENAPI_BASE_URL,
    portalUrl: 'https://www.data.go.kr/data/15001700/openapi.do',
    checkedAt: null,
    verifiedYear: null,
    verifiedPrices: {},
  };
}
