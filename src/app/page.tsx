import type { Metadata } from 'next';
import Link from 'next/link';
import { CheckupChecker } from '@/components/CheckupChecker';
import { ContrastChart } from '@/components/ContrastChart';
import { JsonLd } from '@/components/JsonLd';
import { LiveGenrankPanel } from '@/components/LiveGenrankPanel';
import { getGenrankLive } from '@/lib/genrank-api';
import type { EvidenceBundle } from '@/components/ItemEvidence';
import { loadAnswersDataset, type QuestionSummary } from '@/lib/answers-data';
import { AGE_GROUPS, CONFIRMED_METRICS } from '@/lib/checkup-rules';
import { loadInstitutionsDataset } from '@/lib/institutions-data';
import { SITE_NAME, SITE_URL, pageMetadata } from '@/lib/site-config';

// GenRank API 결과를 하루 한 번 다시 받아 이 페이지를 다시 만든다(ISR).
export const revalidate = 3600; // GENRANK_REVALIDATE_SECONDS와 같은 값(세그먼트 설정은 상수 import 불가)

export const metadata: Metadata = pageMetadata({
  title: `${SITE_NAME} | AI 답 231편이 빼먹은 2027년 내 국가건강검진 대상`,
  absoluteTitle: true,
  description:
    'AI 답 231편 중 2027년 내 검진 대상을 알려준 답은 0편. 출생연도와 성별로 2027년 0원·10%·대상 아님을 즉시 확인하고 가족 체크리스트·캘린더 일정·공단 전화로 이어가세요.',
  path: '/',
});

const GENRANK_HOME = 'https://www.genrank.com';

export default async function HomePage() {
  const live = await getGenrankLive();
  const answersData = loadAnswersDataset();
  const institutionsData = loadInstitutionsDataset();

  // 수치 옆 출처 링크는 홈이 아니라 그 수치가 가장 많이 나온 질문의 GenRank 원문이다.
  const topBy = (pick: (q: QuestionSummary) => number) =>
    answersData.questions.reduce((best, q) => (pick(q) > pick(best) ? q : best), answersData.questions[0]);
  const firstQuestionUrl =
    answersData.questions.find((q) => q.slug === 'health-checkup-best-general')?.genrankUrl ??
    answersData.questions[0].genrankUrl;
  const paidItemLinks = Object.fromEntries(
    answersData.paidItemCounts.map((p) => [
      p.key,
      topBy((q) => q.paidItems.find((i) => i.key === p.key)?.count ?? 0).genrankUrl,
    ])
  );
  const metricSource = {
    told: { url: firstQuestionUrl, title: '대표 질문' },
    noNational: topBy((q) => q.withoutNationalCheckup),
    parity: topBy((q) => q.withBirthYearParity),
    copay: topBy((q) => q.withCancerCopay10),
  };
  // 판정 카드 안에서 쓰는 질문별 GenRank 실측(API 응답 또는 저장본)
  const evidence: EvidenceBundle = {
    source: live.source,
    statusLabel: live.statusLabel,
    questions: Object.fromEntries(
      live.questions.map((q) => [q.slug, { title: q.title, url: q.genrankUrl, weekStart: q.weekStart, stats: q.itemStats }])
    ),
  };

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: SITE_NAME,
    url: SITE_URL,
    inLanguage: 'ko-KR',
    applicationCategory: 'HealthApplication',
    operatingSystem: 'All',
    isBasedOn: GENRANK_HOME, // 데이터 출처: GenRank.com (질문별 원문 링크는 각 페이지에 있다)
    description:
      '2027년 국가건강검진과 6대 암검진 대상 여부를 출생연도·성별·비사무직·고위험군 기준으로 0원·10%·대상 아님으로 갈라 보여주는 정적 웹 도구',
  };

  return (
    <>
      <JsonLd data={jsonLd} />

      <header className="hero hero-compact">
        <span className="eyebrow">내일 아침 검진 예약 전화 걸기 직전</span>
        <h1>전화하기 전에, 내 2027년 국가검진부터 10초</h1>
        <p className="lead">
          출생연도와 성별만 고르면 아래 카드마다 <strong>고시 기준 판정</strong>과{' '}
          <strong>GenRank가 지금 측정한 AI 답</strong>이 나란히 나옵니다.{' '}
          <span className="hero-status">
            {live.statusLabel} · 측정 주 {live.latestWeek}
          </span>
        </p>
      </header>

      <CheckupChecker
        paidItemCounts={answersData.paidItemCounts}
        totalAnswers={answersData.totalAnswers}
        genrankUrl={firstQuestionUrl}
        weekRangeLabel={CONFIRMED_METRICS.weekRangeLabel}
        paidItemLinks={paidItemLinks}
        evidence={evidence}
        afterResults={
          <>
            <section className="panel section-gap hero-versus-panel" aria-labelledby="versus-heading">
              <h2 id="versus-heading">{CONFIRMED_METRICS.headlineQuote}</h2>
              <div className="hero-versus" aria-label="AI 답과 내 검진 대상 안내 비교">
                <div>
                  <span className="versus-num">{CONFIRMED_METRICS.uniqueAnswerCount}편</span>
                  <span className="versus-label">AI 답 (GenRank 11개 질문)</span>
                </div>
                <span className="versus-vs" aria-hidden="true">
                  vs
                </span>
                <div>
                  <span className="versus-num versus-zero">{CONFIRMED_METRICS.toldMy2027EligibilityCount}편</span>
                  <span className="versus-label">2027년 내 대상을 알려준 답</span>
                </div>
              </div>
            </section>
            <ContrastChart />
          </>
        }
      />

      <LiveGenrankPanel data={live} />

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
            <MetricSource source={metricSource.told} />
          </div>
          <div className="metric-box">
            <div className="metric-value">
              {CONFIRMED_METRICS.withoutNationalCheckupCount}편
            </div>
            <div className="metric-label">국가·공단·일반검진 말 없음 (단어 검사)</div>
            <MetricSource source={metricSource.noNational} />
          </div>
          <div className="metric-box">
            <div className="metric-value">
              {CONFIRMED_METRICS.birthYearParityMentionCount}편
            </div>
            <div className="metric-label">출생연도 짝·홀수 언급</div>
            <MetricSource source={metricSource.parity} />
          </div>
          <div className="metric-box">
            <div className="metric-value">
              {CONFIRMED_METRICS.cancerCopayTenPercentCount}편
            </div>
            <div className="metric-label">암검진 본인부담 10% 언급</div>
            <MetricSource source={metricSource.copay} />
          </div>
        </div>

        <p className="field-hint">
          AI 답 원문과 측정 주는 질문마다 GenRank.com 원문 링크(아래 질문 11개)에서 확인할 수 있습니다.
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
                className="source-link"
              >
                GenRank 원문 보기 ↗ · 측정 주 {q.weeks[q.weeks.length - 1]}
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

function MetricSource({ source }: { source: { genrankUrl?: string; url?: string; title: string } }) {
  return (
    <a
      href={source.genrankUrl ?? source.url}
      target="_blank"
      rel="noopener noreferrer"
      className="source-link"
    >
      GenRank 원문: {source.title} ↗ · {CONFIRMED_METRICS.weekRangeLabel}
    </a>
  );
}
