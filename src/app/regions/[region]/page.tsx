import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { JsonLd } from '@/components/JsonLd';
import { RegionInstitutionList } from '@/components/RegionInstitutionList';
import { DISCLAIMER_TEXT, NHIS_CALL_CENTER } from '@/lib/checkup-rules';
import {
  REGIONS,
  findRegionSummary,
  loadInstitutionsDataset,
} from '@/lib/institutions-data';
import { SITE_NAME, absoluteUrl, pageMetadata } from '@/lib/site-config';

interface RegionPageProps {
  params: Promise<{ region: string }>;
}

export function generateStaticParams() {
  return REGIONS.map((r) => ({ region: r.slug }));
}

export async function generateMetadata({
  params,
}: RegionPageProps): Promise<Metadata> {
  const { region: regionSlug } = await params;
  const region = findRegionSummary(regionSlug);
  if (!region) {
    return { title: '지역 정보를 찾을 수 없습니다' };
  }

  const generalText = region.hasGeneralData
    ? `(일반검진 ${region.generalCount.toLocaleString('ko-KR')}곳 포함)`
    : '';

  return pageMetadata({
    title: `${region.name} 국가건강검진 지정기관 ${region.totalCount.toLocaleString('ko-KR')}곳 현황`,
    description: `${region.name} 국가건강검진 지정기관 ${region.totalCount.toLocaleString('ko-KR')}곳${generalText}, 시군구별 기관 수 및 기관명 목록 (2025-10-31 공공데이터포털 기준).`,
    path: `/regions/${region.slug}`,
    ownImage: true,
  });
}

export default async function RegionDetailPage({ params }: RegionPageProps) {
  const { region: regionSlug } = await params;
  const dataset = loadInstitutionsDataset();
  const region = dataset.regions.find((r) => r.slug === regionSlug);

  if (!region) {
    notFound();
  }

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Dataset',
    name: `${region.name} 국가건강검진 지정기관 목록`,
    description: `${region.name} 시군구별 국가건강검진 지정기관 수와 기관명 목록 (공공데이터포털 2025-10-31 기준)`,
    url: absoluteUrl(`/regions/${region.slug}`),
    inLanguage: 'ko-KR',
    isPartOf: {
      '@type': 'WebSite',
      name: SITE_NAME,
      url: absoluteUrl('/'),
    },
    citation: 'https://www.data.go.kr/data/15156506/fileData.do',
  };

  return (
    <>
      <JsonLd data={jsonLd} />

      <nav className="breadcrumb" aria-label="현재 위치">
        <Link href="/">홈</Link>
        <span aria-hidden="true">/</span>
        <Link href="/regions">시도별 17개</Link>
        <span aria-hidden="true">/</span>
        <span>{region.name}</span>
      </nav>

      <header className="hero">
        <span className="eyebrow">공공데이터포털 · 2025-10-31 기준</span>
        <h1>{region.name} 국가건강검진 지정기관</h1>
        <p className="lead">
          {region.name}의 검진기관 수, 시군구별 분포, 기관명 목록입니다. 예약 전 내 2027년 대상
          항목을 먼저 확인하세요.
        </p>
        <div className="action-row" style={{ marginTop: 12 }}>
          <Link href="/" className="btn-primary">
            내 2027년 검진 대상·전화 질문 만들기
          </Link>
          <a href={NHIS_CALL_CENTER.tel} className="btn-secondary">
            공단 대상 조회 전화 {NHIS_CALL_CENTER.display}
          </a>
        </div>
        <p className="field-hint">
          이 데이터에는 기관 전화번호가 없어, 검진 대상 확인과 기관 안내는 {NHIS_CALL_CENTER.name}(
          {NHIS_CALL_CENTER.display})로 바로 걸 수 있게 했습니다.
        </p>
      </header>

      <section className="panel" aria-labelledby="region-summary-heading">
        <h2 id="region-summary-heading">{region.name} 요약</h2>
        <div className="metric-grid">
          <div className="metric-box">
            <div className="metric-value">
              {region.totalCount.toLocaleString('ko-KR')}곳
            </div>
            <div className="metric-label">전체 검진기관 수</div>
          </div>
          {region.hasGeneralData && (
            <div className="metric-box">
              <div className="metric-value">
                {region.generalCount.toLocaleString('ko-KR')}곳
              </div>
              <div className="metric-label">일반건강검진 기관 수</div>
            </div>
          )}
          <div className="metric-box">
            <div className="metric-value">{region.sigunguStats.length}개</div>
            <div className="metric-label">시군구 수</div>
          </div>
          <div className="metric-box">
            <div className="metric-value">2025-10-31</div>
            <div className="metric-label">공공데이터 기준일</div>
          </div>
        </div>
        <p className="field-hint">
          이 데이터에는 전화번호·주소·토요일 운영 여부가 포함되어 있지 않습니다. 상세 위치와
          예약·운영시간은 국민건강보험공단 건강iN 검진기관 찾기 또는 해당 병원에 직접 확인하세요.
        </p>
      </section>

      <section className="panel" aria-labelledby="sigungu-counts-heading">
        <h2 id="sigungu-counts-heading">시군구별 검진기관 수</h2>
        {region.sigunguStats.length > 0 ? (
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>시군구</th>
                  <th className="num">전체 검진기관</th>
                  {region.hasGeneralData && <th className="num">일반검진 기관</th>}
                </tr>
              </thead>
              <tbody>
                {region.sigunguStats.map((s) => (
                  <tr key={s.name}>
                    <td>{s.name}</td>
                    <td className="num">{s.totalCount.toLocaleString('ko-KR')}곳</td>
                    {region.hasGeneralData && (
                      <td className="num">{s.generalCount.toLocaleString('ko-KR')}곳</td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="empty-note">시군구별 집계 데이터가 없습니다.</p>
        )}
      </section>

      <section className="panel" aria-labelledby="inst-list-heading">
        <h2 id="inst-list-heading">
          {region.name} 검진기관명 목록 ({region.totalCount.toLocaleString('ko-KR')}곳)
        </h2>
        <RegionInstitutionList
          regionName={region.name}
          sigunguNames={region.sigunguNames}
          institutions={region.institutions}
          hasGeneralData={region.hasGeneralData}
        />
      </section>

      <div className="disclaimer-box">{DISCLAIMER_TEXT}</div>

      <section className="panel" aria-labelledby="other-regions-heading">
        <h2 id="other-regions-heading">다른 시도 보기</h2>
        <div className="link-grid-3">
          {dataset.regions
            .filter((r) => r.slug !== region.slug)
            .map((r) => (
              <Link key={r.slug} href={`/regions/${r.slug}`} className="nav-card">
                <span className="nav-card-title">{r.name}</span>
                <span className="nav-card-meta">
                  {r.totalCount.toLocaleString('ko-KR')}곳
                </span>
              </Link>
            ))}
        </div>
      </section>
    </>
  );
}
