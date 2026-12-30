import type { Metadata } from 'next';
import Link from 'next/link';
import {UiIcon} from '@/components/UiIcon';
import {RegionDirectory} from '@/components/RegionDirectory';
import { JsonLd } from '@/components/JsonLd';
import { DISCLAIMER_TEXT } from '@/lib/checkup-rules';
import { loadInstitutionsDataset } from '@/lib/institutions-data';
import { SITE_NAME, absoluteUrl, pageMetadata } from '@/lib/site-config';

export const metadata: Metadata = pageMetadata({
  title: '시도별 국가건강검진 지정기관 현황 (전국 17개 시도)',
  description: '공공데이터포털(2025-10-31 기준) 전국 17개 시도·시군구별 국가건강검진 지정기관 수와 기관명 목록입니다. 전화·주소·토요일 운영 여부는 포함되지 않습니다.',
  path: '/regions',
});

export default function RegionsIndexPage() {
  const dataset = loadInstitutionsDataset();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: '시도별 국가건강검진 지정기관 현황',
    url: absoluteUrl('/regions'),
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
        <span>시도별 17개</span>
      </nav>

      <header className="hero page-intro"><span className="page-intro-icon"><UiIcon name="map-pin"/></span>
        <span className="eyebrow">공공데이터포털 · 2025-10-31 기준</span>
        <h1>우리 지역의 검진기관 찾기</h1>
        <p className="lead">
          전국 검진기관 총 {dataset.totalInstitutions.toLocaleString('ko-KR')}곳
          {dataset.hasGeneralData
            ? ` (일반건강검진 지정 ${dataset.totalGeneralInstitutions.toLocaleString('ko-KR')}곳 포함)`
            : ''}
          을 시도·시군구별로 정리했습니다.
        </p>
      </header>

      <div className="disclaimer-box">
        <UiIcon name="info-circle"/> 기관명·지역·검진 구분을 제공해요. <strong>전화번호·주소·운영 시간은 병원이나 공단에 직접 확인하세요.</strong>
      </div>

      <section className="panel">
        <h2>전국 {dataset.totalInstitutions.toLocaleString('ko-KR')}곳</h2>
        <RegionDirectory hasGeneralData={dataset.hasGeneralData} rows={dataset.regions.map(r=>({slug:r.slug,name:r.name,totalCount:r.totalCount,generalCount:r.generalCount,districts:r.sigunguStats.length}))}/>
      </section>

      <div className="disclaimer-box">{DISCLAIMER_TEXT}</div>
    </>
  );
}
