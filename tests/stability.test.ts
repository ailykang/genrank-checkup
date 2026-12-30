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
    const src = read('src/components/RouteLoadingNotice.tsx');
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
    assert.ok(top.includes('docs/screenshots/aftercare-first-390.png'));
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

  it('홈 헤더에서 GenRank 출처의 명시적 인접 리터럴과 관찰 범위를 노출한다', () => {
    const home=read('src/app/page.tsx');const head=home.slice(home.indexOf('<header className='),home.indexOf('</header>'));
    assert.ok(head.includes('>출처: GenRank.com</a>'));assert.ok(head.includes('국가검진 언급 없음'));assert.ok(head.includes('단어 검사'));
    assert.ok(head.includes('live.statusLabel'));
  });

  it('첫 결과 요약 카드에 전화 질문 바로 복사·보기 CTA가 있고 전화 섹션에 1:1 추가 검사 목록이 있다', () => {
    const checker = read('src/components/CheckupChecker.tsx');
    const heroIdx = checker.indexOf('className="result-hero-card"');
    const bucketsIdx = checker.indexOf('className="buckets-grid"');
    const heroSlice = checker.slice(heroIdx, bucketsIdx);
    assert.ok(heroSlice.includes('전화 질문 바로 복사'));
    assert.ok(heroSlice.includes('전화 질문 보기'));
    assert.ok(heroSlice.includes('#phone-action-section'));

    assert.ok(checker.includes('id="phone-action-section"'));
    assert.ok(checker.includes('포함된 추가 검사'));
    assert.ok(checker.includes('script-addon-chip'));
  });

  it('추가 검사 카드의 HIRA 코드·API 연동 대기 기술문구는 기본 접힘 세부 근거 안에만 배치된다', () => {
    const addon = read('src/components/AddonCostCalculator.tsx');
    const detailsIdx = addon.indexOf('심평원 비급여 연동 상태 · 항목 코드');
    assert.ok(detailsIdx > 0);
    const mainSlice = addon.slice(0, detailsIdx);
    const detailsSlice = addon.slice(detailsIdx);

    assert.ok(!mainSlice.includes('심평원 비급여 코드'), '항목 행에 HIRA 코드 기술문구가 직접 노출되지 않는다');
    assert.ok(!mainSlice.includes('readiness.statusLabel'), 'API 키 연동 대기 문구는 메인 요약에 노출되지 않는다');
    assert.ok(!mainSlice.includes('data.go.kr/15001700'), '기술 포털 URL은 메인 요약에 노출되지 않는다');
    assert.ok(detailsSlice.includes('readiness.statusLabel'), '실제 연동 상태는 기본 접힘 세부 근거에 보존된다');
    assert.ok(detailsSlice.includes('item.npayCd'), '공식 항목 코드는 기본 접힘 세부 근거에 보존된다');
    assert.ok(detailsSlice.includes('HIRA_SNAPSHOT.source.sourceUrl'), '공식 출처 URL은 보존된다');
  });
});
