import type { Metadata } from 'next';
import Link from 'next/link';
import { JsonLd } from '@/components/JsonLd';
import { DISCLAIMER_TEXT } from '@/lib/checkup-rules';
import { loadInstitutionsDataset } from '@/lib/institutions-data';
import { SITE_NAME, absoluteUrl } from '@/lib/site-config';

export const metadata: Metadata = {
  title: '시도별 국가건강검진 지정기관 현황 (전국 17개 시도)',
  description:
    '공공데이터포털(2025-10-31 기준) 전국 17개 시도·시군구별 국가건강검진 지정기관 수와 기관명 목록입니다. 전화·주소·토요일 운영 여부는 포함되지 않습니다.',
  alternates: {
    canonical: '/regions',
  },
};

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

      <header className="hero">
        <span className="eyebrow">공공데이터포털 · 2025-10-31 기준</span>
        <h1>시도별 국가건강검진 지정기관 ({dataset.regions.length}개 시도)</h1>
        <p className="lead">
          전국 검진기관 총 {dataset.totalInstitutions.toLocaleString('ko-KR')}곳
          {dataset.hasGeneralData
            ? ` (일반건강검진 지정 ${dataset.totalGeneralInstitutions.toLocaleString('ko-KR')}곳 포함)`
            : ''}
          을 시도·시군구별로 정리했습니다.
        </p>
      </header>

      <div className="disclaimer-box">
        <strong>데이터 범위 안내:</strong> 공공데이터포털 원본 파일(2025-10-31 기준)에는 기관명과
        지역·검진 구분만 들어 있으며, <strong>전화번호·주소·토요일 운영 여부는 없습니다.</strong>{' '}
        예약 전 국민건강보험공단 건강iN이나 해당 병원에 직접 확인하세요.
      </div>

      <section className="panel">
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>시도</th>
                <th className="num">전체 검진기관</th>
                {dataset.hasGeneralData && <th className="num">일반검진 기관</th>}
                <th className="num">시군구 수</th>
              </tr>
            </thead>
            <tbody>
              {dataset.regions.map((region) => (
                <tr key={region.slug}>
                  <td>
                    <Link href={`/regions/${region.slug}`} style={{ fontWeight: 700 }}>
                      {region.name}
                    </Link>
                  </td>
                  <td className="num">{region.totalCount.toLocaleString('ko-KR')}곳</td>
                  {dataset.hasGeneralData && (
                    <td className="num">{region.generalCount.toLocaleString('ko-KR')}곳</td>
                  )}
                  <td className="num">{region.sigunguStats.length}개</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="disclaimer-box">{DISCLAIMER_TEXT}</div>
    </>
  );
}
