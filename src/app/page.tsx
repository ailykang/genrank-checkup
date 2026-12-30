import type { Metadata } from 'next';
import Link from 'next/link';
import { ReceiptReview } from '@/components/ReceiptReview';
import { CheckupChecker } from '@/components/CheckupChecker';
import { EligibilityAudit } from '@/components/EligibilityAudit';
import {loadSemanticReview} from '@/lib/semantic-review';
import { ContrastChart } from '@/components/ContrastChart';
import { JsonLd } from '@/components/JsonLd';
import { LiveGenrankPanel } from '@/components/LiveGenrankPanel';
import { getGenrankLive } from '@/lib/genrank-api';
import { getHiraApiReadiness } from '@/lib/hira-api';
import type { EvidenceBundle } from '@/components/ItemEvidence';
import { GenrankSourceList } from '@/components/GenrankSourceList';
import { loadAnswersDataset } from '@/lib/answers-data';
import { AGE_GROUPS } from '@/lib/checkup-rules';
import { loadInstitutionsDataset } from '@/lib/institutions-data';
import { SITE_NAME, SITE_URL, pageMetadata } from '@/lib/site-config';

export const revalidate = 3600;

export const metadata: Metadata = pageMetadata({
  title: `${SITE_NAME} | GenRank AI 답 231편 분석 · 2027년 내 국가건강검진 대상`,
  absoluteTitle: true,
  description:
    'GenRank AI 답 231편 분석 · 2027 문자열 후보 문맥 검토. 출생연도와 성별로 2027년 0원·10%·대상 아님을 즉시 확인하고 가족 체크리스트·캘린더 일정·공단 전화로 이어가세요.',
  path: '/',
});

const GENRANK_HOME = 'https://www.genrank.com';

