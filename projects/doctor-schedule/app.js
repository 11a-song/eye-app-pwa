'use strict';
const $=selector=>document.querySelector(selector);
const language='ko',t=value=>value,currentRoute='schedule';
const icons={back:'<path d="m15 5-7 7 7 7"/>',arrow:'<path d="m9 5 7 7-7 7"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 11h18m-13 4h2m4 0h2"/>'};
const icon=name=>`<svg viewBox="0 0 24 24" aria-hidden="true">${icons[name]||icons.calendar}</svg>`;
icons.clock='<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>';
const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const scheduleDateKey=date=>`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
const todayKey=scheduleDateKey;
function safeContentUrl(value){
  if(/^assets\/[\w./-]+$/.test(value||'')&&!value.includes('..'))return value;
  try{const url=new URL(value);return url.protocol==='https:'&&!url.username&&!url.password?url.href:'';}catch{return '';}
}
function doctorPhotoUrl(doctor){
  const profile=scheduleData.aboutProfiles?.find(row=>String(row.doctor_id)===String(doctor?.id)&&row.is_visible!==false);
  const original=safeContentUrl(profile?.profile_photo_url)||safeContentUrl(doctor?.photoUrl);
  return safeContentUrl(window.ClinicDoctorPhotoAssets?.[original])||original||'assets/doctor-placeholder.svg';
}
let calendarMonth=new Date(new Date().toLocaleString('en-US',{timeZone:'Asia/Seoul'}));
function scheduleMonthAllowed(date,reference=new Date(new Date().toLocaleString('en-US',{timeZone:'Asia/Seoul'}))){
  const offset=date.getFullYear()*12+date.getMonth()-reference.getFullYear()*12-reference.getMonth();
  return offset>=0&&offset<=1;
}
let selectedDate=new Date(calendarMonth),scheduleData={doctors:[],schedules:[],closures:[]};
let scheduleState='idle',scheduleDoctor='',scheduleLoadedAt=0,scheduleRequest,scheduleGeneration=0,hasSelectedDay=false;
let todayDayOffset=0;
$('#main').innerHTML=(window.ClinicEyeTips?.render()||'')+schedule();
window.ClinicEyeTips?.show();
let sheetGesture=null,calendarGesture=null,ignoreSheetClickUntil=0,ignoreCalendarClickUntil=0,fullScheduleHeaderHeight=0;
function resetSheetDrag(){const sheet=$('.schedule-bottom-sheet');sheet.dataset.dragging='false';sheet.style.removeProperty('--sheet-drag');}
function updateSheetVisibility(){
  const bounds=$('.schedule-calendar-surface').getBoundingClientRect?.();
  const inView=!bounds||(bounds.bottom>($('.schedule-brand-header').offsetHeight||60)&&bounds.top<(window.innerHeight||800));
  const sheet=$('.schedule-bottom-sheet'),visible=inView&&sheet.dataset.expanded==='true';sheet.hidden=!visible;
  $('.schedule-sheet-backdrop').hidden=!visible;
  $('#schedule-sheet-body').inert=!visible||sheet.dataset.expanded!=='true';
  const now=clinicDayDate(0),thisMonth=calendarMonth.getFullYear()===now.getFullYear()&&calendarMonth.getMonth()===now.getMonth();
  $('#sheet-prompt').hidden=!inView||!thisMonth||sheet.dataset.expanded==='true';
  return inView;
}
function updateCompactHeader(){
  updateSheetVisibility();
  const root=document.documentElement,top=$('.schedule-calendar-top');
  const scrolled=Number(window.scrollY||document.scrollingElement?.scrollTop||0),brand=$('.schedule-brand-header');
  fullScheduleHeaderHeight=top.offsetHeight||200;
  const rect=$('.schedule-calendar-surface').getBoundingClientRect?.();
  const logoOnly=scrolled>0&&!!rect&&rect.bottom<=(brand.offsetHeight||60)+fullScheduleHeaderHeight+12;
  const topRect=top.getBoundingClientRect?.(),pinned=!logoOnly&&scrolled>0&&!!topRect&&topRect.top<=(brand.offsetHeight||60)+1;
  root.dataset.calendarPinned=String(pinned);
  root.dataset.logoOnlyHeader=String(logoOnly);top.inert=logoOnly;
  brand.inert=pinned;$('.schedule-calendar-top .calendar-head').inert=logoOnly;
  root.dataset.compactHeader='false';top.style.removeProperty('--compact-reserve');
}
function setScheduleSheet(open){
  open=Boolean(open&&hasSelectedDay);
  $('.schedule-bottom-sheet').dataset.expanded=String(open);
  $('[data-sheet-toggle]').setAttribute('aria-expanded',String(open));
  $('[data-sheet-toggle]').disabled=!hasSelectedDay;
  $('#selected-label').hidden=!open;
  $('[data-sheet-close]').hidden=!open;
  $('#schedule-sheet-body').inert=!open;
  resetSheetDrag();
  updateCompactHeader();
}
async function refreshSchedules({rotateTip=false}={}){
  if(rotateTip){
    todayDayOffset=0;
    window.ClinicEyeTips?.show();
    calendarMonth=new Date(new Date().toLocaleString('en-US',{timeZone:'Asia/Seoul'}));selectedDate=new Date(calendarMonth);
    scheduleDoctor='';hasSelectedDay=false;sheetGesture=null;calendarGesture=null;ignoreSheetClickUntil=0;ignoreCalendarClickUntil=0;
    setScheduleSheet(false);$('#schedule-sheet-body').scrollTop=0;
    if($('#doctor-bio').open)$('#doctor-bio').close();
    if($('#app-install-help')?.open)$('#app-install-help').close();
    $('#doctor-bio-name').textContent='';$('#doctor-bio-content').innerHTML='';$('#doctor-bio-activities').innerHTML='';$('#doctor-bio-photo').src='assets/doctor-placeholder.svg';
    for(const selector of ['#clinic-contact','#text-size-panel']){const popover=$(selector);if(popover?.matches?.(':popover-open'))popover.hidePopover();}
    calendar();window.scrollTo?.({top:0,behavior:'instant'});
  }
  await loadSchedules(true);
  return scheduleState==='ready';
}
function openScheduleDay(value){
  const day=Number(value),max=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth()+1,0).getDate();
  if(!Number.isInteger(day)||day<1||day>max)return;
  selectedDate=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth(),day);hasSelectedDay=true;calendar();$('#schedule-sheet-body').scrollTop=0;setScheduleSheet(true);
}
function setScheduleTheme(dark,persist=true){
  document.documentElement.dataset.theme=dark?'dark':'light';
  $('[data-toggle-theme]')?.setAttribute('aria-pressed',String(dark));
  $('[data-toggle-theme]')?.setAttribute('aria-label',dark?'라이트모드로 전환':'다크모드로 전환');
  const themeIcon=$('[data-toggle-theme] svg');
  if(themeIcon)themeIcon.innerHTML=dark?'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>':'<path d="M20 15.5A8.5 8.5 0 0 1 8.5 4 8.5 8.5 0 1 0 20 15.5Z"/>';
  if($('[data-theme-label]'))$('[data-theme-label]').textContent=dark?'라이트모드':'다크모드';
  $('meta[name="theme-color"]')?.setAttribute('content',dark?'#151e2c':'#ffffff');
  if(persist)window.ClinicScheduleTheme?.save(dark?'dark':'light');
}
function moveScheduleMonth(step){
  const nextMonth=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth()+step,1);
  if(!scheduleMonthAllowed(nextMonth))return;
  calendarMonth=nextMonth;selectedDate=new Date(calendarMonth);hasSelectedDay=false;setScheduleSheet(false);$('#schedule-sheet-body').scrollTop=0;calendar();
}
function selectScheduleMonth(offset){
  if(!Number.isInteger(offset)||offset<0||offset>1)return;
  const now=clinicDayDate(0);calendarMonth=new Date(now.getFullYear(),now.getMonth()+offset,1);
  selectedDate=new Date(calendarMonth);hasSelectedDay=false;setScheduleSheet(false);$('#schedule-sheet-body').scrollTop=0;calendar();
}
function scrollSectionStart(selector){
  const align=()=>{
    const bounds=$(selector)?.getBoundingClientRect?.();
    if(bounds){const offset=selector==='#monthly-schedule'?0:($('.schedule-brand-header').offsetHeight||60)+8;window.scrollTo?.({top:Math.max(0,(window.scrollY||0)+bounds.top-offset),behavior:'instant'});}
    updateCompactHeader();
  };
  if(window.requestAnimationFrame)window.requestAnimationFrame(align);else align();
}
function openDoctorBio(id){
  const doctor=scheduleData.doctors.find(row=>String(row.id)===String(id));if(!doctor)return;
  const profile=scheduleData.aboutProfiles?.find(row=>String(row.doctor_id)===String(id)&&row.is_visible!==false);
  $('#doctor-bio-name').textContent=doctor.name.replace(/\s*원장\s*$/,'').trim();
  const specialties=Array.isArray(profile?.specialties)?profile.specialties.filter(value=>typeof value==='string'&&value.trim()):[];
  $('#doctor-bio-specialties').innerHTML=specialties.map(value=>`<span class="doctor-specialty">${escapeHtml(value.trim())}</span>`).join('');
  $('#doctor-bio-specialties').hidden=specialties.length===0;
  $('#doctor-bio-photo').src=doctorPhotoUrl(doctor);
  $('#doctor-bio-photo').alt=doctor.name+' 사진';
  renderWeeklyTimetables(String(doctor.id));
  const career=Array.isArray(profile?.career)?profile.career.filter(line=>typeof line==='string'&&line.trim()):[];
  $('#doctor-bio-content').innerHTML=career.length?`<ul>${career.map(line=>`<li>${escapeHtml(line)}</li>`).join('')}</ul>`:`<p class="doctor-bio-empty">${scheduleData.aboutProfiles==null?'약력을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.':'등록된 약력이 없습니다.'}</p>`;
  const activities=Array.isArray(profile?.activities)?profile.activities.filter(line=>typeof line==='string'&&line.trim()):[];
  $('#doctor-bio-activities').innerHTML=activities.length?`<ul>${activities.map(line=>`<li>${escapeHtml(line)}</li>`).join('')}</ul>`:`<p class="doctor-bio-empty">${scheduleData.aboutProfiles==null?'학회활동을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.':'등록된 학회활동이 없습니다.'}</p>`;
  if(!$('#doctor-bio').open)$('#doctor-bio').showModal();
}
document.addEventListener('click',event=>{
  if(Date.now()<ignoreSheetClickUntil&&event.target.closest('.schedule-bottom-sheet')){event.preventDefault();return;}
  if(Date.now()<ignoreCalendarClickUntil&&event.target.closest('#calendar')){event.preventDefault();return;}
  const dayRegion=event.target.closest('[data-calendar-day]');
  if(dayRegion?.dataset.calendarDay){openScheduleDay(dayRegion.dataset.calendarDay);return;}
  const button=event.target.closest('button');if(!button)return;
  if(button.dataset.clinicOffset!==undefined){selectClinicDay(Number(button.dataset.clinicOffset));return;}
  if(button.dataset.scheduleMonth!==undefined){selectScheduleMonth(Number(button.dataset.scheduleMonth));return;}
  if(button.hasAttribute('data-logo-refresh')){refreshSchedules({rotateTip:true});return;}
  if(button.hasAttribute('data-toggle-theme')){setScheduleTheme(document.documentElement.dataset.theme!=='dark');return;}
  if(button.hasAttribute('data-timetable-show-all')){
    scheduleDoctor='';hasSelectedDay=false;sheetGesture=null;setScheduleSheet(false);$('#schedule-sheet-body').scrollTop=0;calendar();
    const align=()=>{const offset=($('.schedule-brand-header').getBoundingClientRect?.().bottom||60)+12;const table=$('#doctor-timetables');table.style.setProperty('scroll-margin-top',offset+'px');table.scrollIntoView({block:'start',behavior:'instant'});};
    if(window.requestAnimationFrame)window.requestAnimationFrame(align);else align();
    return;
  }
  if(button.dataset.doctorBio!==undefined){openDoctorBio(button.dataset.doctorBio);return;}
  if(button.hasAttribute('data-bio-close')){$('#doctor-bio').close();return;}
  if(button.hasAttribute('data-schedule-retry')){refreshSchedules({rotateTip:true});return;}
  if(button.hasAttribute('data-sheet-close')){setScheduleSheet(false);$('[data-sheet-toggle]').focus({preventScroll:true});return;}
  if(button.hasAttribute('data-sheet-toggle')){setScheduleSheet($('.schedule-bottom-sheet').dataset.expanded!=='true');return;}
  if(button.dataset.scheduleDoctor!==undefined){
    hasSelectedDay=false;
    sheetGesture=null;
    setScheduleSheet(false);
    $('#schedule-sheet-body').scrollTop=0;
    scheduleDoctor=scheduleDoctor===button.dataset.scheduleDoctor?null:button.dataset.scheduleDoctor;
    calendar();
    scrollSectionStart('#monthly-schedule');
    return;
  }
  if(button.dataset.month){
    moveScheduleMonth(Number(button.dataset.month));
  }
  if(button.dataset.day)openScheduleDay(button.dataset.day);
});
document.addEventListener('keydown',event=>{if(handleClinicTabKey(event))return;if($('#doctor-bio').open||$('#app-install-help')?.open)return;const region=event.target?.closest?.('[data-calendar-day]');if(region&&['Enter',' '].includes(event.key)){event.preventDefault();openScheduleDay(region.dataset.calendarDay);return;}if(event.key==='Escape'&&$('.schedule-bottom-sheet').dataset.expanded==='true'){setScheduleSheet(false);$('[data-sheet-toggle]').focus({preventScroll:true});}});
document.addEventListener('touchstart',event=>{
  sheetGesture=null;calendarGesture=null;
  if(event.touches.length!==1||$('#doctor-bio').open)return;
  if(!event.target.closest('.schedule-bottom-sheet')){
    if(event.target.closest('#calendar')){const point=event.touches[0];calendarGesture={x:point.clientX,y:point.clientY,dx:0,dy:0,dragging:false};}
    return;
  }
  const expanded=$('.schedule-bottom-sheet').dataset.expanded==='true';
  if(!expanded&&!hasSelectedDay)return;
  const body=event.target.closest('.schedule-sheet-body'),point=event.touches[0];
  sheetGesture={x:point.clientX,y:point.clientY,expanded,eligible:!body||body.scrollTop<=0,dx:0,dy:0,dragging:false};
},{passive:true});
document.addEventListener('touchmove',event=>{
  if(calendarGesture){
    if(event.touches.length!==1){calendarGesture=null;return;}
    const point=event.touches[0],g=calendarGesture;g.dx=point.clientX-g.x;g.dy=point.clientY-g.y;
    if(Math.abs(g.dy)>10&&Math.abs(g.dy)>=Math.abs(g.dx)){calendarGesture=null;return;}
    if(Math.abs(g.dx)>10&&Math.abs(g.dx)>Math.abs(g.dy)*1.4){g.dragging=true;if(event.cancelable)event.preventDefault();}
    return;
  }
  if(!sheetGesture)return;
  if(event.touches.length!==1){sheetGesture=null;resetSheetDrag();return;}
  const point=event.touches[0],gesture=sheetGesture;
  gesture.dx=point.clientX-gesture.x;gesture.dy=point.clientY-gesture.y;
  const distance=gesture.expanded?gesture.dy:-gesture.dy;
  if(!gesture.eligible||distance<=8||distance<=Math.abs(gesture.dx)*1.2)return;
  gesture.dragging=true;if(event.cancelable)event.preventDefault();
  const sheet=$('.schedule-bottom-sheet');sheet.dataset.dragging='true';sheet.style.setProperty('--sheet-drag',(gesture.expanded?Math.min(gesture.dy,280):-Math.min(distance,36))+'px');
},{passive:false});
function finishSheetGesture(cancel=false){
  const gesture=sheetGesture;sheetGesture=null;resetSheetDrag();
  if(!gesture?.dragging)return;
  ignoreSheetClickUntil=Date.now()+400;
  const distance=gesture.expanded?gesture.dy:-gesture.dy;
  if(!cancel&&distance>=60&&distance>Math.abs(gesture.dx)*1.2)setScheduleSheet(!gesture.expanded);
}
function finishCalendarGesture(cancel=false){
  const g=calendarGesture;calendarGesture=null;if(!g?.dragging)return;
  ignoreCalendarClickUntil=Date.now()+400;
  if(!cancel&&Math.abs(g.dx)>=50&&Math.abs(g.dx)>Math.abs(g.dy)*1.4)moveScheduleMonth(g.dx<0?1:-1);
}
document.addEventListener('touchend',()=>{finishCalendarGesture();finishSheetGesture();});
document.addEventListener('touchcancel',()=>{finishCalendarGesture(true);finishSheetGesture(true);});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')refreshSchedules();});
window.addEventListener('focus',refreshSchedules);
window.addEventListener('online',refreshSchedules);
window.addEventListener('scroll',updateCompactHeader,{passive:true});
window.addEventListener('resize',updateCompactHeader,{passive:true});
document.fonts?.ready?.then(updateCompactHeader);
window.setInterval(()=>{if(document.visibilityState==='visible')refreshSchedules();},window.scheduleProject.refreshIntervalMs);
setScheduleTheme(document.documentElement.dataset.theme==='dark',false);
calendar();
document.documentElement.dataset.appReady='true';
refreshSchedules();
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{});
