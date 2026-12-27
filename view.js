'use strict';
const $=id=>document.getElementById(id);
const art={},ASSETS=['title','logo','meadow','party','actions','bestiary','strike','basics','runes','brook','knock','grove','ruins','bladeposes','oath'];
// 离线版也只解码一次贴图，重绘加点面板时避免反复解析大段 data URI。
const imageURLs=new Map();
function urlFor(key){
 if(!window.PACK?.[key])return 'assets/'+key+'.webp';
 if(!imageURLs.has(key)){
  const encoded=window.PACK[key].split(',')[1],raw=atob(encoded),bytes=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
  imageURLs.set(key,URL.createObjectURL(new Blob([bytes],{type:'image/webp'})))
 }
 return imageURLs.get(key)
}
async function fetchArt(key){
 if(art[key])return art[key].decode();
 const im=new Image();im.decoding='async';im.src=urlFor(key);art[key]=im;
 return im.decode()
}
const PI=Math.PI,TAU=PI*2;
const leafColors=['#ffeeaa','#faffee','#e4c271','#ffe1d9','#eff6ff'];
// 独立的地面层允许直接比较场景浓度，丝毫不影响人物颜色和攻击预警。
class WorldView{
 constructor(){
  this.canvas=$('game');this.ctx=this.canvas.getContext('2d');this.scene=$('backdrop');
  this.pollen=Array.from({length:76},()=>({x:Math.random(),y:Math.random(),r:rnd(1.2,4.2),s:rnd(.3,1.8),p:rnd(0,6.28)}));
  this.resize();this.mode='';this.bg='';this.saturation=75;this.reduced=false;
 }
 resize(){
  this.w=innerWidth;this.h=innerHeight;this.dpr=Math.min(devicePixelRatio||1,2,Math.sqrt(5200000/(this.w*this.h)));
  this.canvas.width=Math.round(this.w*this.dpr);this.canvas.height=Math.round(this.h*this.dpr);
  this.ctx.imageSmoothingEnabled=true;this.ctx.imageSmoothingQuality='high';
  this.sy=this.h/H;this.sx=Math.max(this.w/W,this.sy*.83);
  this.correction=clamp(this.sy/this.sx,.76,1.32);
  this.port=this.w/this.h<1.02;this.span=this.w/this.sx;
  this.left=0;this.textBar=null;
  if(this.bg)this.setScene(this.bg,this.satMult)
 }
 setScene(key,sat=1){
  this.satMult=sat;
  if(this.bg!==key){
   this.scene.src=urlFor(key);this.bg=key;
  }
  this.mode=key==='title'?'title':'battle';
  $('scene').className=this.mode;
  if(this.mode==='title'){
   this.scene.style.cssText='';this.left=0
  }else{
   this.scene.style.width=W*this.sx+'px';this.scene.style.height=this.h+'px';this.scene.style.transform='none';
   this.color()
  }
 }
 color(){
  if(this.mode==='battle')this.scene.style.filter='saturate('+num(this.saturation*this.satMult)+'%)'+(this.bg==='meadow'?' brightness(1.025) contrast(.96)':'')
 }
 camera(b){
  const target=b.boss?.hp>0?b.boss:null;
  const offset=target?clamp((target.x-b.a.x)*.5,-this.span*.252,this.span*.252):0;
  this.left=clamp(b.a.x+offset-this.span/2,0,W-this.span);
  if(this.span<1279.9)this.scene.style.transform='translate3d('+(-this.left*this.sx)+'px,0,0)'
 }
 point(x,y){return inside({x:x/this.sx+this.left,y:y/this.sy})}
 circle(x,y,r,fill,stroke,width=1,aspect=1){
  const c=this.ctx;c.beginPath();c.ellipse(x,y,Math.max(r,.01),Math.max(.01,r*aspect),0,0,TAU);
  if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
 }
 star(x,y,r,col,angle=0){
  const c=this.ctx;c.save();c.translate(x,y);c.rotate(angle);c.fillStyle=col;
  c.beginPath();c.moveTo(0,-r);c.quadraticCurveTo(.13*r,-.1*r,.86*r,0);c.quadraticCurveTo(.1*r,.1*r,0,r);
  c.quadraticCurveTo(-.1*r,.1*r,-.86*r,0);c.quadraticCurveTo(-.13*r,-.1*r,0,-r);c.fill();c.restore()
 }
 glow(x,y,r,col){
  const c=this.ctx,g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,col+'db');g.addColorStop(.46,col+'65');g.addColorStop(1,col+'00');
  this.circle(x,y,r,g)
 }
 label(msg,x,y,size,color,outline='#3e2a22',thick=3){
  const c=this.ctx;c.save();c.translate(x,y);c.scale(this.correction,1);c.font='900 '+size+'px "Trebuchet MS","Microsoft YaHei UI",sans-serif';c.textAlign='center';c.textBaseline='middle';
  c.lineWidth=thick;c.lineJoin='round';c.strokeStyle=outline;c.strokeText(msg,0,0);c.fillStyle=color;c.fillText(msg,0,0);c.restore()
 }
 sprite(sheet,id,x,y,height,flip=1,alpha=1,anchor=.5,flash=0){
  const im=art[sheet];if(!im||!im.naturalWidth)return;
  const rect=ATLAS[sheet][id],c=this.ctx;
  const w=height*rect[2]/rect[3];
  c.save();c.translate(x,y);c.scale(flip*this.correction,1);c.globalAlpha*=alpha;
  if(flash>0)c.filter='brightness('+(1+flash*5.8)+') saturate(.82)';
  c.drawImage(im,...rect,-w*anchor,-height,w,height);c.restore()
 }
 shadow(x,y,r){
  const c=this.ctx;c.save();c.translate(x+2,y);c.scale(1,.37);
  const g=c.createRadialGradient(0,0,1,1,0,r*1.15);
  g.addColorStop(0,'#24322991');g.addColorStop(.68,'#2631234d');g.addColorStop(1,'#24321b00');
  this.circle(0,0,r*1.16,g);c.restore()
 }
 draw(b,t){
  const c=this.ctx;
  c.setTransform(this.dpr,0,0,this.dpr,0,0);c.clearRect(0,0,this.w,this.h);
  if(!b||this.mode==='title'){if(!this.reduced)this.drift(t,true);return}
  this.camera(b);c.save();c.scale(this.sx,this.sy);c.translate(-this.left,0);
  const sh=this.reduced?0:b.shake;
  if(sh>0)c.translate(rnd(-sh,sh),rnd(-sh,sh));
  const a=b.a;
  if(b.dest){const r=10+Math.sin(t*9)*2;this.circle(b.dest.x,b.dest.y,r+5,'#66dfea40','#f8fffe',2,.65);this.circle(b.dest.x,b.dest.y,4,'#fff8ae',null,1,.65)}
  if(!this.reduced&&b.room.art==='meadow')for(let k=0;k<18;k++){
   const rate=((k*1.97+t*1.65)%3)/3;
   c.globalAlpha=Math.sin(rate*PI)*.75;
   this.circle(271+Math.sin(k*6.7)*24,181+27*rate,2+rate*7,null,'#edffff',1,.22);
   this.star(379+42*Math.cos(k*3.21),98+Math.sin(k*1.1)*21,rate*3.9,'#fff');
  }
  c.globalAlpha=1;
  for(const m of b.foes)this.shadow(m.x,m.y,m.size*.46);
  this.shadow(a.x,a.y,34-(a.knock?.z||0)*.29);
  for(const f of b.fx)if(['sigil','ring','donut','ghost'].includes(f.type))this.effect(f);
  if(b.boss?.linked?.some(v=>v.hp>0)){
   const v=b.boss;c.save();
   this.circle(v.x,v.y-56,73,'#77c8f933','#d8fcff',2.6,1.2);
   for(const m of v.linked)if(m.hp>0){
    c.lineCap='round';c.beginPath();c.moveTo(v.x,v.y-59);
    c.quadraticCurveTo((m.x+v.x)/2,(m.y+v.y)*.5-98,m.x,m.y-43);
    c.strokeStyle='#134f62bb';c.lineWidth=5;c.stroke();c.setLineDash([9,5]);c.lineDashOffset=-t*44;
    c.strokeStyle='#aefbff';c.lineWidth=2.8;c.stroke();c.setLineDash([]);
   }
   c.restore()
  }
  for(const w of b.warnings)this.warning(w);

  if(b.escape){
   const e=b.escape;const d=direction(a,e);
   c.save();c.translate(a.x,a.y);c.rotate(Math.atan2(d.y,d.x));c.lineCap='round';
   c.strokeStyle='#105f5b';c.lineWidth=12;c.beginPath();c.moveTo(22,0);c.lineTo(d.d-32,0);c.lineTo(d.d-48,-13);c.moveTo(d.d-32,0);c.lineTo(d.d-48,13);c.stroke();
   c.strokeStyle='#dafff1';c.lineWidth=5;c.stroke();c.restore();
   this.circle(e.x,e.y,30,'#00705bbc','#c7fff1',2.4);this.label('安全',e.x,e.y,17,'#fffed7','#155145',3)
  }
  const target=b.target;
  if(target?.hp>0&&dist(target,a)<b.job.range+target.r*.58){
   const r=target.r+8;
   this.circle(target.x,target.y,r,null,'#7a3d32b3',3,.53);
   this.circle(target.x,target.y,r,null,'#ffd399',1.6,.53)
  }
  this.circle(a.x,a.y,27,'#baffda35','#267776',3.5,.46);
  this.circle(a.x,a.y,27,null,'#efffe6',1.6,.46);
  const list=[a,...b.foes].sort((o,i)=>o.y-i.y);
  for(const m of list)if(m===a)this.player(b,t);else this.enemy(m,t,b);
  for(const shot of b.shots)if(!(shot.delay>0))this.bullet(shot);
  for(const f of b.fx)if(!['sigil','ring','donut','ghost','num'].includes(f.type))this.effect(f);
  this.combatText(b);
  for(const m of b.foes)if(m.x<this.left-8||m.x>this.left+this.span+8){
   const side=m.x<this.left?-1:1,x=this.left+(side===1?this.span-24:24),y=clamp(m.y,150,525);
   this.circle(x,y,20,'#253c43bf','#fce4a8',1.6);
   this.sprite('bestiary',m.type,x,y+14,28);
   c.save();c.translate(x+side*14,y);c.scale(side,1);c.fillStyle='#ffefbe';c.beginPath();c.moveTo(0,-6);c.lineTo(9,0);c.lineTo(0,6);c.fill();c.restore()
  }
  c.restore();
  if(!this.reduced)this.drift(t,false,b.index);
  if(b.p.hp/b.d.hp<.28||a.flash>0){
   const w=this.w,h=this.h;
   const g=c.createRadialGradient(w/2,h/2,h*.23,w/2,h/2,len(w/2,h/2));
   g.addColorStop(0,'#c02d1e00');g.addColorStop(1,'#c02d1e');c.fillStyle=g;c.globalAlpha=.18+a.flash*1.5+.045*Math.sin(t*4);c.fillRect(0,0,w,h);c.globalAlpha=1
  }
 }
 combatText(b){
  // 每条飘字只排版一次。预留上浮距离和首领血条，连续伤害优先在两侧错开。
  const labels=b.fx.filter(f=>f.type==='num');
  if(!labels.length)return;
  const bar=b.boss&&$('bossbar');
  if(bar&&!bar.hidden&&this.textBar!==bar){
   this.textBar=bar;
   const rect=bar.getBoundingClientRect();
   this.barWidth=rect.width/this.sx;
   this.barBottom=rect.bottom/this.sy;
  }
  for(const [i,f] of labels.entries()){
   if(f.halfWidth==null){
    const size=f.large?24:17;
    this.ctx.font='900 '+size+'px "Trebuchet MS","Microsoft YaHei UI",sans-serif';
    f.halfWidth=this.ctx.measureText(f.text).width*this.correction*.61+5;
    const prior=labels.slice(0,i).filter(v=>v.t<v.life*.82);
    const center=this.left+this.span/2,edge=f.halfWidth+7;
    const floor=x=>bar&&Math.abs(x-center)<this.barWidth/2+edge?this.barBottom+52:54;
    const gap=f.large?40:34,side=f.x>=center?1:-1,spread=side*(edge+43);
    const y=Math.max(f.y,floor(f.x)),x=f.x+(y>f.y?spread:0);
    for(const [dx,dy] of [[0,0],[spread,0],[-spread,0],[0,-gap],[spread,-gap],[-spread,-gap],[2*spread,0],[-2*spread,0],[0,gap]]){
     const nx=clamp(x+dx,this.left+edge,this.left+this.span-edge),ny=Math.max(y+dy,floor(nx));
     f.x=nx;f.y=ny;
     if(!prior.some(v=>Math.abs(nx-v.x)<edge+v.halfWidth&&Math.abs(ny-v.y)<(v.large||f.large?34:27)))break
    }
   }
   this.effect(f)
  }
 }
 player(b,t){
  const a=b.a,p=b.p,c=this.ctx;let tile=p.job;
  if(a.knock){
   const k=a.knock,index=k.t<.046?0:k.t<k.flight?1:k.t<k.flight+.072?2:3;
   if(p.job===SWORD)this.sprite('bladeposes',index+2,a.x,a.y-k.z,[84,76,67,72][index],a.face,1,.5,a.flash);
   else this.sprite('knock',index,a.x,a.y-k.z,[79,69,57,63][index],a.face,1,.5,a.flash);
   return
  }
  const moving=a.moving&&a.att<=0&&!a.guard;
  if(a.riposte>0){
   this.glow(a.x,a.y-38,56,'#ffbf4d');
   this.circle(a.x,a.y,35,null,'#fff5b5',2.7,.46);
   for(let i=0;i<5;i++){
    const w=i*TAU/5+t*2.8;
    this.star(a.x+Math.cos(w)*35,a.y-43+Math.sin(w)*30,5+2*Math.sin(w*3),'#ffef9a',w)
   }
  }
  if(a.guard>0){
   const col=a.parry>0?'#fff0a5':'#8ce8ff';
   this.circle(a.x,a.y-35,46,a.parry?'#ffcf7024':'#68d6ff21',col,1.6,1.12);
   this.glow(a.x+a.face*22,a.y-35,35,col);
   this.sprite('bladeposes',0,a.x,a.y,80,a.face,1,.5,a.guardFlash*.6);
   c.save();c.translate(a.x,a.y-39);
   c.lineCap='round';c.strokeStyle=col;c.lineWidth=a.parry?5:3;
   const angle=a.face>0?0:PI;c.beginPath();c.arc(0,0,49,angle-1.18,angle+1.18);c.stroke();
   c.strokeStyle='#fffbd6';c.lineWidth=1.3;c.stroke();c.restore();
   this.label(a.parry?'精准时机':'举盾',a.x,a.y-101,15,col,'#18313b',3);
   return
  }
  if(!tile&&moving&&a.dy<-.5)tile=7;
  const cycle=(a.walk/68)%1;
  let sheet=a.burst>0?'actions':a.att>0?'strike':moving&&(cycle<.62)?'actions':'party';
  const h=(b.p.job===2||b.p.job===3||b.p.job===5?86:80)*(sheet==='strike'?.91:sheet==='actions'?.95:1);
  const delta=moving?Math.sin(cycle*PI)**2*6:Math.sin(t*2.9)*1.1;
  const ofs=a.att>0?Math.sin(a.att*14)*6:0;
  if(a.shield>0){
   this.glow(a.x,a.y-38,59,'#91e7ff');
   this.circle(a.x,a.y-39,43,'#96faff1a','#dbfffbce',1.6,1.17);
  }
  if(a.lucky>0)this.star(a.x-26,a.y-74,10+Math.sin(t*9)*4,'#ffeb76',t);
  if(a.counterSwing>0)this.sprite('bladeposes',1,a.x+6*a.face,a.y,82,a.face,1,.45,0);
  else if(p.job===SWORD&&a.flash>.06&&!a.burst)this.sprite('bladeposes',2,a.x,a.y,83,a.face,1,.52,a.flash);
  else this.sprite(sheet,tile,a.x+ofs*a.face,a.y-delta,h,a.face,a.ifr>0&&b.t>1?.76:1,sheet==='strike'?.39:.5,a.flash);
  c.save();c.translate(a.x,a.y-h-delta-12);
  c.fillStyle='#0a514b';c.strokeStyle='#fffece';c.lineWidth=1.5;c.lineJoin='round';c.beginPath();c.moveTo(-7,-4);c.lineTo(7,-4);c.lineTo(0,4);c.closePath();c.fill();c.stroke();c.restore();
 }
 enemy(m,t,b){
  const c=this.ctx,fly=m.type===1||m.type===6;
  const bob=fly?10+4*Math.sin(t*6+m.phase):m.moving?Math.abs(Math.sin(b.t*(m.charge?18:9)+m.phase))*5:Math.sin(t*3+m.phase)*1.2;
  const v=m.spawn>0?Math.min(1,(.42-m.spawn)*4):1;
  const jump=m.spawn?Math.max(0,Math.sin(m.spawn/.42*PI))*21:0;
  const x=m.x+(m.att?Math.sin(m.att*12)*6*m.face:0),y=m.y-bob-jump;
  if(m.freeze>0)this.glow(x,y-30,48,'#75d6ff');
  if(m.charge>0){this.fxDust(x-m.face*27,y,Math.abs(Math.sin(b.t*20)))}
  this.sprite('bestiary',m.type,x,y,m.size*(.86+.14*v),-m.face,v,.5,m.flash);
  if(m.freeze>0){
   this.circle(x,y-m.size*.5,m.size*.54,'#8be3ff77','#b2feff',1.6,1.14);
   this.star(x+19,y-m.size*.88,11,'#dbfeff')
  }
  if(m.poison>0)this.circle(x+19,y-m.size-4,5,'#bcf158','#7028a3',2);
  if(m.stun>0)for(let i=0;i<3;i++)this.star(x+Math.cos(t*8+TAU*i/3)*19,y-m.size-13+4*Math.sin(t*8+i*2),6,'#ffe65f');
  if(!m.boss&&v>.4){
   const width=38;c.save();c.translate(x,y-m.size-9);
   c.beginPath();c.roundRect(-width/2-1.5,-1.5,width+3,7,3.5);c.fillStyle='#382921b0';c.fill();
   c.beginPath();c.roundRect(-width/2,0,Math.max(.1,width*m.hp/m.max),4,2);c.fillStyle='#ff7965';c.fill();c.restore();
  }
  if(m.protector)this.label('护卫',m.x,y-m.size-27,15,'#ffed88');
  if(m.boss&&b.practice)this.label('练习木偶',m.x,y-m.size-10,15,'#ffffe9');
 }
 fxDust(x,y,q){this.circle(x,y-q*14,10*q,'#fff5d777');this.circle(x-13,y-q*9,13*(1-q),'#ffebb069')}
 drift(t,title,room=0){
  const c=this.ctx,w=this.w,h=this.h;c.save();
  let i=0;
  for(const seed of this.pollen){
   if(!title&&i++>40)break;
   let v=seed.s*(title?1:.69);
   const x=(seed.x*w+v*t*16+Math.sin(t*v+seed.p)*15+w)%w;
   const y=(seed.y*h-v*t*9+Math.cos(t*.75+seed.p)*16+h*1000)%h;
   c.globalAlpha=(.26+.24*Math.sin(seed.p+t*.98))*(title?1:.8);
   if(seed.r>3.65){
    c.save();c.translate(x,y);c.rotate(seed.p+t*.68);c.fillStyle=leafColors[room];
    c.beginPath();c.ellipse(0,0,seed.r*1.5,seed.r*.58,0,0,TAU);c.fill();c.restore()
   }else this.star(x,y,seed.r,'#ffffdc',t+seed.p)
  }
  c.restore()
 }
 warning(w){
  const c=this.ctx;const p=1-w.left/w.time;
  c.save();c.translate(w.x,w.y);
  const hot='#ff433a',rim='#fff5ce';
  if(w.kind==='charge'){
   c.rotate(Math.atan2(w.dir.y,w.dir.x));
   c.beginPath();c.roundRect(-10,-w.r,w.distance+18,w.r*2,10);
   c.fillStyle='#d627275e';c.fill();c.lineWidth=4;c.strokeStyle='#8e2924';c.stroke();
   c.lineWidth=2;c.strokeStyle='#ffc7a0';c.stroke();
   c.fillStyle='#ff56267c';c.fillRect(0,-w.r,w.distance*p,w.r*2);
   c.strokeStyle='#fff4c9';c.lineWidth=4;
   for(let i=22;i<w.distance-20;i+=49){c.beginPath();c.moveTo(i,-12);c.lineTo(i+12,0);c.lineTo(i,12);c.stroke()}
  }else if(w.kind==='ball'){
   c.strokeStyle='#f7c19c';c.lineWidth=4;
   c.beginPath();c.moveTo(0,0);c.lineTo(w.tx-w.x,w.ty-w.y);c.stroke();
   c.lineWidth=2;c.strokeStyle=hot;c.setLineDash([12,5]);c.stroke();this.circle(w.tx-w.x,w.ty-w.y,11,'#ff503c49',hot,1.6);
  }else{
   const inner=w.inner||0,r=w.r;
   if(inner){this.circle(0,0,inner-4,'#49edb251','#93ffca',4);this.label('安全区',0,inner*.68,18,'#eefff2','#006751',4)}
   c.beginPath();c.arc(0,0,r,0,TAU);
   if(inner){c.moveTo(inner,0);c.arc(0,0,inner,0,TAU,true)}
   c.fillStyle='#d3282252';c.fill('evenodd');
   c.lineWidth=4;c.strokeStyle='#a22f2b';c.stroke();c.lineWidth=1.6;c.strokeStyle=rim;c.stroke();
   c.beginPath();c.arc(0,0,inner+(r-inner)*p,0,TAU);
   if(inner){c.moveTo(inner,0);c.arc(0,0,inner,0,TAU,true)}
   c.fillStyle='#f43b3673';c.fill('evenodd');c.lineWidth=1.5;c.strokeStyle='#ff6840';c.stroke();
   c.beginPath();c.arc(0,0,r,-PI/2,-PI/2+TAU*p);c.lineWidth=3;c.strokeStyle='#ffdc77';c.stroke();
   if(w.m.boss&&w.kind==='strike'){
    c.save();c.lineCap='round';c.lineJoin='round';
    for(let i=0;i<8;i++){
     c.rotate(PI/4);const at=r-26+8*Math.sin(p*PI*4);
     c.beginPath();c.moveTo(at-9,-10);c.lineTo(at,0);c.lineTo(at-9,10);
     c.strokeStyle='#9a3828';c.lineWidth=6;c.stroke();c.strokeStyle='#fff6c5';c.lineWidth=3.2;c.stroke()
    }
    c.restore()
   }
  }
  c.restore()
 }
 bullet(b){
  const c=this.ctx;
  const h=b.kind==='stone'?Math.sin(Math.min(b.age*4,1)*PI)*23:0;
  c.save();c.translate(b.x,b.y-23-h);c.rotate(Math.atan2(b.vy,b.vx));
  const trail=c.createLinearGradient(-47,0,3,0);
  trail.addColorStop(0,b.c+'00');trail.addColorStop(1,b.c+'df');
  c.fillStyle=trail;c.beginPath();c.moveTo(-51,0);c.lineTo(-2,-5);c.lineTo(-2,5);c.fill();
  if(b.kind==='arrow'||b.kind==='fang'||b.kind==='rain'){
   c.strokeStyle='#4d3923';c.lineWidth=4;c.beginPath();c.moveTo(-32,0);c.lineTo(4,0);c.stroke();
   c.strokeStyle='#ffe2a3';c.lineWidth=2;c.stroke();c.beginPath();c.moveTo(8,0);c.lineTo(-4,-5);c.lineTo(-3,5);c.closePath();
   c.fillStyle='#ffffdc';c.fill();c.strokeStyle='#7d6945';c.lineWidth=1;c.stroke()
  }else if(b.kind==='evil'){
   this.glow(0,0,24,'#ff3b26');this.circle(0,0,9,'#ec4639','#793033',1.6);this.circle(0,0,5,'#ffe29f','#fff5d4',1.5)
  }else if(b.kind==='blade'){
   this.glow(0,0,29,'#ffb042');
   c.strokeStyle='#fd8328';c.lineWidth=10;c.beginPath();c.arc(-38,0,47,-1.04,1.04);c.stroke();
   c.lineWidth=5;c.strokeStyle='#fff9c5';c.stroke()
  }else if(b.kind==='stone'){
   this.circle(0,0,7,'#867770','#44372d',2);this.circle(1,-2,3.5,'#cbbdaa')
  }else if(b.kind==='coin'){
   this.circle(0,0,9,'#ffca29','#ac650c',2);this.circle(0,0,6,null,'#fff698',2);this.star(0,0,5,'#fff8d7')
  }else{
   this.glow(0,0,20,b.c);this.circle(0,0,8,b.c,'#fff6cc',1.7);this.star(1,0,9,'#fffef4')
  }
  c.restore()
 }
 effect(f){
  const c=this.ctx,u=f.t/f.life,z=1-u,o=1-z*z;
  c.save();c.translate(f.x,f.y);c.globalAlpha=Math.min(1,z*2);
  switch(f.type){
   case 'bump':{
    this.star(0,-7*o,22*z,'#ffdda2',.42);this.star(0,-7*o,12*z,'#fffdf3',1.14);
    this.circle(0,0,f.r*o,null,'#fd704c',3*z,.73);break
   }
   case 'ward':{
    const r=f.r*(.63+.46*o);c.translate(0,-38);
    this.circle(0,0,r,f.c+'1d',f.c,4*z);
    for(let i=0;i<6;i++){c.rotate(PI/3);this.star(0,r,10*z+1,'#fff7c6',.25)}
    break
   }
   case 'cleave':{
    c.translate(0,-29);c.rotate(f.angle);
    const span=f.reply?4.32:3.51,head=-span*.5+span*Math.min(1.06,o*1.35);
    const tail=Math.max(-span*.5,head-span*.76);
    const sweep=(r0,width,color)=>{
     const r=Math.max(22,r0);
     const grad=c.createRadialGradient(0,0,Math.max(0,r-width),0,0,r);
     grad.addColorStop(0,color+'00');grad.addColorStop(.6,color+'61');
     grad.addColorStop(.92,color+'e8');grad.addColorStop(1,'#fffae1');
     c.beginPath();c.arc(0,0,r,tail,head);c.arc(0,0,Math.max(0,r-width),head,tail,true);c.closePath();c.fillStyle=grad;c.fill();
     c.beginPath();c.arc(0,0,r,tail,head);c.lineWidth=3.4*z+.6;c.strokeStyle='#fffad7';c.stroke()
    };
    sweep(f.r*(.77+.23*o),f.reply?79:62,f.c);
    sweep(f.r*(.54+.18*o),29,'#ffc056');
    if(f.reply){c.scale(1,-1);sweep(f.r*(.82+.26*o),55,'#ffd860')}
    for(let i=0;i<8;i++){const th=tail+(head-tail)*i/8;this.star(Math.cos(th)*f.r*.96,Math.sin(th)*f.r*.96,7*z,'#fff8bb',th)}
    break
   }
   case 'impact':{
    c.rotate(f.angle);c.lineCap='round';const size=68*(.6+.4*o);
    this.glow(0,0,size*.9,'#ff8b3d');
    for(let i=0;i<12;i++){
     const a=i*.5236,r=size*(i%2?.61:1);
     c.beginPath();c.moveTo(Math.cos(a)*r*.23,Math.sin(a)*r*.23);c.lineTo(Math.cos(a)*r,Math.sin(a)*r);
     c.lineWidth=6*z;c.strokeStyle=i%2?'#fff7d5':'#ff9148';c.stroke()
    }
    this.star(0,0,39*z,'#ffffee',PI/5);
    break
   }
   case 'shockwave':{
    const r=f.r*(.26+.86*o);
    this.circle(0,0,r,null,'#7837259a',13*z);
    this.circle(0,0,r,null,'#fff6cf',7*z);
    this.circle(0,0,r*.89,null,'#ffb251',4*z);
    c.strokeStyle='#fff6d2';c.lineWidth=Math.max(.2,2*z);
    for(let i=0;i<24;i++){c.rotate(PI/12);c.beginPath();c.moveTo(r*.53,0);c.lineTo(r*(.77+(i%4)*.055),0);c.stroke()}
    break
   }
   case 'landing':this.circle(0,0,f.r*o,null,f.c,5*z,.38);break;
   case 'dust':this.circle(f.vx*f.t,f.vy*f.t-7*o,f.r*(.6+.4*o),f.c+'ab',null,1,.69);break;
   case 'num':
    const r=f.large?24:17;
    this.label(f.text,f.dx*u,-u*29-11*Math.sin(PI*u),r*(1+.22*Math.sin(Math.min(1,u*4)*PI)),f.c,'#422821',f.large?4:3);break;
   case 'ghost':this.sprite('actions',f.kind,0,-1,78,f.face,.34*z);break;
   case 'defeat':
    this.sprite('bestiary',f.kind,0,-20*o,f.size*(1-.33*u),-f.face,z,.5,.2);
    this.glow(0,-f.size*.5,f.size*.59,'#fff7d6');break;
   case 'particle':
    this.star(f.vx*f.t,f.vy*f.t+f.t*f.t*172,f.r*(1-u*.5),f.c,u*5);break;
   case 'hit':{
    c.rotate(f.angle);this.glow(0,0,f.r*z,f.c);this.star(0,0,f.r*z,'#fffbe1');this.star(0,0,f.r*.71*z,'#fffebd',.8);break}
   case 'streak':{
    c.strokeStyle=f.c;c.lineWidth=9*z;c.beginPath();c.moveTo(0,-30);c.lineTo(f.tx-f.x,f.ty-f.y-30);c.stroke();
    c.lineWidth=3*z;c.strokeStyle='#fff';c.stroke();break}
   case 'slash':case 'spin':{
    const all=f.type==='spin',r=Math.max(f.heavy?40:22,f.r)*(.82+.18*o);c.translate(0,-(all?23:29));
    c.rotate(f.angle||0);c.scale(1,f.back?-1:1);
    const start=all?o*5:f.focused?-.92+o*.68:-1.25+o*.99;
    const angle=all?PI*1.55:Math.min(1,u*4)*(f.focused?1.12:1.6);
    const blade=()=>{
     c.beginPath();c.arc(0,0,r,start,start+angle);
     c.arc(0,0,Math.max(.5,r-(f.focused?19:f.heavy?30:all?25:13)),start+angle,start,true);c.closePath();
     const g=c.createRadialGradient(0,0,r*.44,0,0,r);
     g.addColorStop(0,f.c+'00');g.addColorStop(.64,f.c+'28');g.addColorStop(.96,f.c+'ef');g.addColorStop(1,'#ffffff');
     c.fillStyle=g;c.fill();
     c.strokeStyle='#fffbe0';c.lineWidth=all?4:2;c.beginPath();c.arc(0,0,r,start,start+angle);c.stroke()
    };
    blade();if(all){c.rotate(PI);blade()}break
   }
   case 'sigil':{
    c.rotate(u*2);const r=f.r;
    this.circle(0,0,r,f.c+'25',f.c,2);this.circle(0,0,r*.9,null,'#fff9c7',1.4);
    c.strokeStyle=f.c;c.lineWidth=2.4;
    for(let k=0;k<8;k++){c.rotate(PI*.25);this.star(0,r*.95,11,'#fff9bb');c.beginPath();c.moveTo(0,r*.75);c.lineTo(14,r*.89);c.lineTo(-14,r*.89);c.closePath();c.stroke()}break
   }
   case 'rise':case 'frost':case 'donut':case 'blast':case 'puff':case 'ring':{
    const r=f.r*(.36+o*.64);
    if(f.type==='donut'){this.circle(0,0,f.inner+(f.r-f.inner)*o,null,f.c,20*z)}
    else{
     this.circle(0,0,r,f.c+'34',f.c,5*z);this.circle(0,0,r*.92,null,'#fffdd7',2.5*z);
     if(f.type==='frost'||f.type==='rise'||f.type==='blast'){
      for(let k=0;k<9;k++){
       const x=Math.cos(k*TAU/9)*r*.83,y=Math.sin(k*TAU/9)*r*.77;
       c.fillStyle=f.c+'b0';c.strokeStyle='#fff9da';c.lineWidth=1.7;
       c.beginPath();c.moveTo(x-11,y);c.lineTo(x,y-(48+27*(k%2))*o);c.lineTo(x+10,y);c.lineTo(x,y+6);c.closePath();c.fill();c.stroke();
       this.star(x,y-57*o,10,'#ffffff')
      }
     }
    }
    break
   }
   case 'rain':this.bullet({x:76*z,y:22-204*z,vy:204,vx:-76,kind:'rain',c:f.c});break;
   case 'meteor':{
    c.translate(149*z,-381*z);c.rotate(.4);
    let g=c.createLinearGradient(0,0,0,-160);g.addColorStop(0,'#fffce0');g.addColorStop(.27,'#ff8c24');g.addColorStop(1,'#ff732300');c.fillStyle=g;
    c.beginPath();c.moveTo(-29,0);c.lineTo(0,-193);c.lineTo(29,0);c.fill();this.glow(0,0,60,'#ff7124');this.circle(0,0,27,'#f9762d','#fffdaa',6);break
   }
   case 'hammer':
    c.translate(0,-250*z);c.rotate(-z*1.6);this.glow(0,0,89,f.c);c.fillStyle='#795339';c.fillRect(-8,-5,16,107);
    c.lineWidth=5;c.strokeStyle='#b76720';c.fillStyle='#ffdf69';c.beginPath();c.roundRect(-53,-23,106,48,5);c.fill();c.stroke();this.star(0,0,24,'#fffbe4');break;
  }
  c.restore()
 }
}
