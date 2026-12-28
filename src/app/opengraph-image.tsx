import { renderOgCard } from '@/lib/og-card';

export const alt = 'GenRank AI 답 231편 분석 · 2027 문자열 후보 문맥 검토';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpengraphImage() {
  return renderOgCard();
}
