import type { Metadata } from 'next';
import Link from 'next/link';
import { CheckupChecker } from '@/components/CheckupChecker';
import { ContrastChart } from '@/components/ContrastChart';
import { JsonLd } from '@/components/JsonLd';
import { LiveGenrankPanel } from '@/components/LiveGenrankPanel';
import { getGenrankLive } from '@/lib/genrank-api';
import { loadAnswersDataset } from '@/lib/answers-data';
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
        <p className="field-hint">
          측정 주 {CONFIRMED_METRICS.weekRangeLabel} · 최신 {live.latestWeek} ({live.statusLabel}) ·{' '}
          <a href={GENRANK_HOME} target="_blank" rel="noopener noreferrer">
            GenRank.com 원문 ↗
          </a>
        </p>
        <p className="lead">
          출생연도와 성별을 고르면 2027년에 ①돈 안 내는 것 ②10% 내는 것 ③대상이 아닌 것을 바로
          가르고, 가족 목록에 저장해 두었다가 다음에 한 번에 불러옵니다.
        </p>
      </header>

      <CheckupChecker
        paidItemCounts={answersData.paidItemCounts}
        totalAnswers={answersData.totalAnswers}
        genrankUrl={GENRANK_HOME}
        weekRangeLabel={CONFIRMED_METRICS.weekRangeLabel}
      />

      <ContrastChart />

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
            <MetricSource />
          </div>
          <div className="metric-box">
            <div className="metric-value">
              {CONFIRMED_METRICS.withoutNationalCheckupCount}편
            </div>
            <div className="metric-label">국가·공단·일반검진 말 없음 (단어 검사)</div>
            <MetricSource />
          </div>
          <div className="metric-box">
            <div className="metric-value">
              {CONFIRMED_METRICS.birthYearParityMentionCount}편
            </div>
            <div className="metric-label">출생연도 짝·홀수 언급</div>
            <MetricSource />
          </div>
          <div className="metric-box">
            <div className="metric-value">
              {CONFIRMED_METRICS.cancerCopayTenPercentCount}편
            </div>
            <div className="metric-label">암검진 본인부담 10% 언급</div>
            <MetricSource />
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

function MetricSource() {
  return (
    <a href={GENRANK_HOME} target="_blank" rel="noopener noreferrer" className="source-link">
      GenRank.com · {CONFIRMED_METRICS.weekRangeLabel}
    </a>
  );
}
