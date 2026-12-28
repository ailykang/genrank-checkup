import snapshot from '../../data/hira-regional-verified.json';
export type HiraRegion = 'national' | 'incheon';
export type HiraRegionStats = {min:number|null;max:number|null;avg:number|null;median:number|null};
export const HIRA_REGIONAL_SNAPSHOT = snapshot;
export const HIRA_REGIONAL_DISCLAIMER = '지역별 공개 통계이며 병원별 실제 청구액이나 개인 예상 비용이 아닙니다. 검사 필요성·급여 적용·별도 약제비는 의료기관에 확인하세요.';
export function getRegionalHiraStats(code:string, region:string): HiraRegionStats | null {
  if(region!=='national' && region!=='incheon') return null;
  const row=snapshot.rows.find(r=>r.code===code);
  return row?.[region] ?? null;
}
export function formatRegionalPrice(value:number|null|undefined):string {
  return typeof value==='number' && value>0 ? value.toLocaleString('ko-KR')+'원' : '미확인';
}
export function formatHiraDate(date:string):string {return date.replace(/^(\d{4})(\d{2})(\d{2})$/,'$1-$2-$3');}
