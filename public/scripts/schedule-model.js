// 기존 홈페이지 home.js의 일정 우선순위와 격주 토요일 규칙을 유지합니다.
(function () {
  'use strict';
  function startDate(doctor){return doctor?.name?.replace(/\s*원장\s*$/,'').trim()==='이정진'?'2026-12-01':'';}
  function activeOn(doctor,date){return date>=startDate(doctor);}
  function closuresOn(data, date, doctorId = '') {
    return data.closures.filter(row => (!doctorId || row.doctorId === doctorId) && row.startDate <= date && row.endDate >= date && activeOn(data.doctors.find(doctor=>doctor.id===row.doctorId),date));
  }
  function resolvedEntries(data, date, doctorId = '') {
    const parts = date.split('-').map(Number);
    const weekday = new Date(parts[0], parts[1] - 1, parts[2]).getDay();
    const specific = data.schedules.filter(row => row.date === date);
    const weekly = data.doctors.filter(doctor => {
      const rule = (doctor.weeklySchedules || []).find(row => Number(row.weekday) === weekday);
      const week = Math.floor((parts[2] - 1) / 7) + 1;
      const matchesWeek = weekday !== 6 || !rule || !rule.saturday_weeks || rule.saturday_weeks === 'all' ||
        (rule.saturday_weeks === 'first_third' && [1, 3].includes(week)) ||
        (rule.saturday_weeks === 'second_fourth' && [2, 4].includes(week));
      return doctor.weekdays.includes(weekday) && matchesWeek && !specific.some(row => row.doctorId === doctor.id);
    }).map(doctor => {
      const rule = doctor.weeklySchedules.find(row => Number(row.weekday) === weekday);
      return { doctorId: doctor.id, date, period: rule.period, endTime: rule.end_time,amPeriod:rule.am_period,pmPeriod:rule.pm_period };
    });
    return weekly.concat(specific).filter(row => (!doctorId || row.doctorId === doctorId) && activeOn(data.doctors.find(doctor=>doctor.id===row.doctorId),date) && !closuresOn(data, date, row.doctorId).length);
  }
  function entries(data,date,doctorId=''){return resolvedEntries(data,date,doctorId).filter(hasClinic);}
  function calendarEntries(data,date,doctorId=''){return resolvedEntries(data,date,doctorId).filter(row=>hasClinic(row)||hasSurgery(row));}
  function slots(entry){
    const mode=entry.period||'full',short=mode==='until_five'||(mode==='full'&&String(entry.endTime||entry.end_time||'').slice(0,5)==='17:00');
    return {am:entry.amPeriod??entry.am_period??(mode==='none'||mode==='afternoon'?'none':mode==='surgery'?'surgery':'full'),pm:entry.pmPeriod??entry.pm_period??(mode==='none'||mode==='morning'?'none':mode==='surgery'?'surgery':short?'until_five':'full')};
  }
  function hasClinic(entry){const s=slots(entry);return [s.am,s.pm].some(value=>value==='full'||value==='until_five');}
  function bothSurgery(entry){const s=slots(entry);return s.am==='surgery'&&s.pm==='surgery';}
  function hasSurgery(entry){const s=slots(entry);return s.am==='surgery'||s.pm==='surgery';}
  function workHours(entry, date, clinicHours=[]) {
    if(entry.amPeriod!=null||entry.pmPeriod!=null){
      const s=slots(entry),clinic=value=>value==='full'||value==='until_five',am=clinic(s.am),pm=clinic(s.pm),saturday=new Date(date+'T12:00:00').getDay()===6;
      const lunch=clinicHours.find(row=>row.id==='lunch')?.end_time,startPm=/^\d{2}:\d{2}(:\d{2})?$/.test(lunch||'')?lunch.slice(0,5):'14:00';
      const holiday=(window.holidayData?.dates||{})[date]||'',substitute=holiday.includes('대체공휴일');
      const end=substitute?'19:00':s.pm==='until_five'||saturday?'17:00':'19:00';
      if(am&&pm)return holiday&&!substitute?{label:'오전',hours:'08:30 ~ 13:00'}:{label:'종일',hours:`08:30 ~ ${end}`};
      if(am)return {label:'오전',hours:'08:30 ~ 13:00'};
      if(pm)return {label:'오후',hours:`${startPm} ~ ${end}`};
      return {label:'수술',hours:`${s.am==='surgery'?'08:30':startPm} ~ ${s.pm==='surgery'?end:'13:00'}`};
    }
    if(entry.period==='surgery'){
      const saturday=new Date(date+'T12:00:00').getDay()===6;
      return {label:'수술',hours:`08:30 ~ ${String(entry.endTime||(saturday?'17:00':'19:00')).slice(0,5)==='17:00'?'17:00':'19:00'}`};
    }
    const holiday = (window.holidayData?.dates || {})[date] || '';
    const substitute = holiday.includes('대체공휴일');
    const morning = !substitute && (Boolean(holiday) || entry.period === 'morning');
    const saturday = new Date(date + 'T12:00:00').getDay() === 6;
    const end = substitute ? '19:00' : entry.endTime || (saturday ? '17:00' : '19:00');
    if(entry.period==='afternoon'){
      const lunchEnd=clinicHours.find(row=>row.id==='lunch')?.end_time;
      const start=/^\d{2}:\d{2}(:\d{2})?$/.test(lunchEnd||'')?lunchEnd.slice(0,5):'14:00';
      return {label:'오후',hours:`${start} ~ ${end.slice(0,5)==='17:00'?'17:00':'19:00'}`};
    }
    return { label: morning ? '오전' : '종일', hours: morning ? '08:30 ~ 13:00' : end.slice(0, 5) === '17:00' ? '08:30 ~ 17:00' : '08:30 ~ 19:00' };
  }
  window.ClinicSchedule = { entries,calendarEntries, closuresOn, workHours,slots,hasClinic,bothSurgery,hasSurgery,startDate,activeOn };
}());
