(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const rows = [...document.querySelectorAll('ol li')];
  const filters = [...document.querySelectorAll('[data-filter]')];
  const search = $('#search input');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const query = text => text.toLowerCase().replace(/[’']/g,'').trim();
  const catalog = rows.map(row=>({
    row, num:row.dataset.n, theme:row.dataset.theme,
    anchor:row.querySelector('.watch'),
    title:row.querySelector('b').textContent,
    label:row.querySelector('.blurb small').textContent,
    hook:row.querySelector('.blurb span').textContent,
    indexed:query(row.textContent.replace(/\s+/g,' ')),
  }));
  let selected=catalog[0],active='all',available=catalog,queue=[],timer;
  function filter(group){
    active=group;
    const words=query(search.value).split(/\s+/);
    filters.forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.filter===active)));
    available=catalog.filter(record=>{
      record.row.hidden=!((active==='all'||record.theme===active)&&words.every(word=>record.indexed.includes(word)));
      return !record.row.hidden;
    });
    const n=available.length;
    $('#matches').textContent=n+' '+(n===1?'story':'stories');
    $('#none').hidden=n!==0;
    $('#pick').disabled=n===0;
    $('#pick').textContent=n===1?'Pick match':active==='all'&&!search.value?'Surprise me':'Pick a match';
    $('#pick').prepend(shuffle.cloneNode(true));
    queue=[];
  }
  function setTicket(t){
    selected=t;
    $('.stub b').textContent=t.num;
    $('#line').textContent=t.label;
    $('.feature h2').textContent=t.title;
    $('.feature p').textContent=t.hook;
    $('#watch').href=t.anchor.href;
    $('#watch').setAttribute('aria-label','Watch “'+t.title+'” on YouTube');
    const pair=catalog.find(story=>story.num===t.row.dataset.pair);
    const companion=$('#companion');
    if(companion)companion.hidden=!pair;
    if(companion&&pair){
      companion.href=pair.anchor.href;
      companion.textContent=t.row.dataset.invite+' ↗';
    }
    for(const item of catalog)item.row.classList.toggle('chosen',item===t);
  }
  function choose(){
    if(!available.length)return;
    if(!queue.length){
      queue=available.filter(r=>r!==selected);
      if(!queue.length)queue=[...available];
      for(let i=queue.length-1;i>0;i--){
        const j=Math.floor(Math.random()*(i+1));
        [queue[i],queue[j]]=[queue[j],queue[i]];
      }
    }
    const ticket=queue.pop();
    setTicket(ticket);
    history.replaceState(null,'','#town-'+ticket.num);
    if(!reduced.matches&&$('#ticket').animate){
      $('#ticket').animate([{transform:'translateY(-5px) rotate(-.35deg)'},{transform:'none'}],{duration:270,easing:'ease-out'});
    }
    if($('#ticket').getBoundingClientRect().top<0)$('#ticket').scrollIntoView({block:'center',behavior:reduced.matches?'instant':'smooth'});
  }
  function fromLink(){
    const t=catalog.find(r=>'#town-'+r.num===location.hash);
    if(t)setTicket(t);
    else if(!location.hash)setTicket(catalog[0]);
  }
  async function copyTicket(t){
    const link='https://nathanxing.me/stories/#town-'+t.num;
    const note=$('#notice');
    clearTimeout(timer);
    try{
      await navigator.clipboard.writeText(link);
      note.textContent='Ticket '+t.num+' copied';
    }catch{
      note.textContent=link;
      note.hidden=false;
      const range=document.createRange();range.selectNodeContents(note);
      const selection=window.getSelection();
      selection.removeAllRanges();selection.addRange(range);
    }
    note.hidden=false;
    timer=setTimeout(()=>note.hidden=true,4500);
  }
  const shuffle=$('#pick svg').cloneNode(true);
  for(const item of catalog){
    const copy=item.row.querySelector('button');
    copy.hidden=false;
    copy.addEventListener('click',()=>copyTicket(item));
  }
  for(const el of filters)el.addEventListener('click',()=>filter(el.dataset.filter));
  for(const sel of ['#search','.filters','#choice'])$(sel).hidden=false;
  $('#send').addEventListener('click',()=>copyTicket(selected));
  $('#pick').addEventListener('click',choose);
  $('#reset').addEventListener('click',()=>{search.value='';filter('all');search.focus()});
  search.addEventListener('input',()=>filter(active));
  window.addEventListener('hashchange',fromLink);
  setTicket(catalog[0]);fromLink();filter('all');
})();
