import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import review from '../../data/eligibility-semantic-review.json';
import type {RawAnswerTuple} from './answers-data';
const sha=(s:Buffer|string)=>createHash('sha256').update(s).digest('hex');
export function loadSemanticReview(dataDir=path.join(process.cwd(),'data')) {
  const bytes=fs.readFileSync(path.join(dataDir,'answers.json'));
  const raw=JSON.parse(bytes.toString('utf8')) as RawAnswerTuple[];
  if (sha(bytes)!==review.snapshotSha256 || raw.length!==review.rows.length) return null;
  if(raw.some(([text,slug,week],i)=>{
    const row=review.rows[i];
    return row.index!==i || row.hash!==sha(text) || row.slug!==slug || row.week!==week;
  })) return null;
  const counts={NOT:0,AMBIGUOUS:0,QUALIFIES:0};
  for(const row of review.rows){
    if (!(row.classification in counts)) return null;
    counts[row.classification as keyof typeof counts]++;
  }
  return {...review,counts};
}
