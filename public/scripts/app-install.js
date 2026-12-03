(function(){
  'use strict';
  let installPrompt=null;
  const button=document.querySelector('[data-install-app]'),dialog=document.querySelector('#app-install-help');
  const standalone=window.matchMedia('(display-mode: standalone)');
  const installed=()=>standalone.matches||navigator.standalone===true;
  function sync(){if(button)button.hidden=installed();}
  function showHelp(){
    const ua=navigator.userAgent||'',ios=/iPhone|iPad|iPod/i.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
    const chrome=document.querySelector('#app-install-chrome'),url='https://jeileye.2025work11a.workers.dev/';
    chrome.href=ios?'googlechromes://jeileye.2025work11a.workers.dev/':/Android/i.test(ua)?'intent://jeileye.2025work11a.workers.dev/#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url='+encodeURIComponent(url)+';end':url;
    let message;
    if(ios)message='Chrome이 설치되어 있어야 버튼을 사용할 수 있습니다. iPhone 앱 설치는 Safari에서 이 페이지를 열고 공유 버튼 → 홈 화면에 추가를 선택해 주세요.';
    else if(/Android/i.test(ua))message='위 버튼으로 Chrome에서 연 뒤, 오른쪽 위 메뉴(⋮) → 앱 설치 또는 홈 화면에 추가를 선택해 주세요. 이미 Chrome에서 보고 있다면 메뉴에서 바로 설치할 수 있습니다. Chrome이 설치되어 있어야 하며, 다른 앱에서 연결이 차단되면 링크를 복사해 Chrome 주소창에 붙여 넣어 주세요.';
    else message='컴퓨터에서는 버튼이 현재 기본 브라우저에서 열립니다. Chrome에서 이 주소를 열고 주소창의 설치 아이콘 또는 메뉴의 앱 설치를 선택해 주세요.';
    document.querySelector('#app-install-instructions').textContent=message;
    if(!dialog.open)dialog.showModal();
  }
  window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPrompt=event;sync();});
  window.addEventListener('appinstalled',()=>{installPrompt=null;if(button)button.hidden=true;if(dialog.open)dialog.close();});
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
