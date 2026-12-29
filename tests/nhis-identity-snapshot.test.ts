import {test} from 'node:test';
import assert from 'node:assert/strict';
import {lookupVerifiedSnapshot} from '../src/lib/nhis-identity-snapshot';
test('verified stored identities are narrowly matched, unknown not asserted absent',()=>{
 assert.equal(lookupVerifiedSnapshot('비에비스 나무병원').institutions[0]?.id,'11206462');
 assert.equal(lookupVerifiedSnapshot('강남베드로병원').institutions[0]?.districtCode,'680');
 assert.equal(lookupVerifiedSnapshot('없는기관').status,'unavailable');
});
