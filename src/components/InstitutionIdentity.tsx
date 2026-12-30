'use client';
import {useState} from 'react';
import { SILSON24_SNAPSHOT,lookupSilson24 } from '@/lib/silson24-snapshot';
import type {LookupResult,Institution} from '@/lib/nhis-institution';
export function InstitutionIdentity({name}:{name:string}){
 const [data,setData]=useState<(LookupResult & {source?:string;historicalRegion?:string})|null>(null),[busy,setBusy]=useState(false),[confirmed,setConfirmed]=useState<Institution|null>(null);
 async function search(){
  setBusy(true);setConfirmed(null);
  try{const r=await fetch('/api/nhis-institution?'+new URLSearchParams({name}),{signal:AbortSignal.timeout(12000)});setData(await r.json());}
  catch{setData({status:'unavailable',checkedAt:new Date().toISOString(),institutions:[]});}finally{setBusy(false);}
 }
 return <div className="institution-identity"><button type="button" className="btn-secondary" onClick={search} disabled={busy}>{busy?'확인 중…':'공단 확인 자료 보기'}</button>
 {data&&<div aria-live="polite"><small><a href={data.source==="historical-list"?"https://www.data.go.kr/data/15156506/fileData.do":"https://www.data.go.kr/data/15154419/openapi.do"} target="_blank" rel="noreferrer">출처: 국민건강보험공단</a> · 자료 기준일 {new Date(data.checkedAt).toLocaleDateString('ko-KR',{timeZone:'Asia/Seoul'})}</small>
 {data.source==='historical-list'?<p>2025년 10월 31일 공단 명단에서 기관명·지역 일치: {data.historicalRegion}. 상세 주소·전화 미확인, 현재 지정 여부는 별도 확인하세요.</p>:data.status==='unavailable'?<p>저장본에서 확인되지 않은 기관입니다. 공단에 기관명과 주소를 확인하세요.</p>:data.status==='not-found'||data.status==='location-mismatch'?<p>정확히 일치하는 기관을 찾지 못했습니다. 미지정이라는 뜻은 아닙니다.</p>:<><p>{confirmed?'선택한 기관 정보': '주소를 보고 실제 방문할 기관인지 확인해 주세요.'}</p>{(confirmed?[confirmed]:data.institutions).map(i=><div key={i.id} className="institution-candidate"><strong>{i.name}</strong><p>{i.address}</p>{i.phone&&<p><a href={'tel:'+i.phone.replace(/[^0-9+]/g,'')}>{i.phone}</a></p>}{!confirmed&&<button type="button" className="btn-secondary" onClick={()=>setConfirmed(i)}>이 병원 맞아요</button>}</div>)}</>}
 {(data.source!=="verified-snapshot"||!confirmed)&&<div className="institution-next"><a className="btn-secondary" href="https://www.nhis.or.kr/" target="_blank" rel="noreferrer">공단 공식 홈페이지에서 검진기관 찾기 ↗</a><a className="btn-secondary" href="tel:15771000">공단 1577-1000 전화</a><p>“{name}의 현재 국가검진 지정 항목과 예약 가능 여부를 확인하고 싶습니다.”</p></div>}{confirmed&&<div className="aftercare-status"><strong>전자 보험청구 참여</strong><p>{lookupSilson24(confirmed).status==="listed"?"공식 참여기관 목록에서 이름·도로명주소 일치 (openYn=Y)":"공식 참여기관 자료와 주소 일치를 확인하지 못했습니다."}</p><small>{SILSON24_SNAPSHOT.checkedAt||"실측 전"} · <a href={SILSON24_SNAPSHOT.sourceUrl}>실손24 공식 데이터</a> · Y는 API 기록 값이며 실제 청구 가능 여부·지급 보장 아님</small></div>}<p>{data.source==="verified-snapshot"?"공단 API에서 확인했던 기관명·주소·전화 자료입니다.":data.source==="historical-list"?"공단 과거 명단에서 기관명과 시도·시군구만 대조했습니다.":"확인된 기관 정보가 없습니다."} 실시간 조회가 아닙니다. 현재 검진 항목 지정, 영업시간, 후처리 편의는 확인되지 않았습니다.</p></div>}</div>
}
