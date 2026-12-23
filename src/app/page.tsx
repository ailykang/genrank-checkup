import type { Metadata } from 'next';
import Link from 'next/link';
import { CheckupChecker } from '@/components/CheckupChecker';
import { ContrastChart } from '@/components/ContrastChart';
import { JsonLd } from '@/components/JsonLd';
import { loadAnswersDataset } from '@/lib/answers-data';
import { AGE_GROUPS, CONFIRMED_METRICS } from '@/lib/checkup-rules';
import { loadInstitutionsDataset } from '@/lib/institutions-data';
import { SITE_NAME, SITE_URL } from '@/lib/site-config';

export const metadata: Metadata = {
  title: `${SITE_NAME} | AI 답 231편이 빼먹은 2027년 내 국가건강검진 대상`,
  description:
    'AI 답 231편 중 2027년 내 검진 대상을 알려준 답은 0편. 출생연도와 성별로 2027년 0원·10%·대상 아님을 즉시 확인하고 병원 전화 한 줄 질문과 캘린더 일정을 저장하세요.',
  alternates: {
    canonical: '/',
  },
};

export default function HomePage() {
  const answersData = loadAnswersDataset();
  const institutionsData = loadInstitutionsDataset();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: SITE_NAME,
    url: SITE_URL,
    inLanguage: 'ko-KR',
    applicationCategory: 'HealthApplication',
    operatingSystem: 'All',
    description:
      '2027년 국가건강검진과 6대 암검진 대상 여부를 출생연도·성별·비사무직·고위험군 기준으로 0원·10%·대상 아님으로 갈라 보여주는 정적 웹 도구',
  };

  return (
    <>
      <JsonLd data={jsonLd} />

      <header className="hero">
        <span className="eyebrow">2027년 국가건강검진 · 병원 예약 전화 전 확인</span>
        <h1>{CONFIRMED_METRICS.headlineQuote}</h1>
        <p className="lead">
          출생연도와 성별, 체크 2개를 누르면 2027년에 ①돈 안 내는 것 ②10% 내는 것 ③대상이 아닌
          것을 바로 가릅니다.
        </p>
      </header>

      <ContrastChart />

      <CheckupChecker
        paidItemCounts={answersData.paidItemCounts}
        totalAnswers={answersData.totalAnswers}
      />

      {/* GenRank 231 confirmed metrics */}
      <section className="panel section-gap" aria-labelledby="genrank-summary-heading">
        <h2 id="genrank-summary-heading">GenRank AI 답 {CONFIRMED_METRICS.uniqueAnswerCount}편 점검 결과</h2>
        <p className="lead">
          건강검진 질문 {CONFIRMED_METRICS.questionCount}개, 고유 답{' '}
          {CONFIRMED_METRICS.uniqueAnswerCount}편(측정 주 {CONFIRMED_METRICS.weekRangeLabel})을
          살펴본 결과, AI 답은 병원 이름과 유료 패키지를 주로 권했고 내 2027년 국가검진 대상은
          알려주지 않았습니다.
        </p>

        <div className="metric-grid">
          <div className="metric-box">
            <div className="metric-value">{CONFIRMED_METRICS.toldMy2027EligibilityCount}편</div>
            <div className="metric-label">2027년 내 검진 대상 안내 (231편 중)</div>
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

        <p className="field-hint">
          AI 답 원문과 측정 주는{' '}
          <a href="https://www.genrank.com" target="_blank" rel="noopener noreferrer">
            GenRank.com
          </a>
          에서 확인할 수 있습니다.
        </p>

        <div className="action-row">
          <Link href="/questions" className="btn-secondary">
            질문 11개별 AI 답 분석 보기
          </Link>
          <Link href="/methodology" className="btn-secondary">
            조사 방법과 한계
          </Link>
          <Link href="/sources" className="btn-secondary">
            공식 출처 보기
          </Link>
        </div>
      </section>

      {/* Quick directory links for SEO and discovery */}
      <section className="panel section-gap" aria-labelledby="questions-nav-heading">
        <h2 id="questions-nav-heading">
          질문 {answersData.questionCount}개별 AI 답 요약 (GenRank 원문 연결)
        </h2>
        <div className="link-grid">
          {answersData.questions.map((q) => (
            <div key={q.slug}>
              <Link href={`/questions/${q.slug}`} className="nav-card">
                <span className="nav-card-title">{q.title}</span>
                <span className="nav-card-meta">
                  답 {q.totalAnswers}편 · 국가검진 언급 {q.withNationalCheckup}편 (단어 검사)
                </span>
              </Link>
              <a
                href={q.genrankUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="field-hint"
                style={{ display: 'block', marginTop: 6 }}
              >
                GenRank 원문 보기 ↗
              </a>
            </div>
          ))}
        </div>
      </section>

      <section className="panel section-gap" aria-labelledby="ages-nav-heading">
        <h2 id="ages-nav-heading">연령·성별 2027년 검진 기준 ({AGE_GROUPS.length}개)</h2>
        <div className="link-grid-3">
          {AGE_GROUPS.map((g) => (
            <Link key={g.slug} href={`/ages/${g.slug}`} className="nav-card">
              <span className="nav-card-title">
                {g.decade}대 {g.sexLabel}
              </span>
              <span className="nav-card-meta">
                홀수년 {g.oddBirthYearsIn2027[g.oddBirthYearsIn2027.length - 1]}~
                {g.oddBirthYearsIn2027[0]}년생
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="panel section-gap" aria-labelledby="regions-nav-heading">
        <h2 id="regions-nav-heading">
          시도별 국가건강검진 지정기관 ({institutionsData.regions.length}개 시도 · 총{' '}
          {institutionsData.totalInstitutions.toLocaleString('ko-KR')}곳)
        </h2>
        <p className="field-hint" style={{ marginBottom: 12 }}>
          공공데이터포털(2025-10-31 기준). 전화번호·주소·토요일 운영 여부는 데이터에 포함되어 있지
          않습니다.
        </p>
        <div className="link-grid-3">
          {institutionsData.regions.map((r) => (
            <Link key={r.slug} href={`/regions/${r.slug}`} className="nav-card">
              <span className="nav-card-title">{r.name}</span>
              <span className="nav-card-meta">
                {r.totalCount.toLocaleString('ko-KR')}곳
                {r.hasGeneralData
                  ? ` (일반 ${r.generalCount.toLocaleString('ko-KR')})`
                  : ''}
              </span>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
