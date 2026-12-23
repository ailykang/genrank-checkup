import { GENRANK_REVALIDATE_SECONDS, getGenrankLive } from '@/lib/genrank-api';

// 페이지와 같은 GenRank 호출을 공유한다(하루 한 번 갱신). 키 값은 응답에 담지 않는다.
export const revalidate = 86400;

export async function GET() {
  const data = await getGenrankLive();
  return Response.json(data, {
    headers: {
      'Cache-Control': `public, s-maxage=${GENRANK_REVALIDATE_SECONDS}, stale-while-revalidate=3600`,
    },
  });
}
