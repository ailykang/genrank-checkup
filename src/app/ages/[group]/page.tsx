import type { Metadata } from 'next';
import Link from 'next/link';
import {UiIcon} from '@/components/UiIcon';
import { notFound } from 'next/navigation';
import { JsonLd } from '@/components/JsonLd';
import {
  AGE_GROUPS,
  COPAY_EXEMPTION_TEXT,
  DISCLAIMER_TEXT,
  DYSLIPIDEMIA_NOTE,
  GENERAL_COMMON_TESTS,
  evaluateCheckup2027,
  findAgeGroup,
} from '@/lib/checkup-rules';
import { SITE_NAME, absoluteUrl, pageMetadata } from '@/lib/site-config';

interface AgeGroupPageProps {
  params: Promise<{ group: string }>;
}

export function generateStaticParams() {
  return AGE_GROUPS.map((g) => ({ group: g.slug }));
}

export async function generateMetadata({
  params,
}: AgeGroupPageProps): Promise<Metadata> {
  const { group: groupSlug } = await params;
  const spec = findAgeGroup(groupSlug);
  if (!spec) {
    return { title: '연령대 정보를 찾을 수 없습니다' };
  }

  return pageMetadata({
    title: `${spec.decade}대 ${spec.sexLabel} 2027년 국가건강검진 대상·비용`,
    description: `2027년 ${spec.decade}대 ${spec.sexLabel}(홀수년 ${spec.oddBirthYearsIn2027[spec.oddBirthYearsIn2027.length - 1]}~${spec.oddBirthYearsIn2027[0]}년생)의 0원 일반검진, 10% 암검진, 연령 추가 항목과 짝수년 출생자 예외 기준.`,
    path: `/ages/${spec.slug}`,
    ownImage: true,
  });
}

