(function(){
  'use strict';
  let installPrompt=null;
  const button=document.querySelector('[data-install-app]'),footer=document.querySelector('.schedule-install-footer'),dialog=document.querySelector('#app-install-help');
  const standalone=window.matchMedia('(display-mode: standalone)');
  const installed=()=>standalone.matches||navigator.standalone===true;
  function sync(){if(footer)footer.hidden=installed();}
  function showHelp(){
    const ua=navigator.userAgent||'',ios=/iPhone|iPad|iPod/i.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
    let message;
    if(ios)message='Safari에서 이 페이지를 열고 공유 버튼 → 홈 화면에 추가를 선택해 주세요.';
    else if(/Android/i.test(ua))message='Chrome에서 이 페이지를 열고 오른쪽 위 메뉴(⋮) → 앱 설치 또는 홈 화면에 추가를 선택해 주세요.';
    else message='브라우저 주소창의 설치 아이콘 또는 브라우저 메뉴의 앱 설치를 선택해 주세요. 설치 메뉴가 없다면 Chrome이나 Edge에서 이 페이지를 열어 주세요.';
    document.querySelector('#app-install-instructions').textContent=message;
    if(!dialog.open)dialog.showModal();
  }
  window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPrompt=event;sync();});
  window.addEventListener('appinstalled',()=>{installPrompt=null;if(footer)footer.hidden=true;if(dialog.open)dialog.close();});
  standalone.addEventListener?.('change',sync);
  document.addEventListener('click',async event=>{
    if(event.target.closest('[data-install-close]')){dialog.close();return;}
    if(!event.target.closest('[data-install-app]'))return;
    if(installed()){sync();return;}
    if(!installPrompt){showHelp();return;}
    const prompt=installPrompt;installPrompt=null;button.disabled=true;
    try{await prompt.prompt();await prompt.userChoice;}catch{showHelp();}
    finally{button.disabled=false;}
  });
  sync();
}());
