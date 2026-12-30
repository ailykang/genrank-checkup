'use client';
import {useEffect,useState} from 'react';
import {UiIcon} from './UiIcon';
import {AFTERCARE_FIELDS} from '@/lib/aftercare';
import {buildStages,calendarUrl,dayDifference,koreanToday,reminderCalendar,validAppointment,type Appointment} from '@/lib/checkup-reminder';
const STORE='genrank-checkup-reminder-v1';
const initial={id:'',date:'',time:'',resultDate:''};
export function CheckupReminder(){
  const [appointment,setAppointment]=useState<Appointment>(initial),[draft,setDraft]=useState<Appointment>(initial),[today,setToday]=useState(''),[status,setStatus]=useState(''),[editing,setEditing]=useState(true);
  useEffect(()=>{const refresh=()=>setToday(koreanToday());refresh();const timer=setInterval(refresh,60000);try{const raw=localStorage.getItem(STORE);if(raw){const a=JSON.parse(raw);if(validAppointment(a)){setAppointment(a);setDraft(a);setEditing(false);}}}catch{}return()=>clearInterval(timer);},[]);
  const stages=buildStages(appointment);const remaining=stages.filter(s=>s.date>=today);
  const d=appointment.date&&today?dayDifference(appointment.date,today):0;
  const next=remaining[0]??(d<0?stages.find(s=>s.id==='result'):undefined);
  const stageAction=(id:string)=>id==='d5'?{href:'#story-checkup',label:'병원에 물어볼 질문 만들기'}:id==='d3'?{href:'#story-search',label:'내 검사 이름으로 확인하기'}:id==='d1'?{href:'#checkup-cost',label:'추가 비용 확인 근거 보기'}:id==='result'?{href:'#story-checkup',label:'AI 답변·후처리 확인 질문 보기'}:null;
  const update=(key:'date'|'time'|'resultDate',value:string)=>setDraft(prev=>({...prev,[key]:value,...(key==='date'&&prev.resultDate&&prev.resultDate<value?{resultDate:''}:{})}));
  const save=()=>{const a={...draft,id:draft.id||crypto.randomUUID()};if(!validAppointment(a)||(a.date<today&&a.date!==appointment.date)){setStatus('오늘부터의 검진일을 정확히 입력해 주세요.');return;}try{localStorage.setItem(STORE,JSON.stringify(a));setAppointment(a);setDraft(a);setEditing(false);setStatus('이 기기에 일정을 저장했어요. 캘린더에도 추가해 주세요.');}catch{setStatus('기기에 저장할 수 없어요. 브라우저 저장 설정을 확인해 주세요.');}};
  const download=()=>{const url=URL.createObjectURL(new Blob([reminderCalendar(appointment,today)],{type:'text/calendar;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='checkup-reminders.ics';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);setStatus('일정 파일을 받았어요. 캘린더에 가져온 뒤 알림이 켜져 있는지 확인하세요.');};
  const deleteLocal=()=>{try{localStorage.removeItem(STORE);setAppointment(initial);setDraft(initial);setEditing(true);setStatus('이 기기의 일정을 삭제했어요. 가져온 캘린더 일정은 캘린더에서 삭제해 주세요.');}catch{setStatus('삭제하지 못했어요. 브라우저 설정을 확인해 주세요.');}};
  return <section className="home-reminder" id="checkup-reminder" aria-labelledby="checkup-reminder-title">
    <div className="reminder-heading"><span className="reminder-icon"><UiIcon name="calendar"/></span><span className="data-kicker">검진 리마인드</span></div>
    <h2 id="checkup-reminder-title">건강은 잃기 전에,<br/>검진하셔야죠?</h2>
    <p className="reminder-lead">예약한 날짜를 등록하고 검진 5일 전부터 차근차근 준비하세요.</p>
    {editing?<><div className="reminder-steps-preview"><span><strong>D-5</strong>병원 확인</span><span><strong>D-3</strong>준비 점검</span><span><strong>D-1</strong>최종 확인</span></div><form className="reminder-form" onSubmit={e=>{e.preventDefault();save();}}>
      <label htmlFor="reminder-date">예약한 검진일</label><input type="date" id="reminder-date" value={draft.date} min={(appointment.date&&appointment.date<today?appointment.date:today)||undefined} max="2100-12-31" required onChange={e=>update('date',e.target.value)}/>
      <label htmlFor="reminder-time">예약 시간 <small>(선택)</small></label><input type="time" id="reminder-time" value={draft.time} onChange={e=>update('time',e.target.value)}/>
      <label htmlFor="reminder-result">결과 확인일 <small>(선택)</small></label><input type="date" id="reminder-result" value={draft.resultDate} min={draft.date||today||undefined} max="2100-12-31" onChange={e=>update('resultDate',e.target.value)}/>
      <button className="reminder-primary" type="submit" disabled={!draft.date}><UiIcon name="calendar"/>검진일 등록하기</button>
      {appointment.date&&<button className="reminder-plain" type="button" onClick={()=>{setDraft(appointment);setEditing(false);setStatus('');}}>변경 취소</button>}
    </form></>:<>
      <div className="reminder-date-summary"><div><small>나의 검진 일정</small><strong>{appointment.date.replaceAll('-','.')} {appointment.time}</strong></div><b>{d>0?'D-'+d:d===0?'D-DAY':'검진일 경과'}</b></div>
      {next&&<div className="reminder-next"><span className="guide-kicker">{next.date===today? "오늘 할 일": "다음 할 일"} · {next.label}</span><strong>{next.title}</strong><p>{next.detail}</p>{next.id==="result"&&<ul>{AFTERCARE_FIELDS.map(f=><li key={f.id}>{f.question}</li>)}</ul>}{stageAction(next.id)&&<a href={stageAction(next.id)!.href}>{stageAction(next.id)!.label}<UiIcon name="arrow-right"/></a>}</div>}{remaining.length>0&&<><button className="reminder-primary" onClick={download}><UiIcon name="calendar"/>남은 일정 {remaining.length}개 파일로 받기</button><p className="reminder-calendar-note">지원 캘린더는 파일로 일괄 가져오고, 모바일 Google 캘린더는 아래 일정별로 추가하세요.</p></>}<ol className="reminder-timeline">{stages.map(s=><li key={s.id} className={s.date<today?'reminder-past':''}><span className="reminder-dot"/><div><small>{s.label} · {s.date.replaceAll('-','.')} {s.time?s.time:''}{s.date<today?' · 지난 일정':''}</small><strong>{s.title}</strong><p>{s.detail}</p>{stageAction(s.id)&&<a className="stage-action" href={stageAction(s.id)!.href}>{stageAction(s.id)!.label}<UiIcon name="arrow-right"/></a>}{s.date>=today&&<a href={calendarUrl(s)} target="_blank" rel="noopener noreferrer">Google 캘린더에 이 일정 추가 <UiIcon name="arrow-right"/></a>}</div></li>)}</ol>
      
      <div className="reminder-tools"><button type="button" onClick={()=>{setDraft(appointment);setEditing(true);setStatus('');}}><UiIcon name="pencil"/>일정 수정</button><button type="button" onClick={deleteLocal}>이 기기 일정 삭제</button></div>
    </>}
    {status&&<p className="reminder-status" role="status">{status}</p>}
    <details className="reminder-help"><summary>휴대폰에서 알림을 받는 방법</summary><p>일정 파일(.ics)을 지원하는 캘린더 앱에서 가져오거나, Google 캘린더 링크에서 각 일정을 저장하세요. Google 캘린더의 파일 일괄 가져오기는 컴퓨터에서 지원됩니다. <a href="https://support.google.com/calendar/answer/37118?hl=ko" target="_blank" rel="noopener noreferrer">가져오는 방법</a></p><p>가져온 뒤 알림 설정을 확인하면 캘린더 앱에서 알림을 받을 수 있어요. 홈 화면 위젯은 휴대폰에서 직접 추가해야 합니다. 사이트가 문자·DM·푸시를 직접 보내지는 않습니다. 일정을 변경·삭제하면 캘린더에서도 수정·삭제하세요.</p></details>
    <p className="reminder-privacy">검진일과 시간은 이 기기의 브라우저에만 저장됩니다. 이름, 검진결과, 연락처는 요청하지 않습니다. Google 캘린더 추가를 선택하면 해당 일정 정보는 Google 캘린더에 전달됩니다. 알림은 병원의 실제 안내를 대신하지 않습니다.</p>
  </section>;
}