{
const $=id=>document.getElementById(id),clamp=(v,a,b)=>v<a?a:v>b?b:v,TAU=Math.PI*2;
// ---- tuning -----------------------------------------------------------
const TUNE={
  speed:.30, speedUp:.125, speedMax:.95,      // metres per second down the floor
  gap:2.7, gapMul:.89, gapMin:.75,            // seconds between bands
  bandsPerJob:8,
  suck:8.5,                                   // how fast the wand lifts water
  damageArea:.5,                             // square metres of leaked water that ends the game
  galPerM2:8, airGal:6, wideGal:8, airTime:5, wideTime:8
};
const KINDS={narrow:{w:[.07,.11],s:1.35,d:[.8,1.4]},medium:{w:[.2,.28],s:1,d:[.7,1.2]},wide:{w:[.44,.58],s:.75,d:[.6,1]},sheet:{w:[.8,.95],s:.6,d:[.5,.8]}};
const CATS=[['Category 1, clean water',[.82,.97,1.04],.04],['Category 2, gray water',[.66,.62,.47],.34],['Category 3, black water',[.27,.25,.19],.55]];
// ---- camera: matches the Blender camera, so the screen maps to the floor -
const TH=20*Math.PI/180,sT=Math.sin(TH),cT=Math.cos(TH),D=5,T=.29,ASP=.45,IW=1080,IH=2400;
const toFloor=(u,v)=>{const tx=(2*u-1)*T*ASP,ty=(2*v-1)*T,t=D*cT/(cT-ty*sT);return[t*tx,-D*sT+t*(sT+ty*cT)]};
const depth=y=>(y+D*sT)*sT+D*cT*cT;
const toImg=(x,y)=>{const d=depth(y);return[(x/d/(T*ASP)+1)/2,(((y+D*sT)*cT-D*cT*sT)/d/T+1)/2]};
// ---- water simulation on a floor grid ----------------------------------
const C=.015,X0=-.75,Y1=1.76,W=100,H=212,N=W*H,STRIP=Math.round((Y1+1.13)/C);
let h=new Float32Array(N),h2=new Float32Array(N),sp=new Float32Array(N).fill(1),sp2=new Float32Array(N).fill(1),id=new Int16Array(N),id2=new Int16Array(N);
const damp=new Float32Array(N),vn=new Float32Array(N),un=new Float32Array(N),tex=new Uint8Array(N*4);
{const R=new Float32Array(4096).map(()=>Math.random()),n=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);const r=(a,b)=>R[(a&63)+(b&63)*64];return(r(i,j)*(1-u)+r(i+1,j)*u)*(1-v)+(r(i,j+1)*(1-u)+r(i+1,j+1)*u)*v};
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){const k=j*W+i;vn[k]=.7+.4*n(i*.16,j*.05)+.2*n(i*.4+9,j*.2);un[k]=(n(i*.07+30,j*.09+5)-.5)*.5}}
const G={mode:'demo',score:0,gal:0,job:1,dmg:0,combo:0,cleared:0,air:0,wide:0,airT:0,wideT:0,t:0,next:1,count:0,bands:[],queue:null,bid:1,hx:0,hy:-.3,tx:0,ty:-.3,slow:1,rate:0,wW:.36,cat:0};
let topRow=2,visTop=1.7,headTop=1.2;
const rnd=(a,b)=>a+Math.random()*(b-a);
const baseV=()=>Math.min(TUNE.speedMax,TUNE.speed*(1+TUNE.speedUp*(G.job-1)));
function makeBand(){
  const r=Math.random(),L=G.job;let k=r<.42?'narrow':r<.76?'medium':'wide';
  if(L>=4&&r>.93)k='sheet';if(L===1&&G.count<2)k=G.count?'narrow':'medium';
  const K=KINDS[k],w=rnd(...K.w);let x=0,best=-1;
  for(let q=0;q<5;q++){const c=rnd(-.55+w/2,.55-w/2);let d=9;for(const b of G.bands)if(b.inj>0)d=Math.min(d,Math.abs(b.x-c)-(b.w+w)/2);if(d>best){best=d;x=c}if(d>.08)break}
  return{id:G.bid++,x,w,s:K.s*rnd(.93,1.07),inj:rnd(...K.d)*.3/baseV()*1.6,sum:0,leak:0,ph:Math.random()*9,wide:w};
}
function step(dt){
  G.t+=dt;
  // schedule
  if(!G.queue)G.queue=makeBand();
  G.next-=dt*(G.airT>0?.3:1);
  if(G.next<=0){G.bands.push(G.queue);G.queue=null;G.count++;
    G.next=Math.max(TUNE.gapMin,TUNE.gap*TUNE.gapMul**(G.job-1))*rnd(.8,1.2);
    if(G.count%TUNE.bandsPerJob===0&&G.mode==='play'){G.job++;G.cat=G.job>=7?2:G.job>=4?1:0;G.next+=1.4;const newCat=G.job===4||G.job===7;toast('Job '+G.job,newCat?CATS[G.cat][0]:'Faster water');chime([523,659,784])}}
  if(G.airT>0)G.airT-=dt;if(G.wideT>0)G.wideT-=dt;
  G.slow+=((G.airT>0?.13:1)-G.slow)*Math.min(1,dt*5);
  G.wW+=((G.wideT>0?.74:.36)-G.wW)*Math.min(1,dt*14);
  const V=baseV()*G.slow*dt/C;
  // feed bands in at the top edge
  for(const b of G.bands)if(b.inj>0){b.inj-=dt*G.slow;const j=topRow;
    const half=b.w/2+Math.sin(G.t*3+b.ph)*.010,c=b.x+Math.sin(G.t*1.7+b.ph)*.008;
    for(let i=0;i<W;i++){const x=X0+(i+.5)*C;if(Math.abs(x-c)<half)for(let q=0;q<2;q++){const k=(j-q)*W+i;h[k]=1;sp[k]=b.s;id[k]=b.id}}}
  // move water down the floor
  h2.fill(0);
  for(let j=Math.max(1,topRow-1);j<H;j++)for(let i=1;i<W-1;i++){
    const k=j*W+i,src=h[k]>.06?k:k-W;
    if(h[k]+h[k-W]+h[k-1]+h[k+1]+h[k-W-1]+h[k-W+1]<.01){sp2[k]=1;id2[k]=0;continue}
    const v=Math.min(.95,V*sp[src]*vn[k]),u=un[k]*v;
    const y=j-v,x=i-u,i0=Math.floor(x),fx=x-i0,fy=y-(j-1),a=(j-1)*W+i0,b=a+W;
    const w0=(1-fx)*(1-fy)*h[a],w1=fx*(1-fy)*h[a+1],w2=(1-fx)*fy*h[b],w3=fx*fy*h[b+1];
    let q=w0+w1+w2+w3;
    if(q>1e-4){sp2[k]=(w0*sp[a]+w1*sp[a+1]+w2*sp[b]+w3*sp[b+1])/q;
      const m=Math.max(w0,w1,w2,w3);id2[k]=m===w0?id[a]:m===w1?id[a+1]:m===w2?id[b]:id[b+1]}
    q+=16*dt*q*(1-q)*(q-.40);h2[k]=q<.012?0:q>1?1:q}
  let t=h;h=h2;h2=t;t=sp;sp=sp2;sp2=t;t=id;id=id2;id2=t;
  // extract
  G.rate=0;const hw=G.wW/2;let got=0;
  const jA=Math.floor((Y1-G.hy-.085)/C),jB=Math.ceil((Y1-G.hy+.03)/C),iA=Math.ceil((G.hx-hw-X0)/C-.5),iB=Math.floor((G.hx+hw-X0)/C-.5);
  for(let j=Math.max(0,jA);j<=Math.min(H-1,jB);j++)for(let i=Math.max(0,iA);i<=Math.min(W-1,iB);i++){
    const k=j*W+i;if(h[k]>0){const r=Math.min(h[k],TUNE.suck*dt);h[k]-=r;got+=r}
    if(damp[k]>.42&&j<STRIP)damp[k]=Math.max(.42,damp[k]-dt*5)}
  const area=got*C*C,gal=area*TUNE.galPerM2;G.rate=area/dt;
  // totals, dampness, leaks
  const by={};let leak=0;
  for(const b of G.bands)by[b.id]=b,b.sum=0;
  for(let k=0;k<N;k++){const q=h[k];if(q>0){const b=by[id[k]];if(b&&k<STRIP*W)b.sum+=q;if(q>.3&&damp[k]<q)damp[k]=Math.min(1,damp[k]+dt*9)}
    else if(damp[k]>0&&k<STRIP*W)damp[k]=Math.max(0,damp[k]-dt*(G.airT>0?.3:.055))}
  for(let i=0;i<W;i++){const k=STRIP*W+i;if(h[k]>.25){const f=h[k]*Math.min(.95,V*sp[k]*vn[k])*C*C;leak+=f;const b=by[id[k]];if(b)b.leak+=f}}
  if(G.mode==='play'){
    G.gal+=gal;G.score+=gal*10*mult();
    if(G.airT<=0)G.air=Math.min(1,G.air+gal/TUNE.airGal);if(G.wideT<=0)G.wide=Math.min(1,G.wide+gal/TUNE.wideGal);
    if(leak){G.dmg+=leak/TUNE.damageArea;if(G.combo){G.combo=0}if(G.t-lastHit>.7){lastHit=G.t;$('stage').classList.remove('hit');void $('stage').offsetWidth;$('stage').classList.add('hit');thud();try{navigator.vibrate?.(60)}catch{}}}
    if(G.dmg>=1)return end();
  }
  for(let q=G.bands.length;q--;){const b=G.bands[q];if(b.inj<=0&&b.sum<1.5){G.bands.splice(q,1);
    if(b.leak<.0012&&G.mode==='play'){G.cleared++;const p=Math.round((40+b.w*200)*mult());G.score+=p;G.combo++;pop(G.hx,G.hy+.13,'+'+p);chime([660+40*Math.min(9,G.combo)])}}}
}
let lastHit=-9;const mult=()=>1+Math.min(8,G.combo)*.25;
// Demo player for the title screen (and for balance tests)
function bot(dt){
  let best=null,bs=-1e9;
  for(const b of G.bands){let low=-1,sx=0,n=0,lx=9,rx=-9;
    for(let j=STRIP-1;j>=topRow&&low<0;j--)for(let i=0;i<W;i++)if(h[j*W+i]>.35&&id[j*W+i]===b.id){low=j;break}
    if(low<0)continue;for(let j=low;j>Math.max(topRow,low-9);j--)for(let i=0;i<W;i++)if(h[j*W+i]>.3&&id[j*W+i]===b.id){const x=X0+(i+.5)*C;sx+=x;n++;lx=Math.min(lx,x);rx=Math.max(rx,x)}
    const s=low-Math.abs(sx/n-G.hx)*25;if(s>bs){bs=s;best={y:Y1-low*C,x:sx/n,lx,rx}}}
  if(best){const r=(best.rx-best.lx-G.wW)/2+.03;G.tx=best.x+(r>0?Math.sin(G.t*7)*r:0);G.ty=best.y-.02}else{G.tx*=.98;G.ty+=(-.5-G.ty)*dt}
}
function moveHead(dt){
  if(keys.size&&G.mode==='play'){const v=1.5*dt;if(keys.has('l'))G.tx-=v;if(keys.has('r'))G.tx+=v;if(keys.has('u'))G.ty+=v;if(keys.has('d'))G.ty-=v}
  const lx=.60-.18;G.tx=clamp(G.tx,-lx-.06,lx+.06);G.ty=clamp(G.ty,-1.06,Math.min(1.2,headTop));
  let dx=G.tx-G.hx,dy=G.ty-G.hy;const d=Math.hypot(dx,dy),m=(G.mode==='demo'?1.5:4.2)*dt,f=Math.min(1,dt*22);
  const q=d*f>m?m/d:f;G.hx+=dx*q;G.hy+=dy*q;
}
// ---- drawing -----------------------------------------------------------
const VS='attribute vec2 a;varying vec2 q;void main(){q=a*.5+.5;gl_Position=vec4(a,0.,1.);}';
const FS=`precision highp float;varying vec2 q;uniform sampler2D dry,wet,sim;uniform vec4 crop;uniform vec3 head;uniform vec4 cat;uniform float t,wind;
const float sT=${sT.toFixed(6)},cT=${cT.toFixed(6)};
float hs(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.31);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
vec4 S(vec2 F){vec2 u=vec2((F.x+.75)/1.5,(1.76-F.y)/3.18),e=vec2(.6/100.,.6/212.);
 return .25*(texture2D(sim,u+e)+texture2D(sim,u-e)+texture2D(sim,u+vec2(e.x,-e.y))+texture2D(sim,u+vec2(-e.x,e.y)));}
float rip(vec2 F,float a){float f=t*.42*wind;vec2 z=vec2(ns(F*5.+t*.2),ns(F*5.+9.))*.05;return (ns(vec2(F.x*13.,(F.y+f)*7.)+z*13.)+.38*ns(vec2(F.x*27.+t*.5,(F.y+f*1.25)*15.)+z*27.)+.09*ns(vec2(F.x*60.,(F.y+f*1.5)*42.)))*a;}
void main(){
 vec2 p=crop.xy+q*crop.zw;
 float tx=(2.*p.x-1.)*.1305,ty=(2.*p.y-1.)*.29,k=5.*cT/(cT-ty*sT);
 vec2 F=vec2(k*tx,-5.*sT+k*(sT+ty*cT));
 vec3 cd=texture2D(dry,p).rgb;float lum=dot(cd,vec3(.3,.6,.1));
 vec2 w=F+(vec2(ns(F*34.),ns(F*34.+7.))-.5)*.026+(vec2(ns(F*120.),ns(F*120.+3.))-.5)*.010;
 vec4 s=S(w);
 float hard=1.-step(-1.17,F.y);
 float grain=(lum-.45)*.22*(1.-hard);
 float d=smoothstep(.12,.62,s.g+(ns(F*60.)-.5)*.16);
 float m=smoothstep(.36,.54,s.r+grain);
 vec3 c=mix(cd,texture2D(wet,p).rgb,d*.94);
 // contact darkening just outside the water's edge
 c*=1.-.28*smoothstep(.08,.36,s.r+grain)*(1.-m);
 if(m>.002){
  float e=.006,near=1.+2.2*smoothstep(.16,.0,distance(F,head.xy+vec2(0.,.07))*step(abs(F.x-head.x),head.z));
  float ra=.115*near;
  vec2 z=F+(vec2(ns(F*22.),ns(F*22.+7.))-.5)*.022;
  float h0=smoothstep(.2,.95,S(z).r)*.5+rip(F,ra),hx=smoothstep(.2,.95,S(z+vec2(e,0.)).r)*.5+rip(F+vec2(e,0.),ra),hy=smoothstep(.2,.95,S(z+vec2(0.,e)).r)*.5+rip(F+vec2(0.,e),ra);
  vec3 n=normalize(vec3(-(hx-h0)/e*.034,-(hy-h0)/e*.034,1.));
  // the soaked pile seen through the water, bent by the surface
  vec2 bp=p+n.xy*vec2(.034,.0153),bo=vec2(.0016,.0008)*(1.-hard);
  vec3 b=(texture2D(wet,bp).rgb+texture2D(wet,bp+bo).rgb+texture2D(wet,bp-bo).rgb+texture2D(wet,bp+vec2(bo.x,-bo.y)).rgb+texture2D(wet,bp+vec2(-bo.x,bo.y)).rgb)*.232;
  b=mix(b*cat.rgb,cat.rgb*.55,cat.a);
  float caus=ns(vec2(F.x*40.,(F.y+t*.3*wind)*26.)+n.xy*5.);
  b*=.86+.5*smoothstep(.45,.95,caus);
  vec3 r=reflect(vec3(F.x*.12,.34+F.y*.05,-1.),n);vec2 o=r.xy/max(r.z,.2);
  // a tall window across the room, mirrored in the surface
  vec2 a=o-vec2(-.34,.56);
  float win=smoothstep(.26,.10,abs(a.x))*smoothstep(.26,.08,abs(a.y));
  float fr=.028+.34*pow(1.-clamp(n.z,0.,1.),1.3);
  b+=mix(vec3(.55,.66,.76),vec3(.93,.95,.95),clamp(o.y*.7+.2,0.,1.))*fr;
  b+=vec3(1.,.98,.94)*win*.36;
  b+=vec3(1.)*pow(max(dot(n,normalize(vec3(-.22,.20,1.))),0.),700.)*.75;
  float ed=s.r+grain,rim=smoothstep(.38,.47,ed)*(1.-smoothstep(.47,.60,ed));
  b=b*(1.-.25*rim)+rim*vec3(.13,.145,.15)*(1.+1.8*win);
  c=mix(c,b,m);
 }
 vec2 vv=q-.5;c*=1.-.42*dot(vv,vv);
 gl_FragColor=vec4(c,1.);}`;
