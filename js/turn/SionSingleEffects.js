const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
export function materialEnvelope(role,progress){
 const p=clamp(progress);
 if(role==='charge')return {gain:.35+smooth(p)*.85,erosion:0,scale:.65+smooth(p)*.35};
 if(role==='attack')return {gain:(1-smooth((p-.12)/.75))*.95,erosion:smooth((p-.28)/.72)*.92,scale:.80+smooth(p/.24)*.20};
 if(role==='impact')return {gain:Math.pow(1-p,1.4)*1.2,erosion:smooth((p-.18)/.82),scale:.55+smooth(p)*.65};
 return {gain:Math.pow(1-p,1.1)*.65,erosion:smooth(p)*.98,scale:1+p*.3};
}
// Independent charge/attack/impact/trail materials sample whole textures. Tier 3 explicitly opts into its painted lightning sheet.
// The deity alone uses pose frames because its anatomy changes.
export function drawSingleEffects(s,caster,center){
 const scale=Math.min(this.width/1100,this.height/560),P=(x,y)=>({x,y});
 const draw=(key,p,w,h,options={})=>this.artEffect(key,p,w*scale,h*scale,0,{time:s.time,...options});
 const effect=(key,role,progress,p,w,h,options={})=>{
  const e=materialEnvelope(role,progress);
  if(e.gain<.005)return;
  const anchor=options.anchor||[.5,.5],point=P(p.x+(.5-anchor[0])*w*e.scale*scale,p.y+(.5-anchor[1])*h*e.scale*scale);
  draw(key,point,w*e.scale,h*e.scale,{power:e.gain,dissolve:e.erosion,...options});
 };
 const age=s.age,t=s.time,tier=s.tier;
 if(tier==='ultimate'){
  const ground=this.summonGround(center);
  const base=P(ground.x,ground.y),fade=clamp((s.sequence.duration-t)/.65);
  this.lastUltimateStage=t<.30?'circle':t<.54?'summon-flash':t<1.02?'materialize':t<s.sequence.impact?'windup':age<.36?'impact':t<s.sequence.duration-.75?'residual':'dissolve';
  draw('summon',base,650,180,{power:smooth(t/.30)*fade,dissolve:(1-fade)*.9,angle:t*.12,pan:[.012,-.018],distortion:.001,seed:41});
  if(t>=.30&&t<.54){
   const p=(t-.30)/.24;
   effect('impact','impact',p,P(base.x,base.y-65*scale),270,270,{pan:[-.09,.06],seed:91});
   this.corona(P(base.x,base.y-60*scale),55*scale,Math.sin(p*Math.PI)*.75,t,.65);
  }
  if(t>=.44&&t<1.0){
   const p=(t-.44)/.56;
   effect('trail','residual',p,P(base.x,base.y-95*scale),150,370,{angle:-Math.PI/2,pan:[-.35,.03],distortion:.018,seed:7});
  }
  this.particles(base,t-.15,{count:20,speed:60,life:1.15,spread:155,size:17,seed:33});
  this.thunderGod(s,ground);
  this.foregroundEnemies(s);
  this.thunderGod(s,ground,true);
  if(age>=0)this.stageShockwave(ground,age);
  if(age<0){
   const pose=this.lastGodPose,box=pose?.box;
   if(box&&t>.70){
    const fist=P(box.x+box.width*pose.fistX,box.y+box.height*pose.fistY);
    const chargeSize=Math.min(150,Math.max(45,(fist.y-6)/scale*1.6));
    effect('charge','charge',(t-.70)/(s.sequence.impact-.70),fist,chargeSize,chargeSize,{pan:[.10,-.12],distortion:.008,seed:53});
    draw('chargeCrown',fist,chargeSize*1.2,chargeSize*1.2,{power:.65+smooth((t-.7)/.9)*.85,angle:-t*1.8,pan:[-.18,.12],seed:112});
    this.corona(fist,45*scale,.7,t,.85);
    this.particles(fist,t-.72,{count:10,speed:30,life:.85,spread:35,size:12,seed:74});
   }
   return;
  }
  const targets=this.targets.length?this.targets:[null];
  for(const [index,node] of targets.entries()){
   const f=node?this.source.point(node,.5,.94):ground,p=P(f.x,f.y);
   effect('slamImpact','impact',age/.68,p,510,400,{anchor:[.5,.79],pan:[-.13,.07],distortion:.008,seed:89+index});
   effect('judgement','attack',age/.55,P(p.x,p.y*.5),260,p.y/scale+135,{pan:[.015,-.45],distortion:.009,seed:17+index});
   if(age>.08)effect('trail','residual',(age-.08)/1.25,P(p.x,p.y+18*scale),400,105,{pan:[-.25,.04],seed:61+index});
   this.particles(p,age,{count:30,speed:145,life:1.25,spread:120,size:19,seed:91+index});
  }
  return;
 }
 if(age<0){
  effect('charge','charge',t/s.sequence.impact,caster,tier===1?75:115,tier===1?75:115,{pan:[.10,-.16],seed:tier*17});
  if(tier===3){
   for(const node of this.targets){const foot=this.source.point(node,.5,.94),h=foot.y/scale+110,frame=t/s.sequence.impact<.65?0:1;this.artEffect('judgementSheet',P(foot.x,foot.y-h*scale*.47),390*scale,h*scale,frame,{grid:[4,2],power:.45+smooth(t/s.sequence.impact)*.55,time:t,distortion:.002});}
  }
  if(tier>1)draw('chargeCrown',caster,150,150,{power:smooth(t/s.sequence.impact)*1.2,angle:-t*5,pan:[.08,-.16],seed:106+tier});
  return;
 }
 const progress=age/(s.sequence.duration-s.sequence.impact),targets=tier===3?this.targets:this.targets.slice(0,1);
 for(const [index,node] of (targets.length?targets:[null]).entries()){
  const p=node?this.source.point(node):center,foot=node?this.source.point(node,.5,.94):P(p.x,p.y+90*scale);
  if(tier===1){
   const middle=P((caster.x+p.x)/2,(caster.y+p.y)/2),distance=Math.hypot(p.x-caster.x,p.y-caster.y)/scale;
   const angle=Math.atan2(p.y-caster.y,p.x-caster.x);
   effect('volt','attack',progress,middle,distance+160,190,{angle,pan:[-.36,.015],distortion:.006,seed:12});
   effect('trail','residual',progress,P(middle.x-20*scale,middle.y),distance+70,130,{angle,pan:[-.20,.025],seed:45});
  }else if(tier===2){
   effect('cleave','attack',progress,p,470,390,{pan:[-.11,.14],distortion:.007,seed:27,blend:'alpha'});
   if(age>.04)effect('trail','residual',(age-.04)/.6,p,390,130,{angle:-.55,pan:[-.28,.03],seed:68});
  }else{
   const h=foot.y/scale+110;
   const frame=Math.min(7,2+Math.floor(Math.max(0,progress)*6));
   this.lastJudgementFrame=frame;
   this.artEffect('judgementSheet',P(p.x,foot.y-h*scale*.47),390*scale,h*scale,frame,{grid:[4,2],power:1.25*(1-smooth((progress-.65)/.35)),time:t,distortion:.002,pan:[.015,-.12],seed:37+index});
   if(age>.05)effect('trail','residual',(age-.05)/.8,foot,350,95,{pan:[-.24,.02],seed:81+index});
  }
  effect(tier===3?'slamImpact':'impact','impact',age/(tier===1?.22:.38),p,tier===1?155:tier===3?330:245,tier===1?145:tier===3?270:225,{anchor:tier===3?[.5,.79]:[.5,.5],pan:[-.12,.08],distortion:.006,seed:77+tier});
  this.particles(p,age,{count:tier===1?9:tier===2?16:23,speed:tier===1?90:125,life:.7,spread:60,size:tier===1?11:15,seed:tier*31});
 }
}



