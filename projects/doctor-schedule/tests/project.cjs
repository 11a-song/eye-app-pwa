const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),read=file=>fs.readFileSync(path.join(root,file),'utf8');
for(const file of ['app.js','sw.js','config.js','scripts/schedule-view.js','scripts/schedule-model.js','scripts/schedule-source.js'])new vm.Script(read(file),{filename:file});
for(const match of read('index.html').matchAll(/(?:src|href)="([^"#:]+)"/g))assert.ok(fs.existsSync(path.join(root,match[1])),'missing asset '+match[1]);
assert.ok(!read('index.html').includes('../'),'runtime has no parent dependency');
const nodes=new Map(),handlers={},windowEvents={},queries=[];
function node(selector){if(!nodes.has(selector))nodes.set(selector,{innerHTML:'',textContent:'',href:'',setAttribute(){},querySelector:node,scrollIntoView(){}});return nodes.get(selector);}
let failed=false,interval,closures=[];
const raw={doctors:[{id:1,name:'테스트 <원장>',color:'#2d83f5'}],doctor_weekly_schedules:[{id:1,doctor_id:1,weekday:1,period:'full',end_time:'19:00',saturday_weeks:'all'}],doctor_date_schedules:[],clinic_hours:[{id:'weekday',start_time:'08:30',end_time:'17:00'}]};
const context=vm.createContext({URL,URLSearchParams,AbortSignal,Date,Intl,console,
  document:{visibilityState:'visible',querySelector:node,addEventListener:(name,fn)=>handlers[name]=fn},
  window:{addEventListener:(name,fn)=>windowEvents[name]=fn,setInterval:fn=>interval=fn,matchMedia:()=>({matches:true})},
  location:{protocol:'file:'},navigator:{},matchMedia:()=>({matches:true}),
  fetch:async(url,options)=>{queries.push({url,options});if(failed)throw Error('offline');const table=new URL(url).pathname.split('/').pop();return {ok:true,json:async()=>table==='doctor_closures'?closures:raw[table]};}
});
for(const file of ['config.js','scripts/supabase-config.js','scripts/holidays.js','scripts/schedule-model.js','scripts/schedule-source.js','scripts/schedule-view.js','app.js'])vm.runInContext(read(file),context,{filename:file});
const flush=async()=>{for(let i=0;i<5;i++)await new Promise(resolve=>setImmediate(resolve));};
(async()=>{
  await flush();assert.equal(vm.runInContext('scheduleState',context),'ready');
  assert.equal(queries.length,5);assert.ok(queries.every(query=>query.url.startsWith('https://issyhftzmzpudoeidoum.supabase.co/rest/v1/')));
  assert.ok(queries.every(query=>query.options.cache==='no-store'&&!query.options.method),'shared DB is read-only, never cached');
  assert.equal(node('#shared-admin').href,'https://jeileye.2025work11a.workers.dev/admin.html');
  vm.runInContext('calendarMonth=new Date(2030,5,1);selectedDate=new Date(2030,5,10);calendar()',context);
  assert.match(node('#schedule-detail').innerHTML,/테스트 &lt;원장&gt;/);assert.match(node('#schedule-detail').innerHTML,/오후 7:00/);
  assert.match(node('#schedule-hours').innerHTML,/오후 5:00/,'shared clinic hours reflected');
  closures=[{id:1,doctor_id:1,start_date:'2030-06-10',end_date:'2030-06-10'}];
  await interval();await flush();assert.match(node('#schedule-detail').innerHTML,/휴진/);assert.ok(!node('#schedule-detail').innerHTML.includes('진료시간'));
  closures=[];await windowEvents.focus();await flush();assert.match(node('#schedule-detail').innerHTML,/진료시간/,'admin change restored on screen focus');
  failed=true;await interval();await flush();assert.equal(vm.runInContext('scheduleState',context),'error');assert.match(node('#schedule-detail').innerHTML,/불러오지 못했습니다/);assert.ok(!node('#schedule-detail').innerHTML.includes('테스트'));
  const model=context.window.ClinicSchedule,doctor={id:'1',weekdays:[6],weeklySchedules:[{weekday:6,period:'full',saturday_weeks:'first_third'}]},data={doctors:[doctor],schedules:[],closures:[]};
  assert.equal(model.entries(data,'2026-11-07').length,1);assert.equal(model.entries(data,'2026-11-14').length,0);
  const sw=read('sw.js');assert.ok(sw.includes("key.startsWith('jeileye-doctor-schedule-')"));assert.ok(!sw.includes('localStorage'));assert.ok(sw.includes('url.origin!==scope.origin'));
  console.log('Standalone schedule: independent assets, shared read-only DB/admin, calendar rendering, refresh, closure priority, alternating Saturdays, safe text and offline state passed.');
})().catch(error=>{console.error(error);process.exitCode=1;});
