'use client';
import {useState} from 'react';
import type {LookupResult,Institution} from '@/lib/nhis-institution';
export function InstitutionIdentity({name}:{name:string}){
 const [data,setData]=useState<LookupResult|null>(null),[busy,setBusy]=useState(false),[confirmed,setConfirmed]=useState<Institution|null>(null);
 async function search(){
  setBusy(true);setConfirmed(null);
  try{const r=await fetch('/api/nhis-institution?'+new URLSearchParams({name}),{signal:AbortSignal.timeout(12000)});setData(await r.json());}
  catch{setData({status:'unavailable',checkedAt:new Date().toISOString(),institutions:[]});}finally{setBusy(false);}
 }
 return <div className="institution-identity"><button type="button" className="btn-secondary" onClick={search} disabled={busy}>{busy?'확인 중…':'공단 확인 자료 보기'}</button>
 {data&&<div aria-live="polite"><small><a href="https://www.data.go.kr/data/15154419/openapi.do" target="_blank" rel="noreferrer">출처: 국민건강보험공단</a> · 저장본 확인일 {new Date(data.checkedAt).toLocaleDateString('ko-KR',{timeZone:'Asia/Seoul'})}</small>
 {data.status==='unavailable'?<p>저장본에서 확인되지 않은 기관입니다. 현재 공단 조회로 확인하세요.</p>:data.status==='not-found'||data.status==='location-mismatch'?<p>정확히 일치하는 기관을 찾지 못했습니다. 미지정이라는 뜻은 아닙니다.</p>:<><p>{confirmed?'선택한 기관 정보': '주소를 보고 실제 방문할 기관인지 확인해 주세요.'}</p>{(confirmed?[confirmed]:data.institutions).map(i=><div key={i.id} className="institution-candidate"><strong>{i.name}</strong><p>{i.address}</p>{i.phone&&<p><a href={'tel:'+i.phone.replace(/[^0-9+]/g,'')}>{i.phone}</a></p>}{!confirmed&&<button type="button" className="btn-secondary" onClick={()=>setConfirmed(i)}>이 병원 맞아요</button>}</div>)}</>}
 <p>공단 API에서 확인했던 기관명·주소·전화 자료입니다. 실시간 조회가 아닙니다. 현재 검진 항목 지정, 영업시간, 후처리 편의는 확인되지 않았습니다.</p></div>}</div>
}
