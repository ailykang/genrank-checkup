import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { loadAnswersDataset, type RawAnswerTuple } from './answers-data';

export const AUDIT_RULE_VERSION = '2027-literal-v1';
const sha256 = (text: string) => createHash('sha256').update(text).digest('hex');
const reviews: Record<string, {slug:string; week:string; code:string; reason:string}> = {
  af402d0371f72918a8c54bef48c784b8291e35de80fba2caff658dabb2b037e4: {slug:'screening-centers-corporate-employee-checkups-ko', week:'2026-12-20', code:'PRIVATE_PROMOTION', reason:'민간 종합검진 행사 제목에 포함된 연도'},
  '82dcb3b4e61d7fe4a495fa817b111d054634f49e5ce770b8cc11fd66b5562b33': {slug:'health-screening-centers-offer-comprehensive-checkups-good-prices-ko', week:'2026-12-20', code:'PRIVATE_PACKAGE', reason:'민간 검진 예약상품의 연도'},
  '1cd698666c1d6a3dc4bf7ff875014942bd317b278e1ceed36020c36c2c044634': {slug:'health-checkup-best-endoscopy', week:'2026-11-29', code:'URL_ID', reason:'지도 URL의 숫자 식별번호'},
};
export function analyzeEligibilityCandidates(raw: RawAnswerTuple[]) {
  const weeks = new Map<string,number>();
  const candidates = raw.flatMap(([text,slug,week]) => {
    weeks.set(week,(weeks.get(week) ?? 0)+1);
    if (!text.includes('2027')) return [];
    const hash = sha256(text);
    const review = reviews[hash];
    const verified = review?.slug === slug && review.week === week;
    return [{hash,slug,week,code:verified ? review.code : 'REVIEW_REQUIRED',reason:verified ? review.reason : '새 후보 · 문맥 판정 필요'}];
  });
  return {
    answerCount:raw.length,
    distinctTextCount:new Set(raw.map(row=>row[0])).size,
    observedWeeks:[...weeks].sort(([a],[b])=>a.localeCompare(b)).map(([week,n])=>({week,n})),
    candidates,
    reviewedCount:candidates.filter(c=>c.code !== 'REVIEW_REQUIRED').length,
    semanticStatus:'pending' as const,
  };
}
export function loadEligibilityAudit(dataDir=path.join(process.cwd(),'data')) {
  const source=fs.readFileSync(path.join(dataDir,'answers.json'),'utf8');
  const raw=JSON.parse(source) as RawAnswerTuple[];
  const summary=analyzeEligibilityCandidates(raw);
  return {...summary, snapshotSha256:sha256(source), ruleVersion:AUDIT_RULE_VERSION,
    questions:loadAnswersDataset(dataDir).questions.map(q=>({
      ...q, candidateCount:summary.candidates.filter(c=>c.slug===q.slug).length,
      reviewedCount:summary.candidates.filter(c=>c.slug===q.slug && c.code!=='REVIEW_REQUIRED').length
    }))
  };
}
