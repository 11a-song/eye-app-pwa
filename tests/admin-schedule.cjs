const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
class Node{
  constructor(tag='div',text=''){this.tagName=tag.toUpperCase();this.textContent=text;this.children=[];this.dataset={};this.style={};this.attrs={};this.events={};this.value='';this.hidden=false;this.disabled=false;}
  append(...nodes){for(const node of nodes){node.parentElement=this;this.children.push(node);}}
  prepend(node){node.parentElement=this;this.children.unshift(node);}
  replaceChildren(...nodes){this.children=[];this.append(...nodes);}
  setAttribute(key,value){this.attrs[key]=value;}
  addEventListener(key,fn){this.events[key]=fn;}
  querySelectorAll(tag){return descendants(this).filter(node=>node.tagName===tag.toUpperCase());}
  closest(){return this.parentElement;}
  reset(){}
  showModal(){this.open=true;}
  close(){this.open=false;}
}
const descendants=node=>node.children.flatMap(child=>[child,...descendants(child)]);
const text=node=>[node.textContent,...node.children.map(text)].join(' ');
const tags=(node,tag)=>descendants(node).filter(child=>child.tagName===tag.toUpperCase());
const nodes=new Map(),get=selector=>{if(!nodes.has(selector))nodes.set(selector,new Node());return nodes.get(selector);};
const document={createElement:tag=>new Node(tag),querySelector:get,querySelectorAll:()=>[],addEventListener(){}};
get('#add').parentElement=new Node();
get('#editor-form').elements={namedItem:name=>descendants(get('#editor-fields')).find(node=>node.name===name)};
const context=vm.createContext({window:{addEventListener(){},setTimeout},document,URL,console,Option:class extends Node{constructor(label,value){super('option',label);this.value=value;}},setTimeout});
for(const file of ['scripts/admin-model.js','scripts/admin-schedule.js'])vm.runInContext(read(file),context,{filename:file});
const {definitions,safeUrl}=context.window.ClinicAdminModel,view=context.window.ClinicAdminSchedule;
const data={doctors:[{id:1,name:'테스트 원장',color:'#ff0000',photo_url:'javascript:alert(1)'}],weekly:[{id:11,doctor_id:1,weekday:6,period:'full',end_time:'17:00:00',saturday_weeks:'first_third'},{id:12,doctor_id:1,weekday:1,period:'morning'}],dates:[{id:21,doctor_id:1,schedule_date:'2026-11-24',period:'full',end_time:'19:00:00'}],closures:[{id:31,doctor_id:1,start_date:'2026-11-25',end_date:'2026-11-26'}]};
let edits=[];
const root=new Node(),queries={};
view.render(root,{data,errors:{},queries,definitions,safeUrl,canEdit:true,onEdit:(key,row)=>edits.push([key,row])});
const cards=descendants(root).filter(node=>node.dataset.scheduleSection);
assert.equal(cards.length,4);
assert.equal(tags(cards[0],'img').length,0,'unsafe photo URL excluded');
assert.match(text(cards[1]),/테스트 원장 · 2개 일정/);
assert.deepEqual(tags(tags(cards[1],'thead')[0],'th').map(node=>node.textContent),['구분','월요일','화요일','수요일','목요일','금요일','토요일'],'weekdays are horizontal columns');
assert.equal(tags(cards[1],'details').length,1,'each doctor table is an accordion');
assert.equal(tags(tags(cards[1],'tbody')[0],'tr').length,4,'body rows are AM, PM, alternating weeks, and actions');
assert.match(text(cards[1]),/첫째·셋째 토요일/);
assert.match(text(cards[1]),/~5시/);
tags(cards[1],'button').find(node=>node.textContent==='편집').onclick();
assert.equal(edits[0][0],'weekly');assert.equal(edits[0][1].id,12);
tags(cards[2],'button')[0].onclick();assert.deepEqual(edits[1],['dates',null]);
const search=tags(cards[1],'input')[0];search.value='토요일';search.events.input();assert.match(text(cards[1]),/1개 일정/);assert.equal(queries.weekly,'토요일');
search.value='없는 원장';search.events.input();assert.match(text(cards[1]),/검색 결과가 없습니다/);
const failed=new Node();view.render(failed,{data,errors:{doctors:'조회 오류'},queries:{},definitions,safeUrl,canEdit:true,onEdit(){throw Error('must not edit');}});
assert.ok(tags(failed,'button').every(button=>button.disabled),'doctor query failure disables dependent writes');
const escaped=new Node();view.render(escaped,{data:{...data,doctors:[{id:1,name:'<img src=x onerror=alert(1)>'}]},errors:{},queries:{},definitions,safeUrl,canEdit:true,onEdit(){}});
assert.equal(tags(escaped,'img').length,0,'untrusted name is text, not markup');
assert.match(text(escaped),/<img src=x/);

