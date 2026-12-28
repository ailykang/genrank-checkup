import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  addDays,
  buildBulkUrl,
  fetchGenrankLive,
  loadSnapshot,
  snapshotSlugs,
  type BulkResultsResponse,
} from '../src/lib/genrank-api';

const snapshot = loadSnapshot();
const slugs = snapshotSlugs(snapshot);
const KEY = 'grk_test_dummy';

function liveBody(week: string): BulkResultsResponse {
  return {
    results: [
      {
        question: { slug: slugs[0], text: '테스트 질문' },
        week_start: week,
        models: [{ model_id: 'm1', name: '모델 하나' }],
        responses: [
          { model_id: 'm1', status: 'ok', response_text: '국가건강검진은 공단에서 무료입니다.' },
          { model_id: 'm1', status: 'failed', response_text: '' },
        ],
      },
    ],
  };
}

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

describe('GenRank API 런타임 호출과 저장본 폴백', () => {
  it('저장본은 질문 11개, 최신 측정 주 2026-12-20이다', () => {
    assert.equal(slugs.length, 11);
    assert.ok(buildBulkUrl(slugs).startsWith('https://www.genrank.com/api/v2/questions/results?slugs='));
    assert.ok(buildBulkUrl(slugs).endsWith('&language=ko'));
    assert.equal(addDays('2026-12-20', 7), '2026-12-27');
  });

  it('키가 없으면 호출하지 않고 저장본 기준으로 표시한다', async () => {
    let called = false;
    const data = await fetchGenrankLive({
      slugs,
      snapshot,
      apiKey: '  ',
      fetchImpl: (async () => {
        called = true;
        return jsonResponse({});
      }) as typeof fetch,
    });
    assert.equal(called, false);
    assert.equal(data.status, 'snapshot-no-key');
    assert.equal(data.statusLabel, '저장본 · 실시간 미연결');
    assert.equal(data.source, 'fallback');
    assert.equal(data.latencyMs, 0, '호출하지 않았으므로 지연 시간은 0');
    assert.equal(data.latestWeek, '2026-12-20');
    assert.equal(data.nextWeek, '2026-12-27');
    assert.ok(data.totals.answers > 0);
  });

  it('키가 있으면 Bearer 헤더로 실제 엔드포인트를 부르고 새 측정 주를 반영한다', async () => {
    let seenUrl = '';
    let seenAuth = '';
    const data = await fetchGenrankLive({
      slugs,
      snapshot,
      apiKey: KEY,
      fetchImpl: (async (url: string, init?: RequestInit) => {
        seenUrl = url;
        seenAuth = new Headers(init?.headers).get('Authorization') ?? '';
        return jsonResponse(liveBody('2026-12-27'));
      }) as typeof fetch,
    });
    assert.equal(seenUrl, buildBulkUrl(slugs));
    assert.equal(seenAuth, `Bearer ${KEY}`);
    assert.equal(data.status, 'live');
    assert.equal(data.statusLabel, 'LIVE · GenRank API');
    assert.equal(data.source, 'live');
    assert.ok(Number.isInteger(data.latencyMs) && data.latencyMs >= 0, '호출 지연 시간(ms)이 기록된다');
    assert.equal(data.latestWeek, '2026-12-27');
    assert.equal(data.snapshotWeek, '2026-12-20');
    assert.equal(data.totals.answers, 1, 'failed 답은 버린다');
    assert.equal(data.totals.withNationalCheckup, 1);
    assert.equal(data.questions[0].answers[0].modelName, '모델 하나');
    assert.ok(!JSON.stringify(data).includes(KEY), '결과에 키가 담기면 안 된다');
  });

  it('429·401 오류, 빈 결과, 시간 초과, 연결 실패는 모두 저장본으로 폴백한다', async () => {
    const cases: Array<[string, typeof fetch, string, RegExp]> = [
      ['429', (async () => jsonResponse({}, 429)) as typeof fetch, 'snapshot-error', /호출 한도/],
      ['401', (async () => jsonResponse({}, 401)) as typeof fetch, 'snapshot-error', /키가 거부/],
      ['빈 결과', (async () => jsonResponse({ results: [] })) as typeof fetch, 'snapshot-empty', /빈 결과/],
      [
        '시간 초과',
        ((_url: string, init?: RequestInit) =>
          new Promise((_resolve, reject) => {
            init?.signal?.addEventListener('abort', () => reject(init.signal?.reason));
          })) as typeof fetch,
        'snapshot-error',
        /초 안에 오지 않았습니다/,
      ],
      [
        '연결 실패',
        (async () => {
          throw new TypeError('fetch failed');
        }) as typeof fetch,
        'snapshot-error',
        /연결에 실패/,
      ],
    ];
    for (const [name, fetchImpl, status, message] of cases) {
      const data = await fetchGenrankLive({ slugs, snapshot, apiKey: KEY, fetchImpl, timeoutMs: 50 });
      assert.equal(data.status, status, name);
      assert.match(data.message, message, name);
      assert.equal(data.statusLabel, data.status === 'snapshot-empty' ? '저장본 · 실시간 응답 없음' : '저장본 · 실시간 오류', name);
      assert.equal(data.source, 'fallback', name);
      assert.equal(data.latestWeek, '2026-12-20', `${name}: 저장본 주를 보여 준다`);
      assert.ok(data.totals.answers > 0, `${name}: 저장본 답을 보여 준다`);
    }
  });
});
