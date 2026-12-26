import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  HIRA_OPENAPI_ENDPOINTS,
  buildHiraClassSummaryUrl,
  getConfiguredHiraApiKey,
  getHiraApiReadiness,
  parseHiraClassSummaryResponse,
} from '../src/lib/hira-api';

describe('심평원 비급여 Open API 연동 준비 (미검증 수치 비노출)', () => {
  it('HIRA_API_KEY가 없으면 pending_key 상태이며 allowPriceDisplay=false로 미검증 비용 숫자를 숨긴다', () => {
    assert.equal(getConfiguredHiraApiKey({}), null);
    const readiness = getHiraApiReadiness({});
    assert.equal(readiness.status, 'pending_key');
    assert.equal(readiness.allowPriceDisplay, false);
    assert.deepEqual(readiness.verifiedPrices, {});
  });

  it('키가 있어도 최신 동기화 검증 전에는 allowPriceDisplay=false를 유지한다', () => {
    assert.equal(getConfiguredHiraApiKey({ HIRA_API_KEY: 'dummy_key' }), 'dummy_key');
    const readiness = getHiraApiReadiness({ DATA_GO_KR_SERVICE_KEY: 'dummy_key' });
    assert.equal(readiness.status, 'fallback_unverified');
    assert.equal(readiness.allowPriceDisplay, false);
  });

  it('buildHiraClassSummaryUrl이 공식 엔드포인트와 인코딩 규칙에 맞게 URL을 생성한다', () => {
    const urlRaw = buildHiraClassSummaryUrl('EA0020000', 'abc+def/123=');
    assert.ok(urlRaw.startsWith(HIRA_OPENAPI_ENDPOINTS.classSummary));
    assert.ok(urlRaw.includes('npayCd=EA0020000'));
    assert.ok(urlRaw.includes('_type=json'));
    assert.ok(urlRaw.includes('serviceKey=abc%2Bdef%2F123%3D'));

    const urlPreEncoded = buildHiraClassSummaryUrl('EA0020000', 'abc%2Bdef');
    assert.ok(urlPreEncoded.includes('serviceKey=abc%2Bdef&'));
  });

  it('parseHiraClassSummaryResponse가 종별 응답을 정규화하고 잘못된 응답은 빈 객체로 처리한다', () => {
    const parsed = parseHiraClassSummaryResponse({
      response: {
        body: {
          items: {
            item: [
              { clCdNm: '의원', minPrc: '5000', maxPrc: '200000', avgPrc: '48261', midPrc: '50000' },
              { clCdNm: '종합병원', minPrc: 30000, maxPrc: 210000, avgPrc: 75000, midPrc: 70000 },
              { clCdNm: '기타미분류', minPrc: 1000, maxPrc: 2000, avgPrc: 1500, midPrc: 1500 },
            ],
          },
        },
      },
    });

    assert.deepEqual(parsed.clinic, { min: 5000, max: 200000, avg: 48261, median: 50000 });
    assert.deepEqual(parsed.general_hospital, { min: 30000, max: 210000, avg: 75000, median: 70000 });
    assert.equal(parsed.unknown, undefined);

    assert.deepEqual(parseHiraClassSummaryResponse(null), {});
    assert.deepEqual(parseHiraClassSummaryResponse({}), {});
  });
});
