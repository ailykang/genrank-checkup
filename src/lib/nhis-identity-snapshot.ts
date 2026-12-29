import snapshot from '../../data/nhis-identity-verified.json';
import type {LookupResult} from './nhis-institution';
export const NHIS_IDENTITY_SNAPSHOT=snapshot;
export function lookupVerifiedSnapshot(name:string):LookupResult{
 const norm=(s:string)=>s.normalize('NFC').replace(/\s+/g,'');
 const institutions=snapshot.records.filter(r=>norm(r.name)===norm(name)).map(({question,week,...r})=>r);
 return {status:institutions.length===1?'matched':institutions.length>1?'ambiguous':'unavailable',checkedAt:snapshot.checkedAt,institutions};
}