const cv=$('gl'),fx=$('fx'),g2=fx.getContext('2d'),stage=$('stage');
const gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:false,antialias:false,powerPreference:'high-performance'});
let U={},prog,im={},vw=390,vh=800,dpr=1,view={s:1,ox:0,oy:0},glOK=!!gl;
const scr=(x,y)=>{const[u,v]=toImg(x,y);return[u*IW*view.s+view.ox,(1-v)*IH*view.s+view.oy]};
const unscr=(px,py)=>toFloor((px-view.ox)/view.s/IW,1-(py-view.oy)/view.s/IH);
function setupGL(){
  const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));return o};
  prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,VS));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(prog);gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const a=gl.getAttribLocation(prog,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
  for(const n of['dry','wet','sim','crop','head','cat','t','wind'])U[n]=gl.getUniformLocation(prog,n);
  const tx=(n,src)=>{gl.activeTexture(gl.TEXTURE0+n);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,!!src);
    if(src)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,src);
    for(const[p,v]of[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,p,v)};
  tx(0,im.dry);tx(1,im.wet);tx(2);gl.uniform1i(U.dry,0);gl.uniform1i(U.wet,1);gl.uniform1i(U.sim,2);
}
function resize(){
  vw=stage.clientWidth;vh=stage.clientHeight;dpr=Math.min(devicePixelRatio||1,2,1080/vw>1?1080/vw:1);
  for(const c of[cv,fx]){c.width=Math.round(vw*dpr);c.height=Math.round(vh*dpr)}
  const s=Math.max(vw/IW,vh/IH);view={s,ox:(vw-IW*s)/2,oy:vh-IH*s};
  visTop=unscr(vw/2,0)[1];headTop=unscr(vw/2,124)[1]-.09;topRow=clamp(Math.floor((Y1-visTop)/C)-3,2,H-60);
}
const drops=[],pops=[];
const pop=(x,y,s)=>pops.push({x,y,s,a:1});
let catN=[...CATS[0][1],CATS[0][2]];
function draw(dt){
  for(let k=0;k<N;k++){tex[k*4]=h[k]*255;tex[k*4+1]=damp[k]*255}
  const goal=[...CATS[G.cat][1],CATS[G.cat][2]];catN=catN.map((v,i)=>v+(goal[i]-v)*Math.min(1,dt*.8));
  if(glOK){gl.viewport(0,0,cv.width,cv.height);gl.activeTexture(gl.TEXTURE2);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,W,H,0,gl.RGBA,gl.UNSIGNED_BYTE,tex);
    gl.uniform4f(U.crop,-view.ox/view.s/IW,0,vw/view.s/IW,vh/view.s/IH);gl.uniform3f(U.head,G.hx,G.hy,G.wW/2+.03);gl.uniform4f(U.cat,...catN);
    flow+=dt*baseV()/.3*G.slow;gl.uniform1f(U.t,G.vt=(G.vt||0)+dt);gl.uniform1f(U.wind,1);gl.drawArrays(gl.TRIANGLES,0,3)}
  const g=g2;g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,vw,vh);
  // lane marker for the next band
  const b=G.queue;if(b&&G.next<1.3&&G.mode!=='demo'){const y=visTop-.02,top=$('hud').offsetHeight,[a]=scr(b.x-b.w/2,y),[c]=scr(b.x+b.w/2,y),k=.5+.5*Math.sin(G.t*12);
    g.fillStyle=`rgba(245,130,32,${.55+.45*k})`;g.beginPath();g.roundRect?g.roundRect(a,top+5,c-a,7,3.5):g.rect(a,top+5,c-a,7);g.fill()}
  // air mover on the floor
  G.mv=(G.mv??0)+((G.airT>.3?1:0)-(G.mv??0))*Math.min(1,dt*7);
  if(G.mv>.02){const z=vw*.42;g.drawImage(im.mover,-z+G.mv*z*.86,vh*.62,z,z);
    g.lineCap='round';for(let i=0;i<9;i++){const f=(G.vt*1.3+i*.37)%1,x=vw*((i*.618)%1),y=vh*(.85-f*.7);g.strokeStyle=`rgba(255,255,255,${.28*G.mv*Math.sin(f*Math.PI)})`;g.lineWidth=2;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+9,y-28,x,y-60);g.stroke()}}
  // droplets pulled into the wand
  if(G.rate>.03){for(let i=0;i<Math.min(4,1+G.rate*8);i++)if(drops.length<70)drops.push({x:G.hx+rnd(-.5,.5)*G.wW*1.08,y:G.hy+rnd(.09,.2),a:0,r:rnd(1,2.8)})}
  g.fillStyle='rgba(235,246,250,.85)';
  for(let i=drops.length;i--;){const p=drops[i];p.a+=dt*5;p.y+=(G.hy+.05-p.y)*dt*13;p.x+=(G.hx-p.x)*dt*1.5;if(p.a>1){drops.splice(i,1);continue}const[x,y]=scr(p.x,p.y);g.globalAlpha=Math.min(1,2-2*p.a);g.beginPath();g.ellipse(x,y,p.r*.7,p.r*1.5,0,0,TAU);g.fill()}
  g.globalAlpha=1;
  // wand
  const wide=G.wW>.55,[x,y]=scr(G.hx,G.hy),k=depth(1.25)/depth(G.hy)*view.s,A=ART.pos[wide?'wide':'wand'],j=G.rate>.02?.7:0;
  g.save();g.translate(x+rnd(-j,j),y+rnd(-j,j));g.rotate(G.hx*.15);g.scale(k,k);
  if(!wide&&G.wW>.37)g.scale(G.wW/.36,1);else if(wide&&G.wW<.73)g.scale(G.wW/.74,1);
  const[ru,rv]=toImg(0,1.25);g.drawImage(im[wide?'wide':'wand'],A[0]-ru*IW,A[1]-(1-rv)*IH,A[2],A[3]);g.restore();
  g.textAlign='center';g.font='italic 800 30px "Barlow Condensed","Arial Narrow",sans-serif';g.lineWidth=5;g.lineJoin='round';
  for(let i=pops.length;i--;){const p=pops[i];p.a-=dt*1.1;p.y+=dt*.13;if(p.a<=0){pops.splice(i,1);continue}const[x,y]=scr(p.x,p.y);g.globalAlpha=Math.min(1,p.a*2);const xx=clamp(x,50,vw-50);g.strokeStyle='#00421f';g.strokeText(p.s,xx,y);g.fillStyle='#fff';g.fillText(p.s,xx,y)}
  g.globalAlpha=1;
}
let flow=0;
// ---- sound -------------------------------------------------------------
let ac,au,muted=false;try{muted=localStorage.getItem('dryrun.mute')==='1'}catch{}
function audio(){if(ac){ac.resume?.();return}try{ac=new(window.AudioContext||window.webkitAudioContext)();
  const m=ac.createGain();m.connect(ac.destination);m.gain.value=muted?0:1;
  const nb=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const noise=(f,Q)=>{const s=ac.createBufferSource();s.buffer=nb;s.loop=true;const b=ac.createBiquadFilter();b.type='bandpass';b.frequency.value=f;b.Q.value=Q;const g=ac.createGain();g.gain.value=0;s.connect(b).connect(g).connect(m);s.start();return{b,g}};
  const o=ac.createOscillator(),lp=ac.createBiquadFilter(),og=ac.createGain();o.type='sawtooth';o.frequency.value=112;lp.frequency.value=420;og.gain.value=0;o.connect(lp).connect(og).connect(m);o.start();
  au={m,o,og,air:noise(900,.6),wet:noise(420,2.5)}}catch{ac=null}}
