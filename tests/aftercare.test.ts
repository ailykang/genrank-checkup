import {test} from 'node:test';
import assert from 'node:assert/strict';
import {extractAftercareMention,aftercareCounts,exactInstitutionMatch,verifiedParticipation,parseSilsonResponse,type SilsonSnapshot} from '../src/lib/aftercare';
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
