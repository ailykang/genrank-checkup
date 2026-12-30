import snapshot from '../../data/nhis-identity-verified.json';
import historical from '../../data/nhis-identity-historical.json';
import type {LookupResult} from './nhis-institution';
export const NHIS_IDENTITY_SNAPSHOT=snapshot;
export const NHIS_HISTORICAL_SNAPSHOT={...historical,records:historical.records.filter(r=>!snapshot.records.some(x=>x.name===r.name))};
export function lookupVerifiedSnapshot(name:string):LookupResult & {source:"verified-snapshot"|"historical-list"|"unknown";historicalRegion?:string}{
 const norm=(s:string)=>s.normalize('NFC').replace(/\s+/g,'');
 const matching=snapshot.records.filter(r=>norm(r.name)===norm(name));
 const institutions=matching.map(({question,week,...r})=>r);
 const old=NHIS_HISTORICAL_SNAPSHOT.records.find(r=>norm(r.name)===norm(name));
 if(institutions.length)return {status:institutions.length===1?'matched':'ambiguous',checkedAt:("checkedAt" in matching[0]&&typeof matching[0].checkedAt==="string"?matching[0].checkedAt:snapshot.checkedAt),institutions,source:'verified-snapshot'};
 if(old)return {status:'unavailable',checkedAt:historical.date,institutions:[],source:'historical-list',historicalRegion:old.region};
 return {status:'unavailable',checkedAt:snapshot.checkedAt,institutions:[],source:'unknown'};
}
