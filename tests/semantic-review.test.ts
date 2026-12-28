import {test} from 'node:test';
import assert from 'node:assert/strict';
import {loadSemanticReview} from '../src/lib/semantic-review';
test('six reviewer ledger exactly matches 231 source hashes and preserves ambiguity',()=>{
 const review=loadSemanticReview();assert.ok(review);
 assert.equal(review.rows.length,231);
 assert.equal(new Set(review.rows.map(r=>r.hash)).size,231);
 assert.equal(new Set(review.rows.map(r=>r.reviewer)).size,6);
 assert.deepEqual(review.counts,{NOT:230,AMBIGUOUS:1,QUALIFIES:0});
 assert.equal(review.rows[30].classification,'AMBIGUOUS');
 assert.equal(review.rows[30].yearAnchor,'future-unspecified');
});
