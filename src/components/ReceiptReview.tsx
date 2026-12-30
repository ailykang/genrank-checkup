'use client';
import {useState,useEffect} from 'react';
import type {GenrankLiveData} from '@/lib/genrank-api';
import {evaluateCheckup2027,OFFICIAL_SOURCES,type Sex} from '@/lib/checkup-rules';
import {getRegionalHiraStats,formatRegionalPrice} from '@/lib/hira-regional';
import {compareIds,type ReceiptItem} from '@/lib/receipt';
import {GenrankSourceList,type GenrankSourceRow} from './GenrankSourceList';
import {AFTERCARE_FIELDS,aftercareCounts,type AftercareField} from '@/lib/aftercare';
import {SILSON24_SNAPSHOT,lookupSilson24} from '@/lib/silson24-snapshot';
import {InstitutionIdentity} from './InstitutionIdentity';
import {NHIS_IDENTITY_SNAPSHOT,NHIS_HISTORICAL_SNAPSHOT} from '@/lib/nhis-identity-snapshot';
type Saved={key:string;week:string;ids:string[];birth:number;sex:Sex;nonOffice?:boolean;highRisk?:boolean;phoneChecks?:Record<string,string>;centerChecks?:Record<string,string>};
const STORE='genrank-receipt-v1';
export function ReceiptReview({data,archive}:{data:GenrankLiveData;archive:(GenrankSourceRow&{counts:Record<AftercareField,number>})[]}){
 const all=data.questions.flatMap(q=>q.answers.filter(a=>a.receiptItems.length).map(a=>({...a,title:q.title,slug:q.slug,url:q.genrankUrl,week:q.weekStart})));
 const fit=(a:typeof all[number])=> (a.receiptItems.some(i=>i.rule)?10:0)+(a.receiptItems.some(i=>i.code)?10:0)+a.receiptItems.length; const choices=[...all.filter(a=>a.slug.includes('good-prices')).sort((a,b)=>fit(b)-fit(a)),...all.filter(a=>!a.slug.includes('good-prices')).sort((a,b)=>fit(b)-fit(a))];
 const [index,setIndex]=useState(0),[birth,setBirth]=useState(1985),[sex,setSex]=useState<Sex>('female'),[nonOffice,setNonOffice]=useState(false),[highRisk,setHighRisk]=useState(false),[done,setDone]=useState(false),[saved,setSaved]=useState<Saved|null>(null),[amounts,setAmounts]=useState<Record<string,string>>({}),[region,setRegion]=useState('national'),[copied,setCopied]=useState(false),[centerChecks,setCenterChecks]=useState<Record<string,string>>({}),[phoneChecks,setPhoneChecks]=useState<Record<string,string>>({});
 const answer=choices[index];const key=answer?answer.slug+'|'+answer.modelId:'';
 const archivedTotal=archive.reduce((n,q)=>n+q.totalAnswers,0);
 const peerAnswers=data.questions.filter(q=>q.slug===answer?.slug&&q.weekStart===answer?.week).flatMap(q=>q.answers);
 const missingAdmin=AFTERCARE_FIELDS.filter(f=>!answer?.aftercareMentions.includes(f.id));
 const adminStats=aftercareCounts(peerAnswers);
 const verifiedCenters=NHIS_IDENTITY_SNAPSHOT.records.map(r=>({...r,participation:lookupSilson24(r)}));
 const listedCount=verifiedCenters.filter(r=>r.participation.status==='listed').length;
 const items=answer?.receiptItems??[];const valid=Number.isInteger(birth)&&birth>=1920&&birth<=2010;
 const e=evaluateCheckup2027({birthYear:valid?birth:1985,sex,isNonOfficeWorker:nonOffice,isHighRiskLiverOrLung:highRisk});
 const covered=[...e.freeItems,...e.copay10Items];
 useEffect(()=>{try{const raw=localStorage.getItem(STORE);if(raw){const s=JSON.parse(raw) as Saved;setSaved(s);setBirth(s.birth);setSex(s.sex);setNonOffice(s.nonOffice??false);setHighRisk(s.highRisk??false);const j=choices.findIndex(a=>a.slug+'|'+a.modelId===s.key);if(j>=0){setIndex(j);setDone(true);if(choices[j].week===s.week){setPhoneChecks(s.phoneChecks??{});setCenterChecks(s.centerChecks??{});}}}}catch{}},[]);
 const match=(i:ReceiptItem)=>covered.some(c=>c.id===i.rule);
 const ask=(i:ReceiptItem)=>!match(i)?'의료진에게 필요성과 별도 비용을 확인하세요.':i.id==='colon'?'공단 분변잠혈검사 대상인지, 양성 시 내시경 조건과 비용을 확인하세요.':i.id==='blood'?'공단 공통 혈액검사와 같은 항목인지 확인하세요.':'공단 검진과 같은 검사인지, 부담금과 추가 비용을 확인하세요.';
 const matched=items.filter(match).length;
 const priceExamples=items.flatMap(i=>{const stat=i.code?getRegionalHiraStats(i.code,region):null;return stat?.median?[{name:i.name,median:stat.median}]:[];}).slice(0,2);
 const showCore=()=>{const el=document.querySelector('.legacy-checkup');if(el instanceof HTMLDetailsElement)el.open=true;};
 const alternate=choices.find(a=>a.slug===answer?.slug&&a.week===answer?.week&&a.modelId!==answer?.modelId&&compareIds(items.map(i=>i.id),a.receiptItems.map(i=>i.id)).added.length+compareIds(items.map(i=>i.id),a.receiptItems.map(i=>i.id)).removed.length>0);
 const difference=alternate?compareIds(items.map(i=>i.id),alternate.receiptItems.map(i=>i.id)):null;
 const onlyHere=items.filter(i=>difference?.removed.includes(i.id));
 const onlyThere=alternate?.receiptItems.filter(i=>difference?.added.includes(i.id))??[];
 const answered=items.filter(i=>phoneChecks[i.id]&&phoneChecks[i.id]!=="unknown").length;
 const aftercareCount=Object.values(centerChecks).filter(x=>x==="easy"||x==="limited").length;
 const nextItem=items.find(i=>!phoneChecks[i.id]||phoneChecks[i.id]==="unknown");
 const resetChecks=()=>{setPhoneChecks({});setCenterChecks({});setAmounts({});setCopied(false)};
 const saveLocal=()=>{if(!answer?.modelId)return;const value={key,week:answer.week,ids:items.map(i=>i.id),birth,sex,nonOffice,highRisk,phoneChecks,centerChecks};try{localStorage.setItem(STORE,JSON.stringify(value));setSaved(value);}catch{}};
 const weeks=[...new Set(data.questions.map(q=>q.weekStart).filter(Boolean))].sort();
 const delta=saved&&saved.key===key&&saved.week!==answer?.week?compareIds(saved.ids,items.map(i=>i.id)):null;
 return <section className={"receipt-experience"+(done?" is-result":"")}>
 <header className="receipt-hero">
 <p className="receipt-eyebrow">예약 전, 한 장으로 확인 <a href="https://www.genrank.com">출처: GenRank.com</a></p>
 <h1>예약 전화 전에,<br/>내 검진 혜택부터.</h1><p className="receipt-intro">2027년 공단검진 0원·10% 대상과 AI가 추천한 추가검사, 검진 뒤 처리까지 한 번에 확인하세요.</p>
 <ol className="receipt-journey"><li><span>1</span>공단검진 대상 확인</li><li><span>2</span>비용·실손24 대조</li><li><span>3</span>예약 전화 질문 복사</li></ol>
 </header>
 <article className="receipt-paper">

 <div className="receipt-head"><strong>내 검진 확인표</strong><small>2027년 기준</small></div>
 {done&&<div className="receipt-result-primary"> <h2 className="receipt-result" aria-live="polite">전화 질문이 준비됐어요.</h2>
 <p className="receipt-note">검사 {items.length}개와 서류·결과지·보험 청구 질문 3개를 한 번에 복사합니다.</p><ul className="core-phone-preview"><li>{items[0]?items[0].name+": "+ask(items[0]):"검사 필요성과 비용을 확인하세요."}</li><li>{AFTERCARE_FIELDS[0].question}</li></ul>
 <button className="receipt-cta" onClick={async()=>{try{await navigator.clipboard.writeText([...items.map(i=>i.name+': '+ask(i)),...AFTERCARE_FIELDS.map(f=>f.name+': '+f.question)].join('\n'));setCopied(true);}catch{setCopied(false);}}}>{copied?'질문 복사 완료':'병원에 물어볼 질문 복사'}</button> 
 <p className="receipt-note">현행 기준의 2027년 적용 예시이며 공단 조회로 확정하세요. 검사 제외 권고가 아닙니다.</p>
</div>}
 <div className="receipt-profile"><label>출생연도<input type="number" min="1920" max="2010" value={birth||''} onChange={ev=>{setBirth(Number(ev.target.value));setDone(false);resetChecks();}}/></label><label>성별<select value={sex} onChange={ev=>{setSex(ev.target.value as Sex);setDone(false);resetChecks();}}><option value="female">여성</option><option value="male">남성</option></select></label></div>
 <div className="core-options"><label><input type="checkbox" checked={nonOffice} onChange={ev=>{setNonOffice(ev.target.checked);setDone(false);resetChecks();}}/>비사무직</label><label><input type="checkbox" checked={highRisk} onChange={ev=>{setHighRisk(ev.target.checked);setDone(false);resetChecks();}}/>간·폐암 고위험군</label></div>
 {valid&&<section className="core-benefits" aria-label="2027년 국가검진 예상 대상"><h2>내 국가검진 예상 대상</h2><div className="core-benefit-row"><b>0원 <strong>{e.freeItems.length}개</strong></b><span>{e.freeItems.map(i=>i.name).join(' · ')||'해당 없음'}</span></div><div className="core-benefit-row"><b>10% <strong>{e.copay10Items.length}개</strong></b><span>{e.copay10Items.map(i=>i.name).join(' · ')||'해당 없음'}</span></div><p>현행 기준 예상 대상 · 본인부담 10%는 면제 조건에 따라 0원. <a href={OFFICIAL_SOURCES[0].url}>공식 기준</a> · <a href="#full-checkup" onClick={showCore}>상세 조건 확인 ↗</a></p></section>}
 {done&&<div className="receipt-verdict" role="status"><div className="receipt-stamp">검산 완료</div><p>AI 답변 검사명 {items.length}개 · <a href={answer?.url}>{answer?.week} 원문 ↗</a></p><div className="receipt-totals"><div><span>공단 먼저 확인</span><b>{matched}<small>개</small></b></div><div><span>별도 확인</span><b>{items.length-matched}<small>개</small></b></div></div><p className="receipt-aftercare">검진 뒤 서류·결과·보험 청구 편의는 별도 확인</p></div>}
 {!done&&<button className="receipt-cta" disabled={!answer||!valid} onClick={()=>{setDone(true);requestAnimationFrame(()=>document.querySelector(".receipt-result-primary")?.scrollIntoView({block:"nearest",behavior:"instant"}));}}>비용·예약 전화 질문 확인 →</button>}
 <section className="core-ai-source"><h2>AI 추천 검사와 비용 비교</h2> <p className="receipt-origin">{answer?.title??'측정 답변 없음'}</p><p className="receipt-meta">{answer?.modelName} · {answer?.week} · {data.statusLabel} {answer&&<a href={answer.url}>원문 질문 ↗</a>}</p><p className="receipt-meta"><a href="#live-answer-sources">전체 {data.totals.answers}편 근거</a> · {weeks[0]}~{weeks.at(-1)}<br/>최근 주({data.latestWeek}) {data.questions.filter(q=>q.weekStart===data.latestWeek).reduce((n,q)=>n+q.answers.length,0)}편 · 이전 주 포함</p>{alternate&&<p className="receipt-insight">같은 질문·측정 주: {items.length}개 vs {alternate.receiptItems.length}개 검사명 <a href={answer?.url}>{answer?.week} 원문 ↗</a></p>}
 <p className="core-price"><strong>심평원 비급여 공개 중간값 ({region==='incheon'?'인천':'전국'}, 2026-12-28)</strong><span>{priceExamples.length?priceExamples.map(i=>i.name+' '+formatRegionalPrice(i.median)).join(' · '):'이 답에서 대조할 검사명 미확인'}</span><a href="https://www.data.go.kr/data/15001700/openapi.do">공식 통계 ↗</a> · 동일 검사·개인 청구액 아님</p><p className="receipt-note">AI 답변에 등장한 검사명이며 실제 병원 견적은 아닙니다.</p></section>
 {done&&<>
 {alternate&&difference&&<div className="receipt-action-finding"><strong>{answer?.modelName} 답에만 나온 검사명 {onlyHere.length}개</strong><p>{onlyHere.length?onlyHere.map(i=>i.name).join(' · '):'없음'}{onlyThere.length>0&&<> / {alternate.modelName} 답에만 나온 항목: {onlyThere.map(i=>i.name).join(' · ')}</>}</p><p>같은 질문의 {alternate.modelName} 답과 비교한 차이이며, 필요한 검사라고 단정하지 않습니다. <a href={answer?.url}>{answer?.week} 원문 확인 ↗</a></p></div>}
 <section className="aftercare-gap" aria-label="후처리 안내의 공백">
 <div className="aftercare-kicker">예약 뒤에도 필요한 것</div><h3>선택한 AI 답에 미등장한 확인 항목 {missingAdmin.length}개</h3>
 <div className="aftercare-tiles">{adminStats.map(f=><div key={f.id}><span>{AFTERCARE_FIELDS.find(a=>a.id===f.id)?.name}</span><b>{f.count}<small>/{f.total}편</small></b></div>)}</div>
 <p>같은 질문·같은 측정 주 답 {peerAnswers.length}편의 표현 등장 수입니다. 실제 병원 서비스 제공 여부는 아닙니다. <a href={answer?.url}>{answer?.week} 원문 ↗</a></p>
 <ul>{missingAdmin.map(f=><li key={f.id}>{f.question}</li>)}</ul>
 <p className="aftercare-source-summary"><strong>공식 기관 기록 대조 {listedCount}/{verifiedCenters.length} 일치</strong><br/>강남베드로병원 공단 2649 / 실손24 2633 주소 불일치. 나머지 포함 {verifiedCenters.length-listedCount}곳은 미확인. <a href="#aftercare-provider-proof" onClick={()=>{const el=document.getElementById("aftercare-provider-panel");if(el instanceof HTMLDetailsElement)el.open=true;}}>기관명·주소 근거 보기 ↗</a></p>
 <details className="receipt-detail"><summary>과거 {archivedTotal}편에서도 같은 안내가 있었나요?</summary>
 <p>별도 역사적 저장본(2026-09-27~12-20) · {AFTERCARE_FIELDS.map(f=>`${f.name} ${archive.reduce((n,q)=>n+q.counts[f.id],0)}/${archivedTotal}편`).join(' · ')}. 정의된 표현의 등장 수이며 전체 의미 판정이나 추천 정확도가 아닙니다.</p>
 <GenrankSourceList rows={archive} label="역사적 분모·원문·관측 주"/>
 </details>
 </section>
 <div className="receipt-next-action"><strong>{nextItem?"다음 확인: "+nextItem.name:"검사별 전화 표시 완료"}</strong><p>{nextItem?ask(nextItem):'아래에서 검진 뒤 서류·결과·보험 청구 편의를 확인하세요.'}</p><p>전화 확인 {answered}/{items.length} · 후처리 확인 {aftercareCount}건</p></div>

 <details className="receipt-detail"><summary>전화 결과 확인 표시 ({answered}/{items.length})</summary><p>병원에서 들은 답만 직접 표시하세요. 진료 판단이나 공단 확정 결과가 아닙니다.</p><ul className="receipt-lines">{items.map(i=><li key={i.id}><div><strong>{i.name}</strong><p>{ask(i)}</p><label className="phone-check-label">전화 답변<select aria-label={i.name+" 전화 답변"} value={phoneChecks[i.id]??"unknown"} onChange={ev=>setPhoneChecks(old=>({...old,[i.id]:ev.target.value}))}><option value="unknown">아직 확인 전</option><option value="공단 가능 안내">공단 가능 안내</option><option value="추가 비용 안내">추가 비용 안내</option><option value="병원 안내 받음">병원 안내 받음 (다른 답)</option></select></label></div><span className={match(i)?"receipt-match":""}>{match(i)?"공단 확인":"별도 확인"}</span></li>)}</ul></details>
 <details className="receipt-detail"><summary>실제 견적 금액과 심평원 통계 비교</summary><label>지역<select value={region} onChange={ev=>setRegion(ev.target.value)}><option value="national">전국</option><option value="incheon">인천</option></select></label>{items.map(i=>{const stat=i.code?getRegionalHiraStats(i.code,region):null;return <div className="receipt-amount" key={i.id}><label>{i.name}<input type="number" min="0" placeholder="직접 입력 / 원" value={amounts[i.id]??''} onChange={ev=>{const v=ev.target.value;if(v===''||Number(v)>=0)setAmounts(a=>({...a,[i.id]:v}));}}/></label>{stat&&<small>유사 명칭 코드 {i.code} 중간값 {formatRegionalPrice(stat.median)} · 2026-12-28 · 세부 검사 동일 여부 확인</small>}</div>;})}<p>직접 입력 합계: {Object.values(amounts).some(v=>v!=='')?Object.values(amounts).reduce((n,v)=>n+Number(v),0).toLocaleString('ko-KR')+'원':'미입력'}. 실제 청구금액·절감액 아님.</p><a href="https://www.data.go.kr/data/15001700/openapi.do">심평원 통계 출처</a></details>
 <details id="aftercare-provider-panel" className="receipt-detail"><summary>검진 뒤 처리도 편한 곳인가요? ({aftercareCount}건 확인)</summary><p>AI 답에 등장한 기관명 후보입니다. 병원별 실제 후처리 편의는 아직 확인되지 않았습니다. 직접 확인한 항목만 기록하세요.</p>{(answer?.receiptCenters??[]).length?(answer?.receiptCenters??[]).map(center=><div className="receipt-amount" key={center}><strong>{center}</strong><small className="receipt-provenance"> · <a href={answer?.url}>{answer?.week} AI 원문 ↗</a></small><InstitutionIdentity key={center} name={center}/>{["영수증·세부내역 발급","검진 결과 확인·재진 문의","보험 청구 서류·전자 청구"].map(task=><label key={task}>{task}<select value={centerChecks[center+task]??"unknown"} onChange={ev=>setCenterChecks(old=>({...old,[center+task]:ev.target.value}))}><option value="unknown">미확인</option><option value="easy">직접 확인: 편리</option><option value="limited">직접 확인: 제한 있음</option></select></label>)}</div>):<p>이 답변에서 기관명 후보를 식별하지 못했습니다.</p>}<section id="aftercare-provider-proof" className="aftercare-compare" aria-label="공식 주소 대조 기관 비교"><strong>공식 주소 대조가 가능한 보관 후보 {verifiedCenters.length}곳</strong>
 <p>현재 선택한 답의 추천이 아닙니다. 국민건강보험공단에서 기관명과 주소를 확인한 별도 후보입니다. 실손24 목록 이름·도로명주소 및 Y 기록 확인 {SILSON24_SNAPSHOT.status==='verified'?listedCount+'곳 / '+verifiedCenters.length+'곳 대조':'자료 연결 전'}.</p>
 <div className="aftercare-compare-grid">{verifiedCenters.map(r=><article key={r.name}><h3>{r.name}</h3><p>{r.address}</p><p><a href={'tel:'+r.phone}>{r.phone}</a></p><p><b>{r.participation.status==='listed'?'공식 목록에서 주소 일치 확인':'참여 여부 미확인'}</b></p>
 <p className="field-hint">공단 주소 조회: {"checkedAt" in r ? String(r.checkedAt).slice(0,10) : NHIS_IDENTITY_SNAPSHOT.checkedAt.slice(0,10)}</p>
 {r.participation.status==='listed'&&<p className="field-hint">실손24 주소: {r.participation.record.address}<br/>기록 수정일: {r.participation.record.changedAt.slice(0,4)}-{r.participation.record.changedAt.slice(4,6)}-{r.participation.record.changedAt.slice(6,8)} · openYn={r.participation.record.openYn}</p>}
 {r.participation.status!=='listed'&&SILSON24_SNAPSHOT.records.filter(x=>x.name===r.name).map(x=><p className="field-hint" key={x.address}>실손24 주소: {x.address}. 위 공단 주소와 달라 같은 기관으로 연결하지 않았어요.</p>)}<small><a href={"https://www.genrank.com/ko-kr/q/"+r.question}>{r.week} AI 원문</a> · <a href={SILSON24_SNAPSHOT.sourceUrl}>실손24 공식 자료</a></small></article>)}</div>
 <p className="field-hint">동일 기관명과 시·구·도로명·건물번호가 일치하는 자료만 사용합니다. openYn은 공식 반환 기록 값이며 실제 전자청구·검진 보험금 지급을 보장하지 않습니다. 미확인은 미참여가 아닙니다. 자료 조회일 {SILSON24_SNAPSHOT.checkedAt??'미검증'} · 공식 API 응답 {SILSON24_SNAPSHOT.retrievedRows?.toLocaleString('ko-KR')??0}행 중 지정 후보만 대조 (중복 식별자 포함).</p>
 </section><details className="receipt-detail"><summary>보관 AI 답에서 대조한 기관 8곳</summary><p>보관된 여러 측정 주의 AI 답에서 찾은 기관이며, 현재 선택한 답의 추천은 아닙니다. <a href="https://www.data.go.kr/data/15154419/openapi.do">공단 API 2026-12-30 확인 {NHIS_IDENTITY_SNAPSHOT.records.length}곳</a>, <a href="https://www.data.go.kr/data/15156506/fileData.do">공단 명단 2025-10-31 지역 대조 {NHIS_HISTORICAL_SNAPSHOT.records.length}곳</a>입니다.</p>{[...NHIS_IDENTITY_SNAPSHOT.records,...NHIS_HISTORICAL_SNAPSHOT.records].map(r=><div key={r.name}><a href={"https://www.genrank.com/ko-kr/q/"+r.question}>{r.name} · {r.week} 원문 질문 ↗</a><small className="receipt-provenance"> · {"id" in r?"공단 API 2026-12-30":"공단 명단 2025-10-31"}</small><InstitutionIdentity name={r.name}/></div>)}</details><p><a href="https://www.silson24.or.kr/claim/web/" target="_blank" rel="noreferrer">실손24 참여병원 공식 확인 ↗</a> · 참여 여부는 보험금 지급 보장이 아닙니다.</p></details><section className="receipt-saved" aria-label="전화 확인 상태 저장"><strong>다음 예약 전화 때 이어보기</strong><p>선택한 AI 답의 항목과 확인 표시만 이 기기에 저장합니다. 직접 입력한 견적 금액은 저장하지 않습니다.</p>{delta?<div><p>같은 질문·모델: {saved?.week} → {answer?.week} · <a href={answer?.url}>원문 질문 ↗</a></p><p>새로 등장한 검사명: {items.filter(i=>delta.added.includes(i.id)).map(i=>i.name).join(' · ')||'없음'} · 다시 확인할 항목 {delta.added.length}개</p><p>사라진 검사명 {delta.removed.length}개. 의료 필요 여부나 비용이 바뀌었다는 의미는 아닙니다.</p></div>:<p>{saved&&saved.key===key ? '같은 질문·모델 저장됨 · '+saved.week:'다음 측정 주에 같은 질문·모델의 새 검사명과 확인 항목을 비교할 수 있습니다.'}</p>}<button className="btn-secondary" onClick={saveLocal}>이 기기에만 저장</button><button className="btn-secondary" onClick={()=>{try{localStorage.removeItem(STORE);}catch{}setSaved(null);resetChecks();}}>저장 삭제</button></section></>}
 <details className="receipt-detail"><summary>AI 답변 근거 · 다른 답변 보기</summary>{alternate&&<div className="receipt-source-contrast"><strong>동일 질문·측정 주의 실제 답변 비교</strong><p>{answer?.modelName}: {items.map(i=>i.name).join(" · ")}</p><p>{alternate.modelName}: {alternate.receiptItems.map(i=>i.name).join(" · ")}</p><p>등록된 검사명 패턴의 등장 여부만 비교했습니다.</p><button className="btn-secondary" onClick={()=>{setIndex(choices.indexOf(alternate));setDone(false);setAmounts({});setCopied(false);setCenterChecks({});setPhoneChecks({});}}>이 AI 답변으로 확인</button></div>}<label>측정 답변<select value={index} onChange={ev=>{setIndex(Number(ev.target.value));setDone(false);setAmounts({});setCopied(false);setCenterChecks({});setPhoneChecks({});}}>{choices.map((a,j)=><option key={j} value={j}>{a.title} · {a.modelName}</option>)}</select></label>{items.map(i=><blockquote key={i.id}>{i.quote}</blockquote>)}{answer&&<a href={answer.url}>GenRank 원 질문</a>}<p>검사 명칭이 등장한 문장을 발췌했습니다. 개인 진단 또는 의학적 권고가 아닙니다.</p></details>
 </article></section>
}
