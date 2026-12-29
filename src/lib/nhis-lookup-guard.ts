import type {LookupResult} from './nhis-institution';
export const LOOKUP_TTL_MS=24*60*60*1000;
export const LOOKUP_WINDOW_MS=60*60*1000;
export const LOOKUP_WINDOW_LIMIT=30;
const norm=(s:string)=>s.normalize('NFC').replace(/\s+/g,'');
export function validateLookupRequest(params:URLSearchParams,allowed:ReadonlySet<string>):string|null{
 // Only names found in our server-owned source dataset; do not accept client location claims.
 if([...params.keys()].some(k=>k!=='name')||params.getAll('name').length!==1)return null;
 const raw=params.get('name')??'';
 if(!raw.trim()||raw.length>80||! /^[가-힣A-Za-z0-9\s·.()&+_-]+$/u.test(raw))return null;
 const exact=[...allowed].find(s=>norm(s)===norm(raw));
 return exact??null;
}
export function createLookupGuard(now=Date.now,limit=LOOKUP_WINDOW_LIMIT){
 const cache=new Map<string,{value:LookupResult;expires:number}>();
 const pending=new Map<string,Promise<LookupResult>>();
 let windowStart=now(),used=0;
 const unavailable=():LookupResult=>({status:'unavailable',checkedAt:new Date(now()).toISOString(),institutions:[]});
 return async function guarded(name:string,load:()=>Promise<LookupResult>):Promise<{result:LookupResult;limited:boolean}>{
  const t=now();const cached=cache.get(name);
  if(cached&&cached.expires>t)return {result:cached.value,limited:false};
  if(cached)cache.delete(name);
  const existing=pending.get(name);if(existing)return {result:await existing,limited:false};
  if(t-windowStart>=LOOKUP_WINDOW_MS){windowStart=t;used=0;}
  if(used>=limit)return {result:unavailable(),limited:true};
  used++;
  const promise=Promise.resolve().then(load).catch(unavailable);
  pending.set(name,promise);
  try{
   const result=await promise;
   if(result.status!=='unavailable'){
    if(cache.size>=512)cache.delete(cache.keys().next().value!);
    cache.set(name,{value:result,expires:t+LOOKUP_TTL_MS});
   }else{
    if(cache.size>=512)cache.delete(cache.keys().next().value!);
    cache.set(name,{value:result,expires:t+60_000});
   }
   return {result,limited:false};
  }finally{pending.delete(name);}
 };
}
