// Small, self-contained WebGL renderer for the exported Studio parts.
(() => {
'use strict';
const M=window.RushCourse;
const PI=Math.PI, sin=Math.sin,cos=Math.cos;
const normalize=a=>{let l=Math.hypot(...a)||1;return a.map(v=>v/l)};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const rgb=h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255);
const mat=(r,p)=>r?[0,3,6].map(i=>r[i]*p[0]+r[i+1]*p[1]+r[i+2]*p[2]):p;
const yaw=r=>[cos(r),0,sin(r),0,1,0,-sin(r),0,cos(r)];
const cylinder=[0,-1,0,1,0,0,0,0,1];
const radians=(r)=>r*PI/180;
function writePart(buf,[type,x,y,z,w,h,d,col,kind=0,rot=null,sign=0]){
  const c=rgb(col),k=[w/2,h/2,d/2];
  function vertex(p,n,side=kind,u=0,v=0){
    const a=mat(rot,p.map((v,i)=>v*k[i]));
    const b=mat(rot,n);
    buf.push(a[0]+x,a[1]+y,a[2]+z,...b,...c,side,u,v);
  }
  const tri=[0,1,2,0,2,3];
  if(type===0){
    const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
    for(let axis=0;axis<3;axis++)for(const s of [-1,1]){
      const n=[0,0,0];n[axis]=s;
      const label=axis===2&&s===1&&sign;
      for(const t of tri){
        const [u,v]=corners[t],p=n.slice();
        p[(axis+1)%3]=u*s;p[(axis+2)%3]=v;
        if(label)vertex(p,n,8,(1+u)*.5,(sign-1+(1-v)*.5)/16);
        else vertex(p,n);
      }
    }
  }else if(type===1){
    const N=16,H=10;
    for(let i=0;i<H;i++)for(let j=0;j<N;j++)for(const v of tri){
      const u=(j+(v===1||v===2?1:0))/N*2*PI;
      const a=((i+(v>=2?1:0))/H-.5)*PI;
      const p=[sin(u)*cos(a),sin(a),cos(u)*cos(a)];
      vertex(p,normalize(p.map((o,kx)=>o/k[kx])));
    }
  }else{
    const N=20;
    for(let j=0;j<N;j++){
      const a=2*PI*j/N,b=2*PI*(j+1)/N;
      const p=[0,cos(a),sin(a)],q=[0,cos(b),sin(b)];
      for(const s of [-1,1]){
        const n=[s,0,0];
        vertex(n,n);vertex([s,p[1],p[2]],n);vertex([s,q[1],q[2]],n);
      }
      for(const t of tri){
        const n=t===1||t===2?q:p;
        vertex([t<2?-1:1,n[1],n[2]],n);
      }
    }
  }
}
function courier(){
  const body=[],feet=[],wings=[];
  const egg=(list,x,y,z,w,h,d,c)=>list.push([1,x,y,z,w,h,d,c]);
  egg(body,0,1.08,-.02,2.15,1.64,2.82,'fff2cb');
  egg(body,0,2.21,.34,2.02,1.87,2,'fff8df');
  egg(body,0,2.04,1.29,1.5,.44,1.1,'ff9a38');
  egg(body,0,1.05,-1.18,.94,.72,1.07,'fff2cb');
  for(const s of [-1,1]){
    egg(body,s*.386,2.43,1.21,.24,.34,.17,'0a1730');
    egg(body,s*.386+.042,2.51,1.292,.069,.075,.05,'ffffff');
    egg(body,s*.231,2.21,1.46,.068,.045,.112,'b15628');
    egg(body,s*.65,2.14,1.04,.33,.145,.16,'ffaf78');
  }
  body.push([2,0,3.12,.31,.16,2.47,2.47,'14243a',0,cylinder],
            [2,0,3.66,.31,1.04,1.62,1.62,'172738',0,cylinder],
            [2,0,3.39,.31,.28,1.67,1.67,'ef6342',0,cylinder],
            [2,0,4.2,.31,.072,1.67,1.67,'386176',0,cylinder],
            [0,0,1.43,-1.22,1.45,.98,.41,'a25432'],
            [0,0,1.55,-1.415,1.41,.62,.12,'ffc964'],
            [0,0,1.37,-1.508,.24,.28,.09,'e54532']);
  egg(feet,0,.175,0,.87,.33,1.25,'ffab38');
  egg(wings,0,0,0,.61,.95,1.76,'fff8e3');
  return {body,feet,wings};
}
const vertexShader=`#version 300 es
precision highp float;
layout(location=0) in vec3 p;
layout(location=1) in vec3 norm;
layout(location=2) in vec3 rgb;
layout(location=3) in vec3 extra;
uniform vec3 eye,forward,right,up,offset;
uniform vec2 lens,turn;
uniform float size;
out vec3 color,point,data,normal;
out float depth;
vec3 spin(vec3 v){return vec3(turn.x*v.x+turn.y*v.z,v.y,-turn.y*v.x+turn.x*v.z);}
void main(){
  point=offset+spin(p)*size;
  normal=spin(norm);
  vec3 v=point-eye;
  depth=dot(v,forward);
  gl_Position=vec4(dot(v,right)*lens.x,dot(v,up)*lens.y,depth*1.0015-.4003,depth);
  color=rgb;data=extra;
}`;
const fragmentShader=`#version 300 es
precision highp float;
in vec3 color,point,data,normal;
in float depth;
uniform float now,alpha;
uniform vec3 eye;
uniform sampler2D atlas;
out vec4 paint;
float seam(float t,float r){return 1.-smoothstep(0.,max(.001,fwidth(t)*.65),abs(fract(t+.5)-.5)-r);}
void main(){
  vec3 n=normalize(normal),v=normalize(eye-point);
  float day=max(0.,dot(n,normalize(vec3(-.52,.86,.42))));
  float sky=n.y*.5+.5;
  vec3 light=vec3(.54,.59,.72)*(.83+.32*sky)+day*vec3(.55,.44,.27);
  vec3 c=color*light;
  int kind=int(data.x+.5);
  if(kind==10){
    float dist=dot(data.yz,data.yz);
    float glow=.60*exp(-dist*24.)+.34*exp(-dist*5.);
    paint=vec4(color,glow*(1.-smoothstep(65.,167.,depth)));return;
  }
  float shine=pow(max(0.,1.-abs(dot(n,v))),3.0);
  if(kind==1){c=color*1.13+vec3(.05,.05,.03);}
  if(kind==2){
    float grain=sin(point.x*8.+sin(point.z*2.2))*.021+sin(point.x*2.+point.z*4.)*.015;
    float line=seam(point.z*.625,.012);
    c*=1.+grain-.22*line+.04*sin(floor(point.z*.625)*12.);
  }
  if(kind==3){
    vec2 a=point.xz*.36;float row=floor(a.y);
    float line=max(seam(a.y,.006),seam(a.x*.6+step(1.,mod(row,2.))*.5,.005));
    c*=1.0-line*.19+.04*sin(row*5.+floor(a.x*.6+.5*mod(row,2.)));
  }
  if(kind==4){
    float b=seam(point.y*.61,.021);
    c*=1.-.11*b;
  }
  if(kind==5)c+=shine*vec3(.14,.18,.22);
  if(kind==6){
    float ripple=sin(point.z*2.1+sin(point.x*1.6+now)+now*.67);
    float ribbon=smoothstep(.73,.99,ripple)*smoothstep(.08,.58,sin(.64*point.x+sin(point.z*.28)*1.3+now*.4));
    c=mix(vec3(.02,.22,.31),vec3(.04,.46,.52),sky*.55+ripple*.13);
    c+=ribbon*mix(vec3(.055,.23,.2),vec3(.64,.34,.095),smoothstep(9.,32.,abs(point.x)));
  }
  if(kind==7)c=mix(c,vec3(.47,.58,.72),.49);
  if(kind==8)c=texture(atlas,data.yz).rgb;
  if(kind==9)c=color;
  if(kind==11)c=color*(.70+.24*day)+vec3(.43,.85,1.)*shine;
  if(kind!=1&&kind!=8&&kind!=9&&kind!=6){
    float lamp=1.-smoothstep(0.,13.,length(vec2(abs(point.x)-24.,mod(point.z-8.+28.,56.)-28.)));
    c+=lamp*vec3(.28,.14,.025)*(.42+.58*sky);
    c+=vec3(.16,.14,.098)*shine*.55;
    if(point.y<0.1)c*=.9+.1*smoothstep(-4.,0.,point.y);
  }
  vec3 fog=mix(vec3(.19,.34,.44),vec3(.05,.13,.23),smoothstep(0.,50.,point.y));
  c=mix(c,fog,smoothstep(27.,235.,max(depth,0.))*.98);
  paint=vec4(c,alpha);
}`;
const skyVS=`#version 300 es
out vec2 uv;
void main(){
  vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  uv=p;gl_Position=vec4(p*2.-1.,0.,1.);
}`;
const skyFS=`#version 300 es
precision highp float;
in vec2 uv;
uniform float aspect;
out vec4 paint;
void main(){
  vec2 p=uv*vec2(aspect,1.);
  vec3 a=mix(vec3(.19,.34,.44),vec3(.025,.068,.15),smoothstep(.53,.99,uv.y));
  vec2 cell=p*68.;vec2 h=floor(cell);
  float t=fract(sin(dot(h,vec2(3.245,7.732)))*4224.235);
  float stars=(1.-smoothstep(.018,.108,length(fract(cell)-vec2(t,.53))))*step(.92,t);
  vec2 d=(uv-vec2(.62,.875))*vec2(aspect,1.);
  float moon=1.-smoothstep(.032,.034,length(d));
  float cut=1.-smoothstep(.026,.028,length(d-vec2(.011,.009)));
  paint=vec4(a+vec3(1.,.81,.42)*(max(0.,moon-cut)+stars*.78+exp(-length(d)*22.)*.16),1.);
}`;
function graphics(canvas){
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'low-power',preserveDrawingBuffer:false});
  if(!gl)return null;
  function program(vs,fs){
    const p=gl.createProgram();
    for(const [text,kind] of [[vs,gl.VERTEX_SHADER],[fs,gl.FRAGMENT_SHADER]]){
      const shader=gl.createShader(kind);gl.shaderSource(shader,text);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(p,shader);gl.deleteShader(shader);
    }
    gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
    return p;
  }
  const main=program(vertexShader,fragmentShader),sky=program(skyVS,skyFS);
  const u=Object.fromEntries('eye forward right up offset lens turn size now alpha atlas'.split(' ').map(n=>[n,gl.getUniformLocation(main,n)]));
  const aspectLoc=gl.getUniformLocation(sky,'aspect');
  const atlas=document.createElement('canvas');
  atlas.width=1024;atlas.height=2048;
  const ctx=atlas.getContext('2d');
  ctx.fillStyle='#102137';ctx.fillRect(0,0,atlas.width,atlas.height);
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='900 91px Arial,sans-serif';
  M.signs.forEach(([word,t],i)=>{
    ctx.fillStyle='#'+t;ctx.fillText(word,512,i*128+68,929);
  });
  const tex=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.generateMipmap(gl.TEXTURE_2D);
  atlas.width=1;atlas.height=1;
  function mesh(list){
    const a=[];
    for(const part of list)writePart(a,part);
    return upload(a);
  }
  function upload(a){
    const vao=gl.createVertexArray();gl.bindVertexArray(vao);
    const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.STATIC_DRAW);
    for(let i=0;i<4;i++){
      gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,48,i*12);
    }
    gl.bindVertexArray(null);
    return {vao,n:a.length/12};
  }
  const store={...M.scene,...courier(),
    shadow:[[2,0,0,0,.014,2.55,2.55,'020e14',9,cylinder]],
    shield:[[1,0,2,0,5.8,5.8,5.8,'8effde',1]],
    spark:[[0,0,0,0,.11,.1,1.36,'ffce61',1]],
    dot:[[1,0,0,0,.18,.18,.18,'fff4ad',1]]};
  for(const part of ['body','feet','wings']){
    store['replay'+part]=store[part].map(([shape,x,y,z,w,h,d,c,,rot])=>{
      const shade=['14243a','172738','0a1730','a25432'].includes(c)?'1265ce':
        ['ff9a38','ffab38','ef6342','ffc964'].includes(c)?'b9ffff':'50caff';
      return [shape,x,y,z,w,h,d,shade,11,rot];
    });
  }
  const models=Object.fromEntries(Object.entries(store).map(([k,parts])=>[k,mesh(parts)]));
  const halos=[];
  for(const [shape,x,y,z,w,h,d,c,kind] of M.scene.city){
    if(kind!==1||y<2)continue;
    const bulb=shape===1&&y>15&&w<1,light=w===1.1,windowPane=w===.25;
    if(!bulb&&!light&&!windowPane)continue;
    const radius=bulb?2.8:light?6:6.4;
    for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
      halos.push(x+a*radius,y+b*radius,z+d*.55,0,0,1,...rgb(c),10,a,b);
    }
  }
  models.halos=upload(halos);
  gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  function model(name,x=0,y=0,z=0,angle=0,size=1,alpha=1){
    const m=models[name];gl.bindVertexArray(m.vao);
    gl.uniform3f(u.offset,x,y,z);gl.uniform2f(u.turn,cos(angle),sin(angle));
    gl.uniform1f(u.size,size);gl.uniform1f(u.alpha,alpha);
    if(alpha<1){gl.enable(gl.BLEND);gl.depthMask(false)}
    gl.drawArrays(gl.TRIANGLES,0,m.n);
    if(alpha<1){gl.disable(gl.BLEND);gl.depthMask(true)}
  }

  function draw(r,hero,time,reduced,ghost){
    const w=canvas.width,h=canvas.height;
    const ratio=w/h,portrait=ratio<.88;
    const t=hero?time:r.t;
    const lift=hero?0:Math.max(0,r.y)*.44;
    const speedBoost=r.word==='DASH'&&r.running;
    const distance=portrait?23:17.8;
    const dir=hero?0:r.facing;
    const camX=hero?0:r.x*.95;
    const camY=hero?(portrait?6.6:5.7):9.5+lift;
    const camZ=hero?17:-r.d+distance;
    const eye=[camX,camY,camZ];
    let forward=normalize(hero?[0,portrait ? .033:-.132,-1]:[.025*dir,-.32-lift*.011,-1]);
    const right=normalize(cross(forward,[0,1,0]));
    const up=cross(right,forward);
    const f=1/Math.tan(radians(hero?55:portrait?68:58)*.5);
    gl.viewport(0,0,w,h);
    gl.clearColor(.06,.19,.3,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST);gl.useProgram(sky);
    gl.bindVertexArray(null);gl.uniform1f(aspectLoc,ratio);gl.drawArrays(gl.TRIANGLES,0,3);
    gl.enable(gl.DEPTH_TEST);gl.useProgram(main);
    gl.uniform3fv(u.eye,eye);gl.uniform3fv(u.forward,forward);
    gl.uniform3fv(u.right,right);gl.uniform3fv(u.up,up);
    gl.uniform2f(u.lens,f/ratio,f);gl.uniform1f(u.now,t);gl.uniform1i(u.atlas,0);
    model('city');
    M.trams.forEach((a,i)=>{
      if(!hero&&Math.abs(a.d-r.d)>206)return;
      model('tram'+(i+1),r.tram(i,t),1.62,-a.d);
    });
    M.letters.forEach(({x,d},i)=>{
      if(!hero&&(r.taken.has(i)||Math.abs(d-r.d)>210))return;
      const base=i===2||i===3?5.2:3.8;
      model('letter'+(i+1),x,base+.24*sin(3*t+i),-d,.28*sin(2*t+i));
      if(Math.abs(d-r.d)<65){
        for(let j=0;j<4;j++)model('dot',x+2.5*cos(t*1.6+j*1.6),base+sin(j+t*2.4)*1.55,-d+1.6*sin(t*1.6+j*1.6));
      }
    });
    let a=hero?(portrait ? .52:-.51)+sin(t*.55)*.11:PI-dir;
    const s=hero?(portrait?1.35:1.98):1.02;
    const x=hero?(portrait?0:Math.min(8,ratio*4.42)):r.x;
    const z=hero?(portrait?2:1.8):-r.d;
    const ground=hero?0:r.ground();
    const moving=!hero&&r.onFloor&&(Math.abs(r.vx)>.1||r.forward>0)&&!(r.t<r.stun);
    const cycle=moving?sin(r.dust*15.5):0;
    const y=hero ? .1+.045*sin(t*2.7):r.y+(reduced?0:Math.abs(cycle)*.115);
    if(ground!==null)model('shadow',x,ground+.19,z,0,s*1.1,.4);
    model('body',x,y,z,a,s);
    const point=(xx,yy,zz)=>[x+(cos(a)*xx+sin(a)*zz)*s,y+yy*s,z+(cos(a)*zz-sin(a)*xx)*s];
    for(const side of [-1,1]){
      model('feet',...point(side*.49,.025+Math.max(0,cycle*side)*.3,.27+.43*cycle*side),a+.1*side,s);
      const wave=hero ? .066*sin(t*2.7):!r.onFloor ? .31+.22*sin(t*18):0;
      model('wings',...point(side*(.94+wave),1.18+wave,-.08),a-.1*side,s);
    }
    if(!hero){
      if(ghost&&ghost.d>=r.d-3&&ghost.d<r.d+135){
        // Fade the other courier away where the two runners overlap.
        const gap=Math.hypot(ghost.x-x,ghost.d-r.d,ghost.y-r.y);
        const opacity=Math.min(.44,Math.max(0,(gap-.9)*.18));
        if(opacity>.015){
          const spin=PI-ghost.facing,step=!reduced&&ghost.onFloor?sin(ghost.dust*15.5):0;
          const gx=ghost.x,gy=ghost.y+Math.abs(step)*.115,gz=-ghost.d;
          model('replaybody',gx,gy,gz,spin,1,opacity);
          for(const side of [-1,1]){
            const dz=.27+.43*step*side;
            model('replayfeet',gx+cos(spin)*side*.49+sin(spin)*dz,gy+.025+Math.max(0,step*side)*.3,
              gz+cos(spin)*dz-sin(spin)*side*.49,spin+.1*side,1,opacity);
            const spread=ghost.onFloor ? .94 : 1.2;
            model('replaywings',gx+cos(spin)*side*spread,gy+(ghost.onFloor?1.18:1.45),
              gz-sin(spin)*side*spread,spin-.1*side,1,opacity);
          }
        }
      }
      if(r.word==='SHIELD'&&r.running)model('shield',x,y,z,0,s,.27);
      if((speedBoost||r.word==='LEAP'&&r.running)&&!reduced){
        for(let j=0;j<10;j++){
          const k=(j+1.5)*.78;
          model('spark',x+cos(j*4.27)*1.31,y+1+sin(j*3.24)*.72,z+1+k,0,1.22-j*.05,.86-j*.069);
        }
      }
      if(r.t<r.invincible&&r.t>1.3&&!reduced){
        for(let j=0;j<9;j++)model('dot',x+cos(t*3+j*.7)*1.7,y+2+sin(j*3.4),z+sin(t*3+j*.7)*1.7);
      }
    }
    gl.enable(gl.BLEND);gl.depthMask(false);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);
    model('halos');
    gl.disable(gl.BLEND);gl.depthMask(true);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    gl.bindVertexArray(null);
  }
  return draw;
}
function flat(canvas){
  const g=canvas.getContext('2d');
  return (r,hero,time,reduced,ghost)=>{
    const w=canvas.width,h=canvas.height;
    const size=Math.min(w/48,h/43),pos=hero?0:r.d,shift=hero?0:r.x*.48;
    const sx=x=>w*.5+(x-shift)*size;
    const sy=d=>h*.79-(d-pos)*size*.7;
    const fill=(x,y,b,c,color)=>{g.fillStyle=color;g.fillRect(x,y,b,c)};
    fill(0,0,w,h,'#116477');
    for(let i=0;i<90;i++)fill((i*3193%177)/178*w,(i*47+sy(0)*.3+h*20)%h,size*(.8+i%4),1.3,i%6?'#21909d':'#dda25f');
    for(const [x,b,a,d,,t] of M.deck){
      const col={station:'#35566a',stamp:'#175868',express:'#038279',wood:'#a96146',crossing:'#475f74'}[t];
      fill(sx(x-b/2),sy(d),b*size,(d-a)*size*.7,col);
      for(const line of [x-b/2,x+b/2])fill(sx(line)-1,sy(d),2,(d-a)*size*.7,'#ffd384');
      if(t==='wood'||t==='express')fill(sx(x-b/2),sy(d),b*size,size*.5,'#ffc65c');
    }
    g.textAlign='center';g.textBaseline='middle';g.font='bold '+Math.max(12,size*1.33)+'px sans-serif';
    for(let i=0;i<4;i++){
      const d=M.stops[i]||M.finish;
      fill(sx(-24),sy(d),48*size,3,'#77f6c7');
      g.fillStyle='#fff8d8';g.fillText(i===3?'TRAIN':'POSTMARK 0'+(i+1),sx(0),sy(d)-size*1.3);
    }
    M.trams.forEach(({d},i)=>{
      const x=r.tram(i);
      fill(sx(-25),sy(d+3),50*size,2,'#fc6e4a');
      fill(sx(-25),sy(d-3),50*size,2,'#fc6e4a');
      fill(sx(x-5.3),sy(d+2.55),size*10.6,size*3.57,'#e04e39');
      g.fillStyle='#fff3d3';g.fillText('MAIL',sx(x),sy(d));
    });
    M.letters.forEach(({x,d},i)=>{
      if(!r.taken.has(i)){fill(sx(x-2),sy(d)-size*1.3,size*4,size*2.6,'#ffc85d');g.fillStyle='#b9443c';g.fillText('◆',sx(x),sy(d))}
    });
    const x=hero?w*.75:sx(r.x),y=hero?h*.5:sy(r.d);
    function oval(x,y,a,b,c){g.beginPath();g.ellipse(x,y,a,b,0,0,PI*2);g.fillStyle=c;g.fill()}
    let u=hero?size*4:size;
    if(!hero&&ghost){
      const px=sx(ghost.x),py=sy(ghost.d)-ghost.y*u*.72;
      oval(px,py,1.28*u,1.5*u,'#5bcfffc2');
      oval(px,py-1.31*u,.74*u,.4*u,'#dbffffdf');
      oval(px,py-.56*u,.94*u,.94*u,'#125ebbcd');
      oval(px,py-.67*u,.62*u,.62*u,'#71dbffff');
    }
    oval(x,y,1.5*u,u,'#13253599');
    const j=y-r.y*u*.72;
    if(r.word==='SHIELD'&&r.running)oval(x,j,2.5*u,2.5*u,'#8dffd7aa');
    oval(x,j,1.28*u,1.5*u,'#fff5d5');oval(x,j-1.31*u,.74*u,.4*u,'#ffad3a');
    oval(x,j-.56*u,.94*u,.94*u,'#151f31');oval(x,j-.66*u,.68*u,.68*u,'#ef6d3b');oval(x,j-.7*u,.59*u,.59*u,'#10253c');
  };
}
window.createRushView=original=>{
  let canvas=original,draw;
  try{draw=graphics(canvas)}catch(e){console.warn('3D renderer unavailable',e.message)}
  if(!draw){
    const replacement=original.cloneNode(false);original.replaceWith(replacement);
    canvas=replacement;draw=flat(replacement);canvas.dataset.view='overhead';
  }else canvas.dataset.view='3d';
  let scale=0;
  function resize(){
    const max=1.65e6;
    scale=Math.min(devicePixelRatio||1,1.65,Math.sqrt(max/(innerWidth*innerHeight)));
    canvas.width=Math.max(1,Math.round(innerWidth*scale));canvas.height=Math.max(1,Math.round(innerHeight*scale));
  }
  resize();
  return {draw,resize,canvas};
};
})();
