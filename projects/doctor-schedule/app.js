'use strict';
const $=selector=>document.querySelector(selector);
const language='ko',t=value=>value,currentRoute='schedule';
const icons={back:'<path d="m15 5-7 7 7 7"/>',arrow:'<path d="m9 5 7 7-7 7"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 11h18m-13 4h2m4 0h2"/>'};
const icon=name=>`<svg viewBox="0 0 24 24" aria-hidden="true">${icons[name]||icons.calendar}</svg>`;
const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const scheduleDateKey=date=>`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
const todayKey=scheduleDateKey;
function safeContentUrl(value){
  if(/^assets\/[\w./-]+$/.test(value||'')&&!value.includes('..'))return value;
  try{const url=new URL(value);return url.protocol==='https:'&&!url.username&&!url.password?url.href:'';}catch{return '';}
}
let calendarMonth=new Date(new Date().toLocaleString('en-US',{timeZone:'Asia/Seoul'}));
let selectedDate=new Date(calendarMonth),scheduleData={doctors:[],schedules:[],closures:[]};
let scheduleState='idle',scheduleDoctor=null,scheduleLoadedAt=0,scheduleRequest,scheduleGeneration=0,hasSelectedDay=false;
$('#main').innerHTML=(window.ClinicEyeTips?.render()||'')+schedule();
window.ClinicEyeTips?.show();
$('#shared-admin').href=window.scheduleProject.sharedAdminUrl;
let sheetGesture=null,ignoreSheetClickUntil=0;
function resetSheetDrag(){const sheet=$('.schedule-bottom-sheet');sheet.dataset.dragging='false';sheet.style.removeProperty('--sheet-drag');}
function setScheduleSheet(open){
  open=Boolean(open&&hasSelectedDay);
  $('.schedule-bottom-sheet').dataset.expanded=String(open);
  $('[data-sheet-toggle]').setAttribute('aria-expanded',String(open));
  $('[data-sheet-toggle]').disabled=!hasSelectedDay;
  $('#sheet-prompt').hidden=hasSelectedDay;
  $('#selected-label').hidden=!hasSelectedDay;
  $('[data-sheet-close]').hidden=!open;
  $('#schedule-sheet-body').inert=!open;
  resetSheetDrag();
}
async function refreshSchedules({rotateTip=false}={}){
  if(rotateTip)window.ClinicEyeTips?.show();
  await loadSchedules(true);
  const message=$('#sync-status');
  message.textContent=scheduleState==='ready'?`최근 확인 ${new Date().toLocaleTimeString('ko-KR')} · 관리자 변경은 최대 1분 안에 새로 확인합니다.`:'인터넷 연결을 확인해 주세요. 오래된 일정을 표시하지 않습니다.';
  return scheduleState==='ready';
}
document.addEventListener('click',event=>{
  if(Date.now()<ignoreSheetClickUntil&&event.target.closest('.schedule-bottom-sheet')){event.preventDefault();return;}
  const button=event.target.closest('button');if(!button)return;
  if(button.hasAttribute('data-refresh')||button.hasAttribute('data-schedule-retry')){refreshSchedules({rotateTip:true});return;}
  if(button.hasAttribute('data-sheet-close')){setScheduleSheet(false);$('[data-sheet-toggle]').focus({preventScroll:true});return;}
  if(button.hasAttribute('data-sheet-toggle')){setScheduleSheet($('.schedule-bottom-sheet').dataset.expanded!=='true');return;}
  if(button.dataset.scheduleDoctor!==undefined){scheduleDoctor=scheduleDoctor===button.dataset.scheduleDoctor?null:button.dataset.scheduleDoctor;calendar();return;}
  if(button.dataset.month){calendarMonth=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth()+Number(button.dataset.month),1);selectedDate=new Date(calendarMonth);hasSelectedDay=false;setScheduleSheet(false);calendar();}
  if(button.dataset.day){selectedDate=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth(),Number(button.dataset.day));hasSelectedDay=true;calendar();$('#schedule-sheet-body').scrollTop=0;setScheduleSheet(true);}
});
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&$('.schedule-bottom-sheet').dataset.expanded==='true'){setScheduleSheet(false);$('[data-sheet-toggle]').focus({preventScroll:true});}});
document.addEventListener('touchstart',event=>{
  if(event.touches.length!==1||!event.target.closest('.schedule-bottom-sheet')||$('.schedule-bottom-sheet').dataset.expanded!=='true')return;
  const body=event.target.closest('.schedule-sheet-body'),point=event.touches[0];
  sheetGesture={x:point.clientX,y:point.clientY,eligible:!body||body.scrollTop<=0,dx:0,dy:0,dragging:false};
},{passive:true});
document.addEventListener('touchmove',event=>{
  if(!sheetGesture)return;
  if(event.touches.length!==1){sheetGesture=null;resetSheetDrag();return;}
  const point=event.touches[0],gesture=sheetGesture;
  gesture.dx=point.clientX-gesture.x;gesture.dy=point.clientY-gesture.y;
  if(!gesture.eligible||gesture.dy<=8||gesture.dy<=Math.abs(gesture.dx)*1.2)return;
  gesture.dragging=true;if(event.cancelable)event.preventDefault();
  const sheet=$('.schedule-bottom-sheet');sheet.dataset.dragging='true';sheet.style.setProperty('--sheet-drag',Math.min(gesture.dy,280)+'px');
},{passive:false});
function finishSheetGesture(cancel=false){
  const gesture=sheetGesture;sheetGesture=null;resetSheetDrag();
  if(!gesture?.dragging)return;
  ignoreSheetClickUntil=Date.now()+400;
  if(!cancel&&gesture.dy>=60&&gesture.dy>Math.abs(gesture.dx)*1.2)setScheduleSheet(false);
}
document.addEventListener('touchend',()=>finishSheetGesture());
document.addEventListener('touchcancel',()=>finishSheetGesture(true));
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')refreshSchedules();});
window.addEventListener('focus',refreshSchedules);
window.addEventListener('online',refreshSchedules);
window.setInterval(()=>{if(document.visibilityState==='visible')refreshSchedules();},window.scheduleProject.refreshIntervalMs);
calendar();refreshSchedules();
window.ClinicPullRefresh?.init({refresh:()=>refreshSchedules({rotateTip:true})});
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{});
