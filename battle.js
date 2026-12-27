'use strict';
// 战斗全部基于模拟时间。暂停、技能延迟、怪物预警和动画共用同一时钟。
function inside(a){
 a.x=clamp(a.x,127,1153);
 const top=151+Math.max(0,374-a.x)*.53+Math.max(0,a.x-1008)*.32;
 const bottom=595-Math.max(0,290-a.x)*.35-Math.max(0,a.x-942)*.27;
 a.y=clamp(a.y,top,bottom);
 return a;
}
function direction(a,b){
 const x=b.x-a.x,y=b.y-a.y,d=len(x,y)||1;return {x:x/d,y:y/d,d};
}
class Battle{
 constructor(p,index,emit=()=>{},practice=false){
  this.p=p;this.index=index;this.emit=emit;this.practice=practice;this.job=JOBS[p.job];this.d=derive(p);
  this.room=practice?{name:'溪畔练习场',id:'练习',art:'brook',sat:1.19,mobs:[[5]]}:ROOMS[index];
  this.a={x:practice?518:538,y:396,face:1,dx:1,dy:0,walk:0,att:0,ifr:.7,flash:0,burst:0,moving:false,shield:p.shield,streak:0,
    cooldown:{q:0,e:0,f:0,dash:0},auto:.12,lucky:0,contactCD:0,guard:0,parry:0,riposte:0,counterSwing:0,guardFlash:0};
  this.t=0;this.wave=-1;this.wait=null;this.result='';this.fx=[];this.foes=[];this.shots=[];this.tasks=[];this.warnings=[];
  this.shake=0;this.hitStop=0;this.uid=0;this.hits=0;this.nextWave();this.target=null;this.used=new Set();
 }
 nextWave(){
  this.wave++;this.wait=null;
  const slots=this.index===0&&this.wave===0?[[735,390],[374,292],[855,266],[707,512],[829,441]]:[[809,369],[382,246],[897,501],[305,465],[708,192],[1050,358],[518,551],[234,382],[936,221]];
  this.room.mobs[this.wave].forEach((type,k)=>{
   let [x,y]=type===4?[727,264]:type===5?[720,321]:slots[(k+(!this.room.boss?this.wave:0))%slots.length];
   const h=this.a;if(dist({x,y},h)<154){
    const open=slots.find(([sx,sy])=>dist({x:sx,y:sy},h)>169&&this.foes.every(e=>dist(e,{x:sx,y:sy})>100));
    if(open)[x,y]=open;else{x=h.x<640?1024:250;y=223+49*k}
   }
   if(this.foes.some(e=>dist(e,{x,y})<74)){
    const open=slots.find(([sx,sy])=>dist({x:sx,y:sy},h)>153&&this.foes.every(e=>dist(e,{x:sx,y:sy})>84));if(open)[x,y]=open
   }
   const obj=this.spawn(type,x,y);
   if(obj.boss&&!this.practice){this.boss=obj;this.emit('boss',obj)}
  });
  if(this.wave>0&&!this.boss)this.emit('wave',this.wave+1);
 }
 spawn(type,x,y){
  const [name,life,speed,damage,size,r]=ENEMIES[type],boss=type===4||type===5;
  const hp=this.practice?999999:Math.round(life*(boss?1:[1,1,2.3,1.6][this.index]));
  const m=inside({id:++this.uid,type,boss,name,x,y,hp,max:hp,speed,damage,size,r,
   flash:0,att:0,phase:rnd(0,8),spawn:.42,face:this.a.x>x?1:-1,cd:type===4?.8:boss?1.24:rnd(.5,1.35),
   action:0,freeze:0,slow:0,stun:0,poison:0,charge:0,trigger:0,moving:false});
  this.foes.push(m);this.fxAt('puff',m,'#fff3b5',.7,{r:size*.6});return m;
 }
 near(from=this.a){return this.foes.filter(m=>m.hp>0&&m.spawn<=.22).sort((l,r)=>dist(l,from)-dist(r,from))}
 // 无论普攻还是技能，都先过滤可达范围，再把首领放到第一位。
 lock(range,scale=1){
  const candidates=this.near().filter(m=>dist(m,this.a)<=range+m.r*scale);
  return candidates.find(m=>m.boss)||candidates[0]
 }
 scoped(budget,run){
  const prior=this.budget;this.budget=budget;
  try{return run()}finally{this.budget=prior}
 }
 limited(limit,run){return this.scoped(limit==null?null:{limit,ids:new Set()},run)}
 later(sec,run){this.tasks.push({at:this.t+sec,run,budget:this.budget})}
 fxAt(type,at,c,life,params={}){this.fx.push({type,x:at.x,y:at.y,c,life,t:0,...params})}
 words(at,text,c='#fff',large=false,size=0){
  this.fxAt('num',{x:at.x+rnd(-13,13),y:at.y-(size||at.size||73)*.9},c,.78,{text,large,dx:rnd(-17,17)});
 }
 ring(at,r,c,kind='ring'){this.fxAt(kind,at,c,.38,{r})}
 sparks(at,c,n=9){
  for(let k=0;k<n;k++){const theta=rnd(0,Math.PI*2),s=rnd(50,196);
   this.fxAt('particle',at,c,rnd(.19,.46),{vx:s*Math.cos(theta),vy:s*Math.sin(theta)-62,r:rnd(1.5,4.2)})}
 }
 heal(v){
  const prev=this.p.hp;this.p.hp=Math.min(this.d.hp,this.p.hp+v);
  if(this.p.hp>prev){this.words(this.a,'+'+(this.p.hp-prev),'#9effaa',true);this.ring(this.a,66,'#99ffa4','rise')}
 }
 armor(v){
  this.a.shield=Math.min(120,this.a.shield+v);this.words(this.a,'护盾 +'+v,'#adfaff',false,100);
 }
 // 身体碰撞按脚底圆判定。所有敌人共享一次接触结算，擦伤不会给技能提供无敌帧。
 contact(){
  const a=this.a;
  if(a.contactCD>0||a.ifr>0||a.burst>0||a.knock||a.guard>0||this.p.hp<=0||this.practice)return;
  let source=null,damage=0;
  for(const m of this.foes){
   if(m.hp<=0||m.spawn>0||m.stun||m.freeze||m.charge>0||m.exposed>0)continue;
   if(dist(m,a)>m.r+CONTACT.radius)continue;
   const hit=CONTACT.values[m.type]??5;
   if(hit>damage){source=m;damage=hit}
  }
  if(source&&this.hurt(damage,null,0,0,true)){
   a.contactCD=CONTACT.period;this.p.contacts++;
   this.fxAt('bump',{x:(a.x+source.x)*.5,y:(a.y+source.y)*.5-18},'#ffb05c',.24,{r:26});
  }
 }
 raiseGuard(){
  const a=this.a;
  a.att=0;a.guard=GUARD.duration;a.parry=swordStats(this.p).parry;
  this.fxAt('ward',a,'#ffebac',.37,{r:48});this.emit('sfx','raise')
 }
 guardHit(perfect){
  const a=this.a;this.p.blocks++;a.guardFlash=.25;
  if(perfect){
   this.p.parries++;a.riposte=GUARD.reply;a.cooldown.q=0;a.parry=0;
   this.hitStop=.047;
   this.fxAt('ward',a,'#ffdb67',.46,{r:77});
   this.words(a,'完美格挡','#fff1ac',true,145);
   this.sparks({x:a.x+20*a.face,y:a.y-39},'#ffe091',17);
   this.emit('sfx','parry')
  }else{
   this.words(a,'格挡','#bcf6ff',false,141);
   this.emit('sfx','block')
  }
 }
 hurt(n,impact=null,vx=0,vy=0,contact=false){
  const a=this.a;if(a.ifr>0||a.burst>0||a.knock||this.p.hp<=0||this.practice)return false;
  const defending=this.p.job===SWORD&&a.guard>0;
  if(defending){
   if(contact)return false;
   const perfect=a.parry>0;this.guardHit(perfect);
   if(perfect){a.ifr=.39;return true}
   n=Math.max(1,num(n*.25));impact=null;
  }
  const blocked=Math.min(a.shield,n);a.shield-=blocked;n-=blocked;
  const delta=Math.min(this.p.hp,n);
  this.p.hp-=delta;this.p.taken+=delta;
  if(contact){this.p.contactDamage+=delta;a.flash=.1;this.shake=Math.max(this.shake,1.8)}
  else{a.ifr=.49;a.flash=defending?.06:.17;this.shake=defending?1.6:4}
  this.words(a,n?(contact?'接触 −':'−')+delta:'吸收',n?'#ffb6a0':'#a2eaff',!contact);
  if(!defending)this.emit('sfx',contact?'bump':'hurt');
  if(impact)this.knockAway(impact,vx,vy);
  return true
 }
 // 冲撞沿实际运动方向击飞，区域攻击从预警中心向外击飞。只有伤害判定成功才施加冲量。
 ram(m){
  if(m.hit||len(m.vx,m.vy)<1)return;
  m.hit=this.hurt(m.damage,m.impact??(m.boss?IMPACT.charge:IMPACT.small),m.vx,m.vy);
 }
 knockAway(profile,vx,vy){
  const a=this.a,v=len(vx,vy);
  const dx=v>.001?vx/v:-a.face,dy=v>.001?vy/v:0;
  this.hitStop=profile.stop;this.shake=profile.shake;
  a.ifr=.87;a.burst=0;a.att=0;a.moving=false;a.auto=profile.flight+.15;
  if(Math.abs(dx)>.08)a.face=-Math.sign(dx);
  a.knock={dx,dy,x0:a.x,y0:a.y,power:profile.power,t:0,flight:profile.flight,
   height:profile.height,z:0,landed:false,clip:false};
  this.fxAt('impact',{x:a.x-dx*14,y:a.y-32-dy*14},'#ffb347',.23,{angle:Math.atan2(dy,dx)});
  this.sparks({x:a.x,y:a.y-34},'#ffe3a0',16);
  this.emit('impact');this.emit('sfx','smash');
 }
 tumble(dt){
  const a=this.a,k=a.knock,t0=k.t;
  k.t+=dt;
  const u=clamp(k.t/k.flight,0,1),ground=k.power*(1-(1-u)**1.67);
  const x=k.x0+k.dx*ground,y=k.y0+k.dy*ground;
  const dest=inside({x,y});k.z=4*k.height*u*(1-u);
  if(!k.clip&&len(dest.x-x,dest.y-y)>1){
   k.clip=true;k.wallX=dest.x;k.wallY=dest.y;k.at=k.t;this.shake=Math.max(this.shake,4.1);
   this.sparks({x:dest.x,y:dest.y-12},'#f6dfa3',7)
  }
  if(k.clip){
    const rebound=Math.min(1,(k.t-k.at)/.15);
    a.x=k.wallX-k.dx*13*rebound;a.y=k.wallY-k.dy*13*rebound
  }else{a.x=dest.x;a.y=dest.y}
  inside(a);
  if(!k.landed&&Math.floor(k.t*24)!==Math.floor(t0*24))
   this.fxAt('dust',a,'#ead8a7',.32,{r:rnd(5,10),vx:rnd(-14,14)-k.dx*18,vy:-8});
  if(!k.landed&&u===1){
   k.landed=true;this.shake=Math.max(this.shake,3.5);this.emit('sfx','land');
   this.fxAt('landing',a,'#ffe3af',.28,{r:45});
   for(let i=0;i<11;i++){
    const angle=i*2.4,speed=rnd(55,157);
    this.fxAt('dust',a,'#f7e7c4',rnd(.24,.43),{r:rnd(7,15),vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed*.36-16})
   }
  }
  if(k.t>=k.flight+.132)a.knock=null
 }
 hit(m,power,c,bonus=0,budget=this.budget){
  if(m.hp<=0)return false;
  if(budget&&!budget.ids.has(m.id)){
   if(budget.ids.size>=budget.limit)return false;
   budget.ids.add(m.id);
  }
  const crit=Math.random()<(this.d.crit+bonus+(this.a.lucky>0?.4:0));
  const modifier=m.linked?.some(x=>x.hp>0)?.25:m.exposed>0?1.5:1;
  const v=Math.max(1,num(power*(crit?1.75:1)*modifier));this.p.damage+=Math.min(v,m.hp);this.hits+=v;
  m.hp-=v;m.flash=.112;
  if(m.type===4&&m.hp>0)this.reinforcements(m);
  if(!this.practice&&m.type===5&&m.hp<=m.max*.5&&m.hp>0&&!m.linked)this.guard(m);
  this.fxAt('hit',{x:m.x,y:m.y-m.size*.46},c,.18,{r:crit?40:27,angle:rnd(-.6,.6)});
  this.words(m,String(v)+(crit?'!':''),crit?'#ffde54':'#fffcea',crit);
  if(crit)this.shake=Math.max(this.shake,2.4);
  if(m.hp<=0){
   this.p.kills++;this.sparks({x:m.x,y:m.y-m.size*.5},'#ffe798',m.boss?35:12);
   this.fxAt('defeat',m,'#fffbe9',.36,{face:m.face,kind:m.type,size:m.size});
   this.ring(m,m.r*1.55,'#fffccc');this.emit('sfx','kill');
   if(m.boss){this.shake=6;this.foes.forEach(e=>{if(e.hp>0){e.hp=0;this.sparks(e,'#bdf6e8')}})}
  }
  return true
 }
 area(pos,r,v,c,stun=0,ice=false){
  for(const m of this.near(pos).sort((a,b)=>Number(b.boss)-Number(a.boss))){
   if(dist(m,pos)>r+m.r*.6)continue;
   if(!this.hit(m,v,c))continue;
   if(ice){if(m.boss)m.slow=2.8;else m.freeze=1.8}
   if(stun&&!m.boss)m.stun=Math.max(m.stun,stun)
  }
 }
 fire(from,to,kind,c,speed,damage,options={}){
  const aim=direction(from,to),theta=Math.atan2(aim.y,aim.x)+(options.angle||0);
  this.shots.push({x:from.x,y:from.y,kind,c,vx:Math.cos(theta)*speed,vy:Math.sin(theta)*speed,
   speed,damage,age:0,life:2.3,hit:new Set(),budget:this.budget,...options});
 }
 auto(m){
  const a=this.a,j=this.p.job,col=this.job.light;const dir=direction(a,m);
  a.face=dir.x<0?-1:1;a.att=.21;a.auto=this.d.interval;a.streak++;
  const power=this.d.attack*(this.p.echo&&a.streak%3===0?1.45:1);
  this.emit('sfx',j===2?'bow':j===3||j===5?'light':'swing');
  if(j===2||j===3||j===5){
   this.fire(a,m,j===2?'arrow':'orb',col,700,power,{track:m,burst:j===3});
   if(j===2&&a.streak%3===0){
    const foes=this.near().filter(o=>o!==m&&dist(o,a)<460).slice(0,2);
    if(!foes.length)foes.push(m);
    foes.forEach(t=>this.later(.1,()=>this.fire(a,t,'arrow',col,770,power*.78,{track:t})));
   }
   if(j===5&&a.streak%4===0)this.heal(4);
   return;
  }
  const angle=Math.atan2(dir.y,dir.x);
  this.fxAt('slash',a,j?col:'#fff1cc',.23,{r:Math.min(dir.d+6,this.job.range+4),angle,back:a.streak%2});
  this.hit(m,power,col);
  if(j===1||j===6){
   if(j===6)this.ring(m,75,col);
   for(const o of this.near())if(o!==m){
    const d=direction(a,o);
    if(j===1?d.d<174&&d.x*dir.x+d.y*dir.y>0:dist(o,m)<85)this.hit(o,power*.72,col)
   }
  }
 }
 noviceTargets(){
  const a=this.a,near=this.near();
  const boss=near.find(m=>m.boss&&dist(a,m)<=172+m.r);
  const main=boss||near.find(m=>dist(a,m)<=172+m.r);
  if(!main)return [];
  const aim=direction(a,main);
  if(!aim.x&&!aim.y)aim.x=a.face;
  const other=near.find(m=>{
   if(m===main)return false;
   const d=direction(a,m);
   return d.d<=190&&(d.d<=1||d.x*aim.x+d.y*aim.y>=.55)
  });
  return other?[main,other]:[main]
 }
 action(key,axis={x:0,y:0}){
  const a=this.a,p=this.p,d=this.d;
  if(this.result||a.cooldown[key]>0||p.hp<=0||a.knock)return false;
  if(key==='dash'){
   if(a.burst>0)return false;
   a.guard=a.parry=0;
   let {x,y}=axis;
   if(len(x,y)<.1){
    const m=this.near()[0]; if(m){const n=direction(m,a);x=n.x;y=n.y;if(Math.abs(x)+Math.abs(y)<.1)x=-a.face}
    else{x=a.dx;y=a.dy}
   }
   let l=len(x,y)||1;a.dx=x/l;a.dy=y/l;
   a.burst=.185;a.ifr=Math.max(a.ifr,.39);a.cooldown.dash=d.dodge;
   a.face=a.dx===0?a.face:Math.sign(a.dx);p.dodges++;this.emit('sfx','dash');
  }else if(key==='f'){
   if(!p.pots){this.emit('note','药水已用完');return false}
   if(p.hp>=d.hp){this.emit('note','生命已满');return false}
   p.pots--;this.d=derive(p);a.cooldown.f=4;this.heal(Math.ceil(this.d.hp*.46));this.emit('sfx','heal');
  }else{
   const isQ=key==='q',j=p.job;
   const targets=isQ&&j===0?this.noviceTargets():null;
   const reach=j===0?172:j===SWORD?(a.riposte>0?326:swordStats(p).arc):j===4?315:Infinity;
   const m=targets?.[0]||this.lock(isQ?reach:Infinity)||this.near()[0];
   const self=isQ?j===5:(j===SWORD||p.cross===1||p.cross===5);
   if(!m&&!self){this.emit('note','等待魔物入场');return false}
   if(j===SWORD&&a.burst>0)return false;
   const needed=reach;
   if(isQ&&j!==5&&m&&dist(a,m)>needed+m.r){
    this.emit('note','再靠近一些');this.ring(a,needed,'#fff7df');return false
   }
   if(m)a.face=m.x<a.x?-1:1;
   a.cooldown[key]=d[key];a.att=.31;p.casts++;
   const limit=physicalCap(key,isQ?j:p.cross,a.riposte>0);
   this.limited(limit,()=>isQ?this.primary(m,targets):this.secondary(m));
   if(j!==SWORD)this.emit('sfx',isQ?(j?'cast':'heavy'):p.cross?'magic':'bow');
  }
  this.used.add(key);return true
 }
 primary(m,targets=null){
  const a=this.a,p=this.p,j=p.job,v=this.d.qDmg,c=this.job.light;
  const pos=m?{x:m.x,y:m.y}:{x:a.x,y:a.y};const sp=+p.special;
  const burst=(n,delay,run)=>{for(let i=0;i<n;i++)this.later(delay*i,()=>run(i))};
  if(!j){
   const group=(targets||this.noviceTargets()).slice(0,TARGETS.smash);
   if(!group.length)return;
   m=group[0];
   const dir=direction(a,m);if(!dir.x&&!dir.y)dir.x=a.face;
   a.auto=Math.max(.25,a.auto);
   this.fxAt('slash',a,'#fff1bb',.22,{angle:Math.atan2(dir.y,dir.x),r:dir.d+8,heavy:true,focused:true});
   for(const other of group){
    const d=direction(a,other);
    this.hit(other,v*(other===m?1:.77),c);
    if(!other.boss){other.stun=.82;other.x+=d.x*34;other.y+=d.y*34;inside(other)}
   }
   this.sparks({x:m.x,y:m.y-24},'#ffe5a7');this.shake=4;return;
  }
  if(j===SWORD){
   const reply=a.riposte>0,config=swordStats(p),aim=direction(a,m);
   if(!aim.x&&!aim.y)aim.x=a.face;
   const angle=Math.atan2(aim.y,aim.x),reach=reply?Math.max(236,Math.min(326,aim.d+12)):config.arc;
   a.guard=a.parry=a.riposte=0;a.auto=Math.max(.25,a.auto);
   if(reply){this.p.replies++;a.counterSwing=.32}
   this.words(a,reply?'反击斩':'横扫斩',reply?'#ffe280':'#fff6d6',false,104);
   this.emit('sfx',reply?'counter':'cut');
   this.fxAt('cleave',a,reply?'#ffcd49':'#ff683f',reply?.36:.29,{r:reach,angle,reply});
   for(const o of [m,...this.near().filter(other=>other!==m)]){
    const d=direction(a,o);
    if(o!==m&&(d.d>reach+o.r*.55||d.x*aim.x+d.y*aim.y<(reply?-.53:-.13)))continue;
    if(!this.hit(o,v*(reply?config.ratio:1),reply?'#ffd965':c))continue;
    if(!o.boss)o.stun=Math.max(o.stun,reply?1.16:.44)
   }
   if(p.special||reply)this.fire(a,{x:a.x+aim.x*100,y:a.y+aim.y*100},'blade','#ffd88c',660,v*(reply?.52:.35),{pierce:true,life:.65});
   this.shake=reply?6:3;return
  }
  this.words(a,this.job.q,'#fff7c5',false,102);
  if(j===2){
   const radius=162*(1+sp*.2);
   this.fxAt('sigil',pos,c,1.05+.36*sp,{r:radius});
   burst(4+2*sp,.19,()=>{
    for(let k=0;k<9;k++){
     const angle=rnd(0,6.28),r=rnd(0,radius);
     this.fxAt('rain',{x:pos.x+Math.cos(angle)*r,y:pos.y+Math.sin(angle)*r*.82},c,.29,{r:32})
    }
    this.later(.18,()=>this.area(pos,radius,v,c,.2));
   });
  }else if(j===3){
   const radius=166*(1+.2*sp);this.fxAt('sigil',pos,c,1.6,{r:radius});
   burst(2+sp,.34,()=>{
    this.fxAt('meteor',pos,c,.36,{r:40});
    this.later(.35,()=>{this.area(pos,radius,v,c,.45);this.ring(pos,radius,c,'blast');this.shake=6;this.sparks(pos,c,15)})
   });
   burst(4,.48,()=>this.area(pos,radius,v*.105,c));
  }else if(j===4){
   a.ifr=1.16;a.lucky=Math.max(0,a.lucky);
   burst(5+sp*2,.13,i=>{
    const list=this.near().filter(o=>dist(o,a)<=400);const target=list[i%list.length];if(!target)return;
    this.fxAt('streak',a,c,.22,{tx:target.x,ty:target.y});
    this.fxAt('slash',target,c,.22,{r:55,angle:i*2.3,heavy:true});
    this.hit(target,v,c,.2*sp);this.shake=1.9;
   })
  }else if(j===5){
   this.heal(20+15*sp);
   burst(3+sp,.38,()=>{
    this.fxAt('sigil',a,c,.46,{r:319});this.ring(a,319,c,'rise');
    this.area(a,319,v,c,.29);
   })
  }else{
   this.fxAt('hammer',pos,c,.31,{r:69});
   this.later(.27,()=>{
    this.area(pos,182,v,c,1.55);this.ring(pos,182,c,'blast');this.shake=7;
    this.sparks(pos,c,18);
    for(let k=0;k<12;k++)this.fire(pos,{x:pos.x+Math.cos(k*Math.PI/6),y:pos.y+Math.sin(k*Math.PI/6)},'coin',c,315,v*.19*(1+sp),{life:.85,delay:.06});
   })
  }
 }
 secondary(m){
  if(this.p.job===SWORD){this.raiseGuard();return}
  const a=this.a,s=this.p.cross,v=this.d.eDmg,c=ESKILLS[s].col;
  const pos=m?{x:m.x,y:m.y}:a;
  if(s)this.words(a,ESKILLS[s].name,'#fff',false,103);
  switch(s){
   case 0:{
    const casting=this.warnings.find(w=>w.kind==='ball'&&w.m.hp>0);
    const t=m.boss?m:(casting?.m||this.near().find(o=>o.type===1&&dist(a,o)<462)||m);
    a.face=t.x>a.x?1:-1;
    this.fire(a,t,'stone','#f8ebcd',1090,v,{track:t});break
   }
   case 1:this.armor(32);this.area(a,170,v,c,.66);this.ring(a,168,c,'rise');break;
   case 2:for(let i=-1;i<=1;i++)this.fire(a,m,'arrow',c,695,v,{pierce:true,angle:i*.16});break;
   case 3:this.area(pos,169,v,c,0,true);this.ring(pos,165,c,'frost');this.sparks(pos,c,18);break;
   case 4:this.near().slice(0,3).forEach(t=>{this.fire(a,t,'fang',c,730,v,{track:t});t.poison=4.2;for(let i=1;i<=4;i++)this.later(i,()=>this.hit(t,v*.65,c))});break;
   case 5:this.heal(32);this.area(a,245,v,c,.3);this.ring(a,245,c,'rise');break;
   case 6:a.lucky=4;this.fire(a,m,'coin',c,700,v,{track:m,burst:true});break;
  }
 }
 reinforcements(m){
  const stage=m.trigger;
  if(stage>=3||m.hp/m.max>[.75,.50,.25][stage])return;
  m.trigger++;const a=this.a;
  const spots=[[[382,231],[1000,400]],[[255,407],[977,501]],[[945,220],[430,547]]][stage];
  for(const [x,y] of spots){
   let pos={x,y};
   if(dist(a,pos)<185)pos={x:a.x<640?918:360,y:395};
   if(this.foes.some(o=>dist(pos,o)<82))pos.y=pos.y>355?pos.y-105:pos.y+134;
   const add=this.spawn(0,pos.x,pos.y);add.spawn=.7;add.cd=1.35;
  }
  this.emit('note','橡果王召来 2 只芽耳鼠')
 }
 expose(m,time){
  m.exposed=time;m.stun=time;m.cd=.65+time;
  this.words(m,'破绽  +50%','#ffe469',true,m.size+24);
  this.emit('note',m.type===4?'冲撞落空！趁现在反击':'护卫已破！趁现在反击')
 }
 guard(m){
  this.warnings=this.warnings.filter(w=>w.m!==m);m.cd=2.9;m.action=0;
  const left=inside({x:clamp(m.x-201,202,730),y:m.y-105});
  const right=inside({x:clamp(m.x+201,550,1075),y:m.y+114});
  m.linked=[this.spawn(6,left.x,left.y),this.spawn(6,right.x,right.y)];
  for(const bee of m.linked){
   bee.protector=true;bee.max=bee.hp=198;bee.size=73;bee.r=24;bee.speed=90;
  }
  this.emit('alert','古树结界 · 先击破两只护卫')
 }
 warn(m,kind,at,r,time,options={}){
  // 接入 warn 的后续 Boss 蓄力技能默认击飞。普通小怪只有冲锋带较短的击退。
  const impact=m.boss?(kind==='charge'?IMPACT.charge:IMPACT.shock):(kind==='charge'?IMPACT.small:null);
  this.warnings.push({m,kind,x:at.x,y:at.y,r,time,left:time,damage:m.damage,impact,...options});
  if(m.boss&&!options.free)this.emit('sfx','warn');
 }
 telegraphs(dt){
  const a=this.a;
  for(const w of this.warnings){
   const m=w.m;
   if(m.hp<=0||(!m.boss&&(m.freeze>0||m.stun>0))){w.left=-1;continue}
   w.left-=dt;if(w.left>0)continue;
   m.att=.28;
   if(w.kind==='charge'){
    m.impact=w.impact;m.charge=w.distance/w.speed;m.vx=w.dir.x*w.speed;m.vy=w.dir.y*w.speed;m.hit=false;
    this.sparks(m,'#ffdea8');this.emit('sfx','charge')
   }else if(w.kind==='ball'){
    const tar={x:w.tx,y:w.ty};
    this.fire(m,tar,'evil','#ff5f55',210,w.damage,{enemy:true,life:3.3,impact:w.impact});
   }else{
    const d=dist(w,a);
    if(d<=w.r+(m.boss?0:5)&&d>=(w.inner||0))this.hurt(w.damage,w.impact,a.x-w.x,a.y-w.y);
    if(m.boss&&w.kind==='strike'){
     this.emit('sfx','quake');this.fxAt('shockwave',w,'#ffda83',.39,{r:w.r});
     for(let i=0;i<16;i++){
      const angle=Math.PI*2*i/16,dx=Math.cos(angle),dy=Math.sin(angle);
      this.fxAt('dust',{x:w.x+dx*92,y:w.y+dy*92},'#ffe4b9',.5,{r:11,vx:dx*115,vy:dy*115-15});
     }
    }
    if(w.kind==='donut'&&d<w.inner){this.emit('note','躲进了安全区');m.stun=1.24}
    this.fxAt(w.kind==='donut'?'donut':w.r>75?'blast':'ring',w,'#ff7047',.32,{r:w.r,inner:w.inner});
    if(w.r>80){this.shake=Math.max(this.shake,2);this.sparks(w,'#ffc479')}
   }
  }
  this.warnings=this.warnings.filter(w=>w.left>0);
 }
 decide(m,dt){
  const a=this.a,type=m.type,d=direction(m,a);
  for(const f of ['cd','stun','flash','att','spawn','freeze','poison','slow','exposed'])m[f]=Math.max(0,(m[f]||0)-dt);
  if(m.linked&&!m.linkBroken&&!m.linked.some(o=>o.hp>0)){m.linkBroken=true;this.expose(m,2.7)}
  m.moving=false;
  if(this.practice||m.spawn>0||m.hp<=0||m.stun||m.freeze)return;
  if(m.charge>0){
   m.charge=Math.max(0,m.charge-dt);m.moving=true;m.x+=m.vx*dt;m.y+=m.vy*dt;inside(m);
   if(!m.hit&&dist(m,a)<m.r+16)this.ram(m)
   if(!m.charge){if(m.boss&&!m.hit)this.expose(m,2.1);else m.stun=m.boss?.72:.56}
   return;
  }
  if(this.warnings.some(w=>w.m===m&&!w.free))return;
  if(type===4&&m.action===0&&m.cd>0)return;
  if(Math.abs(m.x-a.x)>6)m.face=d.x>0?1:-1;
  const range=[49,338,270,348,424,409,54][type];
  if(m.cd===0&&d.d<range){
   m.action++;const rage=m.boss&&m.hp<m.max*.48;
   if(type===1){
    this.warn(m,'ball',m,37,.68,{tx:a.x,ty:a.y});m.cd=2.5;
   }else if(type===2||type===4&&(m.action%3!==2||d.d>170)){
    const reach=Math.max(type===4?198:123,d.d+83);
    const end=inside({x:m.x+d.x*reach,y:m.y+d.y*reach}),aim=direction(m,end);
    this.warn(m,'charge',m,m.r+15,type===4?1.32:.86,{dir:aim,distance:aim.d,speed:rage?637:490});m.cd=type===4?3.21:3.8;
   }else if(type===3){
    this.warn(m,'blast',a,89,1.02);m.cd=2.98;
   }else if(type===5){
    const n=(m.action-1)%3;

    if(n===0){
     for(let i=0;i<(rage?4:3);i++){
      this.later(i*.52,()=>{if(m.hp>0&&m.stun<=0)this.warn(m,'blast',a,88,1.02,{free:i>0})});
     }
    }else if(n===1)this.warn(m,'donut',m,352,1.64,{inner:122,damage:25});
    else{
     this.warn(m,'blast',m,171,1.34);
     this.later(1.34,()=>{if(m.hp>0)for(let k=0;k<(rage?14:10);k++){
      const theta=k*Math.PI*2/(rage?14:10)+m.action;
      this.fire(m,{x:m.x+Math.cos(theta),y:m.y+Math.sin(theta)},'evil','#ff5e46',155,13,{enemy:true,life:3.1})
     }});
    }
    m.cd=rage?3.36:3.83;
   }else{
    const radius=m.boss?149:43;
    this.warn(m,'strike',m.boss?m:{x:m.x+d.x*26,y:m.y+d.y*26},radius,m.boss?1.24:.54);
    m.cd=m.boss?2.35:type===6?1.48:1.95
   }
   return;
  }
  const ideal=[36,200,52,226,68,101,43][type];
  let move=d.d>ideal?1:(d.d<ideal*.68&&(type===1||type===3)?-.6:0);
  if(move){m.moving=true;const step=m.speed*move*dt*(m.slow?.43:1);m.x+=d.x*step;m.y+=d.y*step}
  for(const o of this.foes){
   if(o===m||o.hp<=0||m.boss||dist(o,m)>o.r+m.r+9)continue;
   const sep=direction(o,m),force=Math.min(1,(m.r+o.r+9-sep.d)/18)*dt*91;
   m.x+=sep.x*force;m.y+=sep.y*force
  }
  if(d.d<m.r+8){m.x-=d.x*dt*70;m.y-=d.y*dt*70}
  inside(m);
 }
 projectiles(dt){
  const a=this.a;
  for(const b of this.shots){
   if(b.delay>0){b.delay-=dt;continue}
   b.age+=dt;
   if(b.track?.hp>0){
    const d=direction(b,b.track);b.vx=d.x*b.speed;b.vy=d.y*b.speed;
   }
   b.x+=b.vx*dt;b.y+=b.vy*dt;
   if(b.enemy){
    if(dist(b,a)<22){b.life=0;this.hurt(b.damage,b.impact,b.vx,b.vy);this.sparks(b,'#ff9278',5)}
   }else for(const m of this.foes){
    if(m.hp<=0||m.spawn>.22||b.hit.has(m.id)||dist(m,b)>m.r+8)continue;
    if(b.track&&b.track.hp>0&&b.track!==m)continue;
    b.hit.add(m.id);if(!this.hit(m,b.damage,b.c,0,b.budget))continue;
    if(b.kind==='stone'&&!m.boss){
     if(this.warnings.some(w=>w.m===m))this.words(m,'打断','#bafdea',false,m.size+30);
     m.stun=1.18;m.cd=Math.max(m.cd,1.6);
    }
    if(b.burst){
     this.ring(m,87,b.c);
     for(const o of this.foes)if(m!==o&&o.hp>0&&dist(m,o)<93)this.hit(o,b.damage*.5,b.c,0,b.budget)
    }
    if(!b.pierce){b.life=0;break}
   }
  }
  this.shots=this.shots.filter(b=>b.age<b.life&&b.x>-100&&b.x<W+100&&b.y>-100&&b.y<H+100)
 }
 updateFx(dt){
  this.shake=Math.max(0,this.shake-dt*26);
  for(const f of this.fx)f.t+=dt;
  this.fx=this.fx.filter(f=>f.t<f.life)
 }
 step(dt,axis){
  if(this.hitStop>0){this.hitStop=Math.max(0,this.hitStop-dt);return}
  this.updateFx(dt);
  if(this.result)return;
  this.t+=dt;this.p.time+=dt;
  const a=this.a;
  for(const name of Object.keys(a.cooldown))a.cooldown[name]=Math.max(0,a.cooldown[name]-dt);
  for(const name of ['att','auto','flash','ifr','lucky','contactCD','guard','parry','guardFlash','riposte','counterSwing'])a[name]=Math.max(0,a[name]-dt);
  const jobs=this.tasks.filter(t=>t.at<=this.t);this.tasks=this.tasks.filter(t=>t.at>this.t);
  for(const t of jobs)this.scoped(t.budget,t.run);
  let {x,y}=axis;
  if(a.knock)this.tumble(dt);
  else if(a.burst>0){
   const s=Math.min(dt,a.burst)*837;
   if(Math.floor(a.burst*28)!==Math.floor((a.burst-dt)*28))this.fxAt('ghost',a,'#d2fff7',.18,{face:a.face,kind:this.p.job});
   a.x+=a.dx*s;a.y+=a.dy*s;a.burst=Math.max(0,a.burst-dt);a.moving=true;
  }else{
   const l=len(x,y);a.moving=l>.05;
   if(a.moving){
    a.dx=x/l;a.dy=y/l;if(Math.abs(a.dx)>.15&&a.att===0)a.face=a.dx>0?1:-1;
    const step=dt*this.d.move*Math.min(1,l)*(a.guard>0?.48:1);a.x+=a.dx*step;a.y+=a.dy*step;a.walk+=step;
   }
  }
  inside(a);
  this.target=this.lock(this.job.range,.58);
  if(!a.knock&&!a.burst&&!a.guard&&!a.auto&&this.target)
   this.limited(physicalCap('auto',this.p.job),()=>this.auto(this.target));
  for(const m of this.foes)this.decide(m,dt);
  this.projectiles(dt);this.telegraphs(dt);this.contact();
  this.foes=this.foes.filter(m=>m.hp>0);
  if(this.practice){if(this.t>=30)this.result='practice';return}
  if(this.p.hp<=0){this.result='defeat';return}
  if(!this.foes.length){
   this.shots=[];this.warnings=[];this.tasks=[];
   if(this.wave+1===this.room.mobs.length){this.result='victory';return}
   if(this.wait===null){
    this.wait=this.index===0?1.25:.88;
    this.heal(Math.ceil(this.d.hp*.13));
    if(this.index===0&&this.wave===0)this.emit('alert','蓝羽雀加入了战斗');
   }
   if((this.wait-=dt)<=0)this.nextWave()
  }
 }
}
