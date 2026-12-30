import type { Metadata } from 'next';
import Link from 'next/link';
import {UiIcon} from '@/components/UiIcon';
import { JsonLd } from '@/components/JsonLd';
import {
  COPAY_EXEMPTION_TEXT,
  DISCLAIMER_TEXT,
  DYSLIPIDEMIA_NOTE,
  OFFICIAL_SOURCES,
} from '@/lib/checkup-rules';
import { SITE_NAME, absoluteUrl, pageMetadata } from '@/lib/site-config';

export const metadata: Metadata = pageMetadata({
  title: '공식 출처와 2027년 적용 기준 고지',
  description: '2027년 국가건강검진·6대 암검진 판정 기준과 검진기관 목록, GenRank AI 답변 데이터의 공식 출처 및 고지 사항입니다.',
  path: '/sources',
});

export default function SourcesPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: '공식 출처와 2027년 적용 기준 고지',
    url: absoluteUrl('/sources'),
    inLanguage: 'ko-KR',
    isPartOf: {
      '@type': 'WebSite',
      name: SITE_NAME,
      url: absoluteUrl('/'),
    },
  };

  return (
    <>
      <JsonLd data={jsonLd} />

      <nav className="breadcrumb" aria-label="현재 위치">
        <Link href="/">홈</Link>
        <span aria-hidden="true">/</span>
        <span>출처</span>
      </nav>

      <header className="hero page-intro"><span className="page-intro-icon"><UiIcon name="file-description"/></span>
        <span className="eyebrow">공식 근거 및 고지</span>
        <h1>공식 출처와 2027년 적용 기준</h1>
        <p className="lead">
          이 사이트의 검진 판정 규칙과 검진기관·AI 답 데이터는 모두 아래 공식 자료와 저장된
          원본 데이터에만 근거합니다.
        </p>
      </header>

      <div className="disclaimer-box">
        <strong>필수 고지:</strong> {DISCLAIMER_TEXT}
      </div>

      <section className="panel" aria-labelledby="sources-list-heading">
        <h2 id="sources-list-heading">근거 자료 목록</h2>
        <div className="excerpt-list">
          {OFFICIAL_SOURCES.map((src) => (
            <article key={src.id} className="excerpt-card">
              <h3>{src.title}</h3>
              <p className="field-hint" style={{ marginBottom: 6 }}>
                기관: {src.org}
              </p>
              <p className="excerpt-text" style={{ marginBottom: 8 }}>
                {src.note}
              </p>
              <a href={src.url} target="_blank" rel="noopener noreferrer">
                <UiIcon name="file-description"/> 공식 자료 열기
              </a>
            </article>
          ))}
        </div>
      </section>

      <section className="panel" aria-labelledby="cancer-table-heading">
        <h2 id="cancer-table-heading">국가 6대 암검진 기준 요약 (2027년 홀수년 적용)</h2>
        <div className="data-table-wrap">
          <table className="data-table responsive-data-table">
            <thead>
              <tr>
                <th>암종</th>
                <th>대상</th>
                <th>주기</th>
                <th>본인부담</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td data-label="암종">위암</td>
                <td data-label="대상">40세 이상</td>
                <td data-label="주기">2년 (홀짝)</td>
                <td data-label="본인부담">10%</td>
              </tr>
              <tr>
                <td data-label="암종">유방암</td>
                <td data-label="대상">여성 40세 이상</td>
                <td data-label="주기">2년 (홀짝)</td>
                <td data-label="본인부담">10%</td>
              </tr>
              <tr>
                <td data-label="암종">간암</td>
                <td data-label="대상">40세 이상 고위험군</td>
                <td data-label="주기">6개월 (홀짝 무관)</td>
                <td data-label="본인부담">10%</td>
              </tr>
              <tr>
                <td data-label="암종">폐암</td>
                <td data-label="대상">54~74세 고위험군</td>
                <td data-label="주기">2년 (홀짝)</td>
                <td data-label="본인부담">10%</td>
              </tr>
              <tr>
                <td data-label="암종">대장암</td>
                <td data-label="대상">50세 이상</td>
                <td data-label="주기">매년 (홀짝 무관, 분변검사 후 양성 시 내시경)</td>
                <td data-label="본인부담">0원</td>
              </tr>
              <tr>
                <td data-label="암종">자궁경부암</td>
                <td data-label="대상">여성 20세 이상</td>
                <td data-label="주기">2년 (홀짝)</td>
                <td data-label="본인부담">0원</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="field-hint" style={{ marginTop: 10 }}>
          {COPAY_EXEMPTION_TEXT}
        </p>
        <p className="field-hint" style={{ marginTop: 6 }}>
          {DYSLIPIDEMIA_NOTE}
        </p>
      </section>

      <div className="action-row">
        <Link href="/" className="btn-primary">
          2027년 내 대상 확인하기
        </Link>
        <Link href="/methodology" className="btn-secondary">
          조사 방법과 한계 보기
        </Link>
      </div>
    </>
  );
}
