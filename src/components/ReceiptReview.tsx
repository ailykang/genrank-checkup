'use client';
import {useState,useEffect} from 'react';
import type {GenrankLiveData} from '@/lib/genrank-api';
import {evaluateCheckup2027,type Sex} from '@/lib/checkup-rules';
import {getRegionalHiraStats,formatRegionalPrice} from '@/lib/hira-regional';
import {compareIds,type ReceiptItem} from '@/lib/receipt';
type Saved={key:string;week:string;ids:string[];birth:number;sex:Sex};
const STORE='genrank-receipt-v1';
export function ReceiptReview({data}:{data:GenrankLiveData}){
 const all=data.questions.flatMap(q=>q.answers.filter(a=>a.receiptItems.length).map(a=>({...a,title:q.title,slug:q.slug,url:q.genrankUrl,week:q.weekStart})));
 const fit=(a:typeof all[number])=> (a.receiptItems.some(i=>i.rule)?10:0)+(a.receiptItems.some(i=>i.code)?10:0)+a.receiptItems.length; const choices=[...all.filter(a=>a.slug.includes('good-prices')).sort((a,b)=>fit(b)-fit(a)),...all.filter(a=>!a.slug.includes('good-prices')).sort((a,b)=>fit(b)-fit(a))];
 const [index,setIndex]=useState(0),[birth,setBirth]=useState(1985),[sex,setSex]=useState<Sex>('female'),[done,setDone]=useState(false),[saved,setSaved]=useState<Saved|null>(null),[amounts,setAmounts]=useState<Record<string,string>>({}),[region,setRegion]=useState('national'),[copied,setCopied]=useState(false),[centerChecks,setCenterChecks]=useState<Record<string,string>>({});
 const answer=choices[index];const key=answer?answer.slug+'|'+answer.modelId:'';
 const items=answer?.receiptItems??[];const valid=Number.isInteger(birth)&&birth>=1920&&birth<=2010;
 const e=evaluateCheckup2027({birthYear:valid?birth:1985,sex,isNonOfficeWorker:false,isHighRiskLiverOrLung:false});
 const covered=[...e.freeItems,...e.copay10Items];
 useEffect(()=>{try{const raw=localStorage.getItem(STORE);if(raw){const s=JSON.parse(raw) as Saved;setSaved(s);setBirth(s.birth);setSex(s.sex);const j=choices.findIndex(a=>a.slug+'|'+a.modelId===s.key);if(j>=0)setIndex(j);}}catch{}},[]);
 const match=(i:ReceiptItem)=>covered.some(c=>c.id===i.rule);
 const ask=(i:ReceiptItem)=>!match(i)?'의료진에게 필요성과 별도 비용을 확인하세요.':i.id==='colon'?'공단 분변잠혈검사 대상인지, 양성 시 내시경 조건과 비용을 확인하세요.':i.id==='blood'?'공단 공통 혈액검사와 같은 항목인지 확인하세요.':'공단 검진과 같은 검사인지, 부담금과 추가 비용을 확인하세요.';
 const delta=saved&&saved.key===key&&saved.week!==answer?.week?compareIds(saved.ids,items.map(i=>i.id)):null;
 return <section className="receipt-experience">
 <p className="receipt-eyebrow">예약 전, 한 장으로 확인 <a href="https://www.genrank.com">출처: GenRank.com</a></p>
 <h1>검진 견적서,<br/>결제하기 전에.</h1><p className="receipt-intro">AI가 소개한 검진을 내 공단 검진과 대조해 보세요.</p>
 <article className="receipt-paper">
 <div className="receipt-head"><strong>검진 확인서</strong><small>CHECK / 2027</small></div>
 <p className="receipt-origin">{answer?.title??'측정 답변 없음'}</p><p className="receipt-meta">{answer?.modelName} · {answer?.week} · {data.statusLabel}</p><p className="receipt-meta">231편 분석: 국가검진 단어 미언급 95편. 검사 필요성 판단과는 별개입니다.</p>
 <div className="receipt-profile"><label>출생연도<input type="number" min="1920" max="2010" value={birth||''} onChange={ev=>{setBirth(Number(ev.target.value));setDone(false);}}/></label><label>성별<select value={sex} onChange={ev=>{setSex(ev.target.value as Sex);setDone(false);}}><option value="female">여성</option><option value="male">남성</option></select></label></div>
 <ul className="receipt-lines">{(done?items:items.slice(0,3)).map(i=><li key={i.id}><div><strong>{i.name}</strong>{done&&<p>{ask(i)}</p>}</div><span className={done&&match(i)?'receipt-match':''}>{done?(match(i)?'공단 확인':'별도 확인'):'—'}</span></li>)}{!done&&items.length>3&&<li><small>외 {items.length-3}개 검사명</small></li>}</ul>
 <p className="receipt-note">AI 답변에 나온 검사명이며 실제 병원 견적은 아닙니다.</p>
 {!done?<button className="receipt-cta" disabled={!answer||!valid} onClick={()=>setDone(true)}>이 검진 견적, 확인하기 →</button>:<>
 <h2 className="receipt-result" aria-live="polite">예약할 때 이 질문부터.</h2><p className="receipt-note">현행 기준의 2027년 적용 예시이며 공단 조회로 확정하세요. 검사 제외 권고가 아닙니다.</p>
 <button className="receipt-cta" onClick={async()=>{try{await navigator.clipboard.writeText(items.map(i=>i.name+': '+ask(i)).join('\n'));setCopied(true);}catch{setCopied(false);}}}>{copied?'질문 복사 완료':'병원에 물어볼 질문 복사'}</button>
 <details className="receipt-detail"><summary>실제 견적 금액과 심평원 통계 비교</summary><label>지역<select value={region} onChange={ev=>setRegion(ev.target.value)}><option value="national">전국</option><option value="incheon">인천</option></select></label>{items.map(i=>{const stat=i.code?getRegionalHiraStats(i.code,region):null;return <div className="receipt-amount" key={i.id}><label>{i.name}<input type="number" min="0" placeholder="직접 입력 / 원" value={amounts[i.id]??''} onChange={ev=>{const v=ev.target.value;if(v===''||Number(v)>=0)setAmounts(a=>({...a,[i.id]:v}));}}/></label>{stat&&<small>유사 명칭 코드 {i.code} 중간값 {formatRegionalPrice(stat.median)} · 2026-12-28 · 세부 검사 동일 여부 확인</small>}</div>;})}<p>직접 입력 합계: {Object.values(amounts).some(v=>v!=='')?Object.values(amounts).reduce((n,v)=>n+Number(v),0).toLocaleString('ko-KR')+'원':'미입력'}. 실제 청구금액·절감액 아님.</p><a href="https://www.data.go.kr/data/15001700/openapi.do">심평원 통계 출처</a></details>
 <details className="receipt-detail"><summary>검진 뒤 처리도 편한 곳인가요?</summary><p>AI 답에 등장한 기관명 후보입니다. 병원별 실제 후처리 편의는 아직 확인되지 않았습니다. 직접 확인한 항목만 기록하세요.</p>{(answer?.receiptCenters??[]).length?(answer?.receiptCenters??[]).map(center=><div className="receipt-amount" key={center}><strong>{center}</strong>{["영수증·세부내역 발급","검진 결과 확인·재진 문의","보험 청구 서류·전자 청구"].map(task=><label key={task}>{task}<select value={centerChecks[center+task]??"unknown"} onChange={ev=>setCenterChecks(old=>({...old,[center+task]:ev.target.value}))}><option value="unknown">미확인</option><option value="easy">직접 확인: 편리</option><option value="limited">직접 확인: 제한 있음</option></select></label>)}</div>):<p>이 답변에서 기관명 후보를 식별하지 못했습니다.</p>}<p><a href="https://www.silson24.or.kr/claim/web/" target="_blank" rel="noreferrer">실손24 참여병원 공식 확인 ↗</a> · 참여 여부는 보험금 지급 보장이 아닙니다.</p></details><details className="receipt-detail"><summary>다음 주 같은 답변 비교</summary>{delta?<p>같은 질문·모델: 추가 {delta.added.length}개 / 사라진 항목 {delta.removed.length}개 (텍스트 등장 변화)</p>:<p>같은 질문·모델의 다른 측정 주에 항목 변화만 비교합니다.</p>}<button className="btn-secondary" onClick={()=>{if(!answer?.modelId)return;const value={key,week:answer.week,ids:items.map(i=>i.id),birth,sex};try{localStorage.setItem(STORE,JSON.stringify(value));setSaved(value);}catch{}}}>이 기기에만 저장</button><button className="btn-secondary" onClick={()=>{try{localStorage.removeItem(STORE);}catch{}setSaved(null);}}>저장 삭제</button><p>{saved?'저장됨 · ':''}선택과 출생연도·성별은 브라우저에만 저장됩니다.</p></details></>}
 <details className="receipt-detail"><summary>AI 답변 근거 · 다른 답변 보기</summary><label>측정 답변<select value={index} onChange={ev=>{setIndex(Number(ev.target.value));setDone(false);setAmounts({});setCopied(false);setCenterChecks({});}}>{choices.map((a,j)=><option key={j} value={j}>{a.title} · {a.modelName}</option>)}</select></label>{items.map(i=><blockquote key={i.id}>{i.quote}</blockquote>)}{answer&&<a href={answer.url}>GenRank 원 질문</a>}<p>검사 명칭이 등장한 문장을 발췌했습니다. 개인 진단 또는 의학적 권고가 아닙니다.</p></details>
 </article></section>
}
