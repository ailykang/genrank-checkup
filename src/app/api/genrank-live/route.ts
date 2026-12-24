import { GENRANK_REVALIDATE_SECONDS, getGenrankLive } from '@/lib/genrank-api';

// 페이지와 같은 GenRank 호출을 공유한다(1시간마다 갱신). 키 값은 응답에 담지 않는다.
// shortcut: 세그먼트 설정은 상수를 import할 수 없어 3600을 직접 적는다. GENRANK_REVALIDATE_SECONDS와 같은 값이어야 한다.
export const revalidate = 3600;

export async function GET() {
  const data = await getGenrankLive();
  // source·latency_ms·checkedAt은 "마지막으로 GenRank API를 실제 호출한 시점"의 값이다(ISR 캐시 안에서 1시간 유지).
  return Response.json(
    { ...data, latency_ms: data.latencyMs },
    {
      headers: {
        'Cache-Control': `public, s-maxage=${GENRANK_REVALIDATE_SECONDS}, stale-while-revalidate=3600`,
        'X-GenRank-Source': data.source,
        'X-GenRank-Latency-Ms': String(data.latencyMs),
      },
    }
  );
}
