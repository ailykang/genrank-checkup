import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { CONFIRMED_METRICS } from '../src/lib/checkup-rules';
import {
  buildShareQuery,
  decodePerson,
  encodePerson,
  parseShareQuery,
} from '../src/lib/compare';

const read = (rel: string) => fs.readFileSync(path.join(process.cwd(), rel), 'utf8');

describe('나와 가족 비교 링크', () => {
  it('출생연도·성별을 짧은 코드로 만들고 되돌린다', () => {
    assert.equal(encodePerson({ birthYear: 1987, sex: 'female' }), '1987f');
    assert.equal(encodePerson({ birthYear: 1961, sex: 'male' }), '1961m');
    assert.deepEqual(decodePerson('1987f'), { birthYear: 1987, sex: 'female' });
    assert.deepEqual(decodePerson('1961m'), { birthYear: 1961, sex: 'male' });
  });

  it('잘못된 코드와 범위 밖 출생연도는 거절한다', () => {
    for (const bad of ['', '87f', '1987x', '1987', '1987ff', '1919f', '2011m', null, undefined]) {
      assert.equal(decodePerson(bad), null, String(bad));
    }
  });

  it('공유 주소를 만들고 같은 값으로 읽는다', () => {
    const a = { birthYear: 1987, sex: 'female' as const };
    const b = { birthYear: 1961, sex: 'male' as const };
    const query = buildShareQuery(a, b);
    assert.equal(query, '?a=1987f&b=1961m');
    assert.deepEqual(parseShareQuery(query), { a, b });
  });

  it('둘 중 하나라도 잘못되면 둘 다 비운다', () => {
    assert.deepEqual(parseShareQuery('?a=1987f&b=zzzz'), { a: null, b: null });
    assert.deepEqual(parseShareQuery('?a=1987f'), { a: null, b: null });
    assert.deepEqual(parseShareQuery(''), { a: null, b: null });
  });
});

describe('대비 차트·공유 카드·정기 점검 (소스 기준 확인)', () => {
  it('차트가 기존 통계와 문자열 후보 검토를 구분한다', () => {
    const src = read('src/components/ContrastChart.tsx');
    assert.ok(src.includes('CONFIRMED_METRICS'));
    assert.ok(src.includes('dashed'));
    assert.ok(src.includes('audit.candidates.length'));
    assert.ok(src.includes('의미 판정은 검증 중'));
    assert.equal(CONFIRMED_METRICS.uniqueAnswerCount, 231);
    assert.ok(read('src/app/page.tsx').includes('<ContrastChart />'));
  });

  it('공유 카드 라우트가 1200×630 PNG로 두 곳 모두 있다', () => {
    for (const file of ['src/app/opengraph-image.tsx', 'src/app/twitter-image.tsx']) {
      const src = read(file);
      assert.ok(src.includes('width: 1200, height: 630'), file);
      assert.ok(src.includes("'image/png'"), file);
    }
    assert.ok(read('src/app/layout.tsx').includes('summary_large_image'));
  });

  it('주간 점검 워크플로가 월요일 일정과 typecheck·test·build를 돌린다', () => {
    const src = read('.github/workflows/weekly-genrank-sync.yml');
    assert.ok(src.includes("cron: '0 0 * * 1'"));
    for (const step of ['npm run typecheck', 'npm test', 'npm run build']) {
      assert.ok(src.includes(step), step);
    }
  });

  it('개인정보 안내가 비교 링크에 출생연도·성별이 담긴다고 말한다', () => {
    for (const file of ['src/components/SiteFooter.tsx', 'src/app/methodology/page.tsx', 'README.md']) {
      assert.ok(read(file).includes('비교 링크 복사하기'), file);
      assert.ok(!read(file).includes('URL에 남기지 않습니다'), file);
    }
  });
});