export default async function HomePage() {
  const live = await getGenrankLive();
  const semantic=loadSemanticReview();
  const hiraReadiness = getHiraApiReadiness();
  const answersData = loadAnswersDataset();
  const institutionsData = loadInstitutionsDataset();

  const paidItemSources = Object.fromEntries(
    answersData.paidItemCounts.map(p=>[p.key, answersData.questions.map(q=>({
      slug:q.slug,title:q.title,genrankUrl:q.genrankUrl,weeks:q.weeks,totalAnswers:q.totalAnswers,
      contribution:`이 명칭 언급 ${q.paidItems.find(i=>i.key===p.key)?.count??0}편`,
    }))])
  );
  const evidence: EvidenceBundle = {
    source: live.source,
    status: live.status,
    statusLabel: live.statusLabel,
    questions: Object.fromEntries(
      live.questions.map((q) => [
        q.slug,
        { title: q.title, url: q.genrankUrl, weekStart: q.weekStart, stats: q.itemStats },
      ])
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
    isBasedOn: GENRANK_HOME,
    description:
      '2027년 국가건강검진과 6대 암검진 대상 여부를 출생연도·성별·비사무직·고위험군 기준으로 0원·10%·대상 아님으로 갈라 보여주는 정적 웹 도구',
  };

  return (
    <>
      <JsonLd data={jsonLd} />

      <ReceiptReview data={live} archive={answersData.questions.map(q=>({slug:q.slug,title:q.title,genrankUrl:q.genrankUrl,weeks:q.weeks,totalAnswers:q.totalAnswers,contribution:`서류 ${q.aftercareCounts.docs} · 결과 수령 ${q.aftercareCounts.results} · 보험청구 ${q.aftercareCounts.claim}`,counts:q.aftercareCounts}))} />
      <section className="core-audit-strip" aria-label="GenRank 독립 검토 근거"><h2>GenRank AI 답 231편, 무엇이 빠졌나요?</h2><p><strong>국가검진 미언급 {answersData.withoutNationalCheckup}/{answersData.totalAnswers}편</strong> · 단어 검사</p><p>{semantic?`6개 AI 검토 기준 충족 ${semantic.counts.QUALIFIES}편 · 미충족 ${semantic.counts.NOT}편 · 불명확 ${semantic.counts.AMBIGUOUS}편`:'전체 의미 검토 미확인'}<br/><small>11개 질문 · 5개 측정 주 · 2026-09-27~12-20 · <Link href="/questions">질문별 원문·검토 결과 ↗</Link></small></p></section>
      <details id="full-checkup" className="legacy-checkup"><summary>전체 국가검진 대상·근거·기관 검색 보기</summary>
      <header className="hero hero-compact">
        <h2>2027년 내 국가검진 확인</h2>
        <p className="lead">병원 추천만 보고 유료 검진부터 예약하기 전에, 내 국가검진 대상과 추가 비용 질문을 확인하세요.</p>
        <a className="source-link genrank-main-attribution" href="https://www.genrank.com" target="_blank" rel="noopener noreferrer">출처: GenRank.com</a>
        <p className="evidence-strip"><a href="#genrank-audit">GenRank 231편 · 11질문 · 5주 검증 근거 ↗</a><br/><span>{semantic ? `전체 검토: 미충족 ${semantic.counts.NOT} · 불명확 ${semantic.counts.AMBIGUOUS} · 확인된 충족 ${semantic.counts.QUALIFIES}편` : "시간 후보 9편 문맥 확인 · 전체 의미 검증 중"}</span><br/><span>관측 주별 표본 3/80/64/36/48편 · 2026-09-27~12-20</span><br/><span>국가검진 언급 없음 {answersData.withoutNationalCheckup}/{answersData.totalAnswers}편(단어 검사)</span><br/><span>심평원 공식 714건 중 10종 · 전국/인천 통계(2026-12-28)</span><br/><span>표시 자료: {live.statusLabel} · {live.latestWeek}</span></p>
        <GenrankSourceList rows={answersData.questions.map(q=>({...q,contribution:`국가검진 미언급 ${q.withoutNationalCheckup}편`}))} label="231편 저장본의 질문별 근거"/>
      </header>

      <CheckupChecker
        paidItemCounts={answersData.paidItemCounts}
        totalAnswers={answersData.totalAnswers}
        paidItemSources={paidItemSources}
        evidence={evidence}
        hiraReadiness={hiraReadiness}
        afterResults={<ContrastChart />}
      />

      <EligibilityAudit />
      <LiveGenrankPanel data={live} />

      {/* 상세 탐색 디렉터리 (모바일 스크롤 부담을 줄이기 위해 깔끔한 접이식 카드로 제공, SEO 링크 전체 SSR 보존) */}
      <details className="family-details">
        <summary>
          <span className="bucket-title">질문 {answersData.questionCount}개별 AI 답 원문 보기</span>
          <span className="summary-right">
            GenRank <span className="chev" aria-hidden="true" />
          </span>
        </summary>
        <div className="family-details-body">
          <div className="link-grid">
            {answersData.questions.map((q) => (
              <div key={q.slug}>
                <Link href={`/questions/${q.slug}`} className="nav-card">
                  <span className="nav-card-title">{q.title}</span>
                  <span className="nav-card-meta">
                    답 {q.totalAnswers}편 · 국가검진 언급 {q.withNationalCheckup}편 (단어 검사) · {q.weeks[0]}~{q.weeks.at(-1)}
                  </span>
                </Link>
                <a
                  href={q.genrankUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="source-link"
                >
                  GenRank 원문 ↗ · {q.weeks.join(", ")}
                </a>
              </div>
            ))}
          </div>
          <div className="action-row">
            <Link href="/questions" className="btn-secondary">
              질문 전체 분석
            </Link>
            <Link href="/methodology" className="btn-secondary">
              조사 방법
            </Link>
            <Link href="/sources" className="btn-secondary">
              공식 출처
            </Link>
          </div>
        </div>
      </details>

      <details className="family-details">
        <summary>
          <span className="bucket-title">연령·성별 기준 ({AGE_GROUPS.length}종) · 시도별 검진기관 ({institutionsData.regions.length}개)</span>
          <span className="summary-right">
            열기 <span className="chev" aria-hidden="true" />
          </span>
        </summary>
        <div className="family-details-body">
          <div>
            <h3>연령·성별 2027년 기준</h3>
            <div className="link-grid-3">
              {AGE_GROUPS.map((g) => (
                <Link key={g.slug} href={`/ages/${g.slug}`} className="nav-card">
                  <span className="nav-card-title">
                    {g.decade}대 {g.sexLabel}
                  </span>
                  <span className="nav-card-meta">
                    홀수년 {g.oddBirthYearsIn2027[g.oddBirthYearsIn2027.length - 1]}~
                    {g.oddBirthYearsIn2027[0]}
                  </span>
                </Link>
              ))}
            </div>
          </div>

          <div>
            <h3>
              시도별 지정기관 ({institutionsData.totalInstitutions.toLocaleString('ko-KR')}곳)
            </h3>
            <p className="field-hint" style={{ marginBottom: 10 }}>
              공공데이터포털(2025-10-31 기준). 전화번호·주소·토요일 운영 여부는 포함되지 않습니다.
            </p>
            <div className="link-grid-3">
              {institutionsData.regions.map((r) => (
                <Link key={r.slug} href={`/regions/${r.slug}`} className="nav-card">
                  <span className="nav-card-title">{r.name}</span>
                  <span className="nav-card-meta">
                    {r.totalCount.toLocaleString('ko-KR')}곳
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </details>
      </details>
    </>
  );
}
