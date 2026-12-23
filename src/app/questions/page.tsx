import type { Metadata } from 'next';
import Link from 'next/link';
import { JsonLd } from '@/components/JsonLd';
import { loadAnswersDataset } from '@/lib/answers-data';
import { CONFIRMED_METRICS } from '@/lib/checkup-rules';
import { SITE_NAME, absoluteUrl, pageMetadata } from '@/lib/site-config';

export const metadata: Metadata = pageMetadata({
  title: '건강검진 AI 답 11개 질문 요약 (GenRank 231편)',
  description: 'GenRank에서 수집한 건강검진 질문 11개, 고유 AI 답 231편(2026-09-27~2026-12-20)의 국가검진·홀짝·본인부담 언급 현황과 유료 항목을 단어 검사로 정리했습니다.',
  path: '/questions',
});

export default function QuestionsIndexPage() {
  const dataset = loadAnswersDataset();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: `건강검진 AI 답 ${dataset.questionCount}개 질문 요약`,
    url: absoluteUrl('/questions'),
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
        <span>AI 답 11개 질문</span>
      </nav>

      <header className="hero">
        <span className="eyebrow">
          GenRank 데이터 · 측정 주 {CONFIRMED_METRICS.weekRangeLabel}
        </span>
        <h1>건강검진 질문 {dataset.questionCount}개별 AI 답 분석</h1>
        <p className="lead">
          {CONFIRMED_METRICS.headlineQuote}. 질문별로 국가검진·출생연도 홀짝·암검진 본인부담 10%
          언급 여부와 유료 추천 항목을 단어 검사로 정리했습니다.
        </p>
      </header>

      <section className="panel">
        <div className="metric-grid">
          <div className="metric-box">
            <div className="metric-value">{CONFIRMED_METRICS.uniqueAnswerCount}편</div>
            <div className="metric-label">고유 AI 답 (질문 {CONFIRMED_METRICS.questionCount}개)</div>
          </div>
          <div className="metric-box">
            <div className="metric-value">
              {CONFIRMED_METRICS.withoutNationalCheckupCount}편
            </div>
            <div className="metric-label">국가·공단·일반검진 말 없음 (단어 검사)</div>
          </div>
          <div className="metric-box">
            <div className="metric-value">
              {CONFIRMED_METRICS.birthYearParityMentionCount}편
            </div>
            <div className="metric-label">출생연도 짝·홀수 언급</div>
          </div>
          <div className="metric-box">
            <div className="metric-value">
              {CONFIRMED_METRICS.cancerCopayTenPercentCount}편
            </div>
            <div className="metric-label">암검진 본인부담 10% 언급</div>
          </div>
        </div>
      </section>

      <section className="panel" aria-label="질문 목록">
        <h2>질문별 요약 ({dataset.questions.length}개)</h2>
        <div className="link-grid">
          {dataset.questions.map((q) => (
            <div key={q.slug}>
            <Link href={`/questions/${q.slug}`} className="nav-card">
              <span className="nav-card-title">{q.title}</span>
              <span className="nav-card-meta">
                답 {q.totalAnswers}편 · 국가검진 언급 {q.withNationalCheckup}편 / 미언급{' '}
                {q.withoutNationalCheckup}편 · 홀짝 {q.withBirthYearParity}편 · 10%{' '}
                {q.withCancerCopay10}편 (단어 검사)
              </span>
              <span className="nav-card-meta">측정 주: {q.weeks.join(', ')}</span>
            </Link>
            <a href={q.genrankUrl} target="_blank" rel="noopener noreferrer" className="source-link">
              GenRank 원문 보기 ↗ · 측정 주 {q.weeks[q.weeks.length - 1]}
            </a>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
