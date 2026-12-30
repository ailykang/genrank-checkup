import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { JsonLd } from '@/components/JsonLd';
import { LiveGenrankPanel } from '@/components/LiveGenrankPanel';
import { getGenrankLive } from '@/lib/genrank-api';
import { findQuestionBySlug, loadAnswersDataset } from '@/lib/answers-data';
import { DISCLAIMER_TEXT } from '@/lib/checkup-rules';
import { SITE_NAME, absoluteUrl, pageMetadata } from '@/lib/site-config';

// 질문별 GenRank 최신 측정 주 답을 하루 한 번 다시 받는다(ISR).
export const revalidate = 3600; // GENRANK_REVALIDATE_SECONDS와 같은 값(세그먼트 설정은 상수 import 불가)

interface QuestionPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  const dataset = loadAnswersDataset();
  return dataset.questions.map((q) => ({ slug: q.slug }));
}

export async function generateMetadata({
  params,
}: QuestionPageProps): Promise<Metadata> {
  const { slug } = await params;
  const question = findQuestionBySlug(slug);
  if (!question) {
    return { title: '질문을 찾을 수 없습니다' };
  }

  return pageMetadata({
    title: `“${question.title}” AI 답 ${question.totalAnswers}편 분석`,
    description: `GenRank 질문 “${question.title}”에 대한 AI 답 ${question.totalAnswers}편 중 국가검진 언급 ${question.withNationalCheckup}편, 홀짝 ${question.withBirthYearParity}편, 본인부담 10% ${question.withCancerCopay10}편(단어 검사).`,
    path: `/questions/${question.slug}`,
    ownImage: true,
  });
}

