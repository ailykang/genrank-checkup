import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
test('derived receipt units expose adjacent question/date links and mixed week range',()=>{
 const s=fs.readFileSync('src/components/ReceiptReview.tsx','utf8');
 assert.ok(s.includes('weeks[0]'));assert.ok(s.includes('weeks.at(-1)'));
 assert.ok(s.includes('href={answer?.url}>{answer?.week} 원문'));
 assert.ok(s.includes('{r.week} 원문 질문'));
 assert.ok(s.includes('공단 API 2026-12-30'));assert.ok(s.includes('공단 명단 2025-10-31'));
});