const closurePages={},pagedRoot=new Node(),manyClosures=Array.from({length:23},(_,index)=>({id:100+index,doctor_id:1,start_date:`2026-12-${String(index+1).padStart(2,'0')}`,end_date:`2026-12-${String(index+1).padStart(2,'0')}`}));
const pagedOptions={data:{...data,closures:manyClosures},errors:{},queries:{},pages:closurePages,definitions,safeUrl,canEdit:true,onEdit:(key,row)=>edits.push([key,row])};
view.render(pagedRoot,pagedOptions);
const pagedCard=descendants(pagedRoot).find(node=>node.dataset.scheduleSection==='closures');
const closureRows=()=>tags(tags(pagedCard,'tbody')[0],'tr');
assert.equal(closureRows().length,10);assert.match(text(closureRows()[0]),/2026-12-23/,'latest closure start date is first');
tags(pagedCard,'button').find(node=>node.textContent==='다음').onclick();assert.equal(closurePages.closures,1);assert.equal(closureRows().length,10);assert.match(text(closureRows()[0]),/2026-12-13/);
tags(pagedCard,'button').find(node=>node.textContent==='다음').onclick();assert.equal(closureRows().length,3);assert.equal(tags(pagedCard,'button').find(node=>node.textContent==='다음').disabled,true);
tags(closureRows()[0],'button')[0].onclick();assert.equal(edits.at(-1)[1].start_date,'2026-12-03','paged edit targets the displayed record');
const closureSearch=tags(pagedCard,'input')[0];closureSearch.value='2026-12-02';closureSearch.events.input();assert.equal(closurePages.closures,0);assert.equal(closureRows().length,1,'search includes all pages and resets to first');
closureSearch.value='';closureSearch.events.input();assert.equal(closureRows().length,10);
closurePages.closures=2;const smallerRoot=new Node();view.render(smallerRoot,{...pagedOptions,data:{...data,closures:manyClosures.slice(0,4)}});assert.equal(closurePages.closures,0,'page clamps after deletion shrinks the list');

