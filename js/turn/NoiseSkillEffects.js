import {drawEffectAccent} from './EffectAssetMaterials.js';
import {CAST_IDS} from '../data/NewCast.js';

// Needle, crescent, ring, pillar, cross, fan, shell, serpent.
const scores={
 seohwi:[0,1,3,7],ara:[0,5,7,4],maru:[4,1,3,5],
 yunseo:[0,2,4,3],rosette:[7,2,5,6],mongdol:[4,6,3,2],
 sion:[0,1,3,4],hayeon:[0,5,2,3],geom:[0,4,5,3],taeon:[1,6,2,3],
};
const clamp=x=>Math.max(0,Math.min(1,x));
export function drawCasterWaves(ctx,profile,time,foot,r,launch){
 const interval=Math.min(48,Math.max(24,launch/5)),life=interval*2.25;
 if(time<0||time>=interval*4+life)return;
 ctx.save();
 ctx.translate(foot.x,foot.y);
 // Rotate in ground coordinates, then project the ground onto the screen.
 ctx.scale(1,.27);
 for(let i=0;i<5;i++){
  const q=(time-i*interval)/life;
  if(q<=0||q>=1)continue;
  const size=r*(.70+.14*i+1.65*(1-(1-q)**2));
  drawEffectAccent(ctx,profile,'noise-ring',time,.14+q*.72,{
   width:size,height:size,rotation:i*.95-q*1.5,alpha:Math.sin(Math.PI*q)**.7*.88,
  });
 }
 ctx.restore();
}
export function drawNoiseSkill(ctx,{id,profile,tier,time,age,launch,impact,source,target,r,ground,angle}){
 const rosterId=id==='ara'||id==='maru'?'ara-maru':id;
 if(!CAST_IDS.includes(rosterId)||!scores[id])return;
 const shape=scores[id][tier-1];
 const draw=(mode,x,y,width,height,rotation,phase,alpha)=>
  drawEffectAccent(ctx,profile,mode,time,phase,{x,y,width,height,rotation,alpha});
 if(time<launch){
  const q=clamp(time/Math.max(launch,1));
  if(tier>=3)draw('noise-shell',source.x,source.y,r*1.48,r*1.58,0,.15+q*.16,q*.65);
  return;
 }
 if(age<0){
  const q=clamp((time-launch)/Math.max(1,impact-launch));
  const x=source.x+(target.x-source.x)*q,y=source.y+(target.y-source.y)*q;
  const count=tier===2?2:tier===3?3:1;
  for(let i=0;i<count;i++){
   const offset=(i-(count-1)/2)*r*.42*Math.sin(Math.PI*q);
   draw(shape===3?'noise-needle':modes[shape],x,y+offset,r*(tier===1?2.25:2.85),r*(tier===1?.57:1.38),angle+offset/r*.24,.16+q*.2,.83);
  }
  return;
 }
 const p=age/640;
 if(p>=1)return;
 const rise=clamp((age+15)/110);
 const intensity=(.55+.45*rise)*(1-.29*p);
 const reach=r*(1.65+rise*(tier===4?2.15:1));
 const y=shape===3?ground-reach*.64:target.y;
 draw(modes[shape],target.x,y,shape===3?reach*.78:reach,shape===3?reach*1.55:reach*.87,shape===0?angle:0,.065+p*.93,intensity);
 if(tier>=3)draw('noise-ring',target.x,ground,reach*1.24,reach*.31,0,.1+p*.89,.76);
 if(tier===4)draw('noise-fan',target.x,y,reach*1.32,reach*.78,-.14,.09+p*.9,intensity*.58);
}
const modes=['noise-needle','noise-crescent','noise-ring','noise-pillar','noise-cross','noise-fan','noise-shell','noise-serpent'];
