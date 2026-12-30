"use client";
import {useState} from 'react';
import Link from 'next/link';
import {UiIcon} from './UiIcon';
type Row={slug:string;title:string;genrankUrl:string;weeks:string[];totalAnswers:number;withNationalCheckup:number;withoutNationalCheckup:number;withBirthYearParity:number;withCancerCopay10:number;terms?:string[]};
export function QuestionDirectory({rows}:{rows:Row[]}){
 const [query,setQuery]=useState('');
 const normalize=(v:string)=>v.toLowerCase().replace(/\s+/g,'');
 const q=normalize(query);
 const shown=rows.filter(r=>normalize(r.title+' '+(r.terms??[]).join(' ')).includes(q));
 return <><label className="directory-label" htmlFor="question-directory-search">궁금한 검진·질문을 검색하세요</label><div className="directory-search"><UiIcon name="search"/><input id="question-directory-search" type="search" placeholder="예: 위내시경, 종합검진" value={query} onChange={e=>setQuery(e.target.value)}/></div><p className="directory-count" aria-live="polite">{shown.length}개 질문</p>
 <ul className="service-directory">{shown.map(r=><li key={r.slug}><Link className="directory-row" href={'/questions/'+r.slug}><span className="directory-icon"><UiIcon name="search"/></span><span><strong>{r.title}</strong><small>답변 {r.totalAnswers}편 · 국가검진 미언급 {r.withoutNationalCheckup}편</small><small>홀짝 {r.withBirthYearParity}편 · 10% {r.withCancerCopay10}편 (단어 검사)</small></span><UiIcon name="chevron-right"/></Link><a className="directory-source" href={r.genrankUrl} target="_blank" rel="noopener noreferrer">GenRank 원 질문 · {r.weeks.join(', ')}</a></li>)}</ul>
 {!shown.length&&<p className="empty-note" role="status">찾는 질문이 없어요. 다른 검사 이름으로 검색해 보세요.</p>}</>
}
