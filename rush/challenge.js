// Race another run locally. The URL fragment contains control changes only.
// The same fixed physics steps run at any display rate. Re-simulate every link
// once before using its replay or score. No names, times of day or server calls.
(() => {
'use strict';
const map=window.RushCourse, Race=window.RushRace;
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const hz=120, end=map.limit*hz, cap=360;
const wordList=map.order;
const jump=8,power=16;
const prefix=(word,score)=>'#'+word.toLowerCase()+'-'+score;
function encode(moves){
  let text='';
  for(const v of moves)text+=alphabet[v>>12]+alphabet[v>>6&63]+alphabet[v&63];
  return text;
}
function decode(text){
  if(!text||text.length%3||text.length>3*cap)return null;
  const moves=[];
  let last=-1,prev=0;
  for(let i=0;i<text.length;i+=3){
    const a=alphabet.indexOf(text[i]),b=alphabet.indexOf(text[i+1]),c=alphabet.indexOf(text[i+2]);
    if(a<0||b<0||c<0)return null;
    const v=(a<<12)|(b<<6)|c,t=v>>5;
    if(t<=last||t>=end||(v&3)===3||(v&31)===prev)return null;
    moves.push(v);last=t;prev=v&7;
  }
  return moves;
}
function advance(race,mask){
  if(mask&jump)race.jump();
  if(mask&power)race.use();
  race.step(1/hz,mask&1?-1:mask&2?1:0,!!(mask&4));
}
class Playback{
  constructor({word,moves}){
    this.run=new Race(word);this.moves=moves;this.next=0;this.held=0;
  }
  tick(n){
    if(this.run.result)return;
    const v=this.moves[this.next];
    if(v!==undefined&&(v>>5)===n){this.held=v&31;this.next++}
    advance(this.run,this.held);this.held&=7;
  }
}
function parse(hash){
  if(typeof hash!=='string'||hash.length>3*cap+30)return null;
  const match=/^#(dash|leap|shield)-([1-9]\d{3,4})(?:\.r1\.([A-Za-z0-9_-]+))?$/.exec(hash);
  if(!match)return null;
  const word=match[1].toUpperCase(),score=Number(match[2]);
  if(!wordList.includes(word)||score<5000||score>map.limit*1000)return null;
  if(!match[3])return {word,score}; // Old time-only invitations remain usable.
  const moves=decode(match[3]);
  if(!moves)return null;
  const checked={word,score,moves},replay=new Playback(checked);
  for(let tick=0;tick<end&&!replay.run.result;tick++)replay.tick(tick);
  const result=replay.run.result;
  if(!result?.won||result.score!==score||replay.next!==moves.length)return null;
  return checked;
}
class Session{
  constructor(word,events,against){
    this.run=new Race(word,events);
    this.peer=against?.moves&&against.word===word?new Playback(against):null;
    this.moves=[];this.tick=0;this.part=0;this.held=0;this.actions=0;
  }
  get ghost(){return this.peer?.run||null}
  action(which){
    if(which==='jump')this.actions|=jump;
    if(which==='power')this.actions|=power;
  }
  clear(){this.actions=0}
  step(elapsed,steer=0,brake=false){
    if(this.run.result||!Number.isFinite(elapsed)||elapsed<=0)return;
    this.part+=Math.min(elapsed,map.limit)*hz;
    const keep=(steer<0?1:steer>0?2:0)|(brake?4:0);
    while(this.part>=1-1e-8&&!this.run.result){
      const mask=keep|this.actions;
      if(this.moves&&mask!==this.held){
        if(this.moves.length<cap&&this.tick<end)this.moves.push((this.tick<<5)|mask);
        else this.moves=null; // Bound link length. Sprawling inputs can still share a time.
      }
      this.held=keep;this.actions=0;
      this.peer?.tick(this.tick);
      this.tick++;this.part-=1;
      advance(this.run,mask);
    }
  }
  link(){
    if(!this.run.result?.won)return '';
    const base=prefix(this.run.word,this.run.result.score);
    return this.moves?.length ? base+'.r1.'+encode(this.moves) : base;
  }
}
window.RushChallenge=Object.freeze({parse,Session});
})();
