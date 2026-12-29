export type Institution = {name:string;id:string;cityCode:string;districtCode:string;address:string;phone:string;kind:string};
export type LookupResult={status:'matched'|'ambiguous'|'not-found'|'location-mismatch'|'unavailable';checkedAt:string;institutions:Institution[]};
const norm=(s:string)=>s.normalize('NFC').replace(/\s+/g,'').trim();
function value(xml:string,tag:string):string{
 const m=xml.match(new RegExp('<'+tag+'(?:\\s[^>]*)?>([\\s\\S]*?)</'+tag+'>'));
 return (m?.[1]??'').replace(/&(?:amp|lt|gt|quot|apos);/g,s=>({'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&apos;':"'"}[s]??s)).trim();
}
export function parseInstitutionResponse(xml:string,name:string,city='',district='',address=''):LookupResult{
 const checkedAt=new Date().toISOString();
 const out=(status:LookupResult['status'],institutions:Institution[]=[]):LookupResult=>({status,checkedAt,institutions});
 if(value(xml,'resultCode')!=='00'||!/^\d+$/.test(value(xml,'totalCount')))return out('unavailable');
 const total=Number(value(xml,'totalCount'));
 const rows=[...xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/g)].map(m=>m[1]);
 if(total>rows.length)return out('unavailable');
 const exact=rows.map(r=>({name:value(r,'hmcNm'),id:value(r,'hmcNo'),cityCode:value(r,'siDoCd'),districtCode:value(r,'siGunGuCd'),address:value(r,'locAddr'),phone:value(r,'hmcTelNo'),kind:value(r,'ykindnm')})).filter(r=>norm(r.name)===norm(name)&&r.id&&r.address);
 if(!exact.length)return out('not-found');
 const matches=exact.filter(r=>(!city||r.cityCode===city)&&(!district||r.districtCode===district)&&(!address||norm(r.address)===norm(address)));
 if(!matches.length)return out('location-mismatch');
 // A unique name is an identity candidate until the caller confirms the displayed address.
 return out(matches.length===1?'matched':'ambiguous',matches);
}
export async function lookupInstitution(name:string,key:string|undefined,city='',district='',address='',fetcher=fetch):Promise<LookupResult>{
 const unavailable=():LookupResult=>({status:'unavailable',checkedAt:new Date().toISOString(),institutions:[]});
 if(!key||!name.trim()||name.length>80)return unavailable();
 try{
 const params=new URLSearchParams({serviceKey:decodeURIComponent(key),hmcNm:name,pageNo:'1',numOfRows:'100'});
 if(city)params.set('siDoCd',city);
 if(district)params.set('siGunGuCd',district);
 const r=await fetcher('https://apis.data.go.kr/B550928/HmcSearchService/getHmcList?'+params,{signal:AbortSignal.timeout(8000),redirect:'error',next:{revalidate:86400}} as RequestInit);
 if(!r.ok)return unavailable();
 return parseInstitutionResponse(await r.text(),name,city,district,address);
 }catch{return unavailable();}
}
