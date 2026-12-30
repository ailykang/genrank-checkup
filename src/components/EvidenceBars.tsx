type Row={label:string;count:number;highlight?:boolean};
export function EvidenceBars({total,rows}:{total:number;rows:Row[]}){
 return <div className="evidence-bars" aria-label="응답 수 비교">{rows.map((row)=><div className="evidence-bar-row" key={row.label}><div className="evidence-bar-label"><span>{row.label}</span><strong>{row.count.toLocaleString('ko-KR')}<small> / {total.toLocaleString('ko-KR')}편</small></strong></div><div className="evidence-bar-track" aria-hidden="true"><div className={row.highlight?'evidence-fill highlight':'evidence-fill'} style={{width:total?Math.min(100,row.count/total*100)+'%':'0%'}}/></div></div>)}</div>
}
