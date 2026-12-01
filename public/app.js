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
let scheduleState='idle',scheduleDoctor='',scheduleLoadedAt=0,scheduleRequest,scheduleGeneration=0;
$('#main').innerHTML=schedule();
$('#main').querySelector('.guide-home-logo').setAttribute('href','./');
$('#main').querySelector('.guide-home-logo').setAttribute('aria-label','원장별 진료 일정 처음으로');
$('#shared-admin').href=window.scheduleProject.sharedAdminUrl;
async function refreshSchedules(){
  await loadSchedules(true);
  const message=$('#sync-status');
  message.textContent=scheduleState==='ready'?`최근 확인 ${new Date().toLocaleTimeString('ko-KR')} · 관리자 변경은 최대 1분 안에 새로 확인합니다.`:'인터넷 연결을 확인해 주세요. 오래된 일정을 표시하지 않습니다.';
}
document.addEventListener('click',event=>{
  const button=event.target.closest('button');if(!button)return;
  if(button.hasAttribute('data-refresh')||button.hasAttribute('data-schedule-retry')){refreshSchedules();return;}
  if(button.dataset.month){calendarMonth=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth()+Number(button.dataset.month),1);selectedDate=new Date(calendarMonth);calendar();}
  if(button.dataset.scheduleDoctor!==undefined){scheduleDoctor=button.dataset.scheduleDoctor;calendar();}
  if(button.dataset.day){selectedDate=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth(),Number(button.dataset.day));calendar();$('.schedule-day-panel').scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}
});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')refreshSchedules();});
window.addEventListener('focus',refreshSchedules);
window.addEventListener('online',refreshSchedules);
window.setInterval(()=>{if(document.visibilityState==='visible')refreshSchedules();},window.scheduleProject.refreshIntervalMs);
calendar();refreshSchedules();
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{});
