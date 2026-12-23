import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  loadInstitutionsDataset,
  matchRegionFromSidoText,
  parseCsvRows,
  parseInstitutionsCsvText,
} from '../src/lib/institutions-data';

describe('검진기관 CSV 파서 및 17개 시도 집계', () => {
  it('CSV 인용·쉼표 처리와 시도 정규화를 정확히 수행한다', () => {
    const rows = parseCsvRows('시도,시군구,기관명,일반검진\n경기도,광주시,"가나다,내과의원",Y\n광주광역시,서구,빛고을병원,N\n');
    assert.equal(rows.length, 3);
    assert.equal(rows[1][2], '가나다,내과의원');

    assert.equal(matchRegionFromSidoText('경기도')?.slug, 'gyeonggi');
    assert.equal(matchRegionFromSidoText('강원도')?.slug, 'gangwon');
    assert.equal(matchRegionFromSidoText('전라북도')?.slug, 'jeonbuk');
    assert.equal(matchRegionFromSidoText('세종특별자치시')?.slug, 'sejong');

    const parsed = parseInstitutionsCsvText(
      '시도,시군구,기관명,일반검진\n경기도,광주시,곤지암의원,Y\n광주광역시,북구,광주중앙병원,Y\n경기도,수원시,수원치과,N\n'
    );
    const gyeonggi = parsed.regions.find((r) => r.slug === 'gyeonggi');
    const gwangju = parsed.regions.find((r) => r.slug === 'gwangju');
    assert.equal(gyeonggi?.totalCount, 2);
    assert.equal(gyeonggi?.generalCount, 1);
    assert.equal(gwangju?.totalCount, 1);
    assert.equal(gwangju?.generalCount, 1);
  });

  it('실제 data/institutions.csv(CP949)에서 17개 시도 기관 수를 집계한다', () => {
    const dataset = loadInstitutionsDataset();

    assert.equal(dataset.regions.length, 17);
    assert.ok(dataset.totalInstitutions > 0, '총 검진기관 수가 0보다 커야 합니다.');

    const sumByRegion = dataset.regions.reduce((acc, r) => acc + r.totalCount, 0);
    assert.equal(sumByRegion, dataset.totalInstitutions);

    for (const region of dataset.regions) {
      assert.ok(
        region.totalCount > 0,
        `${region.name} 검진기관 수가 0보다 커야 합니다.`
      );
      assert.ok(region.sigunguStats.length > 0);
    }
  });
});

it('원본 CSV의 내원·출장 값을 일반검진 기관으로 센다', () => {
  const data = loadInstitutionsDataset();
  assert.equal(data.totalInstitutions, 25589);
  assert.equal(data.totalGeneralInstitutions, 6874);
  for (const region of data.regions) {
    assert.ok(region.generalCount > 0, `${region.slug} 일반검진 0곳`);
  }
});
