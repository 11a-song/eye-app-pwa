function schedule() {
  return `<section class="schedule-hours-section" aria-labelledby="clinic-hours-heading"><div class="clinic-hours-tabbar"><h2 id="clinic-hours-heading" class="timetable-heading clinic-hours-title">연세제일안과 진료시간</h2></div><div class="schedule-hours-panel"><dl class="schedule-hours-list" id="schedule-hours"></dl></div></section><section class="today-clinic" aria-label="날짜별 진료 일정"><div class="clinic-day-tabs" role="tablist" aria-label="진료 날짜"><button type="button" role="tab" data-clinic-offset="0" id="clinic-day-0" aria-selected="true" aria-controls="clinic-day-panel">오늘</button><button type="button" role="tab" data-clinic-offset="1" id="clinic-day-1" aria-selected="false" aria-controls="clinic-day-panel" tabindex="-1">${clinicDateTabLabel(1)}</button><button type="button" role="tab" data-clinic-offset="2" id="clinic-day-2" aria-selected="false" aria-controls="clinic-day-panel" tabindex="-1">${clinicDateTabLabel(2)}</button></div><div id="clinic-day-panel" role="tabpanel" aria-labelledby="clinic-day-0"><div class="today-clinic-heading"><h2 id="today-clinic-title">Today</h2><div class="today-clinic-date-copy"><p id="today-clinic-date"></p><p id="today-clinic-hours"></p></div></div><div id="today-clinic-doctors" role="region" aria-label="오늘 진료 원장 · 좌우로 밀어서 보기" tabindex="0" aria-live="polite"></div></div></section><section id="monthly-schedule" class="monthly-schedule" aria-label="월별 진료 일정"><div class="monthly-schedule-content"><div class="schedule-calendar-top"><div class="schedule-month-heading"><div class="clinic-day-tabs monthly-clinic-tabs" role="tablist" aria-label="진료 월"><button type="button" role="tab" data-schedule-month="0" aria-selected="true" aria-controls="calendar">${scheduleMonthTabLabel(0)}</button><button type="button" role="tab" data-schedule-month="1" aria-selected="false" aria-controls="calendar" tabindex="-1">${scheduleMonthTabLabel(1)}</button></div><div class="calendar-head"><strong id="month-label"></strong></div></div><div class="calendar-scroll-controls"><div class="doctor-filters calendar-doctor-filters" id="doctor-filters" role="group" aria-label="원장별 일정 선택"></div></div><div class="calendar-weekdays" id="calendar-weekdays" aria-hidden="true"></div></div><section class="schedule-calendar-card"><div class="schedule-calendar-surface"><div class="calendar" id="calendar" aria-label="날짜 선택"></div></div><p class="schedule-calendar-notice"><span class="closure-badge notice-closure-badge" aria-hidden="true">휴</span> 휴진 일정은 최대한 신속히 안내드리고 있으나, 갑작스러운 사정으로 변경될 수 있으니 내원전 다시 한번 확인 부탁드립니다.</p></section></div></section><section class="schedule-install-footer" aria-label="화면 설정 및 앱 설치"><button type="button" class="schedule-install-button" data-install-app><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/></svg>앱 설치</button></section><p id="sheet-prompt" role="status" hidden>달력의 날짜를 선택하면 자세한 일정이 표시됩니다.</p><div class="schedule-sheet-backdrop" aria-hidden="true"></div><aside class="schedule-day-panel schedule-bottom-sheet" data-expanded="false" hidden aria-label="선택한 날짜의 일정"><header class="schedule-sheet-header"><button class="schedule-sheet-toggle" data-sheet-toggle type="button" aria-expanded="false" aria-controls="schedule-sheet-body" disabled><span class="schedule-sheet-handle" aria-hidden="true"></span><strong id="selected-label" hidden></strong></button><button type="button" class="schedule-sheet-close" data-sheet-close aria-label="일정 접기" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg></button></header><div class="schedule-sheet-body" id="schedule-sheet-body" inert><div id="schedule-detail" aria-live="polite"></div></div></aside>`;
}
function todayClinicRank(work){
  if(!work)return 5;
  if(work.label==='종일')return work.hours.endsWith('17:00')?1:0;
  return work.label==='오전'?2:work.label==='오후'?3:4;
}
function clinicDayDate(offset=todayDayOffset){const date=new Date(new Date().toLocaleString('en-US',{timeZone:'Asia/Seoul'}));date.setDate(date.getDate()+offset);return date;}
function clinicDateTabLabel(offset){const date=clinicDayDate(offset);return offset===0?'오늘':`${date.getMonth()+1}월 ${date.getDate()}일(${['일','월','화','수','목','금','토'][date.getDay()]})`;}
function scheduleMonthTabLabel(offset){const now=clinicDayDate(0),date=new Date(now.getFullYear(),now.getMonth()+offset,1);return `${date.getFullYear()}년 ${date.getMonth()+1}월`;}
function selectClinicDay(offset){
  if(!Number.isInteger(offset)||offset<0||offset>2)return;
  todayDayOffset=offset;renderTodaySchedule();$('#today-clinic-doctors').scrollLeft=0;
}
function handleClinicTabKey(event){
  if(['ArrowLeft','ArrowRight','Home','End'].includes(event.key)&&event.target?.closest?.('[data-schedule-month]')){
    const now=clinicDayDate(0),current=calendarMonth.getFullYear()*12+calendarMonth.getMonth()-now.getFullYear()*12-now.getMonth();
    const offset=event.key==='Home'?0:event.key==='End'?1:current===0?1:0;
    event.preventDefault();selectScheduleMonth(offset);$(`[data-schedule-month="${offset}"]`).focus({preventScroll:true});return true;
  }
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)||!event.target?.closest?.('[data-clinic-offset]'))return false;
  const offset=event.key==='Home'?0:event.key==='End'?2:(todayDayOffset+(event.key==='ArrowRight'?1:2))%3;
  event.preventDefault();selectClinicDay(offset);$(`[data-clinic-offset="${offset}"]`).focus({preventScroll:true});return true;
}
function renderTodaySchedule(date=clinicDayDate()){
  $('#clinic-day-panel').setAttribute('aria-labelledby',`clinic-day-${todayDayOffset}`);
  $('#today-clinic-title').hidden=todayDayOffset!==0;
  for(let offset=0;offset<3;offset++){
    const tab=$(`[data-clinic-offset="${offset}"]`);tab.textContent=clinicDateTabLabel(offset);tab.setAttribute('aria-selected',String(offset===todayDayOffset));tab.tabIndex=offset===todayDayOffset?0:-1;
  }
  $('#today-clinic-date').textContent=new Intl.DateTimeFormat('ko-KR',{year:'numeric',month:'long',day:'numeric',weekday:'long'}).format(date);
  const dateKey=scheduleDateKey(date),holiday=window.holidayData?.dates?.[dateKey]||'';
  const kind=holiday.includes('대체공휴일')?'substitute':holiday?'holiday':date.getDay()===6?'saturday':'weekday';
  const defaults={weekday:['08:30','19:00'],saturday:['08:30','17:00'],holiday:['08:30','13:00'],substitute:['08:30','19:00']};
  const stored=scheduleData.clinicHours?.find(row=>row.id===kind),valid=value=>/^\d{2}:\d{2}(:\d{2})?$/.test(value||'');
  const [start,end]=defaults[kind];
  $('#today-clinic-hours').textContent=scheduleState!=='ready'?'진료시간 확인 중':date.getDay()===0&&!holiday?'일요일 휴진':`진료시간 ${formatClinicTime(valid(stored?.start_time)?stored.start_time:start)} ~ ${formatClinicTime(valid(stored?.end_time)?stored.end_time:end)}`;
  const root=$('#today-clinic-doctors');
  root.hidden=false;root.dataset.closedDay='false';root.inert=false;root.setAttribute('aria-hidden','false');$('#today-clinic-hours').dataset.sundayClosed='false';
  if(scheduleState!=='ready'){root.innerHTML=`<p class="today-clinic-message">${scheduleState==='error'?'진료 일정을 불러오지 못했습니다.':'오늘의 진료 일정을 불러오는 중입니다.'}</p>`;return;}
  const key=scheduleDateKey(date),entries=selectedSchedule(key,'',true).entries;
  const cards=orderedScheduleDoctors().filter(doctor=>window.ClinicSchedule.activeOn(doctor,key)).map(doctor=>{
    const entry=entries.find(row=>row.doctorId===doctor.id),work=entry?window.ClinicSchedule.workHours(entry,key,scheduleData.clinicHours):null;
    return {doctor,work};
  }).sort((a,b)=>todayClinicRank(a.work)-todayClinicRank(b.work));
  if(date.getDay()===0&&cards.length>0&&cards.every(card=>!card.work)){
    root.dataset.closedDay='true';root.inert=true;root.setAttribute('aria-hidden','true');
    $('#today-clinic-hours').textContent='일요일 휴진';
    $('#today-clinic-hours').dataset.sundayClosed='true';
  }
  if(date.getDay()===0&&cards.some(card=>card.work))$('#today-clinic-hours').textContent=`진료시간 ${formatClinicTime(valid(stored?.start_time)?stored.start_time:start)} ~ ${formatClinicTime(valid(stored?.end_time)?stored.end_time:end)}`;
  const html=cards.map(({doctor,work})=>{
    const name=(doctor?.name||'의료진').replace(/\s*원장\s*$/,'').trim(),hospitalDuty=!work&&name==='정진호';
    const period=!work?(hospitalDuty?'제대병원 외래ㆍ수술':'휴진'):work.label==='수술'?'수술':work.label==='종일'?`종일진료(~${work.hours.endsWith('17:00')?'5':'7'}시)`:work.label+'진료';
    return `<article class="today-clinic-doctor" data-closed="${!work||work.label==='수술'}" style="--doctor-color:${doctorColor(doctor)}"><img src="${escapeHtml(doctorPhotoUrl(doctor))}" alt="" width="68" height="68"><div class="today-clinic-name"><small>안과전문의</small><strong>${escapeHtml(name)}</strong></div><button type="button" class="timetable-bio-button" data-doctor-bio="${escapeHtml(doctor.id)}" aria-label="${escapeHtml(name)} 원장 약력 자세히">자세히</button><span${hospitalDuty?' class="hospital-duty"':''}>${period}</span></article>`;
  }).join('')||'<p class="today-clinic-message">오늘은 등록된 진료 일정이 없습니다.</p>';
  if(root.innerHTML!==html)root.innerHTML=html;
}
function renderDoctorFilters(){
  const name=doctor=>doctor.name.replace(/\s*원장\s*$/,'').trim();
  const button=(id,label,color,expanded=false)=>`<button type="button" class="doctor-filter ${id?'':'all-filter'}${expanded?' doctor-filter-expanded':''}" data-schedule-doctor="${escapeHtml(id)}" ${color?`style="--doctor-color:${color}"`:''} aria-pressed="${scheduleDoctor===id}">${color&&!expanded?'<span class="doctor-filter-dot" aria-hidden="true"></span>':''}${escapeHtml(label)}</button>`;
  const doctors=orderedScheduleDoctors();
  const html=button('','전체')+doctors.map(doctor=>button(doctor.id,name(doctor),doctorColor(doctor))).join('');
  const filters=$('#doctor-filters');if(filters.innerHTML!==html)filters.innerHTML=html;
}
async function loadSchedules(force = false) {
  if (scheduleRequest) return scheduleRequest;
  if (!force && scheduleState === 'ready' && Date.now() - scheduleLoadedAt < 60000) return;
  // Keep the loaded calendar in place during background refreshes.
  if(scheduleState!=='ready'){
    scheduleState = 'loading';
    if (currentRoute === 'schedule') calendar();
  }
  const generation = scheduleGeneration;
  scheduleRequest = (async () => {
    try {
      const data = await window.loadDoctorScheduleData();
      if (generation !== scheduleGeneration) return;
      scheduleData = data;
      if(scheduleDoctor&&!data.doctors.some(doctor=>doctor.id===scheduleDoctor))scheduleDoctor='';
      scheduleState = 'ready'; scheduleLoadedAt = Date.now();
    } catch {
      if (generation !== scheduleGeneration) return;
      scheduleState = 'error';
      scheduleData = { doctors: [], schedules: [], closures: [] };
    } finally {
      if (generation === scheduleGeneration) {
        scheduleRequest = null;
        if (currentRoute === 'schedule') calendar();
      }
    }
  })();
  return scheduleRequest;
}
function doctorColor(doctor) {
  const colors = {blue:'#2d83f5',amber:'#c48a25',teal:'#22a396',purple:'#9070c8'};
  return /^#[0-9a-f]{6}$/i.test(doctor?.color || '') ? doctor.color : colors[doctor?.color] || colors.blue;
}
function selectedSchedule(date,doctorId='',forCalendar=false) {
  const order=new Map(orderedScheduleDoctors().map((doctor,index)=>[String(doctor.id),index]));
  const sorted=rows=>rows.slice().sort((a,b)=>(order.get(String(a.doctorId))??Infinity)-(order.get(String(b.doctorId))??Infinity));
  return { entries: sorted((forCalendar?window.ClinicSchedule.calendarEntries:window.ClinicSchedule.entries)(scheduleData,date,doctorId)), closures: sorted(window.ClinicSchedule.closuresOn(scheduleData,date,doctorId)) };
}
function renderScheduleDetail() {
  const detail = $('#schedule-detail');
  if (scheduleState !== 'ready') {
    const failed = scheduleState === 'error';
    detail.innerHTML = `<div class="empty">${icon('calendar')}<h2>${failed?'일정을 불러오지 못했습니다':'원장 일정을 불러오는 중입니다'}</h2><p>${failed?'인터넷 연결을 확인한 후 다시 시도해 주세요.':'잠시만 기다려 주세요.'}</p>${failed?'<button class="primary-button" data-schedule-retry>다시 불러오기</button>':''}</div>`;
    return;
  }
  const date = scheduleDateKey(selectedDate), day = selectedSchedule(date,'',true);
  const doctorById = id => scheduleData.doctors.find(doctor => doctor.id === id);
  const heading = (doctor,closed,label,mixedSurgery=false) => {
    const photo = doctorPhotoUrl(doctor);
    const tagLabel=label==='오전'?'오전진료':label==='오후'?'오후진료':label;
    const tag=(mixedSurgery?'<span class="period-tag surgery-tag">수술</span>':'')+(closed||label==='오전'||label==='오후'||label==='수술'?`<span class="period-tag ${closed?'closed-tag':label==='오전'?'morning-tag':label==='수술'?'surgery-tag':'afternoon-tag'}">${tagLabel}</span>`:'');
    return `<div class="schedule-doctor" style="--doctor-color:${doctorColor(doctor)}"><img class="schedule-portrait" src="${escapeHtml(photo)}" alt="" style="--doctor-color:${doctorColor(doctor)}"><strong>${escapeHtml((doctor?.name || '의료진').replace(/\s*원장\s*$/,''))}</strong><span class="doctor-title">안과전문의</span>${tag}</div>`;
  };
  detail.innerHTML = day.entries.map(entry => {
    const work = window.ClinicSchedule.workHours(entry,date,scheduleData.clinicHours);
    const slots=window.ClinicSchedule.slots(entry),mixedSurgery=slots.am==='surgery'&&work.label==='오후';
    return `<article class="schedule-entry">${heading(doctorById(entry.doctorId),false,work.label,mixedSurgery)}<p class="schedule-time"><span class="schedule-time-label">${work.label==='수술'?'수술시간':'진료시간'}</span> <strong>${work.hours.split(' ~ ').map(formatClinicTime).join(' ~ ')}</strong></p></article>`;
  }).join('') + (day.closures.length?'<section class="schedule-closed-section" aria-label="휴진 일정">'+day.closures.map(closure => `<article class="schedule-entry schedule-entry-closed">${heading(doctorById(closure.doctorId),true,'휴진')}<p class="schedule-time closure-time"><span>| 휴진일 |</span> <strong>${formatClosureDates(closure)}</strong></p></article>`).join('')+'</section>':'');
  const holiday = window.holidayData?.dates?.[date];
  if (holiday) detail.innerHTML = `<p class="holiday-notice"><strong>${escapeHtml(holiday)}</strong><span>${holiday.includes('대체공휴일')?'정상진료 오전 8:30 ~ 오후 7:00':'오전진료 오전 8:30 ~ 오후 1:00'}</span></p>` + detail.innerHTML;
  if (!day.closures.length && !day.entries.length) detail.innerHTML += `<div class="empty"><p>${!scheduleData.doctors.length?'등록된 원장 정보가 없습니다.':'등록된 일정이 없습니다.'}</p></div>`;
}
function formatClinicTime(value) {
  const [hour,minute] = String(value).split(':').map(Number);
  return `${hour<12?'오전':'오후'} ${hour%12||12}:${String(minute).padStart(2,'0')}`;
}
function formatClosureDates(closure) {
  const parse = value => value.split('-').map(Number);
  const a=parse(closure.startDate),b=parse(closure.endDate),week=['일','월','화','수','목','금','토'];
  const label = parts => `${parts[2]}일(${week[new Date(parts[0],parts[1]-1,parts[2]).getDay()]})`;
  const prefix = `${a[0]}년 ${a[1]}월 `;
  if(closure.startDate===closure.endDate)return prefix+label(a);
  const endPrefix=a[0]!==b[0]?`${b[0]}년 ${b[1]}월 `:a[1]!==b[1]?`${b[1]}월 `:'';
  const duration=Math.round((Date.UTC(b[0],b[1]-1,b[2])-Date.UTC(a[0],a[1]-1,a[2]))/86400000)+1;
  return `${prefix}${label(a)} ~ ${endPrefix}${label(b)} <small>${duration}일간</small>`;
}
function renderScheduleHours() {
  const rows=[['weekday','월 ~ 금요일','08:30','19:00'],['saturday','토요일','08:30','17:00'],['holiday','공휴일','08:30','13:00'],['substitute','대체공휴일','08:30','19:00'],['lunch','점심시간','12:30','14:00']];
  $('#schedule-hours').innerHTML=rows.map(([id,label,start,end])=>{
    const stored=scheduleData.clinicHours?.find(row=>row.id===id);
    const valid=value=>/^\d{2}:\d{2}(:\d{2})?$/.test(value||'');
    if(valid(stored?.start_time)&&valid(stored?.end_time)){start=stored.start_time;end=stored.end_time;}
    return `<div class="hours-${id}"><dt>${label}${id==='holiday'?'<small>오전진료</small>':''}</dt><dd>${formatClinicTime(start)} ~ ${formatClinicTime(end)}</dd></div>`;
  }).join('');
}
function calendar() {
  renderTodaySchedule();
  const year = calendarMonth.getFullYear(), month = calendarMonth.getMonth();
  if($('[data-month="-1"]'))$('[data-month="-1"]').disabled=!scheduleMonthAllowed(new Date(year,month-1,1));
  if($('[data-month="1"]'))$('[data-month="1"]').disabled=!scheduleMonthAllowed(new Date(year,month+1,1));
  const reference=clinicDayDate(0),offset=year*12+month-reference.getFullYear()*12-reference.getMonth();
  for(let index=0;index<2;index++){
    const tab=$(`[data-schedule-month="${index}"]`);tab.textContent=scheduleMonthTabLabel(index);tab.setAttribute('aria-selected',String(index===offset));tab.tabIndex=index===offset?0:-1;
  }
  renderDoctorFilters();
  if(!$('#doctor-bio').open)renderWeeklyTimetables();
  renderScheduleHours();
  $('#month-label').textContent = new Intl.DateTimeFormat(language === 'ko' ? 'ko-KR' : language === 'zh' ? 'zh-CN' : 'en-US',{year:'numeric',month:'long'}).format(calendarMonth);
  const weekdays = language === 'en' ? ['S','M','T','W','T','F','S'] : language === 'zh' ? ['日','一','二','三','四','五','六'] : ['일','월','화','수','목','금','토'];
  $('#calendar-weekdays').innerHTML=weekdays.map(day=>`<span class="weekday">${day}</span>`).join('');
  let html = '';
  const firstDay=new Date(year,month,1).getDay(),days=new Date(year,month+1,0).getDate();
  const weeks=Math.ceil((firstDay+days)/7),start=scheduleDateKey(new Date(year,month,1)),end=scheduleDateKey(new Date(year,month+1,0));
  const monthClosures=scheduleState==='ready'?scheduleData.closures.map(row=>{
    const activeFrom=window.ClinicSchedule.startDate(scheduleData.doctors.find(doctor=>doctor.id===row.doctorId));
    return {...row,startDate:row.startDate<activeFrom?activeFrom:row.startDate};
  }).filter(row=>row.startDate<=end&&row.endDate>=start&&row.startDate<=row.endDate):[];
  const segments=monthClosures.map(closure=>{
    const from=closure.startDate<start?1:Number(closure.startDate.slice(-2)),to=closure.endDate>end?days:Number(closure.endDate.slice(-2));
    const list=[];
    for(let week=0;week<weeks;week++){
      const weekStart=week*7-firstDay+1,a=Math.max(weekStart,from),b=Math.min(weekStart+6,to);
      if(a<=b)list.push({week,start:a-weekStart+1,end:b-weekStart+1,from:a,to:b});
    }
    const longest=list.reduce((best,row)=>!best||row.end-row.start>best.end-best.start?row:best,null);
    return {closure,list,longest};
  });
  const selectedDoctor=scheduleData.doctors.find(doctor=>doctor.id===scheduleDoctor);
  const showJungDuty=selectedDoctor?.name?.replace(/\s*원장\s*$/,'').trim()==='정진호';
  for(let week=0;week<weeks;week++){
    const weekStart=week*7-firstDay+1;
    let cells='',workCells='',weekdayWork=false;
    for(let column=0;column<7;column++){
    const day=weekStart+column;
    if(day<1||day>days){cells+=`<span class="calendar-outside" aria-hidden="true">${new Date(year,month,day).getDate()}</span>`;continue;}
    const date = new Date(year,month,day), selected = todayKey(date) === todayKey(selectedDate);
    const isToday = todayKey(date) === todayKey(new Date(new Date().toLocaleString('en-US',{timeZone:'Asia/Seoul'})));
    const key = scheduleDateKey(date);
    const state = scheduleState==='ready' ? selectedSchedule(key,scheduleDoctor,true) : {entries:[],closures:[]};
    const clinicCount=state.entries.filter(window.ClinicSchedule.hasClinic).length,surgeryCount=state.entries.filter(row=>!window.ClinicSchedule.hasClinic(row)&&window.ClinicSchedule.hasSurgery(row)).length;
    const work=scheduleDoctor!==null?sortCalendarEntries(state.entries,key).map(entry=>calendarWorkMarker(entry,key,scheduleDoctor!=='')).join(''):'';
    if(column>=1&&column<=5&&work)weekdayWork=true;
    const holiday = window.holidayData?.dates?.[key];
    cells += `<button data-day="${day}" class="${date.getDay()===0 || holiday?'sun':date.getDay()===6?'sat':''} ${selected?'selected':''} ${isToday?'today':''}" ${isToday?'aria-current="date"':''} aria-label="${year}년 ${month+1}월 ${day}일${holiday?' '+escapeHtml(holiday):''}${clinicCount?' 진료 '+clinicCount+'명':''}${surgeryCount?' 수술 '+surgeryCount+'명':''}${state.closures.length?' 휴진 '+state.closures.length+'명':''}" aria-pressed="${selected}">${isToday?'<small class="today-label">오늘</small>':''}<span class="day-number">${day}</span>${holiday?`<small class="calendar-holiday-name">${escapeHtml(holiday)}</small>`:''}</button>`;
    workCells+=`<div class="calendar-day-caption calendar-work-cell ${scheduleDoctor===''?'all-doctor-dots':''}" style="grid-column:${column+1}" data-calendar-day="${day}" role="button" tabindex="0" aria-label="${year}년 ${month+1}월 ${day}일 진료일정 보기">${work}</div>`;
    }
    const lanes=[];let bands='';
    for(const segment of segments){
      const part=segment.list.find(row=>row.week===week);if(!part)continue;
      let lane=lanes.findIndex(list=>list.every(row=>row.end<part.start||row.start>part.end));
      if(lane<0){lane=lanes.length;lanes.push([]);}lanes[lane].push(part);
      const closure=segment.closure,doctor=scheduleData.doctors.find(row=>row.id===closure.doctorId);
      const name=(doctor?.name||closure.doctorName||'원장').replace(/\s*원장\s*$/,'').trim();
      const range=`${Number(closure.startDate.slice(5,7))}.${Number(closure.startDate.slice(8))}~${closure.startDate.slice(0,7)===closure.endDate.slice(0,7)?'':Number(closure.endDate.slice(5,7))+'.'}${Number(closure.endDate.slice(8))}`;
      const label=closure.startDate===closure.endDate?name:`${name} ${range}`;
      const description=`${doctor?.name||closure.doctorName} 휴진 ${closure.startDate} ~ ${closure.endDate}`;
      bands+=`<button class="closure-band ${part.from===Number(closure.startDate.slice(8))?'band-start':''} ${part.to===Number(closure.endDate.slice(8))?'band-end':''}" style="grid-column:${part.start}/${part.end+1};grid-row:${lane+2}" data-day="${part.from}" aria-label="${escapeHtml(description)}" title="${escapeHtml(description)}"><span class="closure-pill"><span class="closure-badge" aria-hidden="true">휴</span><span class="closure-pill-text">${escapeHtml(segment.longest===part?label:name)}</span></span></button>`;
    }
    const duty=showJungDuty&&!weekdayWork?`<span class="calendar-hospital-duty" style="grid-column:2/7;grid-row:${lanes.length+2}">제주대병원 외래ㆍ진료</span>`:'';
    html+=`<div class="calendar-week" style="--calendar-work-row:${lanes.length+2}">${cells}${bands}${workCells}${duty}</div>`;
  }
  $('#calendar').innerHTML = html;
  $('#calendar').dataset.doctorView=scheduleDoctor?'single':scheduleDoctor===''?'all':'default';
  $('#selected-label').textContent = new Intl.DateTimeFormat(language === 'ko' ? 'ko-KR' : language === 'zh' ? 'zh-CN' : 'en-US',{year:'numeric',month:'long',day:'numeric',weekday:'long'}).format(selectedDate);
  $('#selected-label').dataset.holiday=String(Boolean(window.holidayData?.dates?.[scheduleDateKey(selectedDate)]));
  renderScheduleDetail();
  updateCompactHeader();
}