function hum(){if(!au)return;const on=G.mode==='play',n=ac.currentTime,r=Math.min(1,G.rate*3);
  au.og.gain.setTargetAtTime(on?.022:0,n,.08);au.o.frequency.setTargetAtTime(112-26*r,n,.08);au.air.g.gain.setTargetAtTime(on?.03*(1-.5*r):0,n,.06);
  au.wet.g.gain.setTargetAtTime(on?r*.22*(.6+.4*Math.sin(G.t*41)*Math.sin(G.t*17)):0,n,.03);au.wet.b.frequency.setTargetAtTime(380+220*Math.random(),n,.04)}
function tone(f,t,d,v,ty='triangle'){if(!au)return;const o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime+t;o.type=ty;o.frequency.value=f;g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+d);o.connect(g).connect(au.m);o.start(n);o.stop(n+d)}
const chime=a=>a.forEach((f,i)=>tone(f,i*.09,.28,.12)),thud=()=>{tone(92,0,.3,.3,'sine');tone(180,0,.12,.08,'square')};
// ---- game flow and interface -------------------------------------------
let tt;const toast=(a,b='')=>{const e=$('toast');e.textContent=a;if(b){const s=document.createElement('small');s.textContent=b;e.append(s)}e.classList.add('v');clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('v'),1700)};
let best=0;try{best=+localStorage.getItem('dryrun.best')||0}catch{}
const fmt=n=>Math.round(n).toLocaleString('en-US');
const showBest=()=>{$('best').textContent='SERVPRO Team Fox'+(best?'. Best score '+fmt(best):'')};
// ---- leaderboard: top 10, kept in this browser --------------------------
const LB='dryrun.board';let board=[],mine=null,pending=null;
try{const a=JSON.parse(localStorage.getItem(LB));if(Array.isArray(a))board=a.filter(r=>r&&typeof r.n==='string'&&Number.isFinite(r.s)).slice(0,10)}catch{}
const cleanName=s=>s.replace(/\s+/g,' ').trim().slice(0,14);
const ranks=s=>s>0&&(board.length<10||s>board[board.length-1].s);
function drawBoard(){for(const i of['lb1','lb2']){const o=$(i);o.textContent='';
  if(!board.length&&i==='lb1'){const l=document.createElement('li');l.className='none';l.textContent='No scores yet. Be the first.';o.append(l)}
  board.forEach((r,k)=>{const l=document.createElement('li');if(r===mine)l.className='me';for(const t of[k+1,r.n,fmt(r.s)]){const e=document.createElement('span');e.textContent=t;l.append(e)}o.append(l)})}}
