import {lookupInstitution} from '@/lib/nhis-institution';
import {loadSnapshot,summarizeBulkResults} from '@/lib/genrank-api';
import {createLookupGuard,validateLookupRequest} from '@/lib/nhis-lookup-guard';
const guard=createLookupGuard();
let allowed:Set<string>|undefined;
function allowedNames(){
 // This static server-owned list defines a finite query surface and never trusts client-provided location.
 // New live-only names are intentionally unsupported until included in an audited snapshot.
 return allowed??=new Set(summarizeBulkResults(loadSnapshot()).questions.flatMap(q=>q.answers.flatMap(a=>a.receiptCenters)));
}
export async function GET(req:Request){
 const q=new URL(req.url).searchParams;
 const name=validateLookupRequest(q,allowedNames());
 const unknown={status:'unavailable',institutions:[],checkedAt:new Date().toISOString()};
 if(!name)return Response.json(unknown,{status:400,headers:{'Cache-Control':'no-store'}});
 if(!process.env.NHIS_API_KEY)return Response.json(unknown,{headers:{'Cache-Control':'no-store'}});
 const {result,limited}=await guard(name,()=>lookupInstitution(name,process.env.NHIS_API_KEY));
 return Response.json(result,{status:limited?429:200,headers:{'Cache-Control':result.status==='unavailable'?'no-store':'public, s-maxage=3600',...(limited?{'Retry-After':'3600'}:{})}});
}
