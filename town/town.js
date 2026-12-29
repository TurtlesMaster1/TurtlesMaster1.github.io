(() => {
'use strict';
const app = document.getElementById('app');
const modal = document.getElementById('dialog');
const homeMarkup = app.innerHTML;
const routeURL = 'https://nathanxing.me/town/';
const tipURL = 'https://ko-fi.com/nathanxing';
const inquiry = 'mailto:nathan.xing001@gmail.com?subject=' + encodeURIComponent('One Word Town • Midnight Post') + '&body=' + encodeURIComponent('Hi Nathan,\n\nPlease send me the shop link for the $7 Midnight Post game when it is available. I understand this is not an order.\n\nThanks!');
const PRODUCT = ''; // Set only after a working product with automatic file delivery exists.
const key = 'owt:cookie:v1';
const empty = () => ({stage:0, progress:[[],[],[]],hints:[0,0,0],solved:[false,false,false],started:false});
let state=empty(),atHome=true,returnFocus=null;
const icon = (kind) => {
 const paths={
   close:'<path d="m6 6 12 12M6 18 18 6"/>',
   undo:'<path d="M5 5v7h7M5 12a8 8 0 1 1 3 7"/>',
   check:'<path d="m4 12 5 5L20 6"/>',
   glass:'<circle cx="10" cy="10" r="7"/><path d="m15.5 15.5 5 5"/>',
   light:'<path d="M9 17c0-2.5-4-4-4-8a7 7 0 0 1 14 0c0 4-4 5.5-4 8ZM9 20h6M11 23h2"/>',
   right:'<path d="M4 12h16m-7-7 7 7-7 7"/>',
   down:'<path d="M12 4v16m-7-7 7 7 7-7"/>',
   left:'<path d="M20 12H4m7-7-7 7 7 7"/>',
   mail:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="m3 6 9 7 9-7"/>',
   share:'<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M9 11l6-4M9 13l6 4"/>',
   book:'<path d="M3 5q5-2 9 1 4-3 9-1v14q-5-2-9 1-4-3-9-1ZM12 6v14"/>'
 };
 return `<svg viewBox="0 0 24 24" aria-hidden="true">${paths[kind]}</svg>`;
};
const places=[
  {name:'Town hall',wall:'Brick',roof:'Bell',door:'Blue',color:'#225e7c',siding:'#bf6845',top:'steeple'},
  {name:'Icehouse',wall:'Stone',roof:'No bell',door:'Blue',color:'#225e7c',siding:'#98a4a0',top:'chimney'},
  {name:'Windmill',wall:'Timber',roof:'No bell',door:'Green',color:'#316b4d',siding:'#d5a359',top:'sails'},
  {name:'Post office',wall:'Brick',roof:'Bell',door:'Red',color:'#b23d2c',siding:'#bf6845',top:'steeple'}
];
function building(p,i){
 const cap = p.top==='steeple' ? '<path d="M40 26V12h12v14" fill="#f5c36e"/><path d="m37 12 9-9 9 9Z" fill="#304558"/><path d="M43 21q2-9 3-6 2-1 3 6h-6Z" fill="#e7a23f"/>' : p.top==='chimney' ? '<path d="M57 26V10h9v16M55 11h13" fill="#85959c"/>' : '';
 const blades = p.top==='sails' ? '<g stroke="#233751" stroke-width="2"><path d="m24 6 22 19-16-24Zm44 0L46 25 62 1ZM24 44l22-19-16 24Zm44 0L46 25l16 24Z" fill="#ffe8aa"/><circle cx="46" cy="25" r="4" fill="#cf8c41"/></g>' : '';
 return `<svg viewBox="0 0 92 66" aria-hidden="true"><ellipse fill="#dfcfaa" stroke="none" cx="46" cy="60" rx="43" ry="4"/>
 ${cap}<path d="M15 31h62v29H15z" fill="${p.siding}"/><path stroke="#473321" opacity=".28" stroke-width="1" d="M16 39h60M16 46h60M16 53h60M24 32v7m8 0v7m-9 0v7m7 0v7m32-28v7m7 0v7m-9 0v7m7 0v7"/>
 <path d="M9 33 27 17h38l18 16Z" fill="${['#31485b','#366976','#ad5933','#415466'][i]}"/>
 <path d="M39 60V45a7 7 0 0 1 14 0v15Z" fill="${p.color}"/>
 <path d="M21 39h10v12H21zM61 39h10v12H61z" fill="#ffe392"/>
 <path d="M26 40v10M66 40v10M21 45h10m30 0h10M11 60h70"/>
 <circle fill="#ffd273" cx="49" cy="51" r="1.5" stroke="none"/>${blades}</svg>`;
}
const wall='CVLTHDRIRCONWKTA';
const face='RCEDWAKYUNOL';
const scenes=[
 {title:'Three witnesses',intro:'The baker mailed Dale a letter on 365 cookies. Only 364 arrived. Gerald the duck finds crumbs by a door.',
  rule:'Three witnesses describe the building in one word each. <strong>Exactly one is wrong.</strong> Which building fits?',
  answer:'Post office',explain:'The post office is brick and has a bell. Its red door means the witness who said “Blue” was wrong. All three words fit the town hall.',
  hints:['Count how many of the three words fit each building. You want exactly two.', 'The town hall fits all three. Try the other building that has a bell.'],
  wrong:['All three words fit the town hall. One witness must be wrong.','Only “Blue” matches the icehouse. That leaves two wrong witnesses.','None of the three words match the windmill. Find a building that matches two.','']},
 {title:'The sorting wall',intro:'The postmaster points to a wall of letter slots. On an envelope, Gerald spots four tiny instructions written in icing.',
  rule:'Start on the red <strong>C</strong>. For each move, tap only the slot you land on. Keep the starting letter. What does the route spell?',
  answer:'CLOCK',explain:'C, then two right to L, two down to O, one left to C and one down to K. Gerald follows a trail of sugar to the clock tower.',
  hints:['Read the moves from left to right. “Two right” takes you across V to L.','From L, drop two rows to O. Only two short moves remain.'],
  wrong:'Count the spaces you move past the previous slot. Only tap the final slot of each move.'},
 {title:'A warning in icing',intro:'Gerald finds the last cookie in four pieces under the clock. Each shows an hour in icing. The baker left a note.',
  rule:'“The clock runs <strong>two hours fast</strong>.” Read the recorded hours from left to right. Tap each <strong>true hour</strong> to spell the missing word.',
  answer:'DUCK',explain:'The true hours are 4, 9, 2 and 7. Their letters spell DUCK. Gerald races back to Dale just as a bell begins to ring.',
  hints:['A fast clock is ahead of the real time. When it shows six, it is actually four.', 'Take two hours off every reading. Start at 4 (D), then 9 (U).'],
  wrong:'The recorded hours are ahead. Move back two hours for each crumb, starting with six.'}
];
const solutions=[[3],[0,2,10,9,13],[4,9,2,7]];
function valid(s){
 return s && Number.isInteger(s.stage)&&s.stage>=0&&s.stage<=3&&typeof s.started==='boolean'&&['hints','solved','progress'].every(k=>Array.isArray(s[k])&&s[k].length===3)&&s.hints.every(n=>Number.isInteger(n)&&n>=0&&n<=3)&&s.solved.every((v,i)=>typeof v==='boolean'&&(i>=s.stage||v))&&s.progress.every((row,i)=>Array.isArray(row)&&row.length<=solutions[i].length&&row.every(x=>Number.isInteger(x)&&x>=(i===2?1:0)&&x<=[3,15,12][i])&&(!row.length||i!==1||row[0]===0));
}
try {const saved=JSON.parse(localStorage.getItem(key));if(valid(saved))state=saved;}catch{}
function save(){try{localStorage.setItem(key,JSON.stringify(state))}catch{}}
function focusTitle(){window.scrollTo({top:0,behavior:'instant'});document.querySelector('h1')?.focus({preventScroll:true})}
function home(focus=true){
 atHome=true;document.body.classList.remove('playing');app.innerHTML=homeMarkup;
 document.querySelector('.start span').textContent=state.stage===3?'Play again':state.started?'Resume the case':'Play the free case';
 if(focus)focusTitle();
}
function header(){
 return `<header class="casehead"><button class="brand" data-action="home" aria-label="One Word Town title screen"><img src="duck.svg" alt="" width="42" height="42">One Word Town</button>
 <div class="stepdots" aria-label="${state.solved.filter(Boolean).length} of 3 clues solved" role="img">${scenes.map((_,i)=>`<i class="${state.solved[i]?'done':state.stage===i?'now':''}"></i>`).join('')}</div><button class="pill" data-action="home">Title screen</button></header>`;
}
function play(){
 atHome=false;state.started=true;
 if(state.stage===1&&!state.progress[1].length)state.progress[1]=[0];
 save();document.body.classList.add('playing');
 if(state.stage===3){ending();return}
 const s=scenes[state.stage],solved=state.solved[state.stage];
 app.innerHTML=header()+`<main class="casebody"><article class="folio">
 <div class="brief"><p class="overline">${icon('glass')} Clue ${state.stage+1} of 3</p>
 <h1 tabindex="-1">${s.title}</h1>
 <div><p>${s.intro}</p><p>${s.rule}</p></div>
 <div class="hintrow">${solved?'':`<button class="ghost" data-action="hint">${icon('light')} Hint</button>`}</div></div>
 <div class="paper">${solved?success(s):puzzle()}</div></article></main>`;
 if(!solved)refresh();
 focusTitle();
 if(solved){const h=document.getElementById('solved');h.focus({preventScroll:true});h.scrollIntoView({block:'nearest'});}
}
function puzzle(){
 const step=state.stage;
 let html='';
 if(!step){
   html=`<div class="words">${['Brick','Bell','Blue'].map((w,i)=>`<div class="word"><span>${['Pip','Nell','Kit'][i]}</span><b>“${w}”</b></div>`).join('')}</div>
   <div class="places" role="group" aria-label="Choose a building">${places.map((p,i)=>`<button class="place" data-pick="${i}" aria-pressed="false">${building(p,i)}<b>${p.name}</b><span>${p.wall} · ${p.roof}<br>${p.door} door</span></button>`).join('')}</div>`;
 }else if(step===1){
   html=`<div class="route" aria-label="Two right, two down, one left, one down">${[['right',2],['down',2],['left',1],['down',1]].map(([dir,n])=>`<span aria-hidden="true">${n} ${icon(dir)}</span>`).join('')}</div>
   <div class="wall" role="group" aria-label="Mail slots">${[...wall].map((l,i)=>`<button class="tile ${i===0?'starttile':''}" data-pick="${i}" aria-label="Row ${Math.floor(i/4)+1}, column ${i%4+1}, ${l}${i===0?', starting point':''}" aria-pressed="false">${l}<i aria-hidden="true"></i></button>`).join('')}</div>`;
 }else{
   html=`<div class="photos" aria-label="Recorded hours">${[6,11,4,9].map(h=>`<span>${h}:00</span>`).join('')}</div>
   <div class="clock" role="group" aria-label="The letter dial"><div class="clockhub"><img src="duck.svg" alt=""><b>True time</b></div>
   ${[...face].map((l,i)=>{const h=i+1,a=h*Math.PI/6;return `<button class="dialkey" data-pick="${h}" style="left:${50+39.5*Math.sin(a)}%;top:${50-39.5*Math.cos(a)}%" aria-label="${h} o’clock, ${l}" aria-pressed="false"><small>${h}</small>${l}</button>`}).join('')}</div>`;
 }
 return html+`<div class="reply">
 ${step?`<div class="inputrow"><div class="letterline" role="status"></div><button class="round" aria-label="Undo last letter" title="Undo last letter" data-action="undo">${icon('undo')}</button></div>`:''}
 <div role="status" class="feedback"></div><button class="inkbutton" data-action="check" disabled>${step?'Check the word':'Check the building'}</button></div>`;
}
function refresh(){
 const i=state.stage,chosen=state.progress[i],length=solutions[i].length;
 document.querySelector('.feedback').textContent='';
 document.querySelectorAll('[data-pick]').forEach(b=>{
  const k=Number(b.dataset.pick);b.setAttribute('aria-pressed',chosen.includes(k));
  if(i===1)b.querySelector('i').textContent=chosen.includes(k)?String(chosen.indexOf(k)+1):'';
 });
 if(i>0){
  document.querySelector('.letterline').innerHTML=Array.from({length},(_,j)=>{
    const n=chosen[j],ch=n===undefined?'':i===1?wall[n]:face[n-1];
    return `<span class="slot ${ch?'filled':''}">${ch}</span>`;
  }).join('');
  document.querySelector('[data-action=undo]').disabled=chosen.length<=(i===1?1:0);
 }
 document.querySelector('[data-action=check]').disabled=chosen.length!==length;
 save();
}
function choose(k){
 const i=state.stage,arr=state.progress[i];
 if(!i)arr[0]=k;
 else if(arr.at(-1)===k&&arr.length>(i===1?1:0))arr.pop();
 else if(i===1&&arr.includes(k))arr.splice(arr.indexOf(k)+1);
 else if(arr.length<solutions[i].length)arr.push(k);
 else {document.querySelector('.feedback').textContent='Check your word, or undo a letter to change it.';return;}
 refresh();
}
function check(){
 const i=state.stage,v=state.progress[i];
 if(v.join(',')===solutions[i].join(',')){
  state.solved[i]=true;play();return;
 }
 const err=document.querySelector('.feedback');
 err.textContent=i?scenes[i].wrong:scenes[i].wrong[v[0]];
 err.scrollIntoView({block:'nearest'});
}
function success(s){
 return `<div class="passed"><div class="seal">${icon('check')}</div><div class="eyeline">Clue solved</div><h2 tabindex="-1" id="solved">${s.answer}</h2><p>${s.explain}</p>
 <button class="inkbutton" data-action="next">${state.stage===2?'Read the ending':'Next clue'}</button></div>`;
}
function ending(){
 const used=state.hints.filter(h=>h>0).length;
 app.innerHTML=header()+`<main class="result"><div class="solved"><div class="seal">${icon('check')}</div>
 <p class="eyebrow">The 365th Cookie · Case closed</p><h1 tabindex="-1">“DUCK!”</h1>
 <p>Dale looks at Gerald and spends his word. “Obviously.”</p>
 <p>Gerald trips him. A three-tier birthday cake shoots out of the bakery’s new delivery cannon, sails over Dale and lands squarely on the mayor.</p>
 <img class="endingart" src="finale.webp" alt="Gerald watches the mayor balance three tiers of pink birthday cake on his head."><p>Under the icing, the mayor uses his one word for the day.</p><p><strong>“Again.”</strong></p>
 <p class="small">3 clues solved ${used?'· Hints used on '+used+(used===1?' clue':' clues'):'· No hints needed'}</p>
 <p class="follow">One cookie left. Three mice. Two liars.<br><a href="https://www.youtube.com/shorts/bjIYFvI4bmE" target="_blank" rel="noopener noreferrer">Solve the 39-second mystery on YouTube&nbsp;↗</a><br><a href="https://www.youtube.com/@theexplainer-d8h" target="_blank" rel="noopener noreferrer">Subscribe to The explainer&nbsp;↗</a><br><a href="/stories/">Pick one of 25 animated stories</a></p>
 <p>Gerald has 48 seconds to catch the last train.<br><a href="/rush/">Race across town in One Word Rush</a></p>
 <div class="actionrow"><button class="gold" data-action="share">${icon('share')} Share the case</button><button class="ghost" data-action="kit">${icon('book')} Game night edition</button></div>
 <p class="small" id="share-note" role="status"></p>
 <p class="small">Enjoyed the game? <a href="${tipURL}" target="_blank" rel="noopener noreferrer">Support the creator on Ko-fi</a></p></div></main>`;
 focusTitle();
}

function dialogBox(heading,caption,content,variant=''){
 if(!modal.open)returnFocus=document.activeElement;
 document.getElementById('modal').innerHTML=`<div class="modal-inner ${variant}"><button class="round close" aria-label="Close" data-action="close">${icon('close')}</button>
 ${heading?`<div class="eyeline">${caption}</div><h2 id="dialog-title" tabindex="-1">${heading}</h2>`:''}${content}</div>`;
 if(!modal.open)modal.showModal();
 document.getElementById('dialog-title').focus({preventScroll:true});
 modal.scrollTop=0;
}
function tip(){
 const i=state.stage,n=state.hints[i],s=scenes[i];
 const content=`<p>${s.hints[0]}</p>${n>1?`<p>${s.hints[1]}</p>`:''}
 ${n>2?`<p class="answer">${s.answer}</p><p>${s.explain}</p>`:''}
 <div class="dialog-steps"><button class="inkbutton" data-action="${n>2?'fill':'close'}">${n>2?'Use this answer':'Back to the clue'}</button>
 ${n<3?`<button class="plain" data-action="more">${n===1?'Get a second hint':'Show the answer'}</button>`:''}</div>`;
 dialogBox(n===3?'The solution':'A nudge from Gerald','Clue '+(i+1)+' of 3',content);
}
function kit(){
 dialogBox(null,null,`<div class="kit-header"><img src="train.webp" class="kitimg" alt="Gerald carrying a letter at the midnight train station"><div><p class="eyeline">Game night edition</p><h2 id="dialog-title" tabindex="-1">The Midnight Post</h2>
 <p class="price">${PRODUCT?'$7 · Digital download':'Planned price · US $7'}</p></div></div>
 <p>The mail train just pulled in with every envelope empty. Find tomorrow’s missing words before sunrise.</p>
 <ul><li>Six new puzzles and one final mystery.</li><li>Play on a shared screen or print the casebook.</li><li>Hints and worked answers. No host needed.</li></ul>
 ${PRODUCT?`<a class="inkbutton" target="_blank" rel="noopener noreferrer" href="${PRODUCT}">Get the edition on Ko-fi</a>`:
 `<p><strong>The shop isn’t open yet.</strong> Adults can request a launch link by email.</p><a class="inkbutton" href="${inquiry}">${icon('mail')} Request the shop link</a>
 <p class="note">Opens your email app. No order or payment.</p>`}`,'edition');
}
async function share(){
 const note=document.getElementById('share-note');
 const details={title:'One Word Town',text:'I solved The 365th Cookie. Can you work it out with only one word per witness?',url:routeURL};
 if(navigator.share){try{await navigator.share(details);return;}catch(e){if(e.name==='AbortError')return;}}
 try{await navigator.clipboard.writeText(routeURL);note.textContent='Game link copied. No spoilers.'}
 catch{note.textContent='Share this link: '+routeURL}
}
function act(a){
 switch(a){
  case 'help':dialogBox('How to play','The 365th Cookie',`<p>Gerald is a detective with a top hat, a good nose and two very flat feet. You’re his partner.</p><p>Pick a building, trace a trail through the post office and read a clock. Check each answer to move on.</p><p>Wrong guesses are free. Use a hint if you’re stuck. This browser remembers your last clue when local storage is available.</p><button class="inkbutton" data-action="close">Got it</button>`);break;
  case 'credits':dialogBox('About the game','One Word Town',`<p>A puzzle story from <a href="https://www.youtube.com/@theexplainer-d8h" target="_blank" rel="noopener noreferrer">The explainer</a>, inspired by <a href="https://www.youtube.com/shorts/LIss08kKvKc" target="_blank" rel="noopener noreferrer">You only get one word a day</a>. You can play without watching the video.</p><p>This game stores puzzle progress on your device. No account, payment or personal details are needed to play.</p><p>Made with AI-assisted illustration and storytelling. Set in Fraunces and DM Sans.</p><p><a href="${tipURL}" target="_blank" rel="noopener noreferrer">Support the creator on Ko-fi</a> · <a href="https://nathanxing.me/">Nathan Xing</a></p>${state.started?'<button class="inkbutton" data-action="reset">Clear saved game</button>':''}`);break;
  case 'kit':kit();break;
  case 'close':modal.close();break;
  case 'reset':modal.close();state=empty();try{localStorage.removeItem(key)}catch{}home();break;
  case 'start':if(state.stage===3)state=empty();play();break;
  case 'home':home();break;
  case 'hint':state.hints[state.stage]=Math.max(1,state.hints[state.stage]);save();tip();break;
  case 'more':state.hints[state.stage]=Math.min(3,state.hints[state.stage]+1);save();tip();break;
  case 'fill':modal.close();state.progress[state.stage]=solutions[state.stage].slice();refresh();document.querySelector('[data-action=check]').focus();break;
  case 'undo':state.progress[state.stage].pop();refresh();break;
  case 'check':check();break;
  case 'next':state.stage++;play();break;
  case 'share':share();break;
 }
}
modal.addEventListener('close',()=>{if(returnFocus?.isConnected&&document.activeElement===document.body)returnFocus.focus({preventScroll:true});returnFocus=null;});
document.addEventListener('click',e=>{
 if(e.target===modal){modal.close();return;}
 const b=e.target.closest('button');if(!b||b.disabled)return;
 if(b.dataset.pick!==undefined)choose(Number(b.dataset.pick));
 else if(b.dataset.action)act(b.dataset.action);
});
document.addEventListener('keydown',e=>{
 if(atHome||modal.open||state.stage>=3||state.solved[state.stage]||e.ctrlKey||e.altKey||e.metaKey)return;
 if(e.key==='Backspace'){e.preventDefault();document.querySelector('[data-action=undo]')?.click();}
});
home(false);
if(location.hash==='#game-night')kit();
})();
