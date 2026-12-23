import { renderOgCard } from '@/lib/og-card';

export const alt = 'AI 답 231편 중 2027년 내 검진 대상을 알려준 답은 0편';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpengraphImage() {
  return renderOgCard();
}
