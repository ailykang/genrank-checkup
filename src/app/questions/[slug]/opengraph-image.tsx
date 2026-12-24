import { findQuestionBySlug } from '@/lib/answers-data';
import { renderOgCard } from '@/lib/og-card';

export const alt = 'GenRank 질문별 AI 답 분석';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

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
