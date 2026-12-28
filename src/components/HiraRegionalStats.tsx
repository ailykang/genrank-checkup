import {useState} from 'react';
import {HIRA_REGIONAL_SNAPSHOT, HIRA_REGIONAL_DISCLAIMER, getRegionalHiraStats, formatRegionalPrice, formatHiraDate, type HiraRegion} from '@/lib/hira-regional';
import {ADDON_COST_CATALOG} from '@/lib/hira-nonpayment';

export function HiraRegionalStats({selectedIds}:{selectedIds:ReadonlySet<string>}) {
  const [region,setRegion]=useState<HiraRegion>('national');
  const source=HIRA_REGIONAL_SNAPSHOT.source;
  const selected=ADDON_COST_CATALOG.filter(i=>selectedIds.has(i.id));
  return <section className="addon-summary-box" aria-labelledby="hira-regional-title">
    <h3 id="hira-regional-title">심평원 공개 지역 통계 비교</h3>
    <p className="field-hint">공식 응답 {source.returnedRows}개 중 10종 코드 매칭 · 기준일 {formatHiraDate(HIRA_REGIONAL_SNAPSHOT.rows[0].stdDate)}</p>
    <div role="group" aria-label="비급여 자료 지역 선택" className="tier-bar">
      <button className={'tier-btn'+(region==='national'?' is-active':'')} type="button" aria-pressed={region==='national'} onClick={()=>setRegion('national')}>전국</button>
      <button className={'tier-btn'+(region==='incheon'?' is-active':'')} type="button" aria-pressed={region==='incheon'} onClick={()=>setRegion('incheon')}>인천</button>
    </div>
    <p className="field-hint">현재 비교 범위: {region==='national'?'전국':'인천'} · 선택한 항목의 중간값 및 최저~최고 공개 통계</p>
    {selected.length ? <ul className="addon-list" style={{listStyle:'none',padding:0}} aria-live="polite">
      {selected.map(item=>{
        const stats=item.npayCd?getRegionalHiraStats(item.npayCd,region):null;
        return <li key={item.id} className="addon-item">
          <div className="addon-head"><span className="addon-name">{item.phoneLabel}</span><strong>{stats?formatRegionalPrice(stats.median):'미확인'}</strong></div>
          {stats?<p className="field-hint">중간값 · 최저~최고 {formatRegionalPrice(stats.min)} ~ {formatRegionalPrice(stats.max)}</p>:<p className="field-hint">공개 코드 미확인 또는 종류 불일치 · 병원 직접 문의</p>}
        </li>;
      })}
    </ul> : <p className="field-hint">아래에서 항목을 선택하면 해당 지역의 공개 통계를 비교할 수 있어요.</p>}
    <p className="field-hint">{HIRA_REGIONAL_DISCLAIMER}</p>
    <a href={source.portalUrl} target="_blank" rel="noopener noreferrer">심평원 공식 출처 ↗</a><details><summary>공식 검증 메타데이터</summary><p className="field-hint">getNonPaymentItemSidoCdList · stdDate={HIRA_REGIONAL_SNAPSHOT.rows[0].stdDate} · HTTP {source.httpStatus} / resultCode {source.resultCode}. 응답 전체 {source.totalCount}건 중 {source.returnedRows}건 수신.</p></details>
  </section>;
}
