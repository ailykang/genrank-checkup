import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createLookupGuard,validateLookupRequest,LOOKUP_WINDOW_MS} from '../src/lib/nhis-lookup-guard';
import type {LookupResult} from '../src/lib/nhis-institution';
const allowed=new Set(['테스트병원']);
test('only server-authorized exact names, no client claim params or duplication',()=>{
 assert.equal(validateLookupRequest(new URLSearchParams('name=테스트 병원'),allowed),'테스트병원');
 for(const q of ['name=다른병원','name=테스트병원&city=11','name=테스트병원&name=테스트병원','name=<bad>'])assert.equal(validateLookupRequest(new URLSearchParams(q),allowed),null);
});
test('per-process window and cache share in-flight requests and reject excess',async()=>{
 let t=0,count=0;
 const guard=createLookupGuard(()=>t,1);
 const load=async():Promise<LookupResult>=>{count++;return {status:'not-found',checkedAt:'test',institutions:[]}};
 await Promise.all([guard('a',load),guard('a',load)]);
 assert.equal(count,1);
 assert.equal((await guard('b',load)).limited,true);
 t=LOOKUP_WINDOW_MS+1;
 await guard('b',load); assert.equal(count,2);
 await guard('a',load);assert.equal(count,2);
});
