import { findQuestionBySlug, loadAnswersDataset } from '@/lib/answers-data';
import { renderOgCard } from '@/lib/og-card';

export const alt = 'GenRank 질문별 AI 답 분석';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

// 빌드 때 미리 만든다. 요청 때 만들면 서버리스 함수에 글꼴 파일(node_modules/pretendard)이 없어 500이 난다(운영에서 확인).
export function generateStaticParams() {
  return loadAnswersDataset().questions.map((q) => ({ slug: q.slug }));
}

export default async function OpengraphImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const q = findQuestionBySlug(slug);
  return renderOgCard({
    kicker: '검진 예약 전화 전에 · GenRank 질문 분석',
    title: q ? `“${q.title}”` : 'GenRank 질문',
    sub: q ? `AI 답 ${q.totalAnswers}편 중 국가검진을 말한 답` : 'AI 답 분석',
    big: q ? `${q.withNationalCheckup}편` : '-',
    footer: '출처 GenRank.com 원문 · 단어 검사 기준',
  });
}
