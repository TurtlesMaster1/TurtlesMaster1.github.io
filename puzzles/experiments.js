// Each experiment uses a fresh random sample on the visitor’s device.
(function(root){
  'use strict';
  function sequence(n){return Array.from({length:n},(_,i)=>i+1)}
  function mix(list,random){
    let a=list.slice();
    for(let j=a.length-1;j>0;j--){
      const k=Math.floor(random()*(j+1));
      [a[j],a[k]]=[a[k],a[j]];
    }
    return a;
  }
  function cycles(perm){
    const seen=new Uint8Array(perm.length),out=[];
    for(let i=0;i<perm.length;i++){
      if(seen[i])continue;
      const group=[];let at=i;
      while(!seen[at]){
        if(at<0||at>=perm.length||!Number.isInteger(at))throw Error('Invalid box number');
        seen[at]=1;group.push(at+1);at=perm[at]-1;
      }
      if(at!==i)throw Error('Repeated entry in box list');
      out.push(group);
    }
    return out.sort((a,b)=>b.length-a.length);
  }
  function boxes(trials=1000,random=Math.random){
    const numbers=sequence(100);
    let example=null,wins=0;
    for(let i=0;i<trials;i++){
      const perm=mix(numbers,random),groups=cycles(perm);
      if(groups[0].length<=50)wins++;
      if(i===0)example={perm,groups};
    }
    return {trials,wins,example};
  }
  function walk(dims,limit,random,record){
    const at=[0,0,0],path=record?[[0,0,0]]:null;
    let first=0;
    for(let s=1;s<=limit;s++){
      const d=Math.floor(random()*2*dims);
      at[d>>1]+=d%2?1:-1;
      if(record)path.push(at.slice());
      if(at[0]===0&&at[1]===0&&at[2]===0){
        if(!first)first=s;
        if(!record)break;
      }
    }
    return {first,path};
  }
  function walks(trials=1000,steps=200,random=Math.random){
    return [2,3].map(dim=>{
      let returns=0,sample;
      for(let i=0;i<trials;i++){
        const path=walk(dim,steps,random,i===0);
        if(!i)sample=path;
        if(path.first)returns++;
      }
      return {trials,dim,steps,returns,sample};
    });
  }
  function riffle(ordered,random){
    // A fair independent coin per output slot. Count the left slots to choose
    // the cut, then interleave, preserving the order within each packet.
    const slots=ordered.map(()=>random()<.5);
    let left=0,right=slots.filter(Boolean).length;
    return slots.map(useLeft=>ordered[useLeft?left++:right++]);
  }
  function neighbors(deck){
    let count=0;
    for(let i=1;i<deck.length;i++)if(deck[i]===deck[i-1]+1)count++;
    return count;
  }
  function shuffles(trials=500,rounds=7,random=Math.random){
    const sums=Array(rounds+1).fill(0),sample=[];
    for(let k=0;k<trials;k++){
      let deck=sequence(52);
      for(let i=0;i<=rounds;i++){
        if(i>0)deck=riffle(deck,random);
        sums[i]+=neighbors(deck);
        if(!k)sample.push(deck);
      }
    }
    return {trials,rounds,means:sums.map(n=>n/trials),sample};
  }
  root.PuzzleLab=Object.freeze({sequence,mix,cycles,boxes,walk,walks,riffle,neighbors,shuffles});
})(globalThis);