// Exercise the real admin controller with an in-memory client; no network or DB writes.
let authChange,readError=null,saveError=null,reorderError=null,saved=[],removed=[],reordered=[],role='admin';
const client={auth:{getSession:async()=>({data:{session:{}}}),onAuthStateChange(fn){authChange=fn;}},from(table){return {select(){return this;},order(){return this;},async range(){if(table===readError)return {error:Error('query failed')};const key=Object.keys(definitions).find(key=>definitions[key].table===table);return {data:data[key]||[]};}};}};
context.window.clinicBackend={adminEnabled:true,url:'https://example.supabase.co',publishableKey:'sb_publishable_test'};
context.window.supabase={createClient:()=>client};
context.window.ClinicAdminStore={async verify(){if(role!=='admin')throw Error('관리자 권한 없음');return {email:'test@example.invalid'};},async save(client,key,values,row){if(saveError)throw saveError;saved.push({key,values,row});},async remove(client,key,row){removed.push({key,row});}};
context.window.ClinicAdminStore.reorderDoctors=async(client,ids)=>{if(reorderError)throw reorderError;reordered.push(Array.from(ids));};
vm.runInContext(read('scripts/admin.js'),context,{filename:'scripts/admin.js'});
const flush=async()=>{for(let i=0;i<5;i++)await new Promise(resolve=>setImmediate(resolve));};
(async()=>{
  authChange('INITIAL_SESSION');await new Promise(resolve=>setTimeout(resolve,10));await flush();
  assert.equal(get('#workspace').hidden,false);
  assert.equal(get('#section-title').textContent,'원장별 일정 관리');
  assert.equal(descendants(get('#records')).filter(node=>node.dataset.scheduleSection).length,4);
  const weekly=descendants(get('#records')).find(node=>node.dataset.scheduleSection==='weekly');
  tags(weekly,'button').find(node=>node.attrs['aria-label']?.includes('토요일')).onclick();
  assert.equal(get('#editor').open,true);
  const fields=get('#editor-form').elements;
  for(const slot of ['am_period','pm_period'])assert.deepEqual(tags(fields.namedItem(slot),'option').map(node=>node.textContent),['종일','수술','~5시','빈칸'],'each half-day has the requested four choices');
  assert.equal(fields.namedItem('end_time').value,'17:00','database time seconds normalized for select');
  for(const [key,value] of Object.entries({doctor_id:'1',weekday:'6',period:'full',end_time:'17:00',saturday_weeks:'first_third'}))fields.namedItem(key).value=value;
  await get('#editor-form').events.submit({preventDefault(){}});
  assert.equal(saved.length,1);assert.equal(saved[0].key,'weekly','grouped view saves to selected table');assert.equal(saved[0].row.id,11);
  assert.ok(tags(get('#records'),'button').some(node=>!node.disabled),'controls reenabled after save');
  const adminModel=context.window.ClinicAdminModel;
  for(const [mode,period,end]of [['morning','morning','13:00'],['afternoon','afternoon','19:00'],['until_five','full','17:00'],['full','full','19:00']]){
    const value=adminModel.payload(definitions.weekly,{doctor_id:1,weekday:1,period:mode,end_time:'tampered',saturday_weeks:'all'});
    assert.equal(value.period,period);assert.equal(value.end_time,end,'four modes normalize their own closing times');
  }
  assert.equal(adminModel.payload(definitions.weekly,{doctor_id:1,weekday:6,period:'full',saturday_weeks:'all'}).end_time,'17:00','Saturday full means 5pm');
  assert.equal(adminModel.payload(definitions.weekly,{doctor_id:1,weekday:1,period:'surgery',saturday_weeks:'all'}).period,'surgery');
  const blank=adminModel.payload(definitions.weekly,{doctor_id:1,weekday:1,period:'none',saturday_weeks:'all'});assert.equal(blank.period,'none');assert.equal(blank.end_time,null);
  const mixed=adminModel.payload(definitions.weekly,{doctor_id:1,weekday:1,am_period:'surgery',pm_period:'full',saturday_weeks:'all'});assert.equal(mixed.period,'afternoon');assert.equal(mixed.am_period,'surgery');assert.equal(mixed.pm_period,'full');assert.equal(mixed.end_time,'19:00');
  const bothSurgery=adminModel.payload(definitions.weekly,{doctor_id:1,weekday:1,am_period:'surgery',pm_period:'surgery',saturday_weeks:'all'});assert.equal(bothSurgery.period,'surgery');
  assert.equal(adminModel.payload(definitions.weekly,{doctor_id:1,weekday:1,am_period:'none',pm_period:'none',saturday_weeks:'all'}).period,'none');
  assert.equal(adminModel.scheduleMode({period:'morning'}),'morning','legacy morning entries are preserved');
  assert.equal(adminModel.payload(definitions.dates,{doctor_id:1,schedule_date:'2026-12-05',period:'full'}).end_time,'17:00');
  assert.equal(adminModel.payload(definitions.dates,{doctor_id:1,schedule_date:'2026-12-07',period:'full'}).end_time,'19:00');
  assert.equal(adminModel.scheduleMode({weekday:1,period:'full',end_time:'17:00:00'}),'until_five','existing weekday 5pm entries reopen correctly');
  assert.equal(adminModel.scheduleMode({weekday:6,period:'full',end_time:'17:00:00'}),'full','existing Saturday 5pm remains full');
  const inlineWeekly=descendants(get('#records')).find(node=>node.dataset.scheduleSection==='weekly');
  const monday=tags(inlineWeekly,'select').find(node=>node.attrs['aria-label']?.includes('월요일 오후'));
  monday.value='until_five';const pending=monday.onchange();
  assert.equal(monday.disabled,true,'inline controls locked during save');
  await pending;assert.equal(saved.length,2);assert.equal(saved[1].row.id,12);assert.equal(saved[1].key,'weekly');
  assert.equal(saved[1].values.pm_period,'until_five');assert.equal(data.weekly[1].period,'full');assert.equal(data.weekly[1].end_time,'17:00');
  assert.equal(monday.disabled,false);assert.match(text(inlineWeekly),/저장되었습니다/);
  saveError=Object.assign(Error('constraint'),{code:'23514'});monday.value='surgery';await monday.onchange();
  assert.equal(saved.length,2,'failed inline update does not change saved data');assert.equal(monday.value,'until_five','failed update restores saved choice');assert.match(text(inlineWeekly),/DB 진료 구분 업데이트/);
  saveError=null;
  const dates=descendants(get('#records')).find(node=>node.dataset.scheduleSection==='dates');tags(dates,'button').find(node=>node.textContent==='편집').onclick();
  assert.equal(fields.namedItem('end_time').value,'19:00');
  fields.namedItem('am_period').value='none';fields.namedItem('pm_period').value='none';get('#editor-fields').onchange({target:fields.namedItem('pm_period')});
  assert.equal(fields.namedItem('end_time').value,'');assert.equal(fields.namedItem('end_time').disabled,true,'blank mode hides irrelevant end time');
  get('#delete').onclick();await get('#delete-yes').onclick();
  assert.equal(removed[0].key,'dates');assert.equal(removed[0].row.id,21,'delete targets selected record in grouped view');
  data.doctors.push({id:2,name:'다른 원장',color:'#00ff00'});await get('#refresh').onclick();await flush();
  let doctorCard=descendants(get('#records')).find(node=>node.dataset.scheduleSection==='doctors');
  let moveDown=tags(doctorCard,'button').find(node=>node.attrs['aria-label']==='테스트 원장 아래로 이동');
  assert.equal(moveDown.disabled,false);await moveDown.onclick();assert.deepEqual(reordered[0],['2','1']);
  doctorCard=descendants(get('#records')).find(node=>node.dataset.scheduleSection==='doctors');
  assert.ok(text(tags(doctorCard,'tbody')[0]).indexOf('다른 원장')<text(tags(doctorCard,'tbody')[0]).indexOf('테스트 원장'),'saved doctor order renders immediately');
  reorderError=Object.assign(Error('missing function'),{code:'PGRST202'});
  await tags(doctorCard,'button').find(node=>node.attrs['aria-label']==='다른 원장 아래로 이동').onclick();
  assert.equal(reordered.length,1);assert.match(text(doctorCard),/20261203-doctor-order.sql/,'migration guidance shown without changing the order');reorderError=null;
  const doctorSearch=tags(doctorCard,'input')[0];doctorSearch.value='테스트';doctorSearch.events.input();
  assert.ok(tags(doctorCard,'button').filter(node=>node.className?.includes('schedule-order-button')).every(node=>node.disabled),'filtered order cannot reorder hidden rows');
  readError='doctor_closures';await get('#refresh').onclick();await flush();
  const closures=descendants(get('#records')).find(node=>node.dataset.scheduleSection==='closures');
  assert.match(text(closures),/query failed/);assert.ok(tags(closures,'button').every(node=>node.disabled));
  assert.ok(tags(get('#records'),'table').length,'other successfully loaded sections remain usable');
  const activeWeekly=descendants(get('#records')).find(node=>node.dataset.scheduleSection==='weekly');
  const activeMode=tags(activeWeekly,'select')[0];role='user';activeMode.value='morning';await activeMode.onchange();
  assert.equal(saved.length,2,'revoked role cannot save inline');assert.equal(get('#workspace').hidden,true,'revoked role hides management');
  await get('#refresh').onclick();await flush();assert.equal(get('#workspace').hidden,true);
  const storeContext=vm.createContext({window:{},URL});vm.runInContext(read('scripts/admin-model.js'),storeContext);vm.runInContext(read('scripts/admin-store.js'),storeContext);
  let rpcCount=0,allowed=true;
  const orderClient={auth:{getUser:async()=>({data:{user:{id:'uid'}}})},from:()=>({select(){return this;},eq(){return this;},maybeSingle:async()=>({data:{id:'uid',role:allowed?'admin':'user'}})}),rpc:async(name,args)=>{rpcCount++;assert.equal(name,'reorder_doctors');assert.deepEqual(Array.from(args.doctor_ids),[2,1]);return {};}};
  await storeContext.window.ClinicAdminStore.reorderDoctors(orderClient,[2,1]);assert.equal(rpcCount,1);
  await assert.rejects(()=>storeContext.window.ClinicAdminStore.reorderDoctors(orderClient,[1,1]));assert.equal(rpcCount,1);
  allowed=false;await assert.rejects(()=>storeContext.window.ClinicAdminStore.reorderDoctors(orderClient,[2,1]));assert.equal(rpcCount,1,'non-admin cannot invoke the reorder RPC');
  console.log('Admin schedule: editable weekly tables, immediate saves, failure rollback, four modes, search, safe text/photos, correct save target, partial failures, and authorization passed.');
})().catch(error=>{console.error(error);process.exitCode=1;});