export default async function QuestionDetailPage({ params }: QuestionPageProps) {
  const { slug } = await params;
  const dataset = loadAnswersDataset();
  const question = dataset.questions.find((q) => q.slug === slug);

  if (!question) {
    notFound();
  }

  const otherQuestions = dataset.questions.filter((q) => q.slug !== question.slug);
  const live = await getGenrankLive();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: `“${question.title}” AI 답 ${question.totalAnswers}편 분석`,
    inLanguage: 'ko-KR',
    url: absoluteUrl(`/questions/${question.slug}`),
    isPartOf: {
      '@type': 'WebSite',
      name: SITE_NAME,
      url: absoluteUrl('/'),
    },
    citation: question.genrankUrl,
  };

  return (
    <>
      <JsonLd data={jsonLd} />

      <nav className="breadcrumb" aria-label="현재 위치">
        <Link href="/">홈</Link>
        <span aria-hidden="true">/</span>
        <Link href="/questions">AI 답 11개 질문</Link>
        <span aria-hidden="true">/</span>
        <span>{question.title}</span>
      </nav>

      <header className="hero">
        <span className="eyebrow">
          GenRank 질문 · 측정 주 {question.weeks.join(', ')}
        </span>
        <h1>{question.title}</h1>
        <p className="lead">
          이 질문에 대해 수집된 고유 AI 답 {question.totalAnswers}편을 단어 검사로 점검한 결과와
          짧은 발췌입니다.
        </p>
        <div className="action-row" style={{ marginTop: 12 }}>
          <a
            href={question.genrankUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary"
          >
            GenRank 원문 페이지 보기
          </a>
          <Link href="/" className="btn-primary">
            내 출생연도로 2027년 대상 확인
          </Link>
        </div>
      </header>

      <section className="panel" aria-labelledby="scan-stats-heading">
        <h2 id="scan-stats-heading">
          AI 답 {question.totalAnswers}편 점검 요약 (단어 검사)
        </h2>
        <div className="metric-grid">
          <div className="metric-box">
            <div className="metric-value">
              {question.withNationalCheckup}/{question.totalAnswers}편
            </div>
            <div className="metric-label">국가·공단·일반검진 언급 (단어 검사)</div>
          </div>
          <div className="metric-box">
            <div className="metric-value">
              {question.withoutNationalCheckup}/{question.totalAnswers}편
            </div>
            <div className="metric-label">국가검진 말 없음 (단어 검사)</div>
          </div>
          <div className="metric-box">
            <div className="metric-value">
              {question.withBirthYearParity}/{question.totalAnswers}편
            </div>
            <div className="metric-label">출생연도 짝·홀수 언급 (단어 검사)</div>
          </div>
          <div className="metric-box">
            <div className="metric-value">
              {question.withCancerCopay10}/{question.totalAnswers}편
            </div>
            <div className="metric-label">암검진 본인부담 10% 언급 (단어 검사)</div>
          </div>
        </div>
        <a href={question.genrankUrl} target="_blank" rel="noopener noreferrer" className="source-link">
          GenRank.com 원문 ↗ · 측정 주 {question.weeks[0]}~{question.weeks[question.weeks.length - 1]}
        </a>
        <p className="field-hint">
          단어 검사는 텍스트에 해당 표현이 들어 있는지 코드로 센 값입니다. 문맥 해석이나 사실
          검증을 대신하지 않습니다.
        </p>
      </section>

      <LiveGenrankPanel data={live} slug={question.slug} />

      <section className="paid-panel" aria-labelledby="question-paid-heading">
        <h2 id="question-paid-heading">
          이 질문의 AI 답에 언급된 비국가검진(유료 가능) 항목
        </h2>
        {question.paidItems.length > 0 ? (
          <div className="paid-grid">
            {question.paidItems.map((item) => (
              <div key={item.key} className="paid-item">
                <div className="paid-item-head">
                  <span className="paid-item-name">{item.label}</span>
                  <span className="paid-item-count">
                    {item.count}/{question.totalAnswers}편 (단어 검사)
                  </span>
                </div>
                <p className="paid-item-why">{item.whyPaid}</p>
                <a href={question.genrankUrl} target="_blank" rel="noopener noreferrer" className="source-link">
                  GenRank 원문 ↗ · 관측 주 {question.weeks.join(", ")}
                </a>
              </div>
            ))}
          </div>
        ) : (
          <p className="empty-note">
            이 질문의 답에서는 주요 비국가검진 유료 검사 항목 키워드가 검출되지 않았습니다 (단어
            검사).
          </p>
        )}
        <p className="field-hint"><a href={question.genrankUrl} target="_blank" rel="noopener noreferrer">이 항목 집계 GenRank 원문 ↗</a> · 분모 {question.totalAnswers}편 · 관측 주 {question.weeks.join(", ")} · 명칭 등장만 집계</p>
      </section>

      <section className="panel" aria-labelledby="excerpts-heading">
        <h2 id="excerpts-heading">
          AI 답 짧은 발췌 (최근 측정 주 순 · 최대 {question.excerpts.length}편)
        </h2>
        <div className="excerpt-list">
          {question.excerpts.map((item, idx) => (
            <article key={`${item.week}-${idx}`} className="excerpt-card">
              <div className="excerpt-meta">
                <span className="badge">측정 주 {item.week}</span>
                <span
                  className={`badge ${item.hasNationalCheckup ? 'badge-ok' : 'badge-warn'}`}
                >
                  {item.hasNationalCheckup ? '국가검진 언급' : '국가검진 말 없음'}
                </span>
                {item.hasBirthYearParity && (
                  <span className="badge badge-ok">홀짝 언급</span>
                )}
                {item.hasCancerCopay10 && (
                  <span className="badge badge-ok">본인부담 10% 언급</span>
                )}
              </div>
              <p className="excerpt-text">{item.excerpt}</p>
              <a href={question.genrankUrl} target="_blank" rel="noopener noreferrer" className="source-link">
                GenRank.com 원문 ↗ · 측정 주 {item.week}
              </a>
            </article>
          ))}
        </div>
        <p className="field-hint" style={{ marginTop: 12 }}>
          전체 답변과 모델별 원문은{' '}
          <a href={question.genrankUrl} target="_blank" rel="noopener noreferrer">
            GenRank ({question.genrankUrl})
          </a>
          에서 확인할 수 있습니다.
        </p>
      </section>

      <div className="disclaimer-box">{DISCLAIMER_TEXT}</div>

      <section className="panel" aria-labelledby="other-questions-heading">
        <h2 id="other-questions-heading">다른 건강검진 질문 보기</h2>
        <div className="link-grid">
          {otherQuestions.map((q) => (
            <div key={q.slug}><Link href={`/questions/${q.slug}`} className="nav-card">
              <span className="nav-card-title">{q.title}</span>
              <span className="nav-card-meta">
                답 {q.totalAnswers}편 · 국가검진 미언급 {q.withoutNationalCheckup}편 (단어 검사)
              </span>
            </Link>
            <a href={q.genrankUrl} target="_blank" rel="noopener noreferrer" className="source-link">GenRank 원문 ↗ · 관측 주 {q.weeks.join(", ")}</a>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
