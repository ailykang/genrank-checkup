import assert from 'node:assert/strict';
import {test} from 'node:test';
import {extractReceiptItems,compareIds} from '../src/lib/receipt';
import {loadSnapshot,summarizeBulkResults} from '../src/lib/genrank-api';
test('receipt retains literal source evidence and does not invent absent examination',()=>{
 const text='위내시경 및 심장초음파를 문의하세요.';
 const result=extractReceiptItems(text);
 assert.deepEqual(result.map(i=>i.id),['stomach','heart']);
 assert.ok(result.every(i=>text.includes(i.quote)));
 assert.equal(result.find(i=>i.id==='heart')?.code,'EB4320000');
});
test('stored actual GenRank answers provide receipt candidates',()=>{
 const q=summarizeBulkResults(loadSnapshot()).questions.find(q=>q.slug.includes('good-prices'));
 assert.ok(q?.answers.some(a=>a.receiptItems.length>=3));
 assert.ok(q?.answers.every(a=>a.modelId));
});
test('same-answer change uses item IDs without claiming money',()=>assert.deepEqual(compareIds(['a','b'],['b','c']),{added:['c'],removed:['a']}));
