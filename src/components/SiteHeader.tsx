import Link from 'next/link';
import { SITE_NAME } from '@/lib/site-config';

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link href="/" className="site-brand">
          {SITE_NAME}
        </Link>
        <nav className="site-nav" aria-label="주 메뉴">
          <Link href="/">2027 대상 확인</Link>
          <Link href="/questions">AI 답 11</Link>
          <Link href="/ages">연령·성별 14</Link>
          <Link href="/regions">시도별 17</Link>
          <Link href="/sources">출처</Link>
          <Link href="/methodology">조사 방법</Link>
        </nav>
      </div>
    </header>
  );
}
