import type { Metadata } from 'next';
import 'pretendard/dist/web/variable/pretendardvariable.css';
import './globals.css';
import './site-system.css';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { SITE_NAME, SITE_URL } from '@/lib/site-config';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} | 2027년 국가건강검진 대상·비용 즉시 확인`,
    template: `%s | ${SITE_NAME}`,
  },
  description:
    'GenRank AI 답 231편 분석 · 2027 문자열 후보 문맥 검토. 출생연도와 성별을 고르면 2027년 0원·10%·대상 아님을 바로 가르고 병원 예약 전화 질문과 일정(.ics)을 만듭니다.',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'ko_KR',
    siteName: SITE_NAME,
    title: `${SITE_NAME} | 2027년 국가건강검진 대상·비용 즉시 확인`,
    description:
      '출생연도·성별·고위험군 조건으로 2027년 국가건강검진 0원·10%·제외 항목을 한눈에 확인하세요.',
  },
  twitter: {
    card: 'summary_large_image',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body>
        <a href="#main-content" className="skip-link">
          본문으로 바로가기
        </a>
        <SiteHeader />
        <main id="main-content" className="site-main">
          <div className="container">{children}</div>
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
