import Link from 'next/link';
import { SITE_NAME } from '@/lib/site-config';

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link href="/" className="site-brand">
          <span className="brand-mark" aria-hidden="true">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
              <path
                d="M3.5 8.5L6.5 11.5L12.5 4.5"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          {SITE_NAME}
        </Link>

        <nav className="site-nav-desktop" aria-label="주 메뉴">
          <Link href="/">2027 확인</Link>
          <Link href="/questions">AI 답 11</Link>
          <Link href="/ages">연령별</Link>
          <Link href="/regions">검진기관</Link>
          <Link href="/sources">출처·방법</Link>
        </nav>

        <details className="header-menu">
          <summary aria-label="전체 메뉴 열기">
            메뉴 <span className="chev" aria-hidden="true" />
          </summary>
          <nav className="header-menu-panel" aria-label="모바일 전체 메뉴">
            <Link href="/">2027 대상 확인</Link>
            <Link href="/questions">AI 답 11개 질문</Link>
            <Link href="/ages">연령·성별 14개 안내</Link>
            <Link href="/regions">시도별 검진기관 17개</Link>
            <Link href="/sources">공식 출처</Link>
            <Link href="/methodology">조사 방법과 한계</Link>
          </nav>
        </details>
      </div>
    </header>
  );
}
