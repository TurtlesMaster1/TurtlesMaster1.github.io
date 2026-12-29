// Single-player adaptation of the native course. All times stay on this device.
(() => {
'use strict';
const map = window.RushCourse;
const at = (x,d,margin=0) => {
  for(const [cx,w,a,b,h] of map.deck) {
    if(Math.abs(x-cx)<=w/2+margin && d>=a-margin && d<=b+margin) return h;
  }
  return null;
};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
class Run {
  constructor(word='SHIELD',onEvent=()=>{}) {
    this.word=map.order.includes(word)?word:'SHIELD';
    this.emit=onEvent;
    this.x=map.lanes[0];this.d=0;this.y=0;
    this.vx=0;this.vy=0;this.forward=map.walk;
    this.onFloor=true;this.lastFloor=0;this.buffer=-2;
    this.safe={x:this.x,d:0,y:0};
    this.t=0;this.ready=0;this.active=0;this.invincible=1;
    this.stamps=0;this.falls=0;this.taken=new Set();this.result=null;
    this.dust=0;this.facing=0;this.lastGrounded=true;
  }
  get running(){return this.t<this.active}
  get bonus(){return this.taken.size*.75}
  get timeLeft(){return Math.max(0,map.limit-this.t)}
  get nextGate(){return map.stops[this.stamps]||map.finish}
  ground(){return at(this.x,this.d)}
  tram(index,t=this.t) {
    const m=map.trams[index];return m.radius*Math.sin(t*m.rate+m.phase);
  }
  jump(){this.buffer=this.t+.15}
  use() {
    if(this.result||this.t<this.ready)return false;
    const spec=map.words[this.word];
    this.ready=this.t+spec.cooldown;this.active=this.t+spec.duration;
    if(this.word==='LEAP'){
      this.vy=78;this.onFloor=false;this.lastFloor=-1;this.buffer=-2;
    }
    this.emit('power',this.word);return true;
  }
  reset(reason) {
    const save=reason==='water'&&this.running&&this.word==='SHIELD';
    const spot=save?this.safe:{x:map.lanes[this.stamps],y:0,d:map.stops[this.stamps-1]||0};
    this.x=spot.x;this.d=spot.d;this.y=spot.y;
    if(save)this.active=this.t;else this.falls++;
    this.facing=this.vx=this.vy=0;
    this.onFloor=true;this.lastFloor=this.t;this.buffer=-2;
    this.invincible=this.t+1.25;this.stun=this.t+.48;
    this.emit('reset',save?'saved':reason);
  }
  step(dt,steer=0,brake=false) {
    if(this.result || !Number.isFinite(dt) || dt<=0)return;
    const n=Math.ceil(dt*120);
    for(let i=0;i<n&&!this.result;i++)this.advance(dt/n,clamp(steer,-1,1),brake);
  }
  advance(dt,steer,brake) {
    this.t+=dt;
    if(this.t>=map.limit){this.result={won:false};this.emit('timeout');return}
    if(this.t<this.stun)return;
    if(this.t<this.buffer && (this.onFloor||this.t-this.lastFloor<.095)){
      this.buffer=-2;this.vy=52;this.lastFloor=-1;this.onFloor=false;this.emit('jump');
    }
    this.vx+=(steer*18-this.vx)*(1-Math.exp(-dt*19));
    this.facing+=(this.vx/18*.58-this.facing)*(1-Math.exp(-dt*11));
    const speed=this.running&&this.word==='DASH'?37:this.running&&this.word==='LEAP'?29:map.walk;
    this.forward=brake?0:speed*(steer ? .82 : 1);
    const oldY=this.y;
    this.x=clamp(this.x+dt*this.vx,-29,29);
    this.d+=this.forward*dt;
    this.vy-=dt*196.2;this.y+=this.vy*dt;
    const floor=at(this.x,this.d,.36);
    const grounded=floor!==null&&this.vy<=0&&this.y<=floor&&oldY>=floor-.06;
    if(grounded){
      if(!this.onFloor&&this.vy< -16)this.emit('land');
      this.y=floor;this.vy=0;this.lastFloor=this.t;
      if(at(this.x,this.d,-2)!==null)this.safe={x:this.x,d:this.d,y:this.y};
    }
    this.onFloor=grounded;
    if(this.y< -6.7){this.reset('water');return}
    const shield=this.word==='SHIELD'&&this.running;
    if(!shield&&this.t>this.invincible&&this.y<2.4){
      for(let i=0;i<map.trams.length;i++){
        if(Math.abs(this.d-map.trams[i].d)<map.tramDepth&&Math.abs(this.x-this.tram(i))<6.4){
          this.reset('tram');return;
        }
      }
    }
    if(this.d>this.nextGate+12){this.reset('missed');return}
    if(Math.abs(this.d-this.nextGate)<=6.5&&Math.abs(this.x)<=25.5&&this.y>=-3&&this.y<22){
      if(this.stamps===3){
        const raw=Math.round(this.t*1000);
        this.result={won:true,raw,score:Math.max(raw-this.bonus*1000,1)};
        this.emit('finish',this.result);return;
      }
      this.stamps++;
      this.safe={x:map.lanes[this.stamps],d:map.stops[this.stamps-1],y:0};
      this.emit('stamp',this.stamps);
    }
    for(let i=0;i<map.letters.length;i++){
      const m=map.letters[i];
      if(!this.taken.has(i)&&Math.abs(this.x-m.x)<5&&Math.abs(this.d-m.d)<5.5&&this.y>=-3&&this.y<=6.2){
        this.taken.add(i);this.emit('letter',i);
      }
    }
    this.dust+=dt*(Math.hypot(this.vx,this.forward)/18);
  }
}
window.RushRace=Run;
})();
