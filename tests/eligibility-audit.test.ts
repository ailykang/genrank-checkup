import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyzeEligibilityCandidates, loadEligibilityAudit } from '../src/lib/eligibility-audit';

test('snapshot contains 231 distinct texts, 11 questions and five observed weeks',()=>{
 const a=loadEligibilityAudit();
 assert.equal(a.answerCount,231);
 assert.equal(a.distinctTextCount,231);
 assert.equal(a.questions.length,11);
 assert.equal(a.questions.reduce((n,q)=>n+q.totalAnswers,0),231);
 assert.deepEqual(a.observedWeeks.map(w=>w.n),[3,80,64,36,48]);
 assert.equal(a.candidates.length,3);
 assert.equal(a.reviewedCount,3);
 assert.equal(a.semanticStatus,'pending');
 assert.deepEqual(a.candidates.map(c=>c.code).sort(),['PRIVATE_PACKAGE','PRIVATE_PROMOTION','URL_ID']);
 assert.equal(a.questions.reduce((n,q)=>n+q.candidateCount,0),3);
});
test('unknown 2027 text requires review and is not an eligibility conclusion',()=>{
 const a=analyzeEligibilityCandidates([['2027 test','test','2026-12-28']]);
 assert.equal(a.candidates[0].code,'REVIEW_REQUIRED');
 assert.equal(a.reviewedCount,0);
 assert.equal(a.semanticStatus,'pending');
});