function saveName(){const n=cleanName($('nm').value);if(!pending||!n)return false;
  // read again first, so a second open tab isn't overwritten
  try{const a=JSON.parse(localStorage.getItem(LB));if(Array.isArray(a))board=a.filter(r=>r&&typeof r.n==='string'&&Number.isFinite(r.s))}catch{}
  mine={n,s:pending.s,job:pending.job};pending=null;board.push(mine);board.sort((a,b)=>b.s-a.s);board=board.slice(0,10);
  try{localStorage.setItem(LB,JSON.stringify(board));localStorage.setItem('dryrun.name',n)}catch{}
  $('nf').hidden=true;drawBoard();return true}
function askName(){const s=Math.round(G.score);mine=null;pending=ranks(s)?{s,job:G.job}:null;$('nf').hidden=!pending;
  if(pending)try{$('nm').value=localStorage.getItem('dryrun.name')||$('nm').value}catch{}drawBoard()}
function clearWater(){h.fill(0);damp.fill(0);id.fill(0);sp.fill(1);G.bands=[];G.queue=null}
const ui=m=>{G.mode=m;$('start').hidden=m!=='demo';$('paused').hidden=m!=='pause';$('over').hidden=m!=='over';$('board').hidden=true;$('hud').hidden=m==='demo';for(const i of['pa','pb'])$(i).hidden=m!=='play'};
function begin(o){clearWater();Object.assign(G,{score:0,gal:0,job:1,dmg:0,combo:0,cleared:0,air:0,wide:0,airT:0,wideT:0,t:0,next:.9,count:0,cat:0,tx:0,ty:-.4,slow:1},o);lastHit=-9;pops.length=0;}
function start(){audio();begin();ui('play');toast('Job 1',CATS[0][0])}
function end(){G.dmg=1;const nb=G.score>best;if(nb){best=G.score;try{localStorage.setItem('dryrun.best',Math.round(best))}catch{}}
  $('ot').textContent=nb?'New best score':'The hardwood is soaked';$('os').textContent=fmt(G.score);$('og').textContent=G.gal.toFixed(1);$('ob').textContent=G.cleared;
  $('best2').textContent='Reached job '+G.job+'. Best score '+fmt(best);showBest();askName();ui('over');[330,262,196].forEach((f,i)=>tone(f,i*.16,.4,.15))}