export default async function AgeGroupDetailPage({ params }: AgeGroupPageProps) {
  const { group: groupSlug } = await params;
  const spec = findAgeGroup(groupSlug);
  if (!spec) {
    notFound();
  }

  const oddEval = evaluateCheckup2027({
    birthYear: spec.representativeOddBirthYear,
    sex: spec.sex,
    isNonOfficeWorker: false,
    isHighRiskLiverOrLung: false,
  });

  const evenEval = evaluateCheckup2027({
    birthYear: spec.representativeEvenBirthYear,
    sex: spec.sex,
    isNonOfficeWorker: false,
    isHighRiskLiverOrLung: false,
  });

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: spec.title,
    inLanguage: 'ko-KR',
    url: absoluteUrl(`/ages/${spec.slug}`),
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
        <Link href="/ages">연령·성별 14개 안내</Link>
        <span aria-hidden="true">/</span>
        <span>
          {spec.decade}대 {spec.sexLabel}
        </span>
      </nav>

      <header className="hero page-intro"><span className="page-intro-icon"><UiIcon name="user"/></span>
        <span className="eyebrow">
          2027년 연 나이 {spec.decade}~{spec.decade + 9}세 · {spec.sexLabel}
        </span>
        <h1>{spec.title}</h1>
        <p className="lead">
          2027년은 홀수년입니다. {spec.decade}대 {spec.sexLabel} 중{' '}
          <strong>홀수년 출생({spec.oddBirthYearsIn2027.join('·')}년생)</strong>이 2년 주기 정기
          대상이며, 짝수년 출생({spec.evenBirthYearsIn2027.join('·')}년생)은 비사무직 일반검진·50세
          이상 대장암·고위험군 간암 등 매년/6개월 항목만 해당됩니다.
        </p>
        <div className="action-row" style={{ marginTop: 12 }}>
          <Link href="/" className="btn-primary">
            <UiIcon name="phone"/>내 검진 대상 확인하기
          </Link>
        </div>
      </header>

      {/* Representative odd year breakdown */}
      <section className="panel" aria-labelledby="odd-year-heading">
        <h2 id="odd-year-heading">
          홀수년생 예상 검진</h2>
        <p className="field-hint">예: {spec.representativeOddBirthYear}년생, {spec.decade}세 · 사무직 · 비고위험군</p>

        <div className="buckets-grid">
          <div className="bucket bucket-free">
            <div className="bucket-header">
              <h3 className="bucket-title">① 본인부담 0원</h3>
              <span className="bucket-count">{oddEval.freeItems.length}건</span>
            </div>
            <ul className="item-list">
              {oddEval.freeItems.map((item) => (
                <li key={item.id} className="item-card">
                  <div className="item-head">
                    <span className="item-name">{item.name}</span>
                    <span className="item-cycle">{item.cycleLabel}</span>
                  </div>
                  <p className="item-detail">{item.detail}</p>
                </li>
              ))}
            </ul>
            <p className="inline-note">{DYSLIPIDEMIA_NOTE}</p>
          </div>

          <div className="bucket bucket-copay">
            <div className="bucket-header">
              <h3 className="bucket-title">② 본인부담 10% (암검진)</h3>
              <span className="bucket-count">{oddEval.copay10Items.length}건</span>
            </div>
            {oddEval.copay10Items.length > 0 ? (
              <ul className="item-list">
                {oddEval.copay10Items.map((item) => (
                  <li key={item.id} className="item-card">
                    <div className="item-head">
                      <span className="item-name">{item.name}</span>
                      <span className="item-cycle">{item.cycleLabel}</span>
                    </div>
                    <p className="item-detail">{item.detail}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="empty-note">
                비고위험군 기본 기준으로는 10% 본인부담 암검진 대상이 없습니다.
              </p>
            )}
            <p className="inline-note">{COPAY_EXEMPTION_TEXT}</p>
          </div>

          <div className="bucket bucket-ineligible">
            <div className="bucket-header">
              <h3 className="bucket-title">③ 기본 조건에서 제외되는 항목</h3>
              <span className="bucket-count">{oddEval.notEligibleItems.length}건</span>
            </div>
            <ul className="item-list">
              {oddEval.notEligibleItems.map((item) => (
                <li key={item.id} className="item-card item-crossed">
                  <div className="item-head">
                    <span className="item-name">{item.name}</span>
                    <span className="item-cycle">{item.cycleLabel}</span>
                  </div>
                  <p className="item-reason">{item.reason}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Even year note */}
      <section className="panel" aria-labelledby="even-year-heading">
        <h2 id="even-year-heading">
          짝수년 출생자 ({spec.evenBirthYearsIn2027.join('·')}년생)는 2027년에 무엇이 해당되나요?
        </h2>
        <p className="lead" style={{ marginBottom: 12 }}>
          예시({spec.representativeEvenBirthYear}년생, {spec.decade + 1}세 · 사무직 · 비고위험군)
          기준으로 2027년 0원 항목은{' '}
          <strong>
            {evenEval.freeItems.length > 0
              ? evenEval.freeItems.map((i) => i.name).join(', ')
              : '없음'}
          </strong>
          입니다.
        </p>
        <ul>
          <li>
            <strong>비사무직 직장가입자</strong>라면 짝수년 출생이어도 일반건강검진(0원)을 2027년에
            받습니다.
          </li>
          <li>
            <strong>간암 고위험군(40세 이상)</strong>은 출생연도 홀짝과 무관하게 6개월마다 간암
            검진(10%) 대상입니다.
          </li>
          <li>
            <strong>50세 이상</strong>은 출생연도 홀짝과 무관하게 매년 대장암 분변검사(0원)
            대상입니다.
          </li>
        </ul>
      </section>

      {/* Decade milestones + common tests */}
      <section className="panel" aria-labelledby="milestones-heading">
        <h2 id="milestones-heading">
          {spec.decade}대 {spec.sexLabel} 핵심 연령별 추가 항목과 체크포인트
        </h2>
        <ul>
          {spec.milestoneNotes.map((note) => (
            <li key={note} style={{ marginBottom: 6 }}>
              {note}
            </li>
          ))}
        </ul>

        <div className="common-tests-box">
          <p className="common-tests-title">일반건강검진 공통 11개 항목 (대상일 때 0원)</p>
          <ul className="tag-list">
            {GENERAL_COMMON_TESTS.map((t) => (
              <li key={t} className="tag">
                {t}
              </li>
            ))}
          </ul>
        </div>
        <p className="field-hint" style={{ marginTop: 10 }}>
          {DYSLIPIDEMIA_NOTE}
        </p>
      </section>

      <div className="disclaimer-box">{DISCLAIMER_TEXT}</div>

      <section className="panel" aria-labelledby="other-ages-heading">
        <h2 id="other-ages-heading">다른 연령·성별 기준 보기</h2>
        <div className="link-grid-3">
          {AGE_GROUPS.filter((g) => g.slug !== spec.slug).map((g) => (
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
      </section>
    </>
  );
}
