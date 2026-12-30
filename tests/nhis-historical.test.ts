import {test} from 'node:test';
import assert from 'node:assert/strict';
import {lookupVerifiedSnapshot,NHIS_HISTORICAL_SNAPSHOT} from '../src/lib/nhis-identity-snapshot';
test('historical matches are distinct from verified identity and do not invent address or telephone',()=>{
 assert.equal(NHIS_HISTORICAL_SNAPSHOT.records.length,2);
 for(const record of NHIS_HISTORICAL_SNAPSHOT.records){
  const v=lookupVerifiedSnapshot(record.name);assert.equal(v.source,'historical-list');assert.equal(v.checkedAt,'2025-10-31');assert.equal(v.historicalRegion,record.region);assert.deepEqual(v.institutions,[]);
 }
 assert.equal(lookupVerifiedSnapshot('비에비스나무병원').source,'verified-snapshot');
 assert.equal(lookupVerifiedSnapshot('없는기관').source,'unknown');
});
