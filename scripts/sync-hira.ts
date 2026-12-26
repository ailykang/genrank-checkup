/**
 * 건강보험심사평가원 비급여진료비정보조회서비스(data.go.kr/15001700) 최신 스냅샷 동기화 스크립트.
 *
 * 사용법 (대표님 공공데이터포털 무료 인증키 발급 후):
 *   HIRA_API_KEY=... npm run sync:hira
 *
 * - 키가 없으면 네트워크 호출 없이 안전하게 안내 후 종료한다.
 * - 인증키는 로그·출력 파일에 절대 기록하지 않는다.
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  buildHiraClassSummaryUrl,
  getConfiguredHiraApiKey,
  parseHiraClassSummaryResponse,
  type HiraVerifiedTierCost,
} from '../src/lib/hira-api';
import { ADDON_COST_CATALOG } from '../src/lib/hira-nonpayment';

async function main() {
  const key = getConfiguredHiraApiKey(process.env);
  if (!key) {
    console.log(
      '[sync:hira] HIRA_API_KEY (또는 DATA_GO_KR_SERVICE_KEY) 환경변수가 설정되지 않아 호출을 건너뜁니다.'
    );
    console.log(
      '[sync:hira] 발급 안내: https://www.data.go.kr/data/15001700/openapi.do (무료·자동승인)'
    );
    process.exit(0);
  }

  const matchedCodes = Array.from(
    new Set(
      ADDON_COST_CATALOG.filter((i) => i.status === 'matched' && i.npayCd).map(
        (i) => i.npayCd as string
      )
    )
  );

  const verifiedPrices: Record<string, Record<string, HiraVerifiedTierCost>> = {};

  for (const npayCd of matchedCodes) {
    const url = buildHiraClassSummaryUrl(npayCd, key);
    const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
    if (!res.ok) {
      throw new Error(`HIRA API HTTP ${res.status} for code ${npayCd}`);
    }
    const payload = (await res.json()) as unknown;
    const tiers = parseHiraClassSummaryResponse(payload);
    if (Object.keys(tiers).length > 0) {
      verifiedPrices[npayCd] = tiers;
    }
  }

  const outPath = path.join(process.cwd(), 'data', 'hira-nonpayment-live.json');
  const doc = {
    source: 'https://www.data.go.kr/data/15001700/openapi.do',
    endpoint: 'https://apis.data.go.kr/B551182/nonPaymentDamtInfoService/getNonPaymentItemClCdList',
    syncedAt: new Date().toISOString(),
    codeCount: Object.keys(verifiedPrices).length,
    verifiedPrices,
  };
  fs.writeFileSync(outPath, JSON.stringify(doc, null, 2) + '\n', 'utf8');
  console.log(`[sync:hira] 완료: ${doc.codeCount}개 코드 저장 -> ${outPath}`);
}

main().catch((err) => {
  console.error('[sync:hira] 오류:', err instanceof Error ? err.message : String(err));
  process.exit(1);
});
