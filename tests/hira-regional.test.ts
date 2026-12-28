import {test} from 'node:test';
import assert from 'node:assert/strict';
import {HIRA_REGIONAL_SNAPSHOT,getRegionalHiraStats,formatRegionalPrice} from '../src/lib/hira-regional';
import {ADDON_COST_CATALOG} from '../src/lib/hira-nonpayment';
test('official regional snapshot returned all 714, matched 10 unique catalog codes',()=>{
 const s=HIRA_REGIONAL_SNAPSHOT;
 assert.equal(s.source.resultCode,'00');assert.equal(s.source.returnedRows,714);assert.equal(s.source.totalCount,714);
 assert.equal(s.rows.length,10);assert.equal(new Set(s.rows.map(r=>r.code)).size,10);
 assert.deepEqual(s.rows.map(r=>r.code).sort(),ADDON_COST_CATALOG.filter(i=>i.npayCd).map(i=>i.npayCd).sort());
 for(const row of s.rows){assert.equal(row.stdDate,'20261228');for(const reg of ['national','incheon'] as const){const r=row[reg];assert.ok(r.min<=r.median && r.median<=r.max);}}
 assert.deepEqual(getRegionalHiraStats('EA0020000','incheon'),{min:50000,max:144800,avg:77266,median:70000});
});
test('unknown region/code and zero remain unverified, never zero won',()=>{
 assert.equal(getRegionalHiraStats('EA0020000','busan'),null);assert.equal(getRegionalHiraStats('unknown','national'),null);assert.equal(formatRegionalPrice(0),'미확인');assert.equal(formatRegionalPrice(null),'미확인');
});
