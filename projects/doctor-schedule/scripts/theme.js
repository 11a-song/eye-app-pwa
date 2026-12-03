(function(){
  'use strict';
  const key='jeileye-doctor-schedule-theme';
  function read(){try{return window.localStorage.getItem(key)==='dark'?'dark':'light';}catch{return 'light';}}
  function save(theme){try{window.localStorage.setItem(key,theme==='dark'?'dark':'light');}catch{}}
  const theme=read();document.documentElement.dataset.theme=theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content',theme==='dark'?'#151e2c':'#ffffff');
  window.ClinicScheduleTheme={read,save};
}());
