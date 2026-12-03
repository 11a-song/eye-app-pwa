const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),read=file=>fs.readFileSync(path.join(root,file),'utf8');
for(const file of ['app.js','sw.js','config.js','scripts/schedule-view.js','scripts/timetable.js','scripts/schedule-model.js','scripts/schedule-source.js'])new vm.Script(read(file),{filename:file});
for(const match of read('index.html').matchAll(/(?:src|href)="([^"#:]+)"/g))assert.ok(fs.existsSync(path.join(root,match[1])),'missing asset '+match[1]);
assert.ok(!read('index.html').includes('../'),'runtime has no parent dependency');
const nodes=new Map(),handlers={},windowEvents={},queries=[];
let scrollCalls=0;
function node(selector){if(!nodes.has(selector))nodes.set(selector,{innerHTML:'',textContent:'',href:'',dataset:{},attrs:{},style:{setProperty(){},removeProperty(){}},setAttribute(key,value){this.attrs[key]=value;},querySelector:node,scrollIntoView(){scrollCalls++;},focus(){}});return nodes.get(selector);}
let failed=false,interval,closures=[];
const raw={doctors:[{id:1,name:'테스트 <원장>',color:'#2d83f5'}],doctor_weekly_schedules:[{id:1,doctor_id:1,weekday:1,period:'full',end_time:'19:00',saturday_weeks:'all'}],doctor_date_schedules:[],clinic_hours:[{id:'weekday',start_time:'08:30',end_time:'17:00'}]};
const context=vm.createContext({URL,URLSearchParams,AbortSignal,Date,Intl,console,
  document:{visibilityState:'visible',querySelector:node,addEventListener:(name,fn)=>handlers[name]=fn},
  window:{addEventListener:(name,fn)=>windowEvents[name]=fn,setInterval:fn=>interval=fn,matchMedia:()=>({matches:true})},
  location:{protocol:'file:'},navigator:{},matchMedia:()=>({matches:true}),
  fetch:async(url,options)=>{queries.push({url,options});if(failed)throw Error('offline');const table=new URL(url).pathname.split('/').pop();return {ok:true,json:async()=>table==='doctor_closures'?closures:raw[table]};}
});
for(const file of ['config.js','scripts/supabase-config.js','scripts/holidays.js','scripts/schedule-model.js','scripts/schedule-source.js','scripts/timetable.js','scripts/schedule-view.js','scripts/eye-tips.js','app.js'])vm.runInContext(read(file),context,{filename:file});
const flush=async()=>{for(let i=0;i<5;i++)await new Promise(resolve=>setImmediate(resolve));};
(async()=>{
  await flush();assert.equal(vm.runInContext('scheduleState',context),'ready');
  assert.equal(queries.length,5);assert.ok(queries.every(query=>query.url.startsWith('https://issyhftzmzpudoeidoum.supabase.co/rest/v1/')));
  assert.ok(!node('#main').innerHTML.includes('eye-tip-banner'));assert.ok(node('#main').innerHTML.includes('id="pull-refresh"'),'pull refresh indicator remains available');
  assert.ok(queries.every(query=>query.options.cache==='no-store'&&!query.options.method),'shared DB is read-only, never cached');
  assert.equal(node('#shared-admin').href,'https://jeileye.2025work11a.workers.dev/admin.html');
  vm.runInContext('calendarMonth=new Date(2030,5,1);selectedDate=new Date(2030,5,10);calendar()',context);
  assert.match(node('#schedule-detail').innerHTML,/테스트 &lt;원장&gt;/);assert.match(node('#schedule-detail').innerHTML,/오후 7:00/);
  assert.match(node('#schedule-hours').innerHTML,/오후 5:00/,'shared clinic hours reflected');
  assert.ok(node('#main').innerHTML.indexOf('id="doctor-filters"')<node('#main').innerHTML.indexOf('id="calendar"'),'doctor buttons precede calendar');
  assert.ok(!node('#main').innerHTML.includes('calendar-key'));
  assert.ok(!node('#calendar').innerHTML.includes('day-dots'),'calendar omits repeated work markers');
  const click=attributes=>handlers.click({target:{closest:()=>({dataset:attributes,hasAttribute:name=>name==='data-sheet-close'&&attributes.close||name==='data-sheet-toggle'&&attributes.toggle})}});
  assert.ok(!node('#calendar').innerHTML.includes('calendar-work-label'),'initial unselected view shows no work labels');assert.equal(node('#doctor-timetables').hidden,true);
  const originalDoctors=vm.runInContext('scheduleData.doctors',context);
  context.orderedDoctors=['이정진','최한솔','심종우','이택관','정진호'].map((name,index)=>({id:String(index+10),name,color:'#2d83f5',weekdays:[],weeklySchedules:[]}));
  vm.runInContext('scheduleData.doctors=orderedDoctors;renderDoctorFilters()',context);
  let previousButton=-1;for(const name of ['전체','정진호','이택관','심종우','최한솔','이정진']){const at=node('#doctor-filters').innerHTML.indexOf(name+'</button>');assert.ok(at>previousButton,'requested doctor order: '+name);previousButton=at;}
  context.originalDoctors=originalDoctors;
  vm.runInContext("scheduleData.doctors=originalDoctors.concat([{id:'2',name:'다른 원장',color:'#22a396',weekdays:[1],weeklySchedules:[{weekday:1,period:'morning'}]}]);calendar()",context);
  const allDoctorDetails=node('#schedule-detail').innerHTML;
  click({scheduleDoctor:'1'});assert.match(node('#calendar').innerHTML,/dot-full/);assert.match(node('#calendar').innerHTML,/<span>~7시<\/span>/);assert.ok(!node('#calendar').innerHTML.includes('dot-am'));assert.equal(node('#doctor-timetables').hidden,false);assert.match(node('#doctor-timetables').innerHTML,/테스트 &lt;원장&gt;/);
  assert.equal(node('#schedule-detail').innerHTML,allDoctorDetails,'doctor filter must not change bottom-sheet contents');
  click({scheduleDoctor:'2'});assert.match(node('#calendar').innerHTML,/dot-am/);assert.match(node('#calendar').innerHTML,/<span>오전<\/span>/);assert.equal(node('#schedule-detail').innerHTML,allDoctorDetails);assert.match(node('#doctor-timetables').innerHTML,/다른/);assert.ok(!node('#doctor-timetables').innerHTML.includes('테스트'));
  click({day:'10'});assert.match(node('#schedule-detail').innerHTML,/다른/);assert.match(node('#schedule-detail').innerHTML,/테스트/,'selecting a date with an active doctor filter still shows every doctor');
  click({scheduleDoctor:''});assert.equal((node('#calendar').innerHTML.match(/schedule-work-dot/g)||[]).length,8,'all shows each of two working doctors on the four Mondays');assert.ok(!node('#calendar').innerHTML.includes('<span>~7시</span>')&&!node('#calendar').innerHTML.includes('<span>오전</span>'),'all shows dots only');assert.match(node('#doctor-timetables').innerHTML,/테스트/);assert.match(node('#doctor-timetables').innerHTML,/다른/);
  click({scheduleDoctor:''});assert.ok(!node('#calendar').innerHTML.includes('schedule-work-dot'));assert.equal(node('#doctor-timetables').hidden,true,'second all click clears the calendar markers and weekly charts');
  click({scheduleDoctor:'1'});click({scheduleDoctor:'1'});assert.ok(!node('#calendar').innerHTML.includes('schedule-work-dot'));assert.equal(node('#doctor-timetables').hidden,true,'second doctor click clears markers and chart');
  assert.match(vm.runInContext("calendarWorkMarker({doctorId:'1',period:'full',endTime:'17:00'},'2030-06-10',true)",context),/dot-full/,'calendar full-day 5pm is still a filled dot');
  assert.match(vm.runInContext("calendarWorkMarker({doctorId:'1',period:'full',endTime:'17:00'},'2030-06-08',true)",context),/dot-full/,'Saturday 5pm is a full dot');
  assert.match(vm.runInContext("calendarWorkMarker({doctorId:'1',period:'morning'},'2030-06-10',true)",context),/dot-am/,'morning is an upper-half dot');
  assert.match(vm.runInContext("calendarWorkMarker({doctorId:'1',period:'afternoon'},'2030-06-10',true)",context),/dot-pm/,'explicit afternoon is a lower-half dot');
  assert.equal(context.window.ClinicSchedule.workHours({period:'afternoon'},'2030-06-10',[{id:'lunch',end_time:'14:00:00'}]).hours,'14:00 ~ 19:00','afternoon starts after the shared lunch break');
  assert.equal(context.window.ClinicSchedule.workHours({period:'afternoon',endTime:'17:00'},'2030-06-08').hours,'14:00 ~ 17:00');
  assert.equal(context.window.ClinicSchedule.workHours({period:'morning'},'2030-06-10').hours,'08:30 ~ 13:00');
  const savedRule=originalDoctors[0].weeklySchedules[0];savedRule.end_time='17:00';click({scheduleDoctor:'1'});
  assert.equal((node('#doctor-timetables').innerHTML.match(/dot-full/g)||[]).length,1,'weekly 5pm full day has a full morning dot');
  assert.match(node('#doctor-timetables').innerHTML,/class="timetable-end-time"[^>]*>~5시<\/span>/,'weekly 5pm afternoon cell shows end time');
  assert.ok(!node('#doctor-timetables').innerHTML.includes('dot-pm')&&!node('#doctor-timetables').innerHTML.includes('dot-am'),'individual timetable never uses half dots');
  savedRule.period='morning';vm.runInContext('calendar()',context);
  const morningRows=node('#doctor-timetables').innerHTML.match(/<tbody>([\s\S]*?)<\/tbody>/)[1].split('</tr>');
  assert.match(morningRows[0],/dot-full/);assert.ok(!morningRows[1].includes('schedule-work-dot'));assert.match(morningRows[1],/class="timetable-no-work"[^>]*>-<\/span>/,'morning-only afternoon cell is a dash');
  savedRule.period='afternoon';vm.runInContext('calendar()',context);
  const afternoonRows=node('#doctor-timetables').innerHTML.match(/<tbody>([\s\S]*?)<\/tbody>/)[1].split('</tr>');
  assert.ok(!afternoonRows[0].includes('schedule-work-dot'));assert.match(afternoonRows[0],/class="timetable-no-work"[^>]*>-<\/span>/);assert.match(afternoonRows[1],/dot-full/);assert.ok(!afternoonRows[1].includes('timetable-end-time'),'explicit afternoon shows a full dot, including when ending at five');
  savedRule.period='full';
  savedRule.end_time='19:00';vm.runInContext('calendar()',context);assert.equal((node('#doctor-timetables').innerHTML.match(/dot-full/g)||[]).length,2);assert.ok(!node('#doctor-timetables').innerHTML.includes('dot-pm'),'weekly 7pm full day has two filled dots');click({scheduleDoctor:'1'});
  context.window.holidayData.dates['2030-06-11']='테스트 공휴일';context.window.holidayData.dates['2030-06-12']='대체공휴일';
  vm.runInContext('calendar()',context);
  assert.match(node('#calendar').innerHTML,/<button data-day="11" class="sun/);assert.match(node('#calendar').innerHTML,/<small class="calendar-holiday-name">테스트 공휴일<\/small>/);assert.match(node('#calendar').innerHTML,/<button data-day="12" class="sun/);assert.match(node('#calendar').innerHTML,/<small class="calendar-holiday-name">대체공휴일<\/small>/);
  delete context.window.holidayData.dates['2030-06-11'];delete context.window.holidayData.dates['2030-06-12'];vm.runInContext('scheduleData.doctors=originalDoctors;calendar()',context);
  click({day:'10'});assert.equal(node('.schedule-bottom-sheet').dataset.expanded,'true');assert.equal(node('#schedule-sheet-body').inert,false);assert.equal(scrollCalls,0,'opening details must not scroll the calendar');
  click({close:true});assert.equal(node('.schedule-bottom-sheet').dataset.expanded,'false');assert.equal(node('#schedule-sheet-body').inert,true);
  click({toggle:true});assert.equal(node('.schedule-bottom-sheet').dataset.expanded,'true');
  handlers.keydown({key:'Escape'});assert.equal(node('.schedule-bottom-sheet').dataset.expanded,'false');
  function swipe({body=false,scrollTop=0,dx=0,dy=90,cancel=false}={}){
    const content={scrollTop};let prevented=false;
    handlers.touchstart({target:{closest:selector=>selector==='.schedule-sheet-body'?(body?content:null):node('.schedule-bottom-sheet')},touches:[{clientX:100,clientY:100}]});
    handlers.touchmove({touches:[{clientX:100+dx,clientY:100+dy}],cancelable:true,preventDefault(){prevented=true;}});
    (cancel?handlers.touchcancel:handlers.touchend)({});return prevented;
  }
  click({day:'10'});assert.equal(swipe({body:true,scrollTop:50}),false);assert.equal(node('.schedule-bottom-sheet').dataset.expanded,'true','scrolling inside content must not close the sheet');
  swipe({dx:100,dy:30});assert.equal(node('.schedule-bottom-sheet').dataset.expanded,'true','horizontal swipe does not close');
  swipe({dy:20});assert.equal(node('.schedule-bottom-sheet').dataset.expanded,'true','short downward drag snaps back');
  swipe({cancel:true});assert.equal(node('.schedule-bottom-sheet').dataset.expanded,'true','interrupted gesture does not close');
  assert.equal(swipe({body:true}),true);assert.equal(node('.schedule-bottom-sheet').dataset.expanded,'false','downward swipe at top closes the sheet');
  let blockedClick=false;handlers.click({preventDefault(){blockedClick=true;},target:{closest:()=>node('.schedule-bottom-sheet')}});assert.equal(blockedClick,true,'synthetic tap after swipe cannot reopen the sheet');
  vm.runInContext('ignoreSheetClickUntil=0',context);
  assert.equal(scrollCalls,0,'swipe does not scroll the calendar');
  click({day:'10'});click({month:'1'});assert.equal(node('.schedule-bottom-sheet').dataset.expanded,'false','month navigation resets the detail bar');
  vm.runInContext('calendarMonth=new Date(2030,5,1);selectedDate=new Date(2030,5,10);calendar()',context);
  closures=[{id:1,doctor_id:1,start_date:'2030-06-10',end_date:'2030-06-10'}];
  await interval();await flush();assert.match(node('#schedule-detail').innerHTML,/휴진/);assert.ok(!node('#schedule-detail').innerHTML.includes('진료시간'));
  assert.match(node('#calendar').innerHTML,/closure-band/,'closure ribbons remain visible');
  closures.push({id:2,doctor_id:1,start_date:'2030-06-09',end_date:'2030-06-11'});
  await interval();await flush();click({scheduleDoctor:'1'});
  assert.match(node('#calendar').innerHTML,/--calendar-work-row:4/,'work labels move below both overlapping closure lanes');
  assert.match(node('#calendar').innerHTML,/grid-row:2/);assert.match(node('#calendar').innerHTML,/grid-row:3/);
  const closureWeek=node('#calendar').innerHTML.match(/<div class="calendar-week" style="--calendar-work-row:4">([\s\S]*?)<\/div>/)?.[1]||'';
  assert.ok(closureWeek.indexOf('calendar-work-cell')>closureWeek.lastIndexOf('class="closure-band'),'closure ribbons are rendered before work labels');
  click({scheduleDoctor:''});
  closures=[];await windowEvents.focus();await flush();assert.match(node('#schedule-detail').innerHTML,/진료시간/,'admin change restored on screen focus');
  failed=true;await interval();await flush();assert.equal(vm.runInContext('scheduleState',context),'error');assert.match(node('#schedule-detail').innerHTML,/불러오지 못했습니다/);assert.ok(!node('#schedule-detail').innerHTML.includes('테스트'));
  const model=context.window.ClinicSchedule,doctor={id:'1',weekdays:[6],weeklySchedules:[{weekday:6,period:'full',saturday_weeks:'first_third'}]},data={doctors:[doctor],schedules:[],closures:[]};
  assert.equal(model.entries(data,'2026-11-07').length,1);assert.equal(model.entries(data,'2026-11-14').length,0);
  const sw=read('sw.js');assert.ok(sw.includes("key.startsWith('jeileye-doctor-schedule-')"));assert.ok(!sw.includes('localStorage'));assert.ok(sw.includes('url.origin!==scope.origin'));
  console.log('Standalone schedule: independent assets, shared read-only DB/admin, calendar rendering, refresh, closure priority, alternating Saturdays, safe text and offline state passed.');
})().catch(error=>{console.error(error);process.exitCode=1;});
