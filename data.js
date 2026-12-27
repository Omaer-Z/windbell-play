'use strict';
// 以 1280 × 720 的地面坐标描述关卡。角色以落脚点为原点。
const W=1280,H=720;
const DODGE_BASE=12,DODGE_MIN=10;
const VERSION='0.3.1';
const CONTACT={radius:20,period:1,values:[4,5,7,6,10,11,6]};
const GUARD={duration:1.35,perfect:.5,cooldown:10,reply:4};
const SWORD=1;
// 按整次施放限制不同目标数，追加段、穿透与延时命中共享名额。
const TARGETS=Object.freeze({
 basic:1,cleave:2,smash:2,stone:1,sweep:3,riposte:4,physical:3
});
// 只有明确归类为物理的攻击才分配目标名额。法系留待职业实测。
function physicalCap(kind,job,reply=false){
 if(![0,SWORD,2,4,6].includes(job))return null;
 if(kind==='auto')return job===SWORD?TARGETS.cleave:job===0?TARGETS.basic:TARGETS.physical;
 if(kind==='q'&&job===0)return TARGETS.smash;
 if(kind==='q'&&job===SWORD)return reply?TARGETS.riposte:TARGETS.sweep;
 if(kind==='e'&&job===0)return TARGETS.stone;
 return TARGETS.physical
}
const swordStats=p=>({parry:GUARD.perfect+.1*(p.precise||0),arc:194+20*(p.reach||0),ratio:2+.45*(p.fury||0)});
// 蓄力招式的击退轮廓。power 沿地面，height 仅表示腾空高度。
const IMPACT={
 charge:{power:167,flight:.305,height:34,stop:.066,shake:8.4},
 shock:{power:152,flight:.33,height:42,stop:.072,shake:8},
 small:{power:106,flight:.25,height:21,stop:.05,shake:5.4}
};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), rnd=(a,b)=>a+(b-a)*Math.random();
const len=(x,y)=>Math.hypot(x,y), dist=(a,b)=>len(b.x-a.x,b.y-a.y);
const copy=o=>JSON.parse(JSON.stringify(o)), num=n=>Math.round(n);
const timeText=t=>Math.floor(t/60).toString().padStart(2,'0')+':'+Math.floor(t%60).toString().padStart(2,'0');
const JOBS=[
 {name:'初心者',role:'基础近战',q:'重击',desc:'优先重击范围内的首领，最多命中两个目标。',passive:'靠近敌人时自动用短剑普攻',spec:'熟能生巧',special:'每第 3 次普攻追加 45% 伤害。',color:'#217b80',light:'#ffcf81',hp:0,atk:13,rate:.61,range:117,cd:6,base:60,reco:[0,1,2]},
 {name:'剑士',role:'剑盾反击',q:'横扫斩',desc:'横扫最多 3 个目标，完美格挡后可反击 4 个。',passive:'生命上限 +40，普攻最多顺劈 2 只',spec:'破阵',special:'横扫附带一道穿透剑气。',color:'#a73c32',light:'#ff9953',hp:40,atk:21,rate:.62,range:138,cd:8,base:89,reco:[0,2,1]},
 {name:'弓箭手',role:'远程速射',q:'疾风箭雨',desc:'锁定最近的敌人，在其位置降下四轮箭雨。',passive:'远程自动射击，每第 3 箭分裂追击',spec:'漫天飞羽',special:'箭雨多两轮，下落范围扩大 20%。',color:'#597b3a',light:'#abef60',hp:6,atk:19,rate:.45,range:393,cd:5.3,base:31,reco:[1,0,5]},
 {name:'魔法师',role:'远程爆发',q:'星陨火雨',desc:'召来两颗陨星轰击目标区域，附带灼烧。',passive:'远程法球小范围爆炸，智力也增强普攻',spec:'双星共鸣',special:'追加一颗陨星，并扩大 20% 爆炸范围。',color:'#43579b',light:'#fda34b',hp:0,atk:23,rate:.71,range:346,cd:5.9,base:78,reco:[3,3,4]},
 {name:'盗贼',role:'迅捷暴击',q:'残影连斩',desc:'对附近目标发动五次幻影突袭，期间免疫伤害。',passive:'暴击率 +18%，使用双匕极速连击',spec:'暗影追猎',special:'连斩增加两击，连斩时额外获得 20% 暴击率。',color:'#79518d',light:'#d995ff',hp:12,atk:17,rate:.34,range:117,cd:4.6,base:31,reco:[0,5,1]},
 {name:'服事',role:'圣光续航',q:'晨星祈祷',desc:'圣光连续净化周围敌人三次，回复 20 点生命。',passive:'远程圣光，每第 4 次普攻回复 4 点生命',spec:'拂晓颂歌',special:'圣光额外净化一次，再回复 15 点生命。',color:'#278173',light:'#ffed92',hp:18,atk:21,rate:.57,range:300,cd:6.4,base:36,reco:[3,4,2]},
 {name:'商人',role:'重锤控场',q:'金币轰击',desc:'向目标砸下重锤，震晕普通魔物并迸出一圈金币。',passive:'普攻震地，保有的每瓶药水让普攻 +3，最多 +12',spec:'大发利市',special:'金币伤害翻倍。获得 2 瓶药水。',color:'#a86428',light:'#ffd55a',hp:28,atk:35,rate:.79,range:149,cd:5.2,base:111,reco:[0,2,4]}
];
const ESKILLS=[
 {name:'投石',icon:17,desc:'投石优先锁定首领，其次打断远程魔物。',cd:8,base:39,col:'#f9d896'},
 {name:'铁壁反击',icon:11,desc:'获得 32 点护盾，震击身边的敌人。',cd:8,base:49,col:'#85cbff'},
 {name:'穿风箭',icon:2,desc:'向最近的目标射出三支贯穿箭。',cd:5.4,base:44,col:'#b6fa67'},
 {name:'冰晶术',icon:10,desc:'冻结目标周围的魔物 1.8 秒，首领减速。',cd:6.6,base:60,col:'#72dcff'},
 {name:'毒牙',icon:12,desc:'飞刃追击至多三个目标，中毒持续 4 秒。',cd:6.5,base:22,col:'#d99cff'},
 {name:'治愈术',icon:5,desc:'回复 32 点生命，圣光同时灼伤附近敌人。',cd:10,base:40,col:'#9affb2'},
 {name:'幸运抛掷',icon:13,desc:'掷出金币轰击目标，4 秒内暴击率 +40%。',cd:7,base:75,col:'#ffd26b'}
];
const STAT=[
 ['力量','STR','普攻伤害','sword'],['敏捷','AGI','攻击速度','wind'],['体质','VIT','生命上限','heart'],
 ['智力','INT','技能威力','spark'],['灵巧','DEX','冷却缩减','aim'],['幸运','LUK','暴击概率','clover']
];
const SUPPLIES=[
 {key:'red',title:'绯红药水',icon:8,text:'获得 2 瓶药水，并立即回复 40 点生命。'},
 {key:'green',title:'常青药剂',icon:14,text:'本局生命上限 +22，立即回复 22 点。'},
 {key:'blue',title:'守护结晶',icon:10,text:'每场开始时获得 20 点护盾，可叠加。'},
 {key:'wind',title:'疾风药剂',icon:9,text:'本局移速 +10%，闪避冷却缩短 12%。'}
];
const ENEMIES=[
 // 名称、生命、移动速度、攻击力、体型、命中半径
 ['芽耳鼠',71,78,5,57,20],['蓝羽雀',88,64,8,64,21],['栗壳小猪',77,58,13,67,25],
 ['伞菇巫师',90,52,12,77,25],['橡果王',2780,72,20,125,44],['古树守卫',5600,63,23,144,48],
 ['紫绒蜂',48,112,10,57,18]
];
const ROOMS=[
 {id:'1-1',name:'水车草坡',art:'meadow',mobs:[[0,0,0,0,0],[0,0,0,0,1],[0,6,0,0,0],[0,0,0,1,0],[0,0,1,0,1,0]],hint:'靠近自动攻击 · 近身重击，远程投石',sat:1},
 {id:'1-2',name:'溪畔营地',art:'brook',mobs:[[4]],boss:4,hint:'躲开橡果王的冲撞，抓住反击时机',sat:1.18},
 {id:'2-1',name:'橡林哨道',art:'grove',mobs:[[2,0,0,0,6],[2,6,0,3,0,0],[2,0,6,6,3,0],[3,2,0,0,0,6,3],[2,2,6,0,0,3,0]],hint:'临近命中时举盾，格挡成功接横扫反击',sat:1.27},
 {id:'2-2',name:'古树圣庭',art:'ruins',boss:5,mobs:[[5]],hint:'躲开落石，注意环形震波内侧的安全区',sat:1.28}
];
function initialPlayer(){
 return {job:0,stats:[1,1,1,1,1,1],hp:120,pots:2,cross:0,book:[0],power:0,haste:0,echo:false,special:false,
   blocks:0,parries:0,replies:0,contacts:0,contactDamage:0,precise:0,reach:0,fury:0,speed:0,shield:0,vital:0,flat:0,swiftness:0,evasion:0,rolls:2,loot:[],kills:0,damage:0,time:0,taken:0,dodges:0,casts:0};
}
function derive(p,stats=p.stats){
 const [str,agi,vit,int,dex,luk]=stats.map(v=>v-1),job=JOBS[p.job];
 const cd=1/(1+.057*dex);
 return {
   attack:job.atk+p.flat+str*3+(p.job===3?int*2:0)+(p.job===6?Math.min(12,p.pots*3):0),
   hp:120+job.hp+vit*18+p.vital, interval:job.rate/(1+agi*.105+p.swiftness),
   crit:Math.min(.9,.06+.05*luk+(p.job===4?.18:0)),mult:1+.13*int,
   move:160*(1+agi*.021+.1*p.speed),dodge:Math.max(DODGE_MIN,DODGE_BASE*cd*Math.pow(.88,p.speed+p.evasion)),
   cd, q:job.cd*cd*Math.pow(.84,p.haste),e:(p.job===SWORD?GUARD.cooldown:ESKILLS[p.cross].cd)*cd,
   qDmg:num(job.base*(1+.13*int)*(1+.30*p.power)),eDmg:num(ESKILLS[p.cross].base*(1+.13*int))
 };
}
function displays(d){
 return [d.attack+'', (1/d.interval).toFixed(2)+'/秒', String(d.hp), num(d.mult*100)+'%',num((1-d.cd)*100)+'%',num(d.crit*100)+'%'];
}
function choose(list,exclude){
 let pool=list.filter(it=>it.key!==exclude);return (pool.length?pool:list)[Math.floor(Math.random()*(pool.length||list.length))];
}
function choices(p,old=[]){
 const j=JOBS[p.job];
 if(p.job===0){
   const hit=[{key:'power',icon:16,title:'扎实重击',text:'重击伤害系数 +30%，可叠加。'},
    {key:'haste',icon:16,title:'熟练出手',text:'重击冷却时间缩短 16%，可叠加。'}];
   const practice=[{key:'flat',icon:18,title:'握力训练',text:'本局所有普攻伤害 +4。'},
    {key:'swiftness',icon:18,title:'快速出手',text:'本局普攻速度加成 +15%。'}];
   if(!p.echo)practice.push({key:'echo',icon:18,title:j.spec,text:j.special});
   const supplies=[SUPPLIES[0],{key:'green',icon:19,title:'麦香面包',text:'本局生命上限 +22，立即回复 22 点。'}];
   return [choose(hit,old[0]?.key),choose(practice,old[1]?.key),choose(supplies,old[2]?.key)];
 }
 if(p.job===SWORD){
   const blade=[
    {key:'power',icon:1,title:'刚力横扫',text:'横扫斩与反击斩的伤害系数 +30%。'},
    {key:'haste',icon:1,title:'疾风连斩',text:'横扫斩的冷却时间缩短 16%。'},
    {key:'reach',icon:1,title:'长锋',text:'横扫半径增加 20，扩大清群范围。'}
   ];
   if(!p.special)blade.push({key:'special',icon:1,title:j.spec,text:j.special});
   const shield=[
    {key:'precise',icon:11,title:'沉着架势',text:'完美格挡的判定时间延长 0.1 秒。'},
    {key:'fury',icon:11,title:'借力反击',text:'反击斩多造成横扫斩 45% 的伤害。'}
   ];
   return [choose(blade,old[0]?.key),choose(shield,old[1]?.key),choose(SUPPLIES.filter(c=>c.key!=='wind'),old[2]?.key)]
 }
 const q=[
   {key:'power',icon:p.job,title:j.q+' · 强化',text:'主技伤害系数 +30%。转职时继承强化。'},
   {key:'haste',icon:p.job,title:j.q+' · 迅捷',text:'主技能冷却时间缩短 16%，转职后保留。'}
 ];
 if(!p.job&&!p.echo)q.push({key:'echo',icon:0,title:j.spec,text:j.special});
 if(p.job&&!p.special)q.push({key:'special',icon:p.job,title:j.spec,text:j.special});
 let pool=ESKILLS.map((s,i)=>({key:'e'+i,title:s.name,icon:s.icon,index:i,text:s.desc,owner:JOBS[i].name})).filter(x=>x.index&&x.index!==p.job&&x.index!==p.cross&&!p.book.includes(x.index));
 if(pool.length<1)pool=ESKILLS.map((s,i)=>({key:'e'+i,title:s.name,icon:s.icon,index:i,text:s.desc,owner:JOBS[i].name})).filter(x=>x.index&&x.index!==p.job&&x.index!==p.cross);
 return [choose(q,old[0]?.key),choose(pool,old[1]?.key),choose(SUPPLIES,old[2]?.key)];
}
function claim(p,card,pts){
 const prev=derive(p).hp;
 p.stats=p.stats.map((v,i)=>v+pts[i]);
 if(card.index!=null){p.cross=card.index;if(!p.book.includes(p.cross))p.book.push(p.cross)}
 else switch(card.key){
  case 'echo':p.echo=true;break;
  case 'precise':case 'reach':case 'fury':p[card.key]=(p[card.key]||0)+1;break;
  case 'flat':p.flat+=4;break;
  case 'swiftness':p.swiftness+=.15;break;
  case 'special':p.special=true;if(p.job===6)p.pots+=2;break;
  case 'power':p.power++;break;
  case 'haste':p.haste++;break;
  case 'red':p.pots+=2;p.hp+=40;break;
  case 'green':p.vital+=22;break;
  case 'wind':p.speed++;break;
  case 'blue':p.shield+=20;break;
 }
 p.loot.push({title:card.title,icon:card.icon});
 const next=derive(p).hp;
 p.hp=Math.min(next,p.hp+next-prev);
}
// 首领前的给养在进入关卡前写入一次。重试、恢复开场存档不会重复发放。
function supplyBoss(p){
 p.pots+=2;
 p.hp=Math.max(p.hp,Math.round(derive(p).hp*.85))
}
function evolve(p,id){
 if(p.job!==0||id!==SWORD)return false;
 p.job=id;p.hp=derive(p).hp;p.pots++;return true
}
