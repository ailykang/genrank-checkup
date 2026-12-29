import {loadSnapshot,summarizeBulkResults} from '@/lib/genrank-api';
import {validateLookupRequest} from '@/lib/nhis-lookup-guard';
import {NHIS_IDENTITY_SNAPSHOT,NHIS_HISTORICAL_SNAPSHOT,lookupVerifiedSnapshot} from '@/lib/nhis-identity-snapshot';
let allowed:Set<string>|undefined;
function allowedNames(){
 return allowed??=new Set([...summarizeBulkResults(loadSnapshot()).questions.flatMap(q=>q.answers.flatMap(a=>a.receiptCenters)),...NHIS_IDENTITY_SNAPSHOT.records.map(r=>r.name),...NHIS_HISTORICAL_SNAPSHOT.records.map(r=>r.name)]);
}
export async function GET(req:Request){
 const q=new URL(req.url).searchParams;
 const name=validateLookupRequest(q,allowedNames());
 const unknown={status:'unavailable',institutions:[],checkedAt:NHIS_IDENTITY_SNAPSHOT.checkedAt,source:'unknown'};
 if(!name)return Response.json(unknown,{status:400,headers:{'Cache-Control':'no-store'}});
 return Response.json(lookupVerifiedSnapshot(name),{headers:{'Cache-Control':'public,s-maxage=86400'}});
}
