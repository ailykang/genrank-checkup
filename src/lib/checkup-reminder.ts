export type Appointment = {id:string;date:string;time:string;resultDate:string};
export type ReminderStage = {id:string;label:string;date:string;time:string;title:string;detail:string};
const timePattern=/^(?:[01]\d|2[0-3]):[0-5]\d$/;
export function validDate(s:string):boolean {
  if(!/^\d{4}-\d{2}-\d{2}$/.test(s)||s<'2020-01-01'||s>'2100-12-31')return false;
  const d=new Date(s+'T00:00:00Z');
  return !Number.isNaN(d.valueOf())&&d.toISOString().slice(0,10)===s;
}
export function shiftDate(s:string,days:number):string {
  if(!validDate(s))throw new Error('Invalid date');
  const d=new Date(s+'T00:00:00Z'); d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10);
}
export function koreanToday(now=new Date()):string {return new Date(now.valueOf()+9*3600000).toISOString().slice(0,10);}
export function dayDifference(date:string,today:string):number {return Math.round((Date.parse(date+'T00:00:00Z')-Date.parse(today+'T00:00:00Z'))/86400000);}
export function validAppointment(a:Appointment):boolean{
  return typeof a.id==='string'&&/^[a-zA-Z0-9-]{1,80}$/.test(a.id)&&validDate(a.date)&&(a.time===''||timePattern.test(a.time))&&(a.resultDate===''||(validDate(a.resultDate)&&a.resultDate>=a.date));
}
export function buildStages(a:Appointment):ReminderStage[]{
  if(!validAppointment(a))return [];
  const stages:ReminderStage[]=[
    {id:'d5',label:'5일 전',date:shiftDate(a.date,-5),time:'09:00',title:'병원에 준비사항 확인',detail:'검진 시간과 장소, 검사별 준비사항, 복용약 관련 문의를 병원에 확인하세요.'},
    {id:'d3',label:'3일 전',date:shiftDate(a.date,-3),time:'09:00',title:'준비사항 점검',detail:'병원에서 받은 안내를 다시 읽고 필요한 준비물과 확인할 사항을 챙기세요.'},
    {id:'d1',label:'1일 전',date:shiftDate(a.date,-1),time:'09:00',title:'전날 최종 확인',detail:'병원이 안내한 식사·금식·복용약 지침과 내일의 예약 시간 및 장소를 확인하세요.'},
    {id:'day',label:'검진 당일',date:a.date,time:a.time,title:'건강검진 예약일',detail:'예약 시간과 방문 장소를 확인하세요. 검사 준비는 의료기관의 안내를 따르세요.'},
  ];
  if(a.resultDate)stages.push({id:'result',label:'검진 후',date:a.resultDate,time:'09:00',title:'검진 결과 수령 확인',detail:'병원에 결과 수령 방법과 필요한 서류, 추가 설명이 필요한 항목을 확인하세요.'});
  return stages;
}
function escapeIcs(s:string){return s.replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;');}
function fold(line:string){const e=new TextEncoder();let part='',n=0;const parts:string[]=[];for(const c of line){const bytes=e.encode(c).length;if(n+bytes>75){parts.push(part);part=' ';n=1;}part+=c;n+=bytes;}parts.push(part);return parts.join('\r\n');}
function utc(date:string,time:string,addMinutes=0){return new Date(Date.parse(date+'T'+time+':00+09:00')+addMinutes*60000).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');}
function dateStamp(date:string){return date.replace(/-/g,'');}
export function stageDates(s:ReminderStage){return s.time?{start:utc(s.date,s.time),end:utc(s.date,s.time,30)}:{start:dateStamp(s.date),end:dateStamp(shiftDate(s.date,1))};}
export function calendarUrl(s:ReminderStage){const {start,end}=stageDates(s);return 'https://calendar.google.com/calendar/render?'+new URLSearchParams({action:'TEMPLATE',text:s.title,dates:start+'/'+end,details:s.detail+'\nhttps://genrank-checkup.vercel.app/#checkup-reminder',ctz:'Asia/Seoul'}).toString();}
export function reminderCalendar(a:Appointment,today=koreanToday(),now=new Date()):string{
  const stages=buildStages(a).filter(s=>s.date>=today);
  const stamp=now.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//GenRank Checkup//Checkup Reminder//KO','CALSCALE:GREGORIAN','METHOD:PUBLISH'];
  for(const s of stages){const {start,end}=stageDates(s);lines.push('BEGIN:VEVENT','UID:'+a.id+'-'+s.id+'-'+s.date+'@genrank-checkup.local','DTSTAMP:'+stamp,(s.time?'DTSTART:':'DTSTART;VALUE=DATE:')+start,(s.time?'DTEND:':'DTEND;VALUE=DATE:')+end,'SUMMARY:'+escapeIcs(s.title),'DESCRIPTION:'+escapeIcs(s.detail+'\nhttps://genrank-checkup.vercel.app/#checkup-reminder'),'CLASS:PRIVATE','BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:PT0M','DESCRIPTION:'+escapeIcs(s.title),'END:VALARM','END:VEVENT');}
  lines.push('END:VCALENDAR','');
  return lines.map(fold).join('\r\n');
}