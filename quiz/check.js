(() => {
  'use strict';
  const $=s=>document.querySelector(s);
  const output=$('#score');
  const controls=[...document.querySelectorAll('input')];
  const reveal=(message,success=false)=>{
    output.textContent=message;
    output.classList.toggle('correct',success);
  };
  $('#results').hidden=false;
  $('#share').hidden=false;
  $('#check').addEventListener('click',()=>{
    const answers=[
      ['input[name=box]',$('input[name=box]:checked')?.value,'red','Pick a box.'],
      ['#bakery',$('#bakery').value,'23:57','Enter the actual time at the bakery.'],
      ['#station',$('#station').value,'00:02','Enter the actual time at the station.'],
      ['input[name=verdict]',$('input[name=verdict]:checked')?.value,'innocent','Choose your verdict.']
    ];
    const missing=answers.find(([,v])=>!v);
    if(missing){
      reveal(missing[3]);$(missing[0]).focus();return;
    }
    const correct=answers.map(([,v,expected])=>v===expected);
    const count=correct.filter(Boolean).length;
    const hint=!correct[0]?'Count how many mice would be right for each box.':
      !correct[1]||!correct[2]?'A fast clock needs time taken off. A slow one needs time added.':
      'Do the two words fall on the same day?';
    reveal(count===4?'4 / 4 · Both cases solved! Can you work out how Gerald got to the station?':
      count+' / 4 · '+hint,count===4);
  });
  for(const input of controls)input.addEventListener('input',()=>reveal(''));
  $('#reset').addEventListener('click',()=>{
    for(const i of controls){
      if(i.type==='time')i.value='';
      else i.checked=false;
    }
    $('#solutions').open=false;
    reveal('');$('#notice').textContent='';
    controls[0].focus();
  });
  $('#share').addEventListener('click',async()=>{
    const url='https://nathanxing.me/quiz/';
    try{
      await navigator.clipboard.writeText(url);
      $('#notice').textContent='Quiz link copied. Your answers stay here.';
    }catch{$('#notice').textContent=url}
  });
})();
