(function(){
  'use strict';
  let initialized=false;
  function init({refresh}){
    if(initialized)return;initialized=true;
    const indicator=document.querySelector('#pull-refresh'),label=document.querySelector('#pull-refresh-status');
    if(!indicator||!label)return;
    let gesture=null,busy=false,suppressClickUntil=0;
    const top=()=>Number(window.scrollY||document.scrollingElement?.scrollTop||0)<=0;
    function reset(){indicator.style.setProperty('--pull-height','0px');indicator.dataset.state='idle';}
    document.addEventListener('touchstart',event=>{
      if(busy||event.touches.length!==1||!top()||event.target.closest('.schedule-bottom-sheet')||document.querySelector('.schedule-bottom-sheet')?.dataset.expanded==='true')return;
      const point=event.touches[0];gesture={x:point.clientX,y:point.clientY,distance:0,dragged:false};
    },{passive:true});
    document.addEventListener('touchmove',event=>{
      if(!gesture)return;
      if(event.touches.length!==1||!top()){gesture=null;reset();return;}
      const point=event.touches[0],dy=point.clientY-gesture.y,dx=point.clientX-gesture.x;
      if(dy<=6||dy<=Math.abs(dx)*1.3){gesture.distance=0;if(gesture.dragged)reset();return;}
      gesture.dragged=true;gesture.distance=dy;if(event.cancelable)event.preventDefault();
      indicator.style.setProperty('--pull-height',Math.min(80,dy*.5)+'px');
      indicator.dataset.state=dy>=90?'ready':'pulling';label.textContent=dy>=90?'놓으면 새로고침됩니다':'아래로 당겨 새로고침';
    },{passive:false});
    document.addEventListener('touchend',async()=>{
      const current=gesture;gesture=null;if(!current)return;
      if(current.dragged)suppressClickUntil=Date.now()+400;
      if(current.distance<90){reset();return;}
      busy=true;indicator.dataset.state='loading';indicator.style.setProperty('--pull-height','56px');label.textContent='진료일정을 새로 불러오는 중입니다';
      try{const success=await refresh();label.textContent=success===false?'인터넷 연결을 확인해 주세요':'새로고침되었습니다';}
      catch{label.textContent='새로고침하지 못했습니다. 다시 시도해 주세요';}
      finally{busy=false;reset();}
    });
    document.addEventListener('touchcancel',()=>{gesture=null;if(!busy)reset();});
    document.addEventListener('click',event=>{if(Date.now()<suppressClickUntil){event.preventDefault();event.stopImmediatePropagation();}},{capture:true});
  }
  window.ClinicPullRefresh={init};
}());
