const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../scripts/app-install.js'),'utf8');
function setup({ua='Android Chrome',standalone=false}={}){
  const events={},dialog={open:false,shown:0,showModal(){this.open=true;this.shown++;},close(){this.open=false;}},button={},footer={},instructions={};
  const chrome={};
  const nodes={'[data-install-app]':button,'.schedule-install-footer':footer,'#app-install-help':dialog,'#app-install-instructions':instructions,'#app-install-chrome':chrome};
  const context=vm.createContext({window:{matchMedia:()=>({matches:standalone,addEventListener(){}}),addEventListener:(name,fn)=>events[name]=fn},navigator:{userAgent:ua},document:{querySelector:selector=>nodes[selector],addEventListener:(name,fn)=>events[name]=fn}});
  vm.runInContext(source,context);
  return {events,dialog,button,footer,instructions,chrome,click:kind=>events.click({target:{closest:selector=>selector===`[data-install-${kind}]`?{}:null}})};
}
(async()=>{
  const app=setup();assert.equal(app.dialog.shown,0,'no install guidance on initial page');assert.equal(app.button.hidden,false);
  let prompts=0,prevented=false;app.events.beforeinstallprompt({preventDefault(){prevented=true;},prompt:async()=>{prompts++;},userChoice:Promise.resolve({outcome:'accepted'})});
  assert.equal(prevented,true);assert.equal(prompts,0,'browser install event is deferred until click');
  await app.click('app');assert.equal(prompts,1);assert.equal(app.button.disabled,false);assert.equal(app.dialog.shown,0);
  app.events.appinstalled();assert.equal(app.button.hidden,true,'installed app hides the footer button');
  const fallback=setup();await fallback.click('app');assert.match(fallback.instructions.textContent,/Chrome/);assert.equal(fallback.dialog.open,true);await fallback.click('close');assert.equal(fallback.dialog.open,false);
  assert.match(fallback.chrome.href,/^intent:\/\/.*package=com.android.chrome;/);
  const ios=setup({ua:'iPhone Safari'});assert.equal(ios.dialog.shown,0);await ios.click('app');assert.match(ios.instructions.textContent,/공유 버튼 → 홈 화면에 추가/);
  const installed=setup({standalone:true});assert.equal(installed.button.hidden,true);await installed.click('app');assert.equal(installed.dialog.shown,0);
  const declined=setup();declined.events.beforeinstallprompt({preventDefault(){},prompt:async()=>{},userChoice:Promise.resolve({outcome:'dismissed'})});await declined.click('app');assert.equal(declined.dialog.shown,0,'dismissal does not force another prompt');
  console.log('App installation: click-only native prompt, platform fallback, installed state, close and dismissal passed.');
})().catch(error=>{console.error(error);process.exitCode=1;});
