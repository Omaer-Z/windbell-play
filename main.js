'use strict';
// UI 只负责操作和展示，战斗规则集中在 battle.js。
const PATHS={
 sound:'M3 9h4l5-4v14l-5-4H3z M16 8q4 4 0 8 M19 5q7 7 0 14',
 mute:'M3 9h4l5-4v14l-5-4H3z M16 9l6 6m0-6-6 6',
 full:'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',
 book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14M5.5 9l3 .4m6.5 0 3-.4M5.5 13l3 .4',
 play:'M6 4l14 8-14 8z',pause:'M6 5h3v14H6z M15 5h3v14h-3z',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3q-1 .5-1 2m0 3h.01',
 x:'M6 6l12 12M18 6 6 18',plus:'M5 12h14M12 5v14',minus:'M5 12h14',
 gear:'M4 7h8m5 0h3M4 17h3m5 0h8M17 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M12 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
 compass:'M21.5 12A9.5 9.5 0 1 1 2.5 12a9.5 9.5 0 1 1 19 0M16.4 7.6 14 14l-6.4 2.4L10 10z',
 fight:'M4 2l3 1 13 13-3 3L4 6zM13.5 19.5l6-6M18 18l3 3M3 21l5-5M4 14l6 6M14.5 7.5 19 3l2-.5-.4 3.3-4 4.2M9.6 13 6 16.5',
 sword:'M4 20l4.4-4.4m-3.6-3.5 7.1 7.1M7.4 13.7l9-10 4.2-.4-.4 4.3-10 9',
 wind:'M3 8h9a3 3 0 1 0-3-3M3 12h15a3 3 0 1 0-3-3M5 16h8a3 3 0 1 1-3 3',
 heart:'M12 20C-6 9 6 0 12 7 18 0 30 9 12 20z',
 spark:'M12 2Q11 11 2 12q9 1 10 10 1-9 10-10-9-1-10-10M19 2v5m-2.5-2.5h5',
 aim:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 2v6m0 8v6M2 12h6m8 0h6',
 clover:'M12 12C6 12 4 6 7 4 10 2 12 4 12 6 13 2 18 2 19 5c1 4-3 7-7 7C6 6-1 13 4 16q2 1 4 0c-2 7 5 7 5 1 7 4 12-4 5-6M12 12q2 7 6 9',
 arrow:'M4 12h15m-6-6 6 6-6 6',
 home:'M2 11l10-8 10 8m-17-1v10h5v-6h4v6h5V10',
 check:'M4 12l5.5 5.5L20 6.5',retry:'M4 4v6h6M4 10a8 8 0 1 1 1 7',
 medal:'M15 14l3 7-6-2-6 2 3-7m9-5A6 6 0 1 1 6 9a6 6 0 1 1 12 0',
 map:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16',
 bag:'M6 7V6a6 3 0 1 1 12 0v1M4 10q0-4 8-4t8 4v9q0 2-8 2t-8-2zM5 12h14m-8 0v3h2v-3',
 leaf:'M4 20l13-13M6 17Q1 4 21 3q-1 19-15 14M12 12h5'
};
const icon=(name,size=22)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${['play','pause'].includes(name)?'currentColor':'none'}" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${PATHS[name]}"/></svg>`;
const btn=(doit,label,icn,cls='secondary',attr='')=>`<button type="button" class="${cls}" data-do="${doit}" ${attr}>${icn?icon(icn,19):''}${label}</button>`;
const circleBtn=(act,name,ic)=>btn(act,'',ic,'round',`title="${name}" aria-label="${name}"`);
const artTag=(sheet,i,cls='')=>{
 const rect=ATLAS[sheet][i],im=art[sheet],x=rect[0],y=rect[1],w=rect[2],h=rect[3];
 const style=`width:${100*im.naturalWidth/w}%;height:${100*im.naturalHeight/h}%;left:${-100*x/w}%;top:${-100*y/h}%`;
 return `<i class="tile ${cls}" style="--ar:${w/h}"><img src="${urlFor(sheet)}" draggable="false" alt="" style="${style}"></i>`;
};
const emblem=id=>id>=16?artTag('basics',id-16,'skill-art'):artTag('runes',id,'skill-art');
const hero=(id,cls='')=>artTag('party',id,'hero '+cls);
const jewels=`<span class="jewel" aria-hidden="true"></span>`;
const band=txt=>`<div class="band">${jewels}<span>${txt}</span>${jewels}</div>`;
const defaultPrefs={sound:true,sat:75,guide:false,lowFX:matchMedia('(prefers-reduced-motion: reduce)').matches};
const storage={
 read(k){try{return JSON.parse(localStorage.getItem('windbellDemo.'+k))}catch{return null}},
 write(k,v){try{if(v===null)localStorage.removeItem('windbellDemo.'+k);else localStorage.setItem('windbellDemo.'+k,JSON.stringify(v));return true}catch{return false}}
};
const prefs={...defaultPrefs,...storage.read('prefs')};
const sfx=new SoundFX(),world=new WorldView();
world.saturation=prefs.sat;world.reduced=prefs.lowFX;sfx.on=prefs.sound;
let run=null,battle=null,mode='load',panel='',noticeTimer=0,fightEnd=0,lastFrame=0;
let saved=storage.read('run'),record=storage.read('record')||{jobs:[],clears:0,best:0};
if(!saved||![2,3].includes(saved.version)||!saved.p||!ROOMS[saved.idx])saved=null;
if(saved){saved.p={...initialPlayer(),...saved.p};saved.version=3}
let checkData=null,storedOk=true,gen=0;
const controls={keys:new Set(),stick:null,goal:null};
const touchDevice=()=>matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
function resetInput(){
 controls.keys.clear();controls.goal=null;controls.stick=null;if(battle)battle.dest=null;$('stick').hidden=true
}
function axis(){
 const k=controls.keys;const has=(...a)=>a.some(x=>k.has(x));
 let x=+has('KeyD','ArrowRight')-has('KeyA','ArrowLeft'),y=+has('KeyS','ArrowDown')-has('KeyW','ArrowUp');
 if(x||y)return {x,y};
 if(controls.stick)return controls.stick;
 if(controls.goal&&battle){const d=direction(battle.a,controls.goal);if(d.d>5)return d;controls.goal=null;battle.dest=null}
 return {x:0,y:0}
}
function storePrefs(){storage.write('prefs',prefs)}
function checkpoint(){
 if(!run||run.trial||run.phase==='practice')return;
 saved=copy(run);storedOk=storage.write('run',saved)
}
function showNote(text,seconds=1.7,big=false){
 const el=$('notice');el.textContent=text;el.className=big?'bignote':'';el.hidden=false;noticeTimer=performance.now()+seconds*1000
}
function noNote(){$('notice').hidden=true;noticeTimer=0}
function setLayer(which=''){
 panel=which;const el=$('overlay');el.hidden=!which;el.className=which?'modal '+which:'';
 resetInput();noNote();el.innerHTML='';
 if(which){el.setAttribute('role','dialog');el.setAttribute('aria-modal','true')}else{el.removeAttribute('role');el.removeAttribute('aria-modal')}
 for(const id of ['quick','title','hud'])$(id).inert=!!which
}
function topButtons(){
 const home=mode==='home';$('quick').hidden=false;
 $('quick').innerHTML=circleBtn('sound',prefs.sound?'关闭音效':'打开音效',prefs.sound?'sound':'mute')+
 (home?circleBtn('settings','设置','gear'):'')+
 (document.fullscreenEnabled?circleBtn('full','切换全屏','full'):'')+
 (!home?circleBtn('pause','暂停与行囊（Esc）','pause'):'')
}
function home(){
 mode='home';++gen;battle=null;run=null;checkData=null;setLayer();world.setScene('title');
 $('root').className='home';$('hud').hidden=true;$('title').hidden=false;
 const main=saved?'继续冒险':'开始冒险';
 $('title').innerHTML=`<div class="splash">
  <h1><img src="${urlFor('logo')}" alt="风铃原野" draggable="false"></h1>
  <div class="subtitle">${band('初 心 试 炼')}</div>
  <div class="title-actions">
   ${saved?`<div class="bookmark">${JOBS[saved.p.job].name}<span>·</span>${ROOMS[saved.idx].name}${saved.phase==='oath'?' · 一转':saved.phase==='reward'?' · 加点':''}</div>`:''}
   ${btn(saved?'resumeRun':'begin',main,saved?'play':'fight','primary start')}
   <div class="small-row">${btn('statsInfo','属性说明','book','linkbtn')}<i></i>${saved?btn('fresh','重新出发','retry','linkbtn')+'<i></i>':''}${btn('how','操作说明','help','linkbtn')}</div>
  </div>
 </div>
 <button type="button" data-do="trial" class="trial-badge"><span class="trial-medal">${hero(SWORD)}</span><span>剑士试战<small>直接体验一转</small></span></button>`;
 topButtons()
}
function panelTitle(sub,title,close=true){
 return `<header class="paneltitle">${band(sub)}<h2>${title}</h2>${close?circleBtn('close','关闭','x'):''}</header>`
}
function how(){
 setLayer('how');$('overlay').innerHTML=`<section class="paper compact guidebook">
 ${panelTitle('冒险手册','操作说明')}
 <div class="instructions">
  <div><kbd>W A S D</kbd><p><b>移动</b>方向键、点击地面或触屏拖动也能走位。靠近魔物自动普攻。</p></div>
  <div><kbd>Q</kbd><p><b>主技</b>初心者重击最多打 2 只。转职后横扫打 3 只。攻击范围内优先锁定首领。</p></div>
  <div><kbd>E</kbd><p><b>副技</b>初心者投石。剑士举盾，前 0.5 秒内完美格挡，可接 Q 反击斩。</p></div>
  <div><kbd>空格</kbd><p><b>闪避</b>沿移动方向冲刺，短暂免伤。冷却 12 秒，站定时背离最近的魔物。</p></div>
  <div><kbd>F</kbd><p><b>药水</b>回复 46% 生命。触屏可直接按战斗图标。</p></div>
  <div><kbd>Esc</kbd><p><b>暂停</b>查看行囊、调整场景或返回标题。</p></div>
 </div><div class="foot-tip">击败橡果王可转剑士。贴住魔物会受伤，每关可加 3 点属性并三选一。</div>
 ${btn('close','知道了','check','primary')}
 </section>`
}
function swordTrial(){
 const p=initialPlayer();
 p.stats=[3,2,3,2,1,1];p.hp=derive(p).hp;
 run={version:3,p,idx:1,phase:'oath',trial:true};
 mode='run';battle=null;$('root').className='running';$('title').hidden=true;
 oath()
}
function oath(){
 run.phase='oath';checkpoint();setLayer('oath');$('quick').hidden=true;$('hud').hidden=true;
 const p=run.p,trial=!!run.trial,now=derive(p),next=derive({...p,job:SWORD});
 sfx.play('done');
 $('overlay').innerHTML=`<img class="oath-art" src="${urlFor('oath')}" alt="身穿银甲和红色披风的剑士，手持阔剑和纹章盾">
 <div class="oath-light"></div><div class="oath-petals" aria-hidden="true">${Array.from({length:12},(_,i)=>`<i style="--x:${3+i*4}%;--speed:${5+i%4}s;--delay:${-i*.76}s"></i>`).join('')}</div>
 <section class="paper oath-copy">
  <header>${band(trial?'独立试战 · 一转职业':'橡果王已击败 · 一转职业')}
   <h2>剑士</h2>
   <div class="oath-motto">剑盾近战<span></span>格挡反击</div>
  </header>
  <div class="oath-stats">
    <div>${icon('heart',18)}生命上限<b>${next.hp}</b><em>+${next.hp-now.hp}</em></div>
    <div>${icon('sword',18)}普攻伤害<b>${next.attack}</b><em>+${next.attack-now.attack}</em></div>
  </div>
  <div class="oath-skill">${emblem(1)}<div><strong>横扫斩</strong><kbd>Q</kbd><span class="cd-copy">冷却 ${+next.q.toFixed(1)} 秒</span><p>优先锁定首领，横扫前方最多 3 个目标。</p></div></div>
  <div class="oath-skill">${emblem(11)}<div><strong>举盾</strong><kbd>E</kbd><span class="cd-copy">冷却 ${+next.e.toFixed(1)} 秒</span><p>举盾 1.35 秒，减伤 75% 并免疫击退。前 0.5 秒挡下攻击，触发完美格挡。</p></div></div>
  <div class="oath-counter">${icon('spark',18)}<span>完美格挡时免伤并刷新 Q，4 秒内可用双倍伤害的反击斩，最多命中 4 个目标。</span></div>
  <p class="oath-carry">${trial?'预置 6 点属性，试战不影响你的冒险进度。':'保留加点与奖励，回满生命，补充 1 瓶药水。'}</p>
  <div class="oath-actions">${btn('home','返回标题',null,'linkbtn')}${btn('accept',trial?'进入试战':'转职为剑士','fight','primary')}</div>
 </section>`
}
function acceptSword(){
 if(panel!=='oath'||run.phase!=='oath'||!evolve(run.p,SWORD))return;
 run.recover=0;sfx.play('done');
 if(run.trial||run.paid){run.idx=2;delete run.paid;enterBattle();return}
 beginRewards()
}
function startRun(restore=false){
 run=restore&&saved?copy(saved):{version:3,p:initialPlayer(),idx:0,phase:'fight'};
 mode='run';$('root').className='running';$('title').hidden=true;$('hud').hidden=false;topButtons();
 if(run.phase==='oath')oath();
 else if(run.phase==='fight')enterBattle();
 else{
  battle=new Battle(copy(run.p),run.idx);battle.foes=[];world.setScene(battle.room.art,battle.room.sat);$('hud').hidden=true;$('quick').hidden=true;
  rewardPanel()
 }
}
function enterBattle(practice=false){
 ++gen;setLayer();fightEnd=0;mode=practice?'practice':'run';
 if(!practice){run.phase='fight';checkpoint();checkData=copy(run)}
 const p=copy(run.p);
 if(practice){p.hp=derive(p).hp;p.pots=Math.max(p.pots,2)}
 battle=new Battle(p,run.idx,onBattle,false);battle.replay=practice;
 world.setScene(battle.room.art,battle.room.sat);$('title').hidden=true;$('hud').hidden=false;
 topButtons();buildHUD();sfx.play('choose')
}
function onBattle(event,val){
 if(event==='sfx')sfx.play(val);
 if(event==='impact'){controls.goal=null;if(battle)battle.dest=null}
 if(event==='note')showNote(val);
 if(event==='wave')showNote('第 '+val+' 波',1.1);
 if(event==='alert')showNote(val,1.35,true);
 if(event==='boss'){noNote();sfx.play('charge')}
}
function finishFight(){
 const b=battle;if(b.replay){summary(b.result==='victory',b);return}const p=run.p=b.p;
 $('hud').hidden=true;$('quick').hidden=true;resetInput();
 // 只记录实际战斗时间。和转职、奖励一起存档，避免刷新后取到重建的空战斗。
 (run.times??=[])[run.idx]=b.t;
 if(b.result==='defeat'){summary(false);return}
 const recover=Math.min(derive(p).hp-p.hp,15);p.hp+=recover;run.recover=recover;
 if(run.idx===1&&p.job===0)oath();else beginRewards()
}
function beginRewards(){
 run.phase='reward';run.pts=[0,0,0,0,0,0];run.pick=-1;run.cards=choices(run.p);checkpoint();rewardPanel()
}
function afterReward(){
 if(run.pts.reduce((a,b)=>a+b,0)!==3||run.pick<0)return;
 claim(run.p,run.cards[run.pick],run.pts);
 delete run.pts;delete run.pick;delete run.cards;
 if(run.idx===1&&run.p.job===0){run.paid=true;oath();return}
 if(run.idx===ROOMS.length-1){
  run.phase='done';
  if(run.trial){summary(true);return}
  saved=null;storage.write('run',null);
  record.clears++;if(!record.jobs.includes(run.p.job))record.jobs.push(run.p.job);
  record.best=Math.min(record.best||Infinity,run.p.time);storage.write('record',record);
  summary(true)
 }else{run.idx++;if(ROOMS[run.idx].boss)supplyBoss(run.p);enterBattle()}
}

function buildHUD(){
 const b=battle,p=b.p,r=b.room,sw=p.job===SWORD;
 const skills=sw?['横扫斩','举盾','闪避','药水']:['重击','投石','闪避','药水'];
 const caps=touchDevice()?skills:['Q','E','空格','F'];
 const icons=sw?[1,11,9,8]:[16,17,9,8];
 $('hud').className=sw?'swordsman':'';
 $('hud').innerHTML=`<div class="char-hud"><div class="avatar">${hero(p.job)}</div><div class="char-meta"><div class="nameplate"><b>${b.job.name}</b><span>Lv. ${b.replay?ROOMS.length+1:run.idx+1}</span></div>
 <div class="hp"><i id="hpFill"></i><strong id="hpText"></strong></div><div class="shield-text" id="wardText" hidden></div></div></div>
 <div id="area"><span>${b.replay?'再战':r.id}</span>${r.name}<div id="wave"></div></div>
 <div id="bossbar" hidden><div><b>${b.boss?.name||''}</b><span id="bossCaption"></span><small id="bossVal"></small></div><div class="boss-life"><i id="bossFill"></i></div></div>
 <div class="steps">${touchDevice()?'拖动地面走位':'<kbd>WASD</kbd> 或点击地面移动'}<span>${sw?'普攻顺劈 · 最多 2 个目标':'靠近自动普攻 · 避免贴身'}</span></div>
 <div class="controls">${['q','e','dash','f'].map((k,i)=>`<button type="button" class="ability" data-cast="${k}" id="key${k}" aria-label="${skills[i]}"><div class="orb">${emblem(icons[i])}<span class="cdshade"></span><strong class="cdnum"></strong>${k==='f'?'<b id="pots"></b>':''}<kbd>${caps[i]}</kbd></div><span class="abilityname">${skills[i]}</span></button>`).join('')}</div>
 <div id="hint" hidden></div>`;
 updateHUD()
}
function label(el,t){if(el.textContent!==t)el.textContent=t}
function updateHUD(){
 const b=battle,a=b.a,p=b.p;
 label($('hpText'),p.hp+' / '+b.d.hp);$('hpFill').style.width=100*p.hp/b.d.hp+'%';
 $('hpFill').classList.toggle('low',p.hp/b.d.hp<.28);label($('pots'),''+p.pots);
 const boss=b.boss;$('bossbar').hidden=!boss;
 const sw=p.job===SWORD,reply=a.riposte>0;
 $('wardText').hidden=!a.shield;if(a.shield)label($('wardText'),'护盾 '+a.shield);
 if(sw){
  $('keyq').classList.toggle('riposte',reply);$('keye').classList.toggle('blocking',a.guard>0);
  const q=reply?'反击斩':'横扫斩';
  label($('keyq').querySelector('.abilityname'),q);
  if(touchDevice())label($('keyq').querySelector('kbd'),q);
  if($('keyq').getAttribute('aria-label')!==q)$('keyq').setAttribute('aria-label',q);
 }
 if(boss){
  const w=b.warnings.find(x=>x.m===boss);
  const state=boss.charge>0?'冲撞中':boss.exposed>0?'破绽 · 受伤 +50%':
    w?.kind==='charge'?'冲撞 · 侧移':
    w?.kind==='donut'?'震波 · 靠近内圈':
    w?.kind==='blast'?(w.r>120?'震地 · 远离':'落石 · 移动'):
    w?'震地 · 跑出红圈':boss.linked?.some(m=>m.hp>0)?'结界 · 减伤 75%':'';
  label($('bossCaption'),state);$('bossCaption').className=boss.exposed?'weak':'';
  const hp=100*clamp(boss.hp/boss.max,0,1);label($('bossVal'),Math.ceil(hp)+'%');$('bossFill').style.width=hp+'%';
 }
 label($('wave'),(boss?'首领挑战':(b.wait?'波间休整':'第 '+(b.wave+1)+' / '+b.room.mobs.length+' 波 · 剩 '+b.foes.length+' 只'))+'　'+timeText(b.t));
 const hint=$('hint');let msg='';
 const incoming=b.warnings.some(w=>w.left<=swordStats(p).parry&&w.left>0&&(w.kind==='charge'||dist(a,w)<w.r+(w.m.boss?0:5)&&dist(a,w)>=(w.inner||0)));
 if(panel==='teach')msg='';
 else if(reply)msg=`反击斩已就绪 · ${touchDevice()?'点击反击斩':'按 Q 反击'}　${a.riposte.toFixed(1)} 秒`;
 else if(sw&&incoming&&!a.cooldown.e)msg=touchDevice()?'现在举盾！':'现在按 E 举盾！';
 else if(sw&&boss?.linked?.some(m=>m.hp>0))msg='优先击破连线的两只护卫';
 else if(sw&&!boss&&b.t<6)msg=touchDevice()?'临近命中时举盾，再按横扫反击':'临近命中按 E 举盾 · 完美格挡后按 Q';
 else if(sw&&boss&&b.t<3.5)msg='移动躲避落石，环形震波时靠近内圈';
 else if(!sw&&!boss&&b.t<5)msg=touchDevice()?'拖动走位 · 避免贴身受伤':'Q 重击最多 2 只 · E 投石';
 else if(!sw&&!boss&&b.wave>=1&&b.foes.some(m=>m.type===1))msg='用投石打断蓝羽雀的远程攻击';
 else if(!sw&&boss&&b.t<1.2)msg='避开冲撞，抓住反击时机';
 else if(boss&&a.cooldown.dash>.6&&b.warnings.some(w=>w.kind==='charge'))msg='闪避冷却中，侧移离开红色区域';
 hint.className=reply?'riposte-tip':incoming&&sw&&!a.cooldown.e?'guard-tip':'';
 hint.hidden=!msg;label(hint,msg);
 for(const key of ['q','e','dash','f']){
   const el=$('key'+key),left=a.cooldown[key],duration=key==='dash'?b.d.dodge:key==='f'?4:b.d[key];
   el.classList.toggle('cool',left>0);el.classList.toggle('empty',key==='f'&&!p.pots);
   if(left>0)el.style.setProperty('--pct',num(100*left/duration)+'%');
   label(el.querySelector('.cdnum'),left>0?(left<1?left.toFixed(1):Math.ceil(left)+''):'')
 }
}
function firstWarning(w){
 const a=battle.a;
 // 仅一次的教学例外，玩家即使在开场用过闪避，也能跟随提示练习。
 a.cooldown.dash=0;a.burst=0;const perpendicular={x:-w.dir.y,y:w.dir.x};
 const ends=[-1,1].map(s=>inside({x:a.x+s*perpendicular.x*115,y:a.y+s*perpendicular.y*115}));
 const score=e=>dist(a,e)-Math.max(0,e.y-514)*3-Math.max(0,209-e.y)-Math.abs(e.y-426)*.12+(e.y>a.y?6:0);
 ends.sort((l,r)=>score(r)-score(l));
 const v=direction(a,ends[0]),horiz=Math.abs(v.x)>Math.abs(v.y);
 const key=horiz?v.x>0?'D':'A':v.y>0?'S':'W';
 const side=horiz?v.x>0?'右':'左':v.y>0?'下':'上';
 battle.escape=ends[0];
 setLayer('teach');
 $('overlay').innerHTML=`<div class="warning-card ${a.y<331?'lower':''}">
 <div><strong>${icon('aim',23)} 先看地面的红色预警</strong>
 <p>橡果王正蓄力冲撞。${touchDevice()?'向'+side+'拖动并点「闪避」':'按住 <kbd>'+key+'</kbd> 向'+side+'移动，按 <kbd>空格</kbd> 闪避'}，躲出红色区域。</p></div>
 ${btn('taught','开始躲避','play','primary')}</div>`;
 sfx.play('warn')
}
function teachEnd(){
 if(panel!=='teach')return;prefs.guide=true;storePrefs();battle.escape=null;setLayer();lastFrame=performance.now()
}
function rewardPanel(){
 const p=run.p,end=run.idx===ROOMS.length-1,provisions=ROOMS[run.idx+1]?.boss;
 const elapsed=run.times?.[run.idx];
 const d=displays(derive(p,p.stats.map((v,i)=>v+run.pts[i])));
 const left=3-run.pts.reduce((a,b)=>a+b,0);
 const remember=$('overlay').querySelector('.paper')?.scrollTop||0;
 if(panel!=='reward')setLayer('reward');
 $('overlay').innerHTML=`<section class="paper reward-box">
  ${panelTitle(ROOMS[run.idx].name+' · '+(end?'古树守卫已击败':run.idx===1?'橡果王已击败':'魔物已清除')+(Number.isFinite(elapsed)?' · <time>'+timeText(elapsed)+'</time>':''),end?'试炼收获':run.idx===1&&p.job?'一转成功 · 剑士':'冒险收获',false)}
  <div class="reward-grid">
   <div class="stats"><div class="subhead"><b>分配属性 <span class="remain">剩余 ${left} 点</span></b><div>${btn('recommend','推荐',null,'tiny')}${btn('resetPts','重置',null,'tiny')}</div></div>
   <div class="stat-list">${STAT.map(([name,eng,desc,ic],i)=>`<div class="statrow ${run.pts[i]?'up':''}">
    <div class="statname">${icon(ic,19)}<b>${name}</b><small>${eng}</small></div>
    <div class="statout">${desc} <strong>${d[i]}</strong></div>
    <div class="tweak">${btn('sub','', 'minus','stepper',`data-v="${i}" aria-label="减少${name}" ${!run.pts[i]?'disabled':''}`)}<b>${p.stats[i]+run.pts[i]}</b>${btn('add','', 'plus','stepper plus',`data-v="${i}" aria-label="增加${name}" ${!left?'disabled':''}`)}</div>
   </div>`).join('')}</div></div>
   <div class="rewards"><div class="subhead"><b>选择奖励 <span class="remain">三选一</span></b>${btn('roll','换一组 ×'+p.rolls,'retry','tiny',!p.rolls?'disabled':'')}</div>
   <div class="reward-list">${run.cards.map((card,i)=>`<button data-do="pick" data-v="${i}" aria-pressed="${run.pick===i}" class="reward-card ${run.pick===i?'selected':''}">
    ${emblem(card.icon)}<div><b>${card.title}</b><small>${(p.job===SWORD?['剑术','盾技','补给']:['技巧','训练','补给'])[i]}</small><p>${card.text}</p></div><i class="tick">${run.pick===i?icon('check',16):''}</i>
   </button>`).join('')}</div></div>
  </div>
  <footer class="panel-actions"><p>${left?'还可分配 '+left+' 点属性':run.pick===-1?'再选一项奖励':'已分配 3 点 · '+run.cards[run.pick].title}${provisions?'　首领战前补药 ×2':(run.recover?'　生命 +'+run.recover:'')}</p>
  ${btn('continue',end?'完成试炼':run.idx===0?'挑战橡果王':run.idx===1?(p.job?'进入橡林哨道':'前往一转'):'挑战古树守卫',end?'medal':'fight','primary',left||run.pick<0?'disabled':'')}</footer>
 </section>`;
 $('overlay').querySelector('.paper').scrollTop=remember
}
function statsInfo(){
 setLayer('info');$('overlay').innerHTML=`<section class="paper compact guidebook">${panelTitle('初心者手册','属性说明')}
 <div class="instructions">${STAT.map(([n,en],i)=>`<div><kbd>${en}</kbd><p><b>${n}</b>${['每点普攻伤害 +3。','每点攻速加成 +10.5%，移速加成 +2.1%。','每点生命上限 +18，同时回复增加的血量。','每点技能威力 +13%，提升伤害技能威力。','缩短技能冷却，闪避从 12 秒起，最短 10 秒。','每点暴击率 +5%，暴击造成 1.75 倍伤害。'][i]}</p></div>`).join('')}</div>
 ${btn('close','知道了','check','primary')}</section>`
}
function summary(win,rematch=null){
 const p=rematch?{...rematch.p,time:rematch.t,dodges:rematch.p.dodges-run.p.dodges,kills:rematch.p.kills-run.p.kills}:run.p;
 const current=ROOMS[run.idx],job=JOBS[p.job];
 const splits=rematch?'':ROOMS.map((room,i)=>{
  const t=run.times?.[i];
  if(!Number.isFinite(t))return '';
  return `<div>${room.name}<time>${timeText(t)}</time></div>`
 }).join('');
 const endText=win?'保留最终加点和奖励，可再战古树守卫。':
   ['保持距离，重击优先打聚在一起的魔物。','避开冲撞，橡果王有破绽时靠近重击。','在即将被击中时举盾，然后接反击斩。','躲进震波内圈，结界出现时先击破护卫。'][run.idx];
 mode='summary';setLayer('summary');sfx.play(win?'done':'hurt');
 $('quick').hidden=true;$('hud').hidden=true;
 $('overlay').innerHTML=`<section class="paper compact result">${panelTitle(win?(run.trial?'剑士试战':'剑士 · 第二章完成'):job.name+' · '+current.name,rematch?(win?'再战获胜':'再战失利'):win?'试炼完成':'暂时撤退',false)}
 <div class="result-hero">${win?artTag('bestiary',7,'hero chest'):hero(p.job)}</div>
 <div class="result-stats"><div><b>${p.kills}</b>击败魔物</div><div><b>${timeText(p.time)}</b>${rematch?'再战用时':'战斗总用时'}</div><div><b>${p.dodges}</b>闪避次数</div></div>
 ${splits?`<div class="room-times" aria-label="各关战斗用时">${splits}</div>`:''}
 <div class="final-stats">${STAT.map((s,i)=>`<span>${s[0]} <b>${p.stats[i]}</b></span>`).join('')}</div>
 <p>${endText}</p>
 <div class="combat-record"><span>${rematch?'本次':'累计'}接触受伤 ${p.contactDamage-(rematch?run.p.contactDamage:0)} 点</span>
 ${p.job?`<span>完美格挡 ${p.parries-(rematch?run.p.parries:0)} 次</span><span>反击 ${p.replies-(rematch?run.p.replies:0)} 次</span>`:''}</div>
 <div class="result-actions">${btn('home','返回标题',null)}${win||rematch?btn('again','再战首领',null):''}${btn(win||rematch?(run.trial?'trial':'begin'):'retry',win||rematch?(run.trial?'重新试战':'重新冒险'):'重试本关','retry','primary')}</div>
 </section>`
}
function settings(pause=false){
 setLayer(pause?'pause':'settings');const p=battle?.p,a=battle?.a;
 $('overlay').innerHTML=`<section class="paper compact settings-box">${panelTitle(pause?battle.room.name:'风铃原野 · v'+VERSION,pause?'冒险暂停':'游戏设置')}
 ${pause?`<div class="mini-character">${hero(p.job)}<div><strong>${JOBS[p.job].name}　${p.hp} / ${battle.d.hp}</strong>
 <p>普攻 ${battle.d.attack}　${JOBS[p.job].q} ${battle.d.qDmg}${p.job?'':'　投石 '+battle.d.eDmg}</p>
 <p>冷却　Q ${+battle.d.q.toFixed(1)} 秒　E ${+battle.d.e.toFixed(1)} 秒　闪避 ${+battle.d.dodge.toFixed(1)} 秒</p>
 <p>接触受伤 ${p.contactDamage} 点</p>
 ${p.job?`<p>举盾前 ${+swordStats(p).parry.toFixed(1)} 秒完美格挡，4 秒内按 Q 反击。</p>`:''}
 <p>${p.loot.length?p.loot.map(k=>k.title).join('、'):'靠近魔物自动普攻，按空格闪避'}</p></div></div>`:''}
 <div class="preview-strip" style="background-image:url('${urlFor(battle?.room.art||'meadow')}');filter:saturate(${prefs.sat*(battle?.room.sat||1)}%)"></div><div class="settings-row"><b>场景饱和度</b><input aria-label="场景饱和度" type="range" id="saturation" min="40" max="115" value="${prefs.sat}"><span id="satNum">${prefs.sat}%</span></div>
 <div class="settings-row"><b>游戏音效</b>${btn('toggleSound',prefs.sound?'开启':'关闭',null,'toggle '+(prefs.sound?'checked':''))}</div>
 <div class="settings-row"><b>减少震动和飘絮</b>${btn('toggleFX',prefs.lowFX?'开启':'关闭',null,'toggle '+(prefs.lowFX?'checked':''))}</div>
 <div class="settings-row"><b>下次首领预警教学</b>${btn('toggleGuide',prefs.guide?'跳过':'显示',null,'toggle '+(!prefs.guide?'checked':''))}</div>
 <div class="result-actions">${pause?btn('home','返回标题','home'):btn('defaults','恢复默认',null)}
 ${btn('close',pause?'继续战斗':'完成',pause?'play':'check','primary')}</div>
 ${pause?`<p class="smallprint">${battle.replay?'再战不影响通关记录':run.trial?'独立试战不会改写正式冒险存档。':storedOk?'返回标题时保留本关开场进度。':'当前浏览器无法长期保存进度。'}</p>`:''}
 </section>`;
 $('saturation').oninput=e=>{const v=+e.target.value;prefs.sat=v;$('satNum').textContent=v+'%';world.saturation=v;world.color();document.querySelector('.preview-strip').style.filter='saturate('+v*(battle?.room.sat||1)+'%)';storePrefs()}
}

function cast(key){
 if(panel||!battle||battle.result||!['run','practice'].includes(mode))return;
 if(key==='dash'&&battle.a.cooldown.dash>0){showNote('闪避还需 '+battle.a.cooldown.dash.toFixed(1)+' 秒',.82);return}
 if(battle.action(key,axis())&&key==='dash'){controls.goal=null;battle.dest=null}
}
function doAction(act,v){
 const sound=()=>{prefs.sound=!prefs.sound;sfx.set(prefs.sound);storePrefs();topButtons()};
 if(act!=='sound'&&act!=='toggleSound')sfx.play(['pick','add','continue'].includes(act)?'choose':'tap');
 switch(act){
 case 'begin':startRun(false);break;
 case 'trial':swordTrial();break;
 case 'accept':acceptSword();break;
 case 'resumeRun':startRun(true);break;
 case 'fresh':setLayer('confirm');$('overlay').innerHTML=`<section class="paper compact result">${panelTitle('重新出发','开始新冒险？')}<p>开始新冒险会替换当前的关卡进度。</p><div class="result-actions">${btn('close','取消')}${btn('begin','重新开始',null,'primary')}</div></section>`;break;
 case 'home':home();break;
 case 'retry':run=copy(checkData);enterBattle();break;
 case 'again':enterBattle(true);break;
 case 'how':how();break;
 case 'statsInfo':statsInfo();break;
 case 'sound':sound();break;
 case 'settings':settings(false);break;
 case 'pause':if(battle&&!battle.result)settings(true);break;
 case 'defaults':Object.assign(prefs,defaultPrefs);sfx.set(prefs.sound);world.reduced=prefs.lowFX;world.saturation=prefs.sat;world.color();storePrefs();topButtons();settings();break;
 case 'toggleSound':sound();settings(panel==='pause');break;
 case 'toggleFX':prefs.lowFX=!prefs.lowFX;world.reduced=prefs.lowFX;storePrefs();settings(panel==='pause');break;
 case 'toggleGuide':prefs.guide=!prefs.guide;storePrefs();settings(panel==='pause');break;
 case 'close':setLayer();lastFrame=performance.now();break;
 case 'taught':teachEnd();break;
 case 'full':(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>showNote('当前窗口不支持全屏'));break;
 case 'continue':afterReward();break;
 case 'pick':case 'add':case 'sub':case 'recommend':case 'resetPts':case 'roll':{
  if(panel!=='reward')return;
  if(act==='add'&&run.pts.reduce((a,b)=>a+b,0)<3)run.pts[v]++;
  if(act==='sub'&&run.pts[v]>0)run.pts[v]--;
  if(act==='pick')run.pick=v;
  if(act==='recommend'){run.pts.fill(0);for(const i of JOBS[run.p.job].reco)run.pts[i]++}
  if(act==='resetPts')run.pts.fill(0);
  if(act==='roll'&&run.p.rolls>0){run.cards=choices(run.p,run.cards);run.p.rolls--;run.pick=-1}
  checkpoint();rewardPanel();break
 }
 }
}
document.addEventListener('pointerdown',()=>sfx.open(),{capture:true});
document.addEventListener('click',e=>{
 const el=e.target.closest('button');if(!el||el.disabled)return;
 sfx.open();if(el.dataset.cast){if(e.detail===0)cast(el.dataset.cast);return}
 if(el.dataset.do)doAction(el.dataset.do,+el.dataset.v)
});
$('hud').addEventListener('pointerdown',e=>{const k=e.target.closest('[data-cast]');if(k&&!panel){e.preventDefault();cast(k.dataset.cast)}});
const mapping={KeyQ:'q',KeyE:'e',Space:'dash',ShiftLeft:'dash',ShiftRight:'dash',KeyF:'f'};
const moveKeys=['KeyA','KeyS','KeyD','KeyW','ArrowUp','ArrowRight','ArrowDown','ArrowLeft'];
document.addEventListener('keydown',e=>{
 if(e.altKey||e.metaKey||e.ctrlKey)return;sfx.open();
 if(e.code==='Escape'){
  e.preventDefault();if(e.repeat)return;
  if(panel==='oath')home();else if(['pause','settings','how','info','confirm'].includes(panel))doAction('close');
  else if(!panel&&battle&&!battle.result)doAction('pause');return
 }
 if(panel==='teach'&&(e.code==='Enter'||mapping[e.code]==='dash'||moveKeys.includes(e.code))){
  e.preventDefault();if(e.repeat)return;
  const aim=direction(battle.a,battle.escape);teachEnd();
  if(moveKeys.includes(e.code))controls.keys.add(e.code);
  else if(mapping[e.code]==='dash')battle.action('dash',aim);
  return
 }
 if(panel)return;
 if(mode==='home'){if(e.code==='Enter'&&!e.repeat&&document.activeElement.tagName!=='BUTTON')startRun(!!saved);return}
 if(moveKeys.includes(e.code)){e.preventDefault();controls.keys.add(e.code);controls.goal=null;battle.dest=null}
 if(mapping[e.code]){e.preventDefault();if(!e.repeat)cast(mapping[e.code])}
});
document.addEventListener('keyup',e=>controls.keys.delete(e.code));
function mouseGoal(e){controls.goal=world.point(e.clientX,e.clientY);battle.dest=controls.goal}
const cv=$('game');
cv.addEventListener('pointerdown',e=>{
 if(!battle||panel||battle.result||e.button!==0)return;
 cv.setPointerCapture(e.pointerId);
 if(e.pointerType==='touch'||e.pointerType==='pen'){
  if(controls.stick)return;
  const s=controls.stick={id:e.pointerId,x:0,y:0,ox:e.clientX,oy:e.clientY,moved:false};
  $('stick').style.left=s.ox+'px';$('stick').style.top=s.oy+'px';$('stick').firstElementChild.style.transform='none';$('stick').hidden=false;
  controls.goal=null;battle.dest=null
 }else mouseGoal(e)
});
cv.addEventListener('pointermove',e=>{
 if(!battle||panel||!cv.hasPointerCapture(e.pointerId))return;
 const s=controls.stick;
 if(s&&s.id===e.pointerId){
  const x=e.clientX-s.ox,y=e.clientY-s.oy,r=len(x,y);if(r>7)s.moved=true;
  s.x=x/Math.max(39,r);s.y=y/Math.max(39,r);$('stick').firstElementChild.style.transform='translate('+s.x*33+'px,'+s.y*33+'px)'
 }else if(e.pointerType==='mouse'&&e.buttons)mouseGoal(e)
});
function release(e){
 const s=controls.stick;if(!s||s.id!==e.pointerId)return;
 if(e.type==='pointerup'&&!s.moved&&battle&&!panel)mouseGoal(e);
 controls.stick=null;$('stick').hidden=true
}
cv.addEventListener('pointerup',release);cv.addEventListener('pointercancel',release);cv.addEventListener('contextmenu',e=>e.preventDefault());
function focusLost(){
 resetInput();if(battle&&!battle.result&&!panel&&['run','practice'].includes(mode))settings(true)
}
window.addEventListener('blur',focusLost);
document.addEventListener('visibilitychange',()=>{if(document.hidden)focusLost()});
window.addEventListener('resize',()=>world.resize());
let visualTime=0;
function frame(now){
 const delta=clamp((now-lastFrame)/1000,0,.065);lastFrame=now;
 if(noticeTimer&&now>=noticeTimer)noNote();
 if(!panel)visualTime+=delta;
 if(!panel&&battle){
  if(battle.result){
   battle.updateFx(delta);fightEnd+=delta;
   if(fightEnd>.74)finishFight()
  }else{
   const frames=Math.max(1,Math.ceil(delta*75));
   for(let i=0;i<frames;i++){
    battle.step(delta/frames,axis());
    if(!prefs.guide&&battle.boss?.type===4){
     const w=battle.warnings.find(x=>x.kind==='charge'&&x.m.boss);
     if(w){firstWarning(w);break}
    }
   }
   updateHUD();
   if(battle.result){sfx.play(battle.result==='defeat'?'hurt':'done');noNote()}
  }
 }
 if(!panel||panel==='teach'||panel==='pause'||panel==='reward'||panel==='summary'||mode==='home')world.draw(battle,visualTime);
 requestAnimationFrame(frame)
}
async function boot(){
 try{
  await Promise.all(ASSETS.map(fetchArt));home();$('loading').hidden=true;requestAnimationFrame(frame)
 }catch(e){console.error(e);$('loading').innerHTML='<b>资源载入失败</b><button class="secondary" onclick="location.reload()">重新载入</button>'}
}
boot()
