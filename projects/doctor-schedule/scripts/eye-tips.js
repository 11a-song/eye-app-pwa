(function(){
  'use strict';
  const nei='https://www.nei.nih.gov/eye-health-information/healthy-vision/how-eyes-work/keep-your-eyes-healthy';
  const cdc='https://www.cdc.gov/contact-lenses/prevention/index.html';
  const tips=[
    {text:'화면을 오래 볼 때는 20분마다 약 6m 떨어진 곳을 20초 동안 바라보며 눈을 쉬게 해 주세요.',source:nei,name:'미국 국립안연구소(NEI)'},
    {text:'선글라스를 고를 때는 색의 진하기보다 UVA·UVB를 99~100% 차단하는지 확인해 주세요.',source:nei,name:'미국 국립안연구소(NEI)'},
    {text:'운동이나 작업 중 눈을 다칠 위험이 있다면 활동에 맞는 보호안경을 착용해 주세요.',source:nei,name:'미국 국립안연구소(NEI)'},
    {text:'눈에 특별한 불편이 없어도 일부 안질환은 증상 없이 진행될 수 있어요. 눈 건강은 안과 검진으로 확인해 주세요.',source:nei,name:'미국 국립안연구소(NEI)'},
    {text:'콘택트렌즈를 만지기 전에는 비누와 물로 손을 씻고 깨끗한 천으로 완전히 말려 주세요.',source:cdc,name:'미국 질병통제예방센터(CDC)'},
    {text:'콘택트렌즈를 낀 채 수영하거나 샤워하지 마세요. 렌즈가 물에 닿지 않도록 관리해 주세요.',source:cdc,name:'미국 질병통제예방센터(CDC)'}
  ];
  let previous=-1;
  function render(){return '<div id="pull-refresh" class="pull-refresh" role="status"><span class="pull-refresh-icon" aria-hidden="true">↻</span><span id="pull-refresh-status">아래로 당겨 새로고침</span></div><aside class="eye-tip-banner" aria-labelledby="eye-tip-heading"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg><div><h2 id="eye-tip-heading">눈 건강 한마디</h2><p id="eye-tip-text"></p><a id="eye-tip-source" target="_blank" rel="noopener noreferrer">정보 출처</a></div></aside>';}
  function show(){
    const candidates=tips.map((_,index)=>index).filter(index=>index!==previous);
    previous=candidates[Math.floor(Math.random()*candidates.length)];
    const tip=tips[previous],text=document.querySelector('#eye-tip-text'),source=document.querySelector('#eye-tip-source');
    if(text)text.textContent=tip.text;
    if(source){source.href=tip.source;source.setAttribute('aria-label',tip.name+' 원문 보기');}
    return tip;
  }
  window.ClinicEyeTips={render,show,tips};
}());
