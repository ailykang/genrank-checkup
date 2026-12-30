import type { Metadata } from 'next';
import Link from 'next/link';
import {UiIcon} from '@/components/UiIcon';
import { JsonLd } from '@/components/JsonLd';
import { AGE_GROUPS, DISCLAIMER_TEXT } from '@/lib/checkup-rules';
import { SITE_NAME, absoluteUrl, pageMetadata } from '@/lib/site-config';

export const metadata: Metadata = pageMetadata({
  title: '연령·성별 2027년 국가건강검진 대상 안내 (20~80대 남·녀 14종)',
  description: '20대부터 80대까지 남·녀별 2027년 국가건강검진과 6대 암검진 0원·10%·제외 항목, 출생연도 홀짝 기준과 연령별 추가 검사를 정리했습니다.',
  path: '/ages',
});

export default function AgesIndexPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: '연령·성별 2027년 국가건강검진 대상 안내',
    url: absoluteUrl('/ages'),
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
        <span>연령·성별 14개 안내</span>
      </nav>

      <header className="hero page-intro"><span className="page-intro-icon"><UiIcon name="users"/></span>
        <span className="eyebrow">2027년 홀수년 기준 · 연 나이 = 2027 - 출생연도</span>
        <h1>나이별 건강검진 안내</h1>
        <p className="lead">
          2027년은 홀수년이므로 2년 주기 항목은 홀수년 출생자가 대상입니다. 연령대와 성별을
          고르면 해당 세대의 0원·10%·추가 검사 기준을 볼 수 있습니다.
        </p>
      </header>

      <section className="panel">
        <h2>검진받을 분의 연령대를 선택하세요</h2>
        <div className="age-directory">{[...new Set(AGE_GROUPS.map(g=>g.decade))].map(decade=><section className="age-row" key={decade}><h3><UiIcon name="users"/>{decade}대</h3><div>{AGE_GROUPS.filter(g=>g.decade===decade).map(g=><Link key={g.slug} href={'/ages/'+g.slug} className="age-option"><UiIcon name="user"/><span><strong>{g.sexLabel}</strong><small>{Math.min(...g.oddBirthYearsIn2027,...g.evenBirthYearsIn2027)}~{Math.max(...g.oddBirthYearsIn2027,...g.evenBirthYearsIn2027)}년생</small></span><UiIcon name="chevron-right"/></Link>)}</div></section>)}</div>
      </section>

      <div className="disclaimer-box">{DISCLAIMER_TEXT}</div>
    </>
  );
}
