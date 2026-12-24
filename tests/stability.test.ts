import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

const read = (rel: string) => fs.readFileSync(path.join(process.cwd(), rel), 'utf8');

describe('안정성 안내와 GenRank 링크 (소스 기준 확인)', () => {
  it('오류 화면에 안내 문구와 다시 시도 버튼이 있다', () => {
    const src = read('src/app/error.tsx');
    assert.ok(src.includes('role="alert"'));
    assert.ok(src.includes('다시 시도'));
    assert.ok(src.includes('reset()'));
  });

  it('로딩 화면이 느린 응답을 상태 문구로 알린다', () => {
    const src = read('src/app/loading.tsx');
    assert.ok(src.includes('role="status"'));
    assert.ok(src.includes('응답이 늦어지면'));
  });

  it('검진기관 검색 결과가 비면 안내와 필터 지우기 버튼이 나온다', () => {
    const src = read('src/components/RegionInstitutionList.tsx');
    assert.ok(src.includes('조건에 맞는 검진기관이 없습니다'));
    assert.ok(src.includes('검색·필터 모두 지우기'));
  });

  it('README 첫 60줄 안에 서비스 설명·실행 방법·GenRank API 경로 표가 있다', () => {
    const top = read('README.md').split('\n').slice(0, 60).join('\n');
    for (const needle of ['git clone', 'npm install', 'GENRANK_API_KEY=', 'npm run dev', 'npm test', 'npm run build', '/api/v2/questions/results', '| 경로 |']) {
      assert.ok(top.includes(needle), needle);
    }
    assert.ok(top.includes('docs/screenshots/mobile-390-home.png'));
  });

  it('홈은 입력 폼 → 판정 대조 → 차트 순서이고 카드 안에 GenRank 실측 대조가 있다', () => {
    const home = read('src/app/page.tsx');
    assert.ok(home.indexOf('<CheckupChecker') < home.indexOf('<ContrastChart />'));
    const checker = read('src/components/CheckupChecker.tsx');
    assert.ok(checker.includes('<ItemEvidence'));
    assert.ok(checker.indexOf('{afterResults}') > checker.indexOf('bucket-ineligible'));
  });

  it('질문·시도·연령 상세 페이지마다 고유 og:image 라우트가 있다', () => {
    for (const dir of ['questions/[slug]', 'regions/[region]', 'ages/[group]']) {
      assert.ok(read(`src/app/${dir}/opengraph-image.tsx`).includes('renderOgCard({'), dir);
      assert.ok(read(`src/app/${dir}/page.tsx`).includes('ownImage: true'), dir);
    }
  });

  it('홈과 푸터의 서버 렌더링 HTML에 GenRank 링크가 있다', () => {
    const home = read('src/app/page.tsx');
    assert.ok(home.includes('href={q.genrankUrl}'));
    assert.ok(home.includes('https://www.genrank.com'));
    const footer = read('src/components/SiteFooter.tsx');
    assert.ok(footer.includes('https://www.genrank.com'));
    for (const src of [home, footer]) {
      assert.ok(!src.includes("'use client'"), '링크가 서버 렌더링되려면 서버 컴포넌트여야 한다');
    }
  });
});
