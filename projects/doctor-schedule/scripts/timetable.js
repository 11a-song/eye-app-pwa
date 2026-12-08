function orderedScheduleDoctors(){
  const order=['정진호','이택관','심종우','최한솔','이정진'];
  const rank=doctor=>{if(doctor.sortOrder!==null&&doctor.sortOrder!==undefined&&Number.isInteger(Number(doctor.sortOrder)))return Number(doctor.sortOrder);const index=order.indexOf(doctor.name.replace(/\s*원장\s*$/,'').trim());return 100000+(index<0?order.length:index);};
  return scheduleData.doctors.slice().sort((a,b)=>rank(a)-rank(b)||Number(a.id)-Number(b.id));
}
function scheduleMarker(doctor,kind,label,description){
  const labelHtml=label==='오전진료'||label==='오후진료'?`${escapeHtml(label.slice(0,2))}<br class="calendar-period-break">진료`:escapeHtml(label);
  return `<span class="calendar-work-label" style="--doctor-color:${doctorColor(doctor)}" role="img" aria-label="${escapeHtml(description)}" title="${escapeHtml(description)}"><i class="schedule-work-dot dot-${kind}" aria-hidden="true"></i>${label?`<span>${labelHtml}</span>`:''}</span>`;
}
function calendarWorkMarker(entry,date,showTime){
  if(!window.ClinicSchedule.hasClinic(entry)&&window.ClinicSchedule.hasSurgery(entry)){
    const doctor=scheduleData.doctors.find(row=>row.id===entry.doctorId),name=(doctor?.name||'원장').replace(/\s*원장\s*$/,'').trim();
    const slots=window.ClinicSchedule.slots(entry),period=slots.am==='surgery'?(slots.pm==='surgery'?'오전·오후':'오전'):'오후';
    return scheduleMarker(doctor,'surgery',showTime?'수술':`(수술)${name}`,`${name} ${period} 수술`);
  }
  if(!window.ClinicSchedule.hasClinic(entry))return '';
  const doctor=scheduleData.doctors.find(row=>row.id===entry.doctorId),hours=window.ClinicSchedule.workHours(entry,date,scheduleData.clinicHours);
  const five=hours.hours.endsWith('17:00');
  const kind=hours.label==='오전'?'am':hours.label==='오후'?'pm':'full';
  const label=hours.label==='오후'?'오후진료':hours.label==='오전'?'오전진료':five?'~5시':'종일';
  const name=(doctor?.name||'원장').replace(/\s*원장\s*$/,'').trim();
  return scheduleMarker(doctor,kind,showTime?label:name,`${doctor?.name||'원장'} · ${label}`);
}
function sortCalendarEntries(entries,date){
  const rank=entry=>['오전','오후'].includes(window.ClinicSchedule.workHours(entry,date,scheduleData.clinicHours).label)?1:0;
  return entries.slice().sort((a,b)=>rank(a)-rank(b));
}
function renderWeeklyTimetables(doctorId){
  const root=$('#doctor-timetables');
  const filter=doctorId===undefined?scheduleDoctor:doctorId;
  if(filter===null||scheduleState!=='ready'){root.innerHTML='';root.hidden=true;return;}
  const monthEnd=scheduleDateKey(new Date(calendarMonth.getFullYear(),calendarMonth.getMonth()+1,0));
  const doctors=orderedScheduleDoctors().filter(doctor=>(filter===''||doctor.id===filter)&&window.ClinicSchedule.activeOn(doctor,monthEnd)),days=[1,2,3,4,5,6],names=['월','화','수','목','금','토'];
  if(!doctors.length){root.innerHTML='';root.hidden=true;return;}
  root.hidden=false;
  root.innerHTML=`<div class="timetable-header"><h2 class="timetable-heading">정기일정표</h2>${doctorId===undefined&&scheduleDoctor&&doctors.length===1?'<button type="button" class="timetable-show-all" data-timetable-show-all>전체보기</button>':''}</div>`+doctors.map(doctor=>{
    const rules=doctor.weeklySchedules||[],name=doctor.name.replace(/\s*원장\s*$/,'').trim(),photo=doctorPhotoUrl(doctor);
    const row=period=>`<tr><th scope="row"><span>${period==='am'?'오전':'오후'}</span></th>${days.map((weekday,index)=>{
      const rule=rules.find(item=>Number(item.weekday)===weekday),slot=rule?window.ClinicSchedule.slots(rule)[period]:null,works=rule&&slot!=='none';
      if(rule&&(rule.period==='none'||(rule.am_period!=null&&rule.pm_period!=null&&slot==='none')))return '<td aria-label="일정 없음"><span class="timetable-no-work">-</span></td>';
      const end=String(rule?.end_time||(weekday===6?'17:00':'19:00')).slice(0,5);
      const detail=period==='am'?'오전':end==='17:00'?'오후 5시까지':'오후';
      const description=`${name} ${names[index]}요일 ${detail} 진료`;
      const content=!works?'<span class="timetable-no-work" aria-label="정기 진료 미등록">-</span>':slot==='surgery'?`<span class="timetable-surgery" aria-label="${escapeHtml(name+' '+names[index]+'요일 '+(period==='am'?'오전':'오후')+' 수술')}">수술</span>`:period==='pm'&&slot==='until_five'?`<span class="timetable-end-time" aria-label="${escapeHtml(description)}">~5시</span>`:scheduleMarker(doctor,'full','',description);
      return `<td>${content}</td>`;
    }).join('')}</tr>`;
    const saturday=rules.find(rule=>Number(rule.weekday)===6),weeks={first_third:'첫째·셋째',second_fourth:'둘째·넷째'}[saturday?.saturday_weeks];
    const notice=name==='정진호'?'<p class="timetable-weeks">* 월~금 제주대학교병원 외래ㆍ수술</p>':'';
    return `<article class="doctor-timetable" style="--doctor-color:${doctorColor(doctor)}"><div class="timetable-doctor"><img src="${escapeHtml(photo)}" alt="" loading="lazy"><div><small>안과전문의</small><h3>${escapeHtml(name)}</h3></div></div><div class="timetable-scroll" tabindex="0" role="region" aria-label="${escapeHtml(name)} 원장 정기 진료시간표"><table><caption class="timetable-sr-only">${escapeHtml(name)} 원장 정기 진료시간표</caption><thead><tr><th scope="col"><span class="timetable-sr-only">진료 구분</span></th>${names.map(day=>`<th scope="col">${day}</th>`).join('')}</tr></thead><tbody>${row('am')}${row('pm')}</tbody></table>${notice}${weeks?`<p class="timetable-weeks">* 토요일은 ${weeks} 주 진료</p>`:''}</div></article>`;
  }).join('');
}
