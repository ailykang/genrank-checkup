import {test} from 'node:test';
import assert from 'node:assert/strict';
import {extractAftercareMention,aftercareCounts,exactInstitutionMatch,verifiedParticipation,parseSilsonResponse,roadAddressIdentity,type SilsonSnapshot} from '../src/lib/aftercare';
import {loadAnswersDataset} from '../src/lib/answers-data';
import {loadSnapshot,summarizeBulkResults} from '../src/lib/genrank-api';
test('actual stored answers, exact denominator, omission differs from participation',()=>{
 const d=summarizeBulkResults(loadSnapshot());const q=d.questions.find(q=>q.slug.includes('good-prices'))!;
 assert.equal(q.answers.length,6);assert.deepEqual(aftercareCounts(q.answers).map(x=>x.count),[0,0,0]);
 assert.equal(d.questions.flatMap(q=>q.answers).length,67);
 const archive=loadAnswersDataset();assert.equal(archive.totalAnswers,231);
 const totals=['docs','results','claim'].map(k=>archive.questions.reduce((n,q)=>n+q.aftercareCounts[k as keyof typeof q.aftercareCounts],0));
 assert.deepEqual(totals,[0,6,4]);
 assert.deepEqual(extractAftercareMention('https://example.org/실손24 영수증 필요 여부'),['docs']);
});
test('developer-only fixture: exact name+address, unknown stays unknown',()=>{
 const row={name:'테스트 전용 병원',address:'테스트시 테스트로 1',kind:'fixture',openYn:'Y',changedAt:'20261230000000'};
 const s:SilsonSnapshot={status:'verified',sourceUrl:'fixture-only',checkedAt:'2026-12-30',scope:'test only',totalCount:1,records:[row]};
 assert.equal(exactInstitutionMatch(row,{name:'테스트전용병원',address:'테스트시 테스트로 1'}),true);
 assert.equal(verifiedParticipation(s,{name:row.name,address:'테스트시 테스트로 2'}).status,'unverified');
 assert.equal(verifiedParticipation(s,{name:row.name,address:row.address}).status,'listed');
 assert.equal(verifiedParticipation({...s,records:[{...row,openYn:'UNKNOWN'}]},row).status,'unverified');
 assert.equal(verifiedParticipation({...s,status:'unavailable'},row).status,'unverified');
 assert.equal(verifiedParticipation({...s,records:[row,row]},row).status,'unverified');
});
test('documented JSON pagination envelope: object or array, failed result rejected',()=>{
 const x={recuperationInstitutionName:'테스트 전용 병원',address:'테스트시 테스트로 1',openYn:'Y'};
 const payload=(items:unknown)=>({response:{header:{resultCode:'00'},body:{pageNo:1,numOfRows:10,totalCount:1,items}}});
 assert.equal(parseSilsonResponse(payload(x))?.records.length,1);
 assert.equal(parseSilsonResponse(payload([x]))?.records.length,1);
 assert.equal(parseSilsonResponse({response:{header:{resultCode:'99'}}}),null);
});

import {NHIS_IDENTITY_SNAPSHOT,NHIS_HISTORICAL_SNAPSHOT} from '../src/lib/nhis-identity-snapshot';
import {SILSON24_SNAPSHOT,lookupSilson24} from '../src/lib/silson24-snapshot';
test('actual provider rows, conservative road match, mismatch not asserted as nonparticipation',()=>{
 assert.equal(SILSON24_SNAPSHOT.totalCount,63007);assert.equal(SILSON24_SNAPSHOT.retrievedRows,63007);
 assert.equal(SILSON24_SNAPSHOT.pages?.length,64);assert.equal(SILSON24_SNAPSHOT.uniqueProviderIds,63003);
 assert.equal(NHIS_IDENTITY_SNAPSHOT.records.length,6);assert.equal(NHIS_HISTORICAL_SNAPSHOT.records.length,2);
 const list=NHIS_IDENTITY_SNAPSHOT.records.map(r=>[r.name,lookupSilson24(r).status]);
 assert.equal(list.filter(([,s])=>s==='listed').length,4);
 assert.equal(list.find(([n])=>n==='강남베드로병원')?.[1],'unverified');
 assert.equal(list.find(([n])=>n==='비에비스나무병원')?.[1],'unverified');
 assert.equal(roadAddressIdentity('서울특별시 강남구 남부순환로 2649 병원 (도곡동)'), '서울특별시강남구남부순환로 2649');
 assert.notEqual(roadAddressIdentity('서울특별시 강남구 남부순환로 2633 (도곡동)'),roadAddressIdentity('서울특별시 강남구 남부순환로 2649 (도곡동)'));
});
