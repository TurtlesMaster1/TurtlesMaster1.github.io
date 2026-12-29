(() => {
'use strict';
const $=s=>document.querySelector(s);
const all=s=>[...document.querySelectorAll(s)];
const map=window.RushCourse;
const view=window.createRushView($('#world'));
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const small=matchMedia('(pointer:coarse),(max-width:680px)');
const icons={DASH:'bolt',LEAP:'leap',SHIELD:'guard'};
const get=(key,fallback)=>{try{return localStorage.getItem('owr-1-'+key)??fallback}catch{return fallback}};
const store=(key,value)=>{try{localStorage.setItem('owr-1-'+key,String(value))}catch{}};
const format=n=>(n/1000).toFixed(2)+'s';
const asWord=s=>s.slice(0,1)+s.slice(1).toLowerCase();
const {Session,parse}=window.RushChallenge;
const demo='#shield-18175.r1.BrIDtIG9oIPQJiIKvIM3oNvIOrIPkIQ4iRfA';
let target=parse(location.hash),session=null;
let visibleReplay=get('replay','1')==='1';
const fastest=new Map();
function saved(power){
  if(!fastest.has(power)){
    const run=parse(get('best-'+power,''));
    fastest.set(power,run?.word===power&&run.moves?run:null);
  }
  return fastest.get(power);
}
function rival(){
  return target?.word===word?target:saved(word);
}
function showBest(){
  const opponent=rival();
  const shared=visibleReplay&&opponent?.moves&&opponent===target;
  $('#best').textContent=shared?'Ghost · '+format(opponent.score):high?'Best '+format(high):'First run';
  $('#best').classList.toggle('ghost',!!shared);
}
function ghost(){return visibleReplay&&session?.ghost||null}
let high=Number(get('best',0));
if(!(high>0&&high<48001))high=0;
let word=target?.word||get('word','SHIELD');
if(!map.order.includes(word))word='SHIELD';
let state='menu',race=new window.RushRace(word),stageBeforePause='menu';
let lastRender=-100,previous=0,refresh=true,ready=2,lastMessage=0,showing='',
    tip=0,newBest=false,sharedTimer=0,locked=false;
const pressed=new Set(),holds=new Map();
const touchKey=key=>[...holds.values()].includes(key);
let audio=null,audible=get('fx','0')==='1';
function initiateFx(){
  if(!audible)return;
  try{
    if(!audio)audio=new AudioContext();
    if(audio.state==='suspended')audio.resume().catch(()=>{});
  }catch{audible=false}
}
function fx(kind){
  if(!audio||!audible||audio.state!=='running')return;
  const sounds={
    jump:[240,600,.14,.043,'sine'],land:[117,43,.045,.031,'triangle'],
    power:[118,788,.28,.045,'sine'],letter:[1260,2230,.12,.035,'sine'],
    stamp:[175,65,.13,.07,'triangle'],reset:[284,62,.34,.055,'sine'],
    finish:[410,660,.57,.038,'triangle'],timeout:[280,58,.63,.041,'triangle'],
    tap:[410,650,.052,.028,'sine'],go:[610,1120,.115,.032,'sine']
  };
  const [from,to,len,level,type]=sounds[kind]||sounds.tap;
  const t=audio.currentTime,osc=audio.createOscillator(),gain=audio.createGain();
  osc.type=type;osc.frequency.setValueAtTime(from,t);osc.frequency.exponentialRampToValueAtTime(to,t+len);
  gain.gain.setValueAtTime(.00001,t);gain.gain.exponentialRampToValueAtTime(level,t+.009);
  gain.gain.exponentialRampToValueAtTime(.00001,t+len);
  osc.connect(gain);gain.connect(audio.destination);osc.start(t);osc.stop(t+len+.016);
}
function soundLabel(){
  $('#audio').setAttribute('aria-pressed',String(audible));
  $('#audio').setAttribute('aria-label',audible?'Mute sound effects':'Turn on sound effects');
  $('#audio use').setAttribute('href',audible?'#sound':'#muted');
}
$('#audio').onclick=()=>{
  audible=!audible;initiateFx();store('fx',audible?'1':'0');soundLabel();fx('tap');
};
function select(value){
  word=value;
  for(const b of all('[data-word]'))b.setAttribute('aria-pressed',String(b.dataset.word===word));
  $('#power use').setAttribute('href','#'+icons[word]);
  $('#power b').textContent=asWord(word);
  $('#power').setAttribute('aria-label','Use '+asWord(word));
  $('#start span').textContent=target?.word===word?'Beat '+format(target.score):'Start run';
  showBest();
}
for(const b of all('[data-word]'))b.onclick=()=>{initiateFx();select(b.dataset.word);fx('tap')};
const markers=all('#track b');
markers.forEach((b,i)=>b.style.left=100*map.stops[i]/map.finish+'%');
function resetInput(){
  session?.clear();
  pressed.clear();holds.clear();
  for(const b of all('.down'))b.classList.remove('down');
}
function transition(to){
  state=to;document.body.dataset.state=to;
  const menu=to==='menu',game=to==='count'||to==='race',modal=!menu&&!game;
  if(!modal&&$('#modal').contains(document.activeElement))document.activeElement.blur();
  $('#modal').hidden=!modal;
  document.querySelector('header').inert=modal;
  document.querySelector('main').inert=modal;
  $('#menu').hidden=!menu;
  $('#hud').hidden=$('#play').hidden=$('#pause').hidden=!game;
  $('#count').hidden=to!=='count';$('#message').hidden=!game||!showing;
  if(!game)resetInput();
  if(modal){$('.ticket').scrollTop=0;$('.ticket').focus({preventScroll:true})}
  if(menu)showBest();
  previous=0;refresh=true;
}
function notify(text,duration=1.35){
  lastMessage=race.t+duration;showing=text;$('#message').textContent=text;$('#message').hidden=false;
}
function prompt(kind,value){
  fx(kind);
  if(kind==='jump')tip=1;
  if(kind==='stamp')notify(value===3?'Last postmark! Take the center bridge.':'Stamped! Next stop — '+map.names[value],1.4);
  if(kind==='letter')notify('Express letter   −0.75s',.85);
  if(kind==='power')notify(asWord(word)+' active',.68);
  if(kind==='reset'){
    notify(({water:'Jump closer to the gold edge.',tram:'Jump the tram or use Shield.',missed:'Stay inside the postmark gate.',saved:'Shield saved your fall!'})[value],1.65);
  }
  if(kind==='finish'||kind==='timeout')result();
}
function start(){
  if(locked)return;
  initiateFx();fx('tap');store('word',word);resetInput();
  session=new Session(word,prompt,rival());race=session.run;
  newBest=false;tip=0;ready=2.1;showing='';lastMessage=0;$('#count').textContent='2';
  $('#start').blur();$('#continue').blur();transition('count');hud();
}
function menu(){
  resetInput();session=null;race=new window.RushRace(word);showing='';transition('menu');
  const updated=parse(location.hash);
  if(updated?.score!==target?.score||updated?.word!==target?.word||String(updated?.moves)!==String(target?.moves)){
    target=updated;select(target?.word||word);
  }
}
window.addEventListener('hashchange',()=>{if(state==='menu')menu()});
function hud(){
  const $time=$('#timer');
  $time.textContent=race.timeLeft.toFixed(1);
  $('#dial').classList.toggle('urgent',race.timeLeft<10);
  $('#stamp').textContent=race.stamps===3?'Board the train':race.stamps+' / 3 postmarks';
  $('#bonus').textContent=race.taken.size+' / 6 letters';
  $('#track i').style.width=Math.max(0,Math.min(100,100*race.d/map.finish))+'%';
  const other=ghost(),pin=$('#ghost-marker');
  pin.hidden=!other;
  if(other)pin.style.left=(other.result?.won?100:Math.max(0,Math.min(100,100*other.d/map.finish)))+'%';
  markers.forEach((el,i)=>el.classList.toggle('got',i<race.stamps));
  const cooling=race.t<race.ready;
  $('#power').classList.toggle('hot',race.running);
  $('#power').classList.toggle('waiting',!race.running&&(cooling||state==='count'));
  $('#power small').textContent=state==='count'?'Get ready':race.running?'Active':cooling?(race.ready-race.t).toFixed(1)+'s':small.matches?'Ready':'E · Ready';
  if(showing&&race.t>=lastMessage){$('#message').hidden=true;showing=''}
}
function dialog(tag,heading,ok,options={}){
  $('#kicker').textContent=tag;$('#heading').textContent=heading;$('#continue').textContent=ok;
  $('#instructions').hidden=!options.help;$('#receipt').hidden=!options.end;
  $('#coach').hidden=state!=='menu';
  $('#back').hidden=!options.back;$('#share').hidden=!options.share;
  $('#back').textContent=options.end?'Change word':'End run';
  $('.more').hidden=!options.end;
  clearTimeout(sharedTimer);$('#copy').textContent='';$('#share').textContent='Copy challenge';
}
function pause(){
  if(state!=='race'&&state!=='count')return;
  stageBeforePause=state;
  dialog('Clock stopped','Run paused','Resume run',{help:true,back:true});
  transition('pause');
}
function how(){
  if(state!=='menu')return;
  dialog('Field guide','How to play','Got it',{help:true});transition('help');
}
$('#ghost-toggle').checked=visibleReplay;
$('#ghost-toggle').onchange=e=>{
  visibleReplay=e.target.checked;store('replay',visibleReplay?'1':'0');
  showBest();if(session)hud();
};
$('#coach').onclick=()=>{
  if(state!=='help')return;
  target=parse(demo);
  if(!target)return;
  visibleReplay=true;$('#ghost-toggle').checked=true;store('replay','1');
  history.replaceState(null,'',demo);
  select(target.word);menu();$('#start').focus({preventScroll:true});
};
function result(){
  const r=race.result;
  if(r.won&&(!high||r.score<high)){
    high=r.score;store('best',high);newBest=true;
  }
  const yes=r.won;
  if(yes&&(!saved(word)||saved(word).score>r.score)){
    const code=session.link(),record=parse(code);
    if(record?.moves){fastest.set(word,record);store('best-'+word,code)}
  }
  const challenge=target?.word===word&&yes;
  const title=challenge&&r.score<target.score?'Challenge won!':yes?'Train caught!':'Train departed';
  dialog(yes?(newBest?'New personal best':'All aboard'):'Last call',title,yes?'Race again':'Try again',
         {end:true,share:yes,back:true});
  $('#score').textContent=yes?format(r.score):race.stamps+' / 3 stamps';
  $('#recap').textContent=yes?format(r.raw)+' on the clock, minus '+race.bonus.toFixed(2)+'s for '+race.taken.size+
    (race.taken.size===1?' envelope.':' envelopes.'):race.falls+' resets. '+race.taken.size+' / 6 envelopes.';
  $('#advice').textContent=yes?'Best '+format(high)+' · '+asWord(word)+' · '+race.falls+' reset'+(race.falls===1?'':'s'):
    race.stamps===3?'Move into the center lane after the third postmark.':
    (race.falls>1?'Jump just before the gold edge. Use Shield at tram crossings.':'Try Dash on the long, solid streets.');
  if(challenge)$('#advice').textContent+=' · Target '+format(target.score);
  transition('result');
}
function resume(){
  if(state==='pause'){resetInput();transition(stageBeforePause)}
  else if(state==='help'){menu();$('#how').focus({preventScroll:true})}
  else if(state==='result')start();
}
$('#pause').onclick=pause;$('#how').onclick=how;$('#back').onclick=menu;
$('#continue').onclick=resume;$('#start').onclick=start;
$('#share').onclick=async()=>{
  if(!race.result?.won)return;
  const code=session.link();
  const message=code.includes('.r1.')?'Race my replay in One Word Rush.':'I caught the last train in One Word Rush.';
  const challenge=message+' Can you beat '+format(race.result.score)+' with '+asWord(word)+'? https://nathanxing.me/rush/'+code;
  try{await navigator.clipboard.writeText(challenge);$('#share').textContent='Copied!';sharedTimer=setTimeout(()=>$('#share').textContent='Copy challenge',2000)}
  catch{$('#copy').textContent=challenge}
};
function doAction(k){
  if(state!=='race')return;
  session.action(k);
}
for(const b of all('[data-down]')){
  b.addEventListener('pointerdown',e=>{
    e.preventDefault();b.setPointerCapture(e.pointerId);holds.set(e.pointerId,b.dataset.down);b.classList.add('down');
  });
  const remove=e=>{holds.delete(e.pointerId);if(!touchKey(b.dataset.down))b.classList.remove('down')};
  b.addEventListener('pointerup',remove);b.addEventListener('lostpointercapture',remove);b.addEventListener('pointercancel',remove);
}
for(const key of ['jump','power']){
  const b=$('#'+key);
  b.addEventListener('pointerdown',e=>{if(e.button===0){e.preventDefault();doAction(key)}});
  b.addEventListener('click',e=>{if(e.detail===0)doAction(key)});
}
window.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  const k=e.code;
  if(k==='Tab'&&!$('#modal').hidden){
    const focusable=all('#modal button,#modal a,#modal input').filter(n=>n.offsetWidth);
    const first=focusable[0],last=focusable.at(-1);
    if(e.shiftKey&&(document.activeElement===first||document.activeElement===$('.ticket'))){e.preventDefault();last.focus()}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
    return;
  }
  if(k==='Escape'||k==='KeyP'){
    if(e.repeat)return;
    if(state==='race'||state==='count')pause();
    else if(state==='pause'||state==='help')resume();
    else if(state==='result')menu();
    return;
  }
  if(state==='menu'&&['Digit1','Digit2','Digit3'].includes(k)){
    const i=Number(k.at(-1))-1;
    select(map.order[i]);all('[data-word]')[i].focus({preventScroll:true});
  }
  if(k==='Enter'&&!e.repeat&&!(e.target instanceof HTMLAnchorElement)&&
      (!(e.target instanceof HTMLButtonElement)||e.target.matches('[data-word]'))){
    e.preventDefault();if(state==='menu')start();else resume();return;
  }
  if(state!=='race'&&state!=='count')return;
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyA','KeyD','KeyE','KeyS'].includes(k)){
    e.preventDefault();pressed.add(k);
    if(!e.repeat){
      if(k==='Space'||k==='ArrowUp')doAction('jump');
      if(k==='KeyE')doAction('power');
    }
  }
});
window.addEventListener('keyup',e=>pressed.delete(e.code));
function lost(){resetInput();pause()}
window.addEventListener('blur',lost);
document.addEventListener('visibilitychange',()=>{if(document.hidden)lost();previous=0});
window.addEventListener('resize',()=>{view.resize();refresh=true});
view.canvas.addEventListener('webglcontextlost',event=>{
  event.preventDefault();lost();locked=true;
  dialog('3D graphics paused','Reconnecting…','Reload game');transition('error');
  $('#continue').onclick=()=>location.reload();
});
view.canvas.addEventListener('webglcontextrestored',()=>location.reload());
let lastUi=0,heroTime=1.6;
function frame(ms){
  const elapsed=previous?Math.max(0,(ms-previous)/1000):0;previous=ms;
  if(elapsed>1.25&&state==='race'){pause()}
  if(state==='count'){
    ready-=Math.min(.25,elapsed);
    $('#count').textContent=ready>1.05?'2':ready>.25?'1':'Go!';
    if(ready<=0){
      transition('race');fx('go');notify(small.matches?'Jump at the gold edge!':'Jump at the gold edge with Space',1.37);
    }
  }else if(state==='race'){
    const steer=Number(pressed.has('ArrowRight')||pressed.has('KeyD')||touchKey('right'))-
                Number(pressed.has('ArrowLeft')||pressed.has('KeyA')||touchKey('left'));
    session.step(elapsed,steer,pressed.has('ArrowDown')||pressed.has('KeyS'));
    if(!tip&&race.d>30.8&&race.d<36.3){notify('Jump!',.32);tip=1}
    if(state==='race'&&ms-lastUi>=1000/30){lastUi=ms;hud()}
  }
  const hero=state==='menu'||state==='help';
  if(!motion.matches&&state==='menu')heroTime+=elapsed;
  const redraw=state==='race'||state==='count'||refresh||
       (state==='menu'&&!motion.matches&&ms-lastRender>1000/18);
  if(redraw&&!document.hidden&&!locked){
    view.draw(race,hero,heroTime,motion.matches,ghost());lastRender=ms;refresh=false;
  }
  requestAnimationFrame(frame);
}
soundLabel();select(word);menu();
$('#start').disabled=false;
requestAnimationFrame(frame);
})();
