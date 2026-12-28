import {test} from 'node:test';
import assert from 'node:assert/strict';
import {loadTemporalScreen,screenTemporalAnswers} from '../src/lib/temporal-screen';
test('231 rule-screen records, nine contextual candidates and one URL ID; full semantics pending',()=>{
 const rows=loadTemporalScreen();assert.equal(rows.length,231);assert.equal(new Set(rows.map(r=>r.hash)).size,231);
 assert.equal(rows.filter(r=>r.temporal).length,9);assert.equal(rows.filter(r=>r.urlLiteral).length,1);
 assert.equal(rows.filter(r=>r.classification==='REVIEW_REQUIRED').length,0);
 assert.equal(rows.filter(r=>r.semanticStatus==='not_full_reviewed').length,231);
 assert.equal(rows.filter(r=>r.classification==='YEAR_2026').length,4);
 assert.equal(screenTemporalAnswers([['2027 new','new','2026-12-28']])[0].classification,'REVIEW_REQUIRED');
});
