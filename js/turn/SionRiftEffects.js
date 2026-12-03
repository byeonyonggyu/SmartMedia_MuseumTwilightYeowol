import {lightningPath} from './SionLightningEffects.js';
const clamp=x=>Math.max(0,Math.min(1,x));
// Analogous to particle custom data: one envelope drives mesh opening, dissolve,
// current amplitude and post-impact emission instead of independent random flickers.
export function sionFxData(s){
 const remaining=Math.max(.001,s.sequence.duration-s.sequence.impact);
 const age=Math.max(0,s.age),life=clamp(age/remaining);
 return {life,opening:(1-Math.exp(-age*32))*Math.pow(1-life,.55),
  flash:Math.max(Math.exp(-age*21),s.tier==='ultimate'&&age>=.15?.85*Math.exp(-(age-.15)*18):0),tail:Math.pow(1-life,1.4),
  charge:clamp(s.time/s.sequence.impact),seed:17+(s.tier==='ultimate'?4:s.tier)*19};
}

export function drawRiftEffects(s,caster,center){
 const t=s.time,age=s.age,ult=s.tier==='ultimate',tier=ult?4:s.tier;
 const f=sionFxData(s),scale=Math.min(this.width/1100,this.height/560);
 const P=(x,y)=>({x,y});
 const material=(kind,p,len,width,angle,life,opening,power,seed=f.seed)=>this.material(kind,p,[len*scale,width*scale],angle,[life,opening,seed,power],t);
 const arc=(a,b,width,power,seed=1,branchCount=0)=>{
  if(power<.015)return;
  const distance=Math.hypot(b.x-a.x,b.y-a.y),count=Math.max(3,Math.ceil(distance/(70*scale)));
  // Re-seed the return stroke a few times, with an envelope rather than every pixel.
  const path=lightningPath(a,b,seed+Math.floor(t*18)*3,count,(8+tier*5)*scale);
  for(let i=1;i<path.length;i++)this.bolt(path[i-1],path[i],width*scale,power,t+seed*.1);
  for(let i=0;i<branchCount;i++){
   const anchor=path[Math.min(path.length-2,1+i*2)],side=i%2?-1:1;
   const bpath=lightningPath(anchor,P(anchor.x+side*(35+i*18)*scale,anchor.y+(25+i*12)*scale),seed+i+50,3,14*scale);
   for(let k=1;k<bpath.length;k++)this.bolt(bpath[k-1],bpath[k],width*.35*scale,power*.6,t+i);
  }
 };
 if(ult){
  const foe=this.targets[0],foot=foe?this.source.point(foe,.5,.94):P(center.x,this.height*.85);
  const summon=P(foot.x-this.height*.24,foot.y-this.height*.04);
  const appear=clamp(t/.55),depart=clamp((s.sequence.duration-t)/.65);
  this.magicCircle(summon,(105+appear*75)*scale,appear*depart*.9,t,.29);
  this.magicCircle(summon,(70+appear*50)*scale,appear*depart*.45,-t*1.4,.29);
  material('plasma',summon,150,24,0,0,1,appear*depart*.23);
  this.thunderGod(s,foot);
  const box=this.lastGodPose?.box;
  if(age<0){
   const charge=clamp((t-.4)/.7);
   // Rising currents frame the deity; keep face and chest readable.
   for(let i=0;i<5;i++){
    const angle=i*1.256+t*.6,x=summon.x+Math.cos(angle)*145*scale;
    arc(P(x,summon.y+Math.sin(angle)*35*scale),P(x+Math.sin(t*8+i)*20*scale,summon.y-(80+charge*200)*scale),1.0,charge*.6,50+i,1);
   }
   if(box){
    const fist=P(box.x+box.width*.22,box.y+box.height*.22);
    material('plasma',fist,28+charge*20,28+charge*20,0,0,1,charge*.7);
    this.corona(fist,(30+charge*20)*scale,charge*.35,t,1);
   }
   return;
  }
  const slam=Math.exp(-age*9),tail=Math.pow(clamp(1-age/1.45),1.4);
  this.magicCircle(foot,(100+age*360)*scale,tail*.8,t*1.8,.22);
  material('plasma',foot,125+age*170,50+age*50,0,clamp(age/.65),1,slam*1.8);
  this.corona(foot,(45+age*600)*scale,slam*1.3,t,.35);
  material('shards',foot,390,22,0,age,1,tail*.75);
  for(const [j,node] of (this.targets.length?this.targets:[null]).entries()){
   const p=node?this.source.point(node,.5,.88):foot;
   arc(P(p.x-40*scale,0),p,7,slam+tail*.3,80+j,6);
   arc(P(p.x+60*scale,0),p,2.2,slam*.8,90+j,3);
   for(let k=0;k<7;k++){
    const a=k*2.399,r=(70+k*25+age*130)*scale;
    arc(p,P(p.x+Math.cos(a)*r,p.y+Math.sin(a)*r*.22),1.5,tail*.8,120+k+j);
   }
  }
  for(let i=0;i<28;i++){
   const a=i*2.399,r=age*(160+i%6*45)*scale;
   const p=P(foot.x+Math.cos(a)*r,foot.y+Math.sin(a)*r*.45-age*80*scale+age*age*100);
   this.bolt(p,P(p.x+Math.cos(a)*14*scale,p.y+Math.sin(a)*14*scale),1,tail*.75,t+i);
  }
  return;
 }
 if(age<0){
  const focus=ult?P(this.width*.66,this.height*.40):caster;
  const charge=f.charge;
  material('veil',focus,(tier===1?22:65)*(1-charge*.35),tier===1?3:7,t*4,0,1,.3+charge*.6);
  material('plasma',focus,(tier===1?14:25)+charge*(tier===1?8:21),(tier===1?14:25)+charge*20,0,0,1,.45+charge*.65);
  for(let i=0;i<(tier===1?5:8);i++){
   const a=i*2.399+t*3,r=(tier===1?30:115)*(1-charge*.8)*scale;
   const p=P(focus.x+Math.cos(a)*r,focus.y+Math.sin(a)*r*.6);
   arc(p,P(focus.x+Math.cos(a)*r*.55,focus.y+Math.sin(a)*r*.33),.8,.4+charge*.25,i+5);
  }
  if(tier>=3){
   material('rift',P(center.x,this.height*.12),ult?260:125,ult?17:7,-.08,0,charge,.25+charge*.4);
   if(ult)material('veil',P(this.width*.64,this.height*.42),160+charge*55,9,-t*2,0,1,charge*.45);
   material('plasma',P(center.x,this.height*.12),28+charge*35,26+charge*30,0,0,1,charge*.9);
  }
  return;
 }
 const targetNodes=tier>=3?this.targets:this.targets.slice(0,1);
 for(const [index,node] of (targetNodes.length?targetNodes:[null]).entries()){
  const p=node?this.source.point(node):center,foot=node?this.source.point(node,.5,.94):P(p.x,p.y+110*scale);
  const intensity=f.flash*.9+f.tail*.45,seed=f.seed+index*11;
  const hot=Math.exp(-age*10)+(ult&&age>=.15?Math.exp(-(age-.15)*12)*1.2:0);
  const echo=age>.07?Math.exp(-(age-.07)*22)*.48:0;
  this.corona(p,(24+age*210)*scale,echo,t,.32);
  // Impact volume is short lived; residual filaments can survive after the core.
  material('plasma',p, (tier===1?32:tier===2?70:ult?130:95)+age*70,(tier===1?29:tier===2?54:ult?100:70)+age*45,0,clamp(age/(ult?.75:.48)),1,hot*1.25,seed);
  if(tier===1){
   const mid=P((caster.x+p.x)/2,(caster.y+p.y)/2);
   const angle=Math.atan2(p.y-caster.y,p.x-caster.x);
   const distance=Math.hypot(p.x-caster.x,p.y-caster.y)/scale;
   material('plasma',mid,distance*.55,14,angle,clamp(age/.22),1,Math.exp(-age*14)*1.5,seed);
   material('rift',mid,distance*.5+35,3,angle,f.life,f.opening,intensity*.25);
   material('veil',p,55+age*80,5,-.5,f.life,1,f.tail*.6);
   arc(caster,P(p.x+25*scale,p.y),1.6,intensity,seed,2);
  }else if(tier===2){
   // A negative-space diagonal opening framed by a wide, eroding crescent blade.
   material('rift',p,255,14,-.48,f.life,f.opening*Math.exp(-age*13),intensity*.65,seed);
   material('plasma',p,230,30,-.48,clamp(age/.38),1,Math.exp(-age*9)*1.6,seed);
   material('veil',p,185+age*75,24,-.28,f.life,1,f.tail*.85,seed+3);
   material('veil',P(p.x+18*scale,p.y+12*scale),166+age*95,7,-.4,clamp(f.life+.16),1,f.tail*.5,seed+8);
   arc(P(p.x-230*scale,p.y+118*scale),P(p.x+235*scale,p.y-120*scale),2.4,intensity*.7,seed,4);
  }else if(tier===3){
   const middle=P(p.x,p.y*.52);
   material('rift',middle,this.height*.52/scale,16,1.45,f.life,f.opening*Math.exp(-age*10),intensity*.6,seed);
   material('plasma',middle,this.height*.50/scale,36,1.45,clamp(age/.45),1,Math.exp(-age*8)*1.8,seed);
   material('rift',P(p.x,this.height*.14),190,15,.05,f.life,f.opening,f.tail*.65,seed+7);
   material('veil',P(p.x,this.height*.16),110+age*120,15,age*1.4,f.life,1,f.tail*.85,seed);
   arc(P(p.x-35*scale,-30*scale),foot,7,intensity,seed,6);
   arc(P(p.x+40*scale,0),foot,1.7,intensity*.55,seed+31,3);
  }else if(index===0){
   // Two offset torn planes, not seven equally spaced laser columns.
   const pivot=P(this.width*.61,this.height*.49);
   material('rift',pivot,this.width*.57/scale,24,-.35,f.life,f.opening*Math.exp(-age*8),intensity*.6,seed);
   material('rift',P(pivot.x+45*scale,pivot.y-30*scale),this.height*.73/scale,12,1.18,clamp(f.life+.13),f.opening*Math.exp(-age*8),intensity*.4,seed+29);
   material('plasma',pivot,this.width*.5/scale,65,-.35,clamp(age/.7),1,hot*1.8,seed);
   material('veil',pivot,245+age*180,28,-.25,f.life,1,f.tail*.55,seed);
   material('veil',pivot,215+age*140,12,2.6,clamp(f.life+.15),1,f.tail*.65,seed+7);
   arc(P(p.x-30*scale,0),foot,6.5,intensity,seed,6);
   for(let i=0;i<3;i++){
    const delay=i*.045,a=age-delay,power=a<0?0:Math.exp(-a*8)*.8;
    const x=this.width*(.37+i*.23);
    arc(P(x-100*scale,0),P(x,this.height*.85),2.8,power,seed+i*4,3);
   }
  }
  if(ult&&index>0)arc(P(p.x-35*scale,0),foot,4,intensity,seed,4);
  if(tier>=2){
   material('shards',p,ult?340:220,ult?18:12,0,age,1,f.tail*.55,seed);
   // A short anamorphic impact flare, followed by disintegrating surface cracks.
   this.corona(p,(30+age*180)*scale,f.flash*.8,t,.22);
   this.corona(foot,(50+age*(ult?520:260))*scale,f.tail*.30,t,.23);
   for(let i=0;i<(ult?7:4);i++){
    const a=i*2.399,r=(50+i*25)*scale;
    arc(foot,P(foot.x+Math.cos(a)*r,foot.y+Math.sin(a)*r*.2),1.15,f.tail*.5,seed+i+65);
   }
  }else this.corona(p,(22+age*140)*scale,f.flash*.65,t,.5);
  // Emissive streak particles travel behind the dark solid shards.
  for(let i=0;i<(tier===1?8:tier===2?16:26);i++){
   const a=i*2.399,speed=(100+i%6*38)*scale,r=age*speed;
   const q=P(p.x+Math.cos(a)*r,p.y+Math.sin(a)*r*.65+age*age*55);
   this.bolt(q,P(q.x+Math.cos(a)*(8+i%3*7)*scale*f.tail,q.y+Math.sin(a)*12*scale*f.tail),.85*scale,f.tail*.8,t+i);
  }
  // Project the burst onto the floor: illumination anchors the floating energy.
  material('plasma',foot,(tier===1?48:tier===2?100:ult?210:150),tier===1?10:22,0,clamp(age/.65),1,hot*.38,seed+3);
 }
 if(ult&&age>.15){
  const radius=(80+(age-.15)*1200)*scale;
  this.corona(P(this.width*.60,this.height*.77),radius,f.tail*.55,t,.35);
 }
}
