import { REGIONS, findRegionSummary } from '@/lib/institutions-data';
import { renderOgCard } from '@/lib/og-card';

export const alt = '시도별 국가건강검진 지정기관 현황';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

// 빌드 때 미리 만든다(요청 때는 서버리스 함수에 글꼴 파일이 없어 500).
export function generateStaticParams() {
  return REGIONS.map((r) => ({ region: r.slug }));
}

export default async function OpengraphImage({ params }: { params: Promise<{ region: string }> }) {
  const { region: slug } = await params;
  const r = findRegionSummary(slug);
  return renderOgCard({
    kicker: '검진 예약 전화 전에 · 시도별 검진기관',
    title: r ? `${r.name} 국가건강검진 지정기관` : '국가건강검진 지정기관',
    sub: r?.hasGeneralData ? `일반검진 ${r.generalCount.toLocaleString('ko-KR')}곳 포함` : '공공데이터포털 기준',
    big: r ? `${r.totalCount.toLocaleString('ko-KR')}곳` : '-',
    footer: '공공데이터포털 2025-10-31 기준 · 전화번호·주소는 데이터에 없음',
  });
}
