const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),read=file=>fs.readFileSync(path.join(root,file),'utf8');
const elements=new Map(),events={};
function element(key){if(!elements.has(key))elements.set(key,{textContent:'',dataset:{expanded:'false'},attrs:{},style:{values:{},setProperty(name,value){this.values[name]=value;}},setAttribute(key,value){this.attrs[key]=value;}});return elements.get(key);}
let calls=0,finish,fail=false;
const context=vm.createContext({window:{scrollY:0},document:{scrollingElement:{scrollTop:0},querySelector:element,addEventListener:(key,fn)=>events[key]=fn},Date,Math,console});
vm.runInContext(read('scripts/eye-tips.js'),context);vm.runInContext(read('scripts/pull-refresh.js'),context);
const tips=context.window.ClinicEyeTips;assert.equal(tips.tips.length,6);assert.match(tips.render(),/eye-tip-banner/);
let previous;for(let i=0;i<30;i++){const current=tips.show();assert.notEqual(current,previous,'random banner avoids immediate repetition');assert.equal(element('#eye-tip-text').textContent,current.text);assert.match(element('#eye-tip-source').href,/^https:\/\/(www.nei.nih.gov|www.cdc.gov)\//);previous=current;}
context.window.ClinicPullRefresh.init({refresh:async()=>{calls++;tips.show();if(fail)throw Error('offline');await new Promise(resolve=>finish=resolve);return true;}});
function start({sheet=false,x=100,y=0}={}){events.touchstart({touches:[{clientX:x,clientY:y}],target:{closest:()=>sheet?{}:null}});}
function move(x,y){let prevented=false;events.touchmove({touches:[{clientX:x,clientY:y}],cancelable:true,preventDefault(){prevented=true;}});return prevented;}
(async()=>{
  start();assert.equal(move(100,40),true);await events.touchend();assert.equal(calls,0,'short pull does not refresh');
  start();move(240,80);await events.touchend();assert.equal(calls,0,'horizontal gesture does not refresh');
  context.window.scrollY=50;start();move(100,150);await events.touchend();assert.equal(calls,0,'must start at the top');context.window.scrollY=0;
  element('.schedule-bottom-sheet').dataset.expanded='true';start();move(100,150);await events.touchend();assert.equal(calls,0,'open bottom sheet disables page pull');element('.schedule-bottom-sheet').dataset.expanded='false';
  start({sheet:true});move(100,150);await events.touchend();assert.equal(calls,0,'bottom-sheet touch cannot refresh page');
  start();move(100,130);events.touchcancel();await events.touchend();assert.equal(calls,0,'cancelled pull does not refresh');
  start();move(100,130);assert.equal(element('#pull-refresh').dataset.state,'ready');const before=element('#eye-tip-text').textContent;
  const pending=events.touchend();assert.equal(calls,1);assert.equal(element('#pull-refresh').dataset.state,'loading');assert.notEqual(element('#eye-tip-text').textContent,before);
  start();move(100,150);await events.touchend();assert.equal(calls,1,'in-flight refresh cannot be duplicated');finish();await pending;assert.equal(element('#pull-refresh').dataset.state,'idle');assert.equal(element('#pull-refresh').style.values['--pull-height'],'0px');
  fail=true;start();move(100,130);await events.touchend();assert.equal(calls,2);assert.match(element('#pull-refresh-status').textContent,/새로고침하지 못했습니다/);assert.equal(element('#pull-refresh').dataset.state,'idle','failure always releases the indicator');
  let prevented=false;events.click({preventDefault(){prevented=true;},stopImmediatePropagation(){}});assert.equal(prevented,true,'release cannot generate an accidental button tap');
  console.log('Pull refresh/banner: top-only threshold, horizontal/short/cancel guards, bottom-sheet isolation, in-flight guard, failure recovery and non-repeating tips passed.');
})().catch(error=>{console.error(error);process.exitCode=1;});
