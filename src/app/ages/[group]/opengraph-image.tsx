import { AGE_GROUPS, findAgeGroup } from '@/lib/checkup-rules';
import { renderOgCard } from '@/lib/og-card';

export const alt = '연령·성별 2027년 국가건강검진 기준';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

// 빌드 때 미리 만든다(요청 때는 서버리스 함수에 글꼴 파일이 없어 500).
export function generateStaticParams() {
  return AGE_GROUPS.map((g) => ({ group: g.slug }));
}

export default async function OpengraphImage({ params }: { params: Promise<{ group: string }> }) {
  const { group } = await params;
  const g = findAgeGroup(group);
  const years = g ? g.oddBirthYearsIn2027 : [];
  return renderOgCard({
    kicker: '검진 예약 전화 전에 · 연령·성별 기준',
    title: g ? `${g.decade}대 ${g.sexLabel} 2027년 국가건강검진` : '2027년 국가건강검진',
    sub: '홀수년 출생자 기준 0원·10%·대상 아님',
    big: years.length ? `${years[years.length - 1]}~${years[0]}년생` : '-',
    footer: '질병관리청·암검진 실시기준 기준 · 의료 조언이 아닙니다',
  });
}
