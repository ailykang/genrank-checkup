import Link from 'next/link';
import { DISCLAIMER_TEXT } from '@/lib/checkup-rules';

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-links">
          <Link href="/">홈 (2027 대상 확인)</Link>
          <Link href="/questions">AI 답 11개 질문</Link>
          <Link href="/ages">연령·성별 14개 안내</Link>
          <Link href="/regions">시도별 검진기관 17개</Link>
          <Link href="/sources">공식 출처</Link>
          <Link href="/methodology">조사 방법과 한계</Link>
          <a href="https://www.genrank.com" target="_blank" rel="noopener noreferrer">
            AI 답 출처: GenRank.com
          </a>
        </div>
        <p style={{ margin: '0 0 6px' }}>{DISCLAIMER_TEXT}</p>
        <p style={{ margin: 0 }}>
          입력한 출생연도·성별·조건은 브라우저 안에서만 계산되며 서버로 전송하지 않습니다. 주소(URL)에는
          &lsquo;비교 링크 복사하기&rsquo;를 눌렀을 때만 출생연도·성별이 담깁니다.
        </p>
      </div>
    </footer>
  );
}
