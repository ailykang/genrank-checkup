"use client";
import {useState} from 'react';
import Link from 'next/link';
import {UiIcon} from './UiIcon';
type Row={slug:string;name:string;totalCount:number;generalCount:number;districts:number};
export function RegionDirectory({rows,hasGeneralData}:{rows:Row[];hasGeneralData:boolean}){
 const [query,setQuery]=useState('');
 const shown=rows.filter(r=>r.name.replace(/\s+/g,'').includes(query.trim().replace(/\s+/g,'')));
 return <><label className="directory-label" htmlFor="region-directory-search">지역을 찾아보세요</label><div className="directory-search"><UiIcon name="map-pin"/><input id="region-directory-search" type="search" placeholder="예: 인천, 서울" value={query} onChange={e=>setQuery(e.target.value)}/></div><p className="directory-count" aria-live="polite">{shown.length}개 지역</p>
 <ul className="service-directory region-directory">{shown.map(r=><li key={r.slug}><Link className="directory-row" href={'/regions/'+r.slug}><span className="directory-icon"><UiIcon name="hospital"/></span><span><strong>{r.name}</strong><small>{hasGeneralData?'일반검진 '+r.generalCount.toLocaleString('ko-KR')+'곳 · ':''}{r.districts}개 시군구</small></span><span className="region-total">{r.totalCount.toLocaleString('ko-KR')}<small>곳</small></span><UiIcon name="chevron-right"/></Link></li>)}</ul>
 {!shown.length&&<p className="empty-note" role="status">일치하는 지역이 없습니다.</p>}</>
}
