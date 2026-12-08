(function(){
  'use strict';
  const key='jeileye-doctor-schedule-text-size';
  let percent=100;
  try{const saved=Number(window.localStorage.getItem(key));if([90,100,110,120,130].includes(saved))percent=saved;}catch{}
  function sync(){
    const value=document.querySelector('#text-size-value');if(value)value.textContent=percent+'%';
    const minus=document.querySelector('[data-text-size="minus"]'),plus=document.querySelector('[data-text-size="plus"]');
    if(minus)minus.disabled=percent<=90;if(plus)plus.disabled=percent>=130;
  }
  function apply(value,persist=true){
    const number=Number(value);if(!Number.isFinite(number))return;
    percent=Math.min(130,Math.max(90,Math.round(number/10)*10));
    document.documentElement.style.setProperty('--user-font-scale',String(percent/100));
    document.documentElement.dataset.textSize=String(percent);
    if(persist){try{window.localStorage.setItem(key,String(percent));}catch{}}
    sync();
    if(typeof window.dispatchEvent==='function'&&typeof Event==='function')window.dispatchEvent(new Event('resize'));
  }
  document.addEventListener('click',event=>{
    const control=event.target.closest('[data-text-size]');if(!control)return;
    const action=control.dataset.textSize;
    if(action==='reset')apply(100);else if(action==='minus')apply(percent-10);else if(action==='plus')apply(percent+10);
  });
  document.addEventListener('DOMContentLoaded',sync);
  window.ClinicTextSize={get:()=>percent,set:apply};
  apply(percent,false);
}());
