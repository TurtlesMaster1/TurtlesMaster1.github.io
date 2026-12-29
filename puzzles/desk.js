(() => {
'use strict';
const L=window.PuzzleLab;
const cases=[...document.querySelectorAll('.case')],nav=[...document.querySelectorAll('nav a')];
const ids=cases.map(c=>c.id),answers=[1,0,2];
const $=(sel,parent=document)=>parent.querySelector(sel);
const make=(name,cls,text)=>{
  const el=document.createElement(name);
  if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;
};
const percent=n=>(100*n).toFixed(1)+'%';
const intro=[
  'A slip leads you to the next box. Can the whole group avoid a long loop?',
  'Both paths begin at the same point. The bird has two extra choices on every step.',
  'Watch the order of the numbers. A riffle keeps each packet in its original order.'
];
let active=0,timer;
function change(i,write=false){
  active=Math.max(0,i);
  for(let k=0;k<3;k++){
    cases[k].hidden=k!==active;
    if(k===active)nav[k].setAttribute('aria-current','page');
    else nav[k].removeAttribute('aria-current');
  }
  $('#next').href='#'+ids[(active+1)%3];
  $('#next').textContent='Next · '+nav[(active+1)%3].textContent.trim()+' →';
  $('#copied').textContent='';
  if(write)history.pushState(null,'','#'+ids[active]);
}
function setupNavigation(){
  $('.footnote').hidden=false;
  nav.forEach((a,i)=>a.addEventListener('click',e=>{
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    e.preventDefault();change(i,true);
  }));
  $('#next').addEventListener('click',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;
    e.preventDefault();change((active+1)%3,true);nav[active].focus({preventScroll:true});
    $('nav').scrollIntoView({block:'start'});
  });
  $('#copy').addEventListener('click',async()=>{
    const link='https://nathanxing.me/puzzles/#'+ids[active];
    clearTimeout(timer);
    try{await navigator.clipboard.writeText(link);$('#copied').textContent='Puzzle link copied'}
    catch{$('#copied').textContent=link}
    timer=setTimeout(()=>$('#copied').textContent='',6000);
  });
  window.addEventListener('hashchange',()=>change(ids.indexOf(location.hash.slice(1))));
  change(ids.indexOf(location.hash.slice(1)));
}
function bar(label,count,total,color){
  const line=make('div','bar'),track=make('span','track'),fill=make('span',color);
  fill.style.width=percent(count/total);track.append(fill);
  line.append(make('span','',label),track,make('b','',percent(count/total)));
  return line;
}
function showBoxes(area,extra,label){
  const run=L.boxes(),{groups}=run.example;
  const selected=new Set(groups[0]);
  const grid=make('div','boxes');
  const success=groups[0].length<=50;
  for(let i=1;i<=100;i++)grid.append(make('span',selected.has(i)?(success?'lit':'flag'):'',i));
  area.append(grid);
  label.textContent=success?'Group won':'Group lost';
  const message='The longest loop in this group covers '+selected.size+' boxes.';
  area.setAttribute('aria-label',message);
  extra.append(make('p','caption',message));
  return {headline:run.wins+' of 1,000 groups won',summary:'This sample came to '+percent(run.wins/1000)+'. The exact chance is about 31.18%.'};
}
function pathPlot(path,dim){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 200 172');svg.setAttribute('class','plot');svg.setAttribute('aria-hidden','true');
  const project=([x,y,z])=>dim===2?[x,-y]:[(x-z)*.79,(x+z)*.43-y];
  const pts=path.map(project),xx=pts.map(p=>p[0]),yy=pts.map(p=>p[1]);
  const x=Math.min(...xx),y=Math.min(...yy);
  const w=Math.max(...xx)-x,h=Math.max(...yy)-y;
  const s=Math.min(166/Math.max(1,w),132/Math.max(1,h));
  const draw=pts.map(([a,b])=>[100+(a-x-w/2)*s,86+(b-y-h/2)*s]);
  function add(type,attrs){
    const el=document.createElementNS(svg.namespaceURI,type);
    for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
    svg.append(el);
  }
  add('polyline',{points:draw.map(p=>p.join(',')).join(' '),fill:'none',stroke:dim===2?'#83f3d3':'#ffd072','stroke-width':'2.1','stroke-opacity':.92});
  const first=draw[0],last=draw.at(-1);
  add('circle',{cx:first[0],cy:first[1],r:6,stroke:'#fff6e5',fill:'#09293c','stroke-width':2.8});
  add('circle',{cx:last[0],cy:last[1],r:3.8,stroke:'none',fill:'#ff9872'});
  return svg;
}
function showWalks(area,extra,label){
  const [a,b]=L.walks();
  const pair=make('div','pair');
  for(const [series,name] of [[a,'Walker · 2D'],[b,'Bird · 3D']]){
    const chart=make('div','path');
    chart.append(make('p','',name),pathPlot(series.sample.path,series.dim));pair.append(chart);
  }
  label.textContent='200 steps';
  area.append(pair);
  area.setAttribute('aria-label','Walks of 200 steps. A ring marks the start. A red dot marks the last step. The bird’s path is a projection.');
  extra.append(make('p','caption','Ring = home. Dot = final step. The 3D trail is projected.'),bar('Walker',a.returns,1000,'mint'),bar('Bird',b.returns,1000,'gold'));
  return {headline:'The walker has better odds',summary:'In this sample, '+a.returns+' walkers and '+b.returns+' birds reached home again within 200 steps. Each group started with 1,000.'};
}
function showCards(area,extra,label){
  const results=L.shuffles();
  const deck=make('div','cards');
  const step=make('input','slide');
  step.type='range';step.min='0';step.max='7';step.value='1';step.step='1';step.setAttribute('aria-label','Number of riffles');
  const info=make('p','caption'),amount=make('div','notches');
  for(let i=0;i<=7;i++)amount.append(make('span','',i));
  function draw(){
    const i=Number(step.value),s=results.sample[i];
    deck.replaceChildren();
    for(let k=0;k<52;k++)deck.append(make('span',s[k]===s[k-1]+1?'linked':'',s[k]));
    label.textContent=i+(i===1?' riffle':' riffles');
    const caption=L.neighbors(s)+' pairs in this deck. The average across 500 decks is '+results.means[i].toFixed(2)+'.';
    info.textContent=caption;
    area.setAttribute('aria-label',caption+' Gold cards follow their original neighbor.');
    step.setAttribute('aria-valuetext',label.textContent);
  }
  step.addEventListener('input',draw);draw();area.append(deck);
  extra.append(info,step,amount,make('p','caption','Drag to change the number of riffles. Gold cards still follow their original neighbor.'));
  return {headline:'One riffle leaves about 26 pairs',summary:'After a single riffle, these 500 decks kept '+results.means[1].toFixed(2)+' pairs on average. A uniformly shuffled deck averages just under one.'};
}
function setup(page,i){
  const choices=[...page.querySelectorAll('[data-choice]')];
  const display=$('.display',page),extra=$('.extra',page),label=$('.label',page),run=$('.run',page);
  const board=$('.instrument',page),read=$('.reading',page),head=$('.chartbar>span',page);
  const legend=head.textContent;
  let pick=-1,didRun=false;
  $('.quiz',page).hidden=board.hidden=false;
  head.textContent='The Puzzle Desk';label.textContent='0'+(i+1)+' / 03';
  display.classList.add('cover');display.setAttribute('aria-label','A small filing cabinet, a songbird and playing cards.');
  const hint=make('div','tip',intro[i]);read.append(hint);
  for(const [j,btn] of choices.entries()){
    btn.addEventListener('click',()=>{
      pick=j;
      choices.forEach((o,k)=>o.setAttribute('aria-pressed',String(j===k)));
      if(didRun)grade();
    });
  }
  const judge=make('span','mark');
  function grade(){
    judge.textContent=pick<0?'The result':pick===answers[i]?'Good call':'A surprise';
    choices.forEach((btn,k)=>btn.classList.toggle('correct',k===answers[i]));
  }
  run.addEventListener('click',()=>{
    head.textContent=legend;
    didRun=true;
    page.classList.add('played');
    for(const el of [display,extra,read])el.replaceChildren();
    display.classList.remove('cover');
    const info=[showBoxes,showWalks,showCards][i](display,extra,label);
    read.append(judge,make('h3','',info.headline),make('p','',info.summary));
    grade();run.firstChild.textContent='Run again';
    const top=board.getBoundingClientRect().top;
    if(top>innerHeight*.45)board.scrollIntoView({block:'start'});
  });
}
cases.forEach(setup);
setupNavigation();
})();
