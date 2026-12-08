const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'scripts/text-size.js'),'utf8');
function setup(storage=new Map(),denyStorage=false){
 const nodes=new Map(),events={},variables={};
 const node=key=>{if(!nodes.has(key))nodes.set(key,{textContent:'',disabled:false});return nodes.get(key);};
 const context=vm.createContext({window:{localStorage:{getItem:key=>{if(denyStorage)throw Error('denied');return storage.get(key)||null;},setItem:(key,value)=>{if(denyStorage)throw Error('denied');storage.set(key,value);}}},document:{documentElement:{dataset:{},style:{setProperty:(key,value)=>variables[key]=value}},querySelector:node,addEventListener:(name,fn)=>events[name]=fn}});
 vm.runInContext(source,context);
 return {api:context.window.ClinicTextSize,node,variables,click:action=>events.click({target:{closest:selector=>selector==='[data-text-size]'?{dataset:{textSize:action}}:null}})};
}
const storage=new Map(),page=setup(storage);
assert.equal(page.api.get(),100);assert.equal(page.variables['--user-font-scale'],'1');
page.click('plus');assert.equal(page.api.get(),110);assert.equal(page.node('#text-size-value').textContent,'110%');
assert.equal(setup(storage).api.get(),110,'new page restores the selected size');
for(let i=0;i<10;i++)page.click('plus');assert.equal(page.api.get(),130);assert.equal(page.node('[data-text-size="plus"]').disabled,true);
for(let i=0;i<10;i++)page.click('minus');assert.equal(page.api.get(),90);assert.equal(page.node('[data-text-size="minus"]').disabled,true);
page.click('reset');assert.equal(page.api.get(),100);assert.equal(setup(storage).api.get(),100);
const blocked=setup(new Map(),true);blocked.click('plus');assert.equal(blocked.api.get(),110,'text adjustment still works when storage is unavailable');
storage.set('jeileye-doctor-schedule-text-size','invalid');assert.equal(setup(storage).api.get(),100);
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
assert.ok(html.indexOf('class="schedule-header-text-size"')<html.indexOf('class="schedule-header-theme"'),'text-size icon is left of the theme icon');
for(const file of ['styles.css','schedule.css','typography.css','bottom-sheet.css','calendar-labels.css','timetable.css','refresh-banner.css']){
 const css=fs.readFileSync(path.join(root,file),'utf8');
 for(const match of css.matchAll(/font-size:([^;}]+)/g))assert.ok(match[1].includes('--user-font-scale')||/^(inherit|initial|unset|revert)$/.test(match[1]),'unscaled font size in '+file);
}
console.log('Text size: controls, bounds, reset, persisted settings, storage errors, header placement and font scaling passed.');
