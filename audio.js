'use strict';
// 本地实时合成短促的接触、挥动和界面反馈。浏览器收到用户手势后才激活。
class SoundFX{
 constructor(){this.on=true;this.last={}}
 open(){
  if(!this.on)return;
  try{
   if(!this.ctx){
    const c=this.ctx=new (window.AudioContext||window.webkitAudioContext)();
    this.main=c.createGain();this.main.gain.value=.31;this.main.connect(c.destination);
    this.noise=c.createBuffer(1,c.sampleRate,c.sampleRate);const a=this.noise.getChannelData(0);
    for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
   }
   if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{})
  }catch{}
 }
 set(active){this.on=active;if(active)this.open();if(this.main)this.main.gain.value=active?.31:0}
 play(id){
  const c=this.ctx;if(!c||!this.on||c.state!=='running')return;
  const now=c.currentTime;if(now-(this.last[id]??-1)<.059)return;this.last[id]=now;
  const shape=(a,b,d,volume,form='noise',delay=0)=>{
   const t=now+delay,g=c.createGain();let src,f;
   if(form==='noise'){
    src=c.createBufferSource();src.buffer=this.noise;f=c.createBiquadFilter();f.type='bandpass';f.Q.value=1.05;
    src.connect(f);f.connect(g)
   }else{src=c.createOscillator();src.type=form;f=src;src.connect(g)}
   f.frequency.setValueAtTime(a,t);f.frequency.exponentialRampToValueAtTime(b,t+d);
   g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+Math.min(.025,d*.1));g.gain.exponentialRampToValueAtTime(.0001,t+d);
   g.connect(this.main);src.start(t);src.stop(t+d+.03)
  };
  switch(id){
   case 'bump':shape(546,128,.12,.34);shape(168,70,.14,.21,'triangle');break;
   case 'raise':shape(2230,750,.16,.26);shape(1610,1530,.16,.08,'sine');break;
   case 'block':shape(2200,660,.22,.46);shape(171,74,.13,.34,'triangle');break;
   case 'parry':shape(3480,1220,.21,.57);shape(1480,1454,.49,.2,'sine');shape(2341,2320,.25,.08,'sine');break;
   case 'counter':shape(4200,186,.42,.8);shape(172,48,.33,.53,'triangle',.067);shape(3300,640,.26,.57,'noise',.12);break;
   case 'cut':shape(3890,240,.34,.68);shape(165,63,.22,.34,'triangle',.057);break;
   case 'swing':shape(4300,390,.23,.51);shape(172,66,.15,.22,'triangle',.032);break;
   case 'heavy':shape(2200,170,.38,.74);shape(168,47,.32,.54,'sine',.05);break;

   case 'warn':shape(254,163,.42,.35,'triangle');shape(500,290,.47,.27);break;
   case 'charge':shape(500,120,.58,.75);break;
   case 'bow':shape(7100,860,.21,.47);shape(630,120,.13,.18,'triangle');break;
   case 'light':shape(1220,319,.19,.13,'sine');shape(3000,830,.18,.21);break;
   case 'dash':shape(720,5300,.21,.44);shape(3350,380,.26,.39,'noise',.044);break;
   case 'quake':shape(340,47,.61,.86);shape(107,34,.48,.54,'sine');break;
   case 'smash':shape(940,80,.32,.83);shape(176,39,.28,.71,'triangle');shape(2600,230,.139,.47);break;
   case 'land':shape(540,104,.27,.43);shape(94,48,.19,.39,'sine');break;
   case 'hurt':shape(420,90,.29,.63);shape(172,42,.26,.39,'triangle');break;
   case 'magic':case 'heal':shape(400,4200,.46,.4);shape(422,1380,.33,.14,'sine');break;
   case 'cast':shape(4660,480,.62,.63);shape(250,62,.55,.38,'triangle');break;
   case 'kill':shape(540,89,.22,.25,'sine');shape(1110,411,.17,.23);break;
   case 'done':shape(1220,1218,.58,.19,'sine');shape(3080,3066,.32,.09,'sine');shape(710,4090,.67,.3);break;
   case 'choose':shape(806,1240,.12,.14,'sine');shape(2150,366,.06,.16);break;
   default:shape(651,374,.081,.14,'triangle');shape(2700,640,.09,.2);
  }
 }
}
