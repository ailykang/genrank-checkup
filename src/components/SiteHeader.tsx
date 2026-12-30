import Link from 'next/link';
import {UiIcon} from './UiIcon';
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
          <Link href="/">내 검진 확인</Link>
          <Link href="/#checkup-reminder">검진일 등록</Link><Link href="/questions">AI 답변 분석</Link>
          <Link href="/ages">나이별 검진</Link>
          <Link href="/regions">검진기관</Link>
          <Link href="/sources">출처·방법</Link>
        </nav>

        <details className="header-menu">
          <summary aria-label="전체 메뉴 열기">
            메뉴 <span className="chev" aria-hidden="true" />
          </summary>
          <nav className="header-menu-panel" aria-label="모바일 전체 메뉴">
            <Link href="/"><UiIcon name="phone"/>내 검진 확인</Link>
            <Link href="/#checkup-reminder"><UiIcon name="calendar"/>검진일 등록</Link><Link href="/questions"><UiIcon name="chart-bar"/>AI 답변 분석</Link>
            <Link href="/ages"><UiIcon name="users"/>나이별 검진</Link>
            <Link href="/regions"><UiIcon name="hospital"/>검진기관 찾기</Link>
            <Link href="/sources"><UiIcon name="file-description"/>공식 출처</Link>
            <Link href="/methodology"><UiIcon name="book"/>조사 방법과 한계</Link>
          </nav>
        </details>
      </div>
    </header>
  );
}