const pause=()=>{if(G.mode==='play')ui('pause')},resume=()=>{audio();if(G.mode==='pause')ui('play')};
const useAir=()=>{if(G.mode==='play'&&G.air>=1){G.air=0;G.airT=TUNE.airTime;toast('Air mover on','The water slows right down');chime([392,523])}};
const useWide=()=>{if(G.mode==='play'&&G.wide>=1){G.wide=0;G.wideT=TUNE.wideTime;toast('Wide wand','Double the pass');chime([440,587])}};
$('play').onclick=start;$('again').onclick=()=>{saveName();$('nm').blur();start()};
$('nf').onsubmit=e=>{e.preventDefault();if(saveName())$('nm').blur();else $('nm').focus()};
$('showlb').onclick=()=>{drawBoard();$('start').hidden=true;$('board').hidden=false};$('lbback').onclick=()=>ui('demo');$('resume').onclick=resume;$('pause').onclick=()=>G.mode==='pause'?resume():pause();
for(const[i,f]of[['pa',useAir],['pb',useWide]])$(i).addEventListener('pointerdown',e=>{e.stopPropagation();f()});
const drawMute=()=>$('mw').setAttribute('d',muted?'M17 9l5 6M22 9l-5 6':'M17 9q2 3 0 6M20 6.500q4 5.500 0 11');drawMute();
$('mute').onclick=()=>{muted=!muted;drawMute();if(au)au.m.gain.value=muted?0:1;try{localStorage.setItem('dryrun.mute',muted?'1':'0')}catch{}};
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();ac?.suspend?.()}else ac?.resume?.()});
const aim=e=>{if(G.mode!=='play')return;const r=stage.getBoundingClientRect(),y=e.clientY-r.top,o=e.pointerType==='mouse'?0:Math.min(92,.9*(vh-y)+20);[G.tx,G.ty]=unscr(e.clientX-r.left,y-o)};
let pid=null;
fx.addEventListener('pointerdown',e=>{if(pid!==null&&e.pointerType!=='mouse')return;pid=e.pointerId;try{fx.setPointerCapture(pid)}catch{}aim(e)});
fx.addEventListener('pointermove',e=>{if(e.pointerId===pid||e.pointerType==='mouse')aim(e)});
for(const n of['pointerup','pointercancel'])fx.addEventListener(n,e=>{if(e.pointerId===pid)pid=null});
stage.addEventListener('contextmenu',e=>e.preventDefault());document.addEventListener('touchmove',e=>{if(!e.target.closest?.('.card'))e.preventDefault()},{passive:false});
const keys=new Set,KM={ArrowLeft:'l',a:'l',ArrowRight:'r',d:'r',ArrowUp:'u',w:'u',ArrowDown:'d',s:'d'};
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;const k=KM[e.key];if(k){keys.add(k);e.preventDefault()}else if(e.key==='1')useAir();else if(e.key==='2')useWide();else if(e.key==='p'||e.key==='Escape')G.mode==='pause'?resume():pause()});
addEventListener('keyup',e=>keys.delete(KM[e.key]));addEventListener('blur',()=>keys.clear());
function hudTick(){
  $('score').textContent=fmt(G.score);$('combo').textContent=G.combo?'x'+mult().toFixed(2).replace(/0$/,''):'';
  $('job').textContent='Job '+G.job+', '+CATS[G.cat][0].toLowerCase();$('fill').style.transform=`scaleX(${Math.min(1,G.dmg)})`;
  for(const[i,c,t,m]of[['pa',G.air,G.airT,TUNE.airTime],['pb',G.wide,G.wideT,TUNE.wideTime]]){const e=$(i);e.style.setProperty('--c',t>0?t/m*100:c*100);e.classList.toggle('on',c>=1||t>0)}
}
let last=0,acc=0;const DT=1/60;
function tick(dt,auto){if(G.mode==='demo'||auto)bot(dt);moveHead(dt);step(dt)}
function frame(now){requestAnimationFrame(frame);let dt=Math.min(.05,(now-last)/1000||0);last=now;
  if(G.mode==='play'||G.mode==='demo'){acc+=dt;while(acc>=DT&&(G.mode==='play'||G.mode==='demo')){tick(DT,G.auto);acc-=DT}}else{G.rate=0;dt*=.0}
  draw(dt);if(G.mode!=='demo')hudTick();hum()}
