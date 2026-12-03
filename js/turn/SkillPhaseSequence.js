import {drawEffectAccent} from './EffectAssetMaterials.js';
import {originalHandPoint,ORIGINAL_ULTIMATE_MOTIONS} from './OriginalBattleRig.js';
import {drawSkillPart} from './SkillPhaseShader.js';
import {emitterPose,sampleSkillEvent,skillReleaseTime} from './SkillPhaseData.js';
import {fittedPoint} from './BattleGrounding.js';
const clamp=x=>Math.max(0,Math.min(1,x)),mix=(a,b,t)=>a+(b-a)*t;
function glow(c,x,y,r,color,alpha){c.save();c.globalAlpha=alpha;const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color+'00');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore();}
function ellipse(c,x,y,rx,ry,color,alpha){
 if(rx<3||ry<3)return;
 drawEffectAccent(c,{color:[color,'#fff2dc']},'noise-ring',0,.22,{x,y,width:rx*2.5,height:ry*2.5,alpha:alpha*.65});
}
function skyOrigin(s,scene,u){return {x:scene.targets.reduce((sum,p)=>sum+p.x,0)/scene.targets.length,y:Math.max(35*u,Math.min(...scene.targets.map(p=>p.y))-160*u)};}
function energyLine(c,s,a,b,q,time,u,{arc=0,width=2,lightning=false}={}){
 const end=phasePath(a,b,q,arc),dx=end.x-a.x,dy=end.y-a.y,len=Math.hypot(dx,dy);
 if(len<2)return;
 drawEffectAccent(c,s,lightning?'noise-serpent':'noise-needle',time,.22,{x:a.x+dx*.5,y:a.y+dy*.5,width:len*1.34,height:Math.max(22*u,width*8*u),rotation:Math.atan2(dy,dx),alpha:.67});

}
function curatorStage(c,s,time,scene,first,u,flags){
 if(!['sion','hayeon','geom','taeon'].includes(s.hero))return;
 const launch=first-s.travel,q=clamp((time-launch+150)/250),fade=1-clamp((time-first-360)/650);if(time<launch-150||fade<=0)return;
 if(s.sky){const p=skyOrigin(s,scene,u),w=(s.ultimate?410:255)*u*q;drawSkillPart(c,s,0,time,clamp((time-launch)/800),{x:p.x,y:p.y,width:w,height:w*.65,alpha:fade*.9,rotation:Math.sin(time*.0008)*.07});ellipse(c,p.x,p.y,w*.44,w*.16,s.color[0],fade*.55,2*u);flags.construct++;}
 if(s.wave){const a=sourcePoint(s,launch,first,scene),h=250*u*q;drawSkillPart(c,s,1,time,clamp((time-launch)/1100),{x:a.x,y:Math.max(80*u,a.y-130*u),width:h,height:h*1.05,alpha:fade*.85});ellipse(c,a.x,scene.source.top+scene.source.height*.96,110*u*q,25*u,s.color[0],fade*.5);flags.construct++;}
 if(s.monument&&time>first-100){const p={x:scene.targets.reduce((n,p)=>n+p.x,0)/scene.targets.length,ground:Math.max(...scene.targets.map(p=>p.ground))},rise=clamp((time-first+100)/220);drawSkillPart(c,s,1,time,clamp((time-first)/1000),{x:p.x,y:p.ground-155*u*rise,width:600*u,height:340*u*rise,alpha:fade*.85});flags.construct++;}
 if(s.hero==='taeon'&&s.tier===3&&s.support){const xs=scene.targets.map(p=>p.x),g=Math.max(...scene.targets.map(p=>p.ground)),w=(Math.max(...xs)-Math.min(...xs)+190*u)*q;drawSkillPart(c,s,1,time,clamp((time-first)/1100),{x:(Math.max(...xs)+Math.min(...xs))/2,y:g-112*u,width:w,height:260*u*q,alpha:fade*.65});flags.construct++;}
}
export function sourcePoint(spec,time,first,scene,ground=false){
 const release=spec.release||(spec.ultimate?305:skillReleaseTime(spec.command)),local=time-first+release+(spec.travel||200);
 const p=spec.hero?originalHandPoint(spec.hero,local<0||local>=(spec.duration||(spec.ultimate?880:760))?0:local,{motion:spec.ultimate?ORIGINAL_ULTIMATE_MOTIONS[spec.hero]:spec.motion,tier:spec.tier,ultimate:spec.ultimate,release,emitter:spec.emitter}):emitterPose(spec,time,first),r=scene.source;
 const fit=fittedPoint(r,512,512,ground?256:p.x*512,ground?494:p.y*512);return {x:fit.x,y:fit.y};
}
export function phasePath(a,b,q,arc=0){return {x:mix(a.x,b.x,q),y:mix(a.y,b.y,q)-Math.sin(q*Math.PI)*arc};}
function charge(c,s,time,launch,scene,first,u,flags){
 const begin=Math.max(0,launch-180);if(time<begin||time>=launch)return;
 const q=clamp((time-begin)/Math.max(1,launch-begin)),ground=s.motion==='ground-release'||s.motion==='brace-wall',p=sourcePoint(s,time,first,scene,ground);
 drawSkillPart(c,s,0,time,q,{x:p.x,y:p.y,width:(55+q*40+s.tier*4)*u,rotation:s.kind==='beam'?0:time*.0012,alpha:.35+.65*q});
 glow(c,p.x,p.y,(12+q*15)*u,s.color[0],q*.28);
 c.save();c.strokeStyle=s.color[1];c.lineWidth=1.2*u;c.globalAlpha=.25+q*.65;
 for(let i=0;i<10+s.tier*3;i++){const a=i*2.39996,r=(1-((time*.003+i*.137)%1))*(48+s.tier*7)*u,x=p.x+Math.cos(a)*r,y=p.y+Math.sin(a)*r*.65;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*4*u,y+Math.sin(a)*4*u);c.stroke();}c.restore();flags.charge++;
}
function travel(c,s,time,event,index,scene,first,u,flags){
 const f=sampleSkillEvent(time,event.impact,s.travel);if(!f.flying&&!(s.kind==='beam'&&f.impactAge>=0&&f.impactAge<85))return;
 const ground=['eruption','wall'].includes(s.kind),a=sourcePoint(s,f.launch,first,scene,ground),victim=scene.targets[event.target],b={x:victim.x,y:ground?victim.ground:victim.y};
 const arc=s.kind==='slash'?(index%2?1:-1)*s.arc*u:s.arc*u,p=phasePath(a,b,f.q,arc),previous=phasePath(a,b,Math.max(0,f.q-.25),arc),angle=Math.atan2(b.y-a.y,b.x-a.x);
 if(s.sky){const sky=skyOrigin(s,scene,u);if(f.q<.55)energyLine(c,s,sourcePoint(s,f.launch,first,scene),sky,f.q/.55,time,u,{arc:25*u});else energyLine(c,s,sky,{x:victim.x,y:victim.y},clamp((f.q-.55)/.45),time,u,{width:s.ultimate?5:3,lightning:s.hero==='sion'});}
 else if(s.wave){const front=phasePath(sourcePoint(s,f.launch,first,scene),{x:victim.x,y:victim.y},f.q);ellipse(c,front.x,front.y,(18+f.q*40)*u,(55+f.q*90)*u,s.color[0],.9,5*u);ellipse(c,front.x-18*u,front.y,(12+f.q*35)*u,(40+f.q*70)*u,s.color[1],.55,2*u);}
 else if(s.hero==='hayeon'&&s.support){for(const sign of [-1,1])energyLine(c,s,a,{x:victim.x,y:victim.y},f.q,time,u,{arc:(45+sign*12)*u,width:2});glow(c,p.x,p.y,14*u,s.color[1],.6);}
 else if(ground){
  c.save();c.strokeStyle=s.color[0];c.shadowColor=s.color[0];c.shadowBlur=9*u;c.lineWidth=3*u;c.globalAlpha=.8;c.beginPath();c.moveTo(previous.x,previous.y);c.lineTo(p.x,p.y);c.stroke();c.restore();glow(c,p.x,p.y,12*u,s.color[0],.7);
 }else if(s.kind==='beam'||s.kind==='ritual'){
  const len=Math.hypot(p.x-a.x,p.y-a.y);if(len>1)drawSkillPart(c,s,1,time,f.q,{x:(a.x+p.x)/2,y:(a.y+p.y)/2,width:len*1.12,height:(s.kind==='beam'?23:36)*u,rotation:angle,alpha:f.impactAge>=0?1-f.impactAge/85:1});
 }else{
  const len=Math.hypot(p.x-previous.x,p.y-previous.y);
  const sliceY=s.tier===2&&['sion','geom'].includes(s.hero)?index%2:-1;
  if(len>2)drawSkillPart(c,s,1,time,f.q,{x:(p.x+previous.x)/2,y:(p.y+previous.y)/2,width:len*1.15,height:(18+s.tier*4)*u,rotation:Math.atan2(p.y-previous.y,p.x-previous.x),alpha:.6,trail:true,sliceY});
  const width=(s.kind==='slash'?195:s.kind==='heal'||s.kind==='dome'?72:s.kind==='fist'?130:120)*u;
  drawSkillPart(c,s,1,time,f.q,{x:p.x,y:p.y,width,height:width*(s.kind==='slash'?.5:s.kind==='heal'||s.kind==='dome'?.75:.6),rotation:Math.atan2(p.y-previous.y,p.x-previous.x),flip:s.kind==='slash'&&index%2===1,sliceY});
 }
 flags.flight++;if(time<f.launch+50){const p=sourcePoint(s,f.launch,first,scene,ground);drawSkillPart(c,s,2,time,(time-f.launch)/50,{x:p.x,y:p.y,width:65*u,alpha:(1-(time-f.launch)/50)*.5});flags.release++;}
}
function fragments(c,s,p,t,fade,u){
 c.save();c.globalAlpha=fade*.85;c.strokeStyle=s.color[1];c.fillStyle=s.color[0];c.lineWidth=2*u;
 for(let i=0;i<16+s.tier*4;i++){const a=i*2.39996,r=(25+t*(145+i%4*30))*u,x=p.x+Math.cos(a)*r,y=p.y+Math.sin(a)*r*.65+(s.kind==='stone'||s.kind==='eruption'?t*t*80*u:-t*35*u);c.save();c.translate(x,y);c.rotate(a+t*3);if(s.kind==='heal'){c.fillRect(-4*u,-u,8*u,2*u);c.fillRect(-u,-4*u,2*u,8*u);}else if(['stone','eruption','wall','fist'].includes(s.kind)){c.fillRect(-3*u,-3*u,(4+i%3)*u,4*u);}else{c.beginPath();c.moveTo(0,0);c.lineTo(-Math.cos(a)*11*u,-Math.sin(a)*11*u);c.stroke();}c.restore();}c.restore();
}
function construct(c,s,time,p,age,u,flags){
 if(age<0||age>760)return;const q=clamp(age/130),fade=1-clamp((age-390)/370);
 if(s.sky||s.wave||s.monument||s.hero==='taeon'&&s.tier===3)return;
 if(s.kind==='eruption'){
  for(let j=0;j<3;j++){const delay=j*35,t=Math.max(0,age-delay),rise=clamp(t/110),h=(s.hero==='seohwi'?240:215)*(j===1?1.2:.85)*u*rise;
   if(h>0)drawSkillPart(c,s,1,time,clamp(t/700),{x:p.x+(j-1)*58*u,y:p.ground-h*.43,width:105*u,height:h,alpha:fade});
  }ellipse(c,p.x,p.ground,(35+age*.15)*u,(10+age*.035)*u,s.color[0],fade*.7);
 }else if(s.kind==='wall'){
  const h=(s.hero==='taeon'?210:105)*u*q;if(s.hero==='taeon')drawSkillPart(c,s,1,time,clamp(age/760),{x:p.x,y:p.ground-h*.46,width:175*u,height:h,alpha:fade*.75});else for(const sign of [-1,1])drawSkillPart(c,s,1,time,clamp(age/760),{x:p.x+sign*24*u,y:p.ground-h*.43,width:65*u,height:h,alpha:fade*.85});
  ellipse(c,p.x,p.ground-42*u,72*u,64*u,s.color[0],fade*.45,2*u);
  if(s.hero==='mongdol')drawSkillPart(c,s,3,time,clamp(age/760),{x:p.x,y:p.ground-110*u,width:110*u,height:55*u,alpha:fade*.8});
 }else if(s.kind==='ritual'){
  ellipse(c,p.x,p.ground,65*u,20*u,s.color[0],fade*.65);
  for(let j=0;j<4;j++){const a=j*Math.PI/2+time*.001;drawSkillPart(c,s,1,time,clamp(age/760),{x:p.x+Math.cos(a)*50*u,y:p.y+Math.sin(a)*35*u,width:80*u*q,height:23*u,rotation:a+Math.PI/2,alpha:fade*.8});}
 }else if(s.kind==='dome'||s.ultimate&&s.support){
  c.save();c.globalAlpha=fade*.65;c.strokeStyle=s.color[0];c.fillStyle=s.color[0]+'0a';c.lineWidth=2*u;c.beginPath();c.moveTo(p.x-60*u,p.ground);c.bezierCurveTo(p.x-65*u,p.ground-150*u,p.x+65*u,p.ground-150*u,p.x+60*u,p.ground);c.closePath();c.fill();c.stroke();c.restore();
  drawSkillPart(c,s,3,time,clamp(age/800),{x:p.x,y:p.ground-60*u,width:175*u,height:155*u,alpha:fade*.5});
 }else return;flags.construct++;
}
export function impactSize(s,age,u=1){const peak=s.ultimate?700:s.support?260:s.tier>=3?560:s.tier>=2?480:420,start=s.support?85:110;return (start+(1-Math.exp(-Math.max(0,age)/55))*(peak-start))*u;}
function arrival(c,s,time,event,scene,u,flags){
 const f=sampleSkillEvent(time,event.impact,s.travel),p=scene.targets[event.target],ground=['eruption','wall','heal','dome'].includes(s.kind),y=ground?p.ground-8*u:p.y;
 if(f.impacting){const age=f.impactAge,t=age/360,size=impactSize(s,age,u),fade=Math.pow(1-t,1.5);
  // Ground bursts grow upward from the contact plane, keeping the complete
  // flower/fault silhouette above the floor canvas instead of cropping half.
  const burstY=ground?p.ground-size*.325:y;
  drawSkillPart(c,s,2,time,t,{x:p.x,y:burstY,width:size,height:ground?size*.65:size,alpha:fade});
  ellipse(c,p.x,y,(20+age*.55)*u,(ground?8+age*.15:20+age*.37)*u,s.color[1],fade*.7,3*u);glow(c,p.x,y,(s.support?30:65)*u,s.color[0],Math.max(0,1-age/95)*.24);if(!s.ultimate)fragments(c,s,{x:p.x,y},t,fade,u);flags.impact++;
 }
 construct(c,s,time,p,f.impactAge,u,flags);
 if(f.lingering){const t=f.residueAge/750,fade=Math.pow(1-t,1.35),x=p.x+Math.sin(time*.001+event.target)*15*u,up=s.kind==='stone'||s.kind==='eruption'?8:32;
  drawSkillPart(c,s,3,time,t,{x,y:(ground?p.ground-60*u:y)-up*t*u,width:(190+135*t)*u,height:(ground?110:180)*u,alpha:fade*.7,rotation:Math.sin(t*2)*.12});flags.residue++;
 }
}
// Pure scene painter, also used by the phase-by-phase preview and tests.
export function renderSkillPhases(c,s,time,scene,{reduced=false}={}){
 const flags={charge:0,release:0,flight:0,impact:0,construct:0,residue:0};if(reduced||!Number.isFinite(time)||!scene.events.length)return flags;
 const first=Math.min(...scene.events.map(e=>e.impact)),u=Math.max(.45,Math.min(1.5,Math.min(scene.source.width,scene.source.height)/256));
 const launches=[...new Set(scene.events.map(e=>e.impact-s.travel))];for(const launch of launches)charge(c,s,time,launch,scene,first,u,flags);
 curatorStage(c,s,time,scene,first,u,flags);
 scene.events.forEach((event,i)=>{travel(c,s,time,event,i,scene,first,u,flags);arrival(c,s,time,event,scene,u,flags);});return flags;
}
