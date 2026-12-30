import Link from 'next/link';
import {DISCLAIMER_TEXT} from '@/lib/checkup-rules';
import {UiIcon} from './UiIcon';
export function SiteFooter(){
 return <footer className="site-footer"><div className="container"><div className="footer-brand"><span className="footer-brand-icon"><UiIcon name="check"/></span><div><strong>검진 예약 전화 전에</strong><p>검진 예약 전, 필요한 정보를 차분히 확인하세요.</p></div></div>
 <div className="footer-nav"><nav aria-label="검진 서비스 메뉴"><h3>검진 정보</h3><Link href="/">내 검진 확인</Link><Link href="/ages">나이별 검진</Link><Link href="/regions">검진기관 찾기</Link></nav><nav aria-label="데이터 및 근거 메뉴"><h3>데이터와 근거</h3><Link href="/questions">AI 답변 분석</Link><Link href="/sources">공식 출처</Link><Link href="/methodology">조사 방법과 한계</Link></nav></div>
 <div className="footer-notices"><p><a href="https://www.genrank.com" target="_blank" rel="noopener noreferrer">AI 답변 출처: GenRank.com</a></p><p>{DISCLAIMER_TEXT}</p><p>입력한 출생연도·성별·조건은 브라우저에서만 계산합니다. ‘비교 링크 복사하기’를 누를 때만 출생연도·성별이 링크에 담깁니다.</p></div></div></footer>
}
