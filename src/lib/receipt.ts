export const ITEMS = [
 {id:'general',name:'일반건강검진',pattern:/일반\s*건강검진|국가\s*건강검진|공단\s*검진/,rule:'general-checkup'},
 {id:'blood',name:'기본 혈액검사',pattern:/기본\s*혈액\s*검사|공복\s*혈당/,rule:'general-checkup'},
 {id:'stomach',name:'위내시경',pattern:/위[·,\s]*대장\s*내시경|위\s*내시경/,rule:'cancer-stomach'},
 {id:'colon',name:'대장내시경',pattern:/대장\s*내시경/,rule:'cancer-colorectal'},
 {id:'heart',name:'심장초음파',pattern:/심장\s*초음파|심초음파/,code:'EB4320000'},
 {id:'thyroid',name:'갑상선초음파',pattern:/갑상선\s*초음파/,code:'EB4140000'},
 {id:'brain',name:'뇌 MRI',pattern:/뇌\s*MRI/i,code:'HE1010001'},
 {id:'sedation',name:'진정내시경 비용',pattern:/수면비|수면\s*내시경\s*(비용|약값)|진정내시경/,code:'EA0020000'}
] as const;
export type ReceiptItem={id:string;name:string;quote:string;rule?:string;code?:string};
export function extractReceiptItems(text:string):ReceiptItem[]{
 return ITEMS.flatMap(({pattern,...item})=>{
 const quote=text.split(/\n+|(?<=[.!?])\s+/).map(s=>s.trim()).find(s=>s.length<=360&&pattern.test(s));
 return quote?[{...item,quote}]:[];
 });
}
export function compareIds(before:string[],after:string[]){return {added:after.filter(x=>!before.includes(x)),removed:before.filter(x=>!after.includes(x))};}
