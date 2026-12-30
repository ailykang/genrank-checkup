export const AFTERCARE_SOURCE='https://www.data.go.kr/data/15140821/openapi.do';
export const AFTERCARE_FIELDS=[
 {id:'docs',name:'영수증·세부내역 발급',question:'검진 뒤 영수증과 진료비 세부내역서를 어디서, 어떻게 발급받나요?',pattern:/영수증|진료비\s*(?:세부\s*)?내역|제증명|청구\s*서류|서류\s*발급/},
 {id:'results',name:'결과지 수령 방식',question:'검진 결과지는 모바일 또는 이메일로 받을 수 있나요? 결과 상담은 언제 가능한가요?',pattern:/결과\s*(?:발급|통보|수령|조회|전송|지\s*발급)|(?:스마트폰|모바일|문자|온라인|우편|이메일|앱).{0,35}(?:검진\s*결과|결과지|결과\s*확인)|(?:검진\s*결과|결과지|결과\s*확인).{0,35}(?:스마트폰|모바일|문자|온라인|우편|이메일|앱)/},
 {id:'claim',name:'보험 청구 안내',question:'보험 청구 대상 진료라면 전자청구가 가능한가요? 대상 여부와 필요한 서류는 별도로 확인할게요.',pattern:/실손(?:보험|24|의료보험)?|실비\s*(?:보험|청구)|보험금\s*청구|보험\s*청구|전자\s*청구|보험\s*서류|보험사\s*제출/},
] as const;
export type AftercareField = typeof AFTERCARE_FIELDS[number]['id'];
export function extractAftercareMention(text:string):AftercareField[]{
 // Ignore URLs: domains and marketing links aren't an actual administrative statement.
 const plain=text.replace(/https?:\/\/\S+/g,'');
 return AFTERCARE_FIELDS.filter(f=>f.pattern.test(plain)).map(f=>f.id);
}
export function aftercareCounts(answers:readonly {aftercareMentions:AftercareField[]}[]){
 return AFTERCARE_FIELDS.map(f=>({id:f.id,count:answers.filter(a=>a.aftercareMentions.includes(f.id)).length,total:answers.length}));
}
export type SilsonRecord={name:string;address:string;kind:string;openYn:string;changedAt:string;openDateTime?:string;page?:number};
export type SilsonSnapshot={sourceUrl:string;checkedAt:string|null;scope:string;status:'unavailable'|'verified';totalCount:number|null;records:SilsonRecord[];startedAt?:string;retrievedRows?:number;uniqueProviderIds?:number;pages?:number[];pageSize?:number;openYnCounts?:Record<string,number>;resultCode?:string|null};
/** Strict identity join: no name-only or fuzzy match, preserve address tokens and numbers. */
const normal=(s:string)=>s.normalize('NFKC').trim().replace(/\s+/g,'');
// Road-address identity retains city, district, road and numeric building token.
// Parenthetical district/building labels are not a second identity. Never discard district or building number.
export function roadAddressIdentity(address:string):string|null{
 const clean=address.normalize('NFKC').trim().replace(/\s+/g,' ');
 const m=clean.match(/^(.+?(?:로|길|대로))\s+(\d+(?:-\d+)?)(?=\s|\(|$)/u);
 return m?normal(m[1])+' '+m[2]:null;
}
export function exactInstitutionMatch(record:SilsonRecord,identity:{name:string;address:string}){
 if(!record.address||!identity.address||normal(record.name)!==normal(identity.name))return false;
 if(normal(record.address)===normal(identity.address))return true;
 const a=roadAddressIdentity(record.address),b=roadAddressIdentity(identity.address);
 return Boolean(a&&b&&a===b);
}
export function verifiedParticipation(snapshot:SilsonSnapshot,identity:{name:string;address:string}){
 if(snapshot.status!=='verified'||!snapshot.checkedAt||!identity.address)return {status:'unverified' as const,record:null};
 const matches=snapshot.records.filter(r=>exactInstitutionMatch(r,identity));
 if(matches.length!==1)return {status:'unverified' as const,record:null,reason:matches.length>1?'ambiguous':'address-or-name-mismatch'};
 // Never assume that an undocumented value or a closed record means lack of participation.
 const record=matches[0];
 return record.openYn==='Y'?{status:'listed' as const,record}:{status:'unverified' as const,record:null,reason:'non-Y'};
}
type ApiRow=Record<string,unknown>;
/** Parse documented response only. Must have successful result code and actual pagination metadata. */
export function parseSilsonResponse(raw:unknown){
 const x=raw as {response?:{header?:{resultCode?:unknown};body?:{totalCount?:unknown;pageNo?:unknown;numOfRows?:unknown;items?:unknown}}};
 const payload=x?.response??x as {header?:{resultCode?:unknown};body?:{totalCount?:unknown;pageNo?:unknown;numOfRows?:unknown;items?:unknown}};
 const b=payload?.body;
 if(!['200','00'].includes(String(payload?.header?.resultCode))||!b)return null;
 const count=Number(b.totalCount),page=Number(b.pageNo),size=Number(b.numOfRows);
 if(!Number.isInteger(count)||count<0||!Number.isInteger(page)||page<1||!Number.isInteger(size)||size<1)return null;
 const input=b.items;
 const rows=Array.isArray(input)?input:input&&typeof input==='object'?[input]:[];
 if(rows.length>size||rows.length>Math.max(0,count-(page-1)*size))return null;
 const records=rows.map((r:ApiRow)=>({name:String(r.recuperationInstitutionName??''),address:String(r.address??''),kind:String(r.recuperationInstitutionAssortmentCodeName??''),openYn:String(r.openYn??''),changedAt:String(r.lastModifiedDateTime??'')})).filter(r=>r.name&&r.address);
 return {totalCount:count,pageNo:page,numOfRows:size,records};
}
