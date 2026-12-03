(function(){
  'use strict';
  const keys=['doctors','weekly','dates','closures'],weekdays=['일','월','화','수','목','금','토'];
  const make=(tag,text,cls)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node;};
  function valueLabel(key,field,row,doctors){
    const value=row[field.key];
    if(field.key==='period')return window.ClinicAdminModel.scheduleLabel(row);
    if(field.key==='weekday')return weekdays[value]+'요일';
    if(field.type==='doctor')return doctors.find(doctor=>String(doctor.id)===String(value))?.name||'원장 정보 확인 필요';
    if(field.key==='end_time'){
      if(row.period==='morning')return '—';
      const saturday=key==='weekly'?Number(row.weekday)===6:row.schedule_date&&new Date(row.schedule_date+'T12:00:00').getDay()===6;
      return String(value|| (saturday?'17:00':'19:00')).slice(0,5)==='17:00'?'오후 5:00까지':'오후 7:00까지';
    }
    if(field.key==='saturday_weeks'&&Number(row.weekday)!==6)return '—';
    if(field.choices)return field.choices[value]||'—';
    return value===undefined||value===null||value===''?'—':String(value);
  }
  function render(root,options){
    const {data,errors,queries,canEdit,definitions,safeUrl,onEdit,onSave,onReorder}=options,doctors=window.ClinicAdminModel.orderDoctors(data.doctors||[]);
    const pages=options.pages||{};
    const stack=make('div',undefined,'schedule-management');
    for(const key of keys){
      const def=definitions[key],card=make('article',undefined,'schedule-admin-card'),heading=make('div',undefined,'schedule-card-heading');
      card.dataset.scheduleSection=key;
      const title=make('div');title.append(make('h3',def.title),make('p',errors[key]?'조회 실패':'DB 연결 · '+(data[key]||[]).length+'개 항목','schedule-source'));heading.append(title);
      const tools=make('div',undefined,'schedule-card-tools'),searchLabel=make('label',undefined,'schedule-search');
      searchLabel.append(make('span',def.title+' 전체 검색','sr-only'));
      const search=make('input');search.type='search';search.placeholder='원장·일정 찾기';search.value=queries[key]||'';search.disabled=!!errors[key];searchLabel.append(search);tools.append(searchLabel);
      const available=canEdit&&!errors[key]&&(key==='doctors'||(!errors.doctors&&doctors.length>0));
      const add=make('button','새 항목','button');add.type='button';add.disabled=!available;add.onclick=()=>onEdit(key,null);tools.append(add);heading.append(tools);card.append(heading);
      const contents=make('div');card.append(contents);
      const orderStatus=make('p','','schedule-order-status');orderStatus.setAttribute('role','status');if(key==='doctors')card.append(orderStatus);
      function editButton(row,label){const button=make('button','편집','button');button.type='button';button.disabled=!available;button.setAttribute('aria-label',label+' 편집');button.onclick=()=>onEdit(key,row);return button;}
      function draw(){
        contents.replaceChildren();
        if(errors[key]){const error=make('p',errors[key],'error');error.setAttribute('role','alert');contents.append(error);return;}
        if(key!=='doctors'&&errors.doctors)contents.append(make('p','원장 정보를 불러오지 못해 일정 편집이 제한됩니다. 새로고침해 주세요.','error'));
        const terms=search.value.normalize('NFC').toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
        let rows=(key==='doctors'?doctors:(data[key]||[])).filter(row=>{const text=def.fields.map(field=>valueLabel(key,field,row,doctors)).join(' ').normalize('NFC').toLocaleLowerCase();return terms.every(term=>text.includes(term));});
        if(!rows.length){contents.append(make('p',terms.length?'검색 결과가 없습니다.':'등록된 항목이 없습니다.','schedule-empty'));return;}
        const total=rows.length,pageCount=Math.ceil(total/10);
        if(key==='closures'){
          rows.sort((a,b)=>String(b.start_date||'').localeCompare(String(a.start_date||''))||Number(b.id)-Number(a.id));
          pages.closures=Math.max(0,Math.min(pages.closures||0,pageCount-1));
          rows=rows.slice(pages.closures*10,pages.closures*10+10);
        }
        if(key==='weekly'){
          contents.append(make('p','오전·오후와 격주 여부를 변경하면 바로 저장됩니다. 오전·오후 모두 수술이면 달력에 수술로 표시됩니다. 진료가 함께 있으면 달력과 날짜별 일정에는 진료 시간대가 표시됩니다. 삭제 등 상세 수정은 편집을 눌러 주세요.','schedule-inline-hint'));
          const groups=new Map();
          for(const row of rows){const id=String(row.doctor_id);if(!groups.has(id))groups.set(id,[]);groups.get(id).push(row);}
          for(const [id,items] of Array.from(groups).sort((a,b)=>doctors.findIndex(d=>String(d.id)===a[0])-doctors.findIndex(d=>String(d.id)===b[0]))){
            const name=doctors.find(doctor=>String(doctor.id)===id)?.name||'원장 정보 확인 필요',group=make('details',undefined,'schedule-weekly-group');
            group.append(make('summary',name+' · '+items.length+'개 일정'));
            const scroll=make('div',undefined,'schedule-table-scroll');scroll.tabIndex=0;scroll.setAttribute('role','region');scroll.setAttribute('aria-label',name+' 정기 진료 일정 표');
            const table=make('table',undefined,'schedule-admin-table schedule-weekly-table');table.append(make('caption',name+' 정기 진료 일정','sr-only'));
            const head=make('thead'),headRow=make('tr');
            const days=[1,2,3,4,5,6];if(items.some(row=>Number(row.weekday)===0))days.push(0);
            for(const label of ['구분',...days.map(day=>weekdays[day]+'요일')]){const th=make('th',label);th.scope='col';headRow.append(th);}head.append(headRow);table.append(head);
            const body=make('tbody');
            const modeRow=make('tr'),pmRow=make('tr'),weeksRow=make('tr'),actionsRow=make('tr');
            for(const [tr,label] of [[modeRow,'오전'],[pmRow,'오후'],[weeksRow,'격주 여부'],[actionsRow,'관리']]){const th=make('th',label);th.scope='row';tr.append(th);body.append(tr);}
            for(const day of days){
              const row=items.find(item=>Number(item.weekday)===day);
              if(!row){modeRow.append(make('td','미등록','schedule-not-applicable'));pmRow.append(make('td','미등록','schedule-not-applicable'));weeksRow.append(make('td','—','schedule-not-applicable'));actionsRow.append(make('td','—','schedule-not-applicable'));continue;}
              const modeCell=make('td'),mode=make('select');mode.setAttribute('aria-label',name+' '+weekdays[row.weekday]+'요일 진료 구분');
              const choices=window.ClinicAdminModel.scheduleChoices,slots=window.ClinicAdminModel.scheduleSlots(row),pm=make('select');
              mode.setAttribute('aria-label',name+' '+weekdays[row.weekday]+'요일 오전 진료 구분');pm.setAttribute('aria-label',name+' '+weekdays[row.weekday]+'요일 오후 진료 구분');
              for(const select of [mode,pm])for(const [value,label] of Object.entries(choices)){const option=make('option',label);option.value=value;select.append(option);}
              mode.value=slots.am;pm.value=slots.pm;mode.disabled=!available||typeof onSave!=='function';pm.disabled=mode.disabled;modeCell.append(mode);
              const pmCell=make('td');pmCell.append(pm);pmRow.append(pmCell);
              const status=make('span','','schedule-inline-status');status.setAttribute('role','status');modeCell.append(status);modeRow.append(modeCell);
              const weeksCell=make('td');let weeks;
              if(Number(row.weekday)===6){weeks=make('select');weeks.setAttribute('aria-label',name+' 격주 여부');
                for(const [value,label] of Object.entries({all:'매주 토요일',first_third:'첫째·셋째 토요일',second_fourth:'둘째·넷째 토요일'})){const option=make('option',label);option.value=value;weeks.append(option);}
                weeks.value=row.saturday_weeks||'all';weeks.disabled=mode.disabled;weeksCell.append(weeks);
              }else weeksCell.append(make('span','—','schedule-not-applicable'));
              weeksRow.append(weeksCell);const actions=make('td');actions.append(editButton(row,name+' '+weekdays[row.weekday]+'요일 일정'));actionsRow.append(actions);
              let saving=false;
              async function saveInline(){
                if(saving||!available||typeof onSave!=='function')return;
                saving=true;status.textContent='저장 중…';status.dataset.state='saving';
                const controls=['button','input','select'].flatMap(tag=>Array.from(stack.querySelectorAll(tag))).map(node=>[node,node.disabled]);
                controls.forEach(([node])=>node.disabled=true);
                try{await onSave('weekly',{doctor_id:row.doctor_id,weekday:row.weekday,am_period:mode.value,pm_period:pm.value,saturday_weeks:weeks?.value||'all'},row);status.textContent='저장되었습니다.';status.dataset.state='saved';}
                catch(error){const saved=window.ClinicAdminModel.scheduleSlots(row);mode.value=saved.am;pm.value=saved.pm;if(weeks)weeks.value=row.saturday_weeks||'all';status.textContent=error.message||'저장하지 못했습니다.';status.dataset.state='error';}
                finally{saving=false;controls.forEach(([node,disabled])=>node.disabled=disabled);}
              }
              mode.onchange=saveInline;pm.onchange=saveInline;if(weeks)weeks.onchange=saveInline;
            }
            table.append(body);scroll.append(table);group.append(scroll);contents.append(group);
          }
          return;
        }
        const scroll=make('div',undefined,'schedule-table-scroll');scroll.tabIndex=0;scroll.setAttribute('role','region');scroll.setAttribute('aria-label',def.title+' 표');
        const table=make('table',undefined,'schedule-admin-table');table.append(make('caption',def.title,'sr-only'));
        const fields=def.fields.filter(field=>field.key!=='initial'&&field.type!=='hidden'),head=make('thead'),headRow=make('tr');
        if(key==='doctors'){const th=make('th','표시 순서');th.scope='col';headRow.append(th);contents.append(make('p','위·아래 버튼으로 순서를 바꾸면 바로 저장됩니다. 순서 변경 시 검색어를 비워 주세요.','schedule-inline-hint'));}
        for(const field of fields){const th=make('th',field.label);th.scope='col';headRow.append(th);}
        const actionHead=make('th','작업');actionHead.scope='col';headRow.append(actionHead);head.append(headRow);table.append(head);
        const body=make('tbody');
        for(const row of rows){
          const tr=make('tr');
          if(key==='doctors'){
            const cell=make('td',undefined,'schedule-order-cell'),index=doctors.findIndex(doctor=>String(doctor.id)===String(row.id));cell.append(make('span',String(index+1),'schedule-order-number'));
            for(const [step,label,glyph] of [[-1,'위로 이동','↑'],[1,'아래로 이동','↓']]){
              const button=make('button',glyph,'button schedule-order-button');button.type='button';button.setAttribute('aria-label',row.name+' '+label);
              button.disabled=!available||typeof onReorder!=='function'||terms.length>0||index+step<0||index+step>=doctors.length;
              button.onclick=async()=>{
                const ids=doctors.map(doctor=>String(doctor.id));[ids[index],ids[index+step]]=[ids[index+step],ids[index]];
                const controls=['button','input','select'].flatMap(tag=>Array.from(stack.querySelectorAll(tag))).map(node=>[node,node.disabled]);controls.forEach(([node])=>node.disabled=true);
                orderStatus.textContent='순서를 저장하는 중입니다…';orderStatus.dataset.state='saving';
                try{await onReorder(ids);}
                catch(error){orderStatus.textContent=error.message||'순서를 저장하지 못했습니다.';orderStatus.dataset.state='error';}
                finally{controls.forEach(([node,disabled])=>node.disabled=disabled);}
              };
              cell.append(button);
            }
            tr.append(cell);
          }
          for(const field of fields){
            const td=make('td');
            if(field.type==='color'){
              const swatch=make('span',undefined,'schedule-color-swatch');swatch.style.backgroundColor=/^#[0-9a-f]{6}$/i.test(row[field.key]||'')?row[field.key]:'#2d83f5';swatch.setAttribute('aria-label','구분 색상 '+(row[field.key]||''));td.append(swatch);
            }else if(field.type==='image'){
              const url=safeUrl(row[field.key],true);
              if(url){const image=make('img',undefined,'schedule-doctor-photo');image.src=url;image.alt=(row.name||'원장')+' 사진';image.loading='lazy';td.append(image);}else td.textContent='없음';
            }else td.textContent=valueLabel(key,field,row,doctors);
            tr.append(td);
          }
          const actions=make('td');actions.append(editButton(row,key==='doctors'?row.name:valueLabel(key,{key:'doctor_id',type:'doctor'},row,doctors)));tr.append(actions);body.append(tr);
        }
        table.append(body);scroll.append(table);contents.append(scroll);
        if(key==='closures'){
          const pager=make('nav',undefined,'schedule-closures-pagination');pager.setAttribute('aria-label','휴진 목록 페이지');
          const previous=make('button','이전','button'),next=make('button','다음','button');previous.type=next.type='button';
          previous.disabled=pages.closures===0;next.disabled=pages.closures===pageCount-1;
          previous.onclick=()=>{pages.closures--;draw();};next.onclick=()=>{pages.closures++;draw();};
          const status=make('span',`${pages.closures+1} / ${pageCount} · 총 ${total}개`);status.setAttribute('role','status');
          pager.append(previous,status,next);contents.append(pager);
        }
      }
      search.addEventListener('input',()=>{queries[key]=search.value;if(key==='closures')pages.closures=0;draw();});draw();stack.append(card);
    }
    root.append(stack);
  }
  window.ClinicAdminSchedule={render,valueLabel};
}());
