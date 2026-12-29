import snapshot from '../../data/nhis-identity-verified.json';
import historical from '../../data/nhis-identity-historical.json';
import type {LookupResult} from './nhis-institution';
export const NHIS_IDENTITY_SNAPSHOT=snapshot;
export const NHIS_HISTORICAL_SNAPSHOT=historical;
export function lookupVerifiedSnapshot(name:string):LookupResult & {source:"verified-snapshot"|"historical-list"|"unknown";historicalRegion?:string}{
 const norm=(s:string)=>s.normalize('NFC').replace(/\s+/g,'');
 const institutions=snapshot.records.filter(r=>norm(r.name)===norm(name)).map(({question,week,...r})=>r);
 const old=historical.records.find(r=>norm(r.name)===norm(name));
 if(institutions.length)return {status:institutions.length===1?'matched':'ambiguous',checkedAt:snapshot.checkedAt,institutions,source:'verified-snapshot'};
 if(old)return {status:'unavailable',checkedAt:historical.date,institutions:[],source:'historical-list',historicalRegion:old.region};
 return {status:'unavailable',checkedAt:snapshot.checkedAt,institutions:[],source:'unknown'};
}
