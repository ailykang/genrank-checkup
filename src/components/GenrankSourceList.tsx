/** Compact provenance for historical aggregates; all denominators have original question links. */
export type GenrankSourceRow = {slug:string; title:string; genrankUrl:string; weeks:string[]; totalAnswers:number; contribution?:string};
export function GenrankSourceList({rows,label='질문별 분모·측정 주·원문',open=false}:{rows:GenrankSourceRow[];label?:string;open?:boolean}) {
  return <details className="sub-details genrank-source-list" open={open || undefined}>
    <summary>{label} ({rows.length}개)</summary>
    <ul className="source-list-compact">{rows.map(q=><li key={q.slug}>
      <a href={q.genrankUrl} target="_blank" rel="noopener noreferrer">{q.title} · GenRank 원문 ↗</a>
      <span>관측 주: {q.weeks.join(', ')} · 분모 {q.totalAnswers}편{q.contribution ? ' · '+q.contribution : ''}</span>
    </li>)}</ul>
  </details>;
}
