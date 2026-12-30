import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {loadAnswersDataset} from '../src/lib/answers-data';
test('all archived question denominators and per-metric contributions add up',()=>{
 const d=loadAnswersDataset();
 assert.equal(d.questions.reduce((n,q)=>n+q.totalAnswers,0),d.totalAnswers);
 for(const k of ['withoutNationalCheckup','withBirthYearParity','withCancerCopay10'] as const)assert.equal(d.questions.reduce((n,q)=>n+q[k],0),d[k]);
 for(const p of d.paidItemCounts)assert.equal(d.questions.reduce((n,q)=>n+(q.paidItems.find(i=>i.key===p.key)?.count??0),0),p.count);
 for(const q of d.questions){assert.equal(q.genrankUrl,'https://www.genrank.com/ko-kr/q/'+q.slug);assert.ok(q.weeks.length)}
});
test('all historical aggregate surfaces use complete question lists rather than one representative link',()=>{
 for(const [p,pattern] of [['src/app/questions/page.tsx','dataset.questions.map'],['src/components/ContrastChart.tsx','questions.map(q=>'],['src/app/page.tsx','answersData.questions.map(q=>'],['src/components/AddonCostCalculator.tsx','rows={sourceRows}'],['src/app/methodology/page.tsx','answersData.questions.map(q=>']] as const){
  const text=fs.readFileSync(p,'utf8');assert.ok(text.includes('GenrankSourceList'));assert.ok(text.includes(pattern));
 }
});
test('saved personal state preserves task flags but not quote values',()=>{
 const s=fs.readFileSync('src/components/ReceiptReview.tsx','utf8');
 assert.ok(s.includes('birth,sex,nonOffice,highRisk,phoneChecks,centerChecks}'));
 assert.ok(s.includes('choices[j].week===s.week'));
 assert.ok(s.includes('localStorage.removeItem(STORE)'));
});
