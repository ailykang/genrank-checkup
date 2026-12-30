import type { Metadata } from 'next';
import Link from 'next/link';
import {UiIcon} from '@/components/UiIcon';
import {EvidenceBars} from '@/components/EvidenceBars';
import {QuestionDirectory} from '@/components/QuestionDirectory';
import { GenrankSourceList } from '@/components/GenrankSourceList';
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

      <header className="hero page-intro"><span className="page-intro-icon"><UiIcon name="chart-bar"/></span>
        <span className="eyebrow">
          231편 역사적 저장본 · 11개 질문
        </span>
        <h1>AI 답변에서 놓친 검진 정보</h1>
        <p className="lead">
          AI가 알려준 정보와 빠뜨린 표현을 비교하고, 질문별 원문을 확인해 보세요.
        </p>
      </header>

      <section className="panel">
        <p className="data-kicker">역사적 저장본 · {dataset.questionCount}개 질문</p>
        <h2 className="data-title">AI 답변 {CONFIRMED_METRICS.uniqueAnswerCount}편 분석</h2>
        <EvidenceBars total={CONFIRMED_METRICS.uniqueAnswerCount} rows={[{label:'국가검진 표현 미언급',count:CONFIRMED_METRICS.withoutNationalCheckupCount,highlight:true},{label:'출생연도 홀짝 언급',count:CONFIRMED_METRICS.birthYearParityMentionCount},{label:'암검진 본인부담 10% 언급',count:CONFIRMED_METRICS.cancerCopayTenPercentCount}]}/>
        <p className="field-hint">역사적 저장본 · {dataset.weekRange.min}~{dataset.weekRange.max} · 아래 11개 질문이 전체 집계의 분모입니다.</p>
        <GenrankSourceList rows={dataset.questions.map(q=>({...q,contribution:`국가검진 미언급 ${q.withoutNationalCheckup} · 홀짝 언급 ${q.withBirthYearParity} · 10% 언급 ${q.withCancerCopay10}`}))} label="위 4개 지표의 모든 질문별 근거"/>
      </section>

      <section className="panel" aria-label="질문 목록">
        <h2>질문별 요약 ({dataset.questions.length}개)</h2>
        <QuestionDirectory rows={dataset.questions.map(q=>({...q,terms:[...q.searchTerms,...q.paidItems.map(i=>i.label)]}))}/>
      </section>
    </>
  );
}