function boot(saved){
  const names=['dry','wet','wand','wide','mover'];
  Promise.all(names.map(n=>new Promise((ok,no)=>{const i=new Image;i.onload=()=>ok(im[n]=i);i.onerror=no;i.src=ART[n]}))).then(()=>{
    if(!glOK)throw Error('no webgl');setupGL();resize();addEventListener('resize',resize);
    cv.addEventListener('webglcontextlost',e=>{e.preventDefault();pause()});cv.addEventListener('webglcontextrestored',setupGL);
    $('pa').querySelector('b').style.backgroundImage=`url(${ART.mover})`;$('pb').querySelector('b').style.backgroundImage=`url(${ART.head})`;
    $('load').remove();showBest();
    if(saved?.score!=null){begin(saved);ui('pause')}else{G.next=.1;ui('demo')}
    requestAnimationFrame(frame);
  }).catch(e=>{console.error(e);$('load').textContent='This browser can’t draw the floor. Try the latest Chrome or Safari.'});
}
window.DryRun={G,TUNE,tick,start,step,toast,useAir,useWide};
const hot=window.claude?.hot;
hot?.snapshot?.(()=>G.mode==='play'||G.mode==='pause'?{score:G.score,gal:G.gal,job:G.job,dmg:G.dmg,combo:G.combo,cleared:G.cleared,air:G.air,wide:G.wide,count:G.count,cat:G.cat}:{});
hot?.ready?hot.ready(boot):boot(hot?.data);
}
