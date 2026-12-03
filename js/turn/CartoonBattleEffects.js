import {HERO_CARDS} from './data.js';
import {drawNoiseSkill,drawCasterWaves} from './NoiseSkillEffects.js';
import {makeBattleParticles} from './BattleParticles.js';
import {skillPhaseSpec} from './SkillPhaseData.js';
import {sourcePoint} from './SkillPhaseSequence.js';
import {heroVfxProfile} from './VfxProfiles.js';
import {castSpriteId} from './NewCastSprites.js';
import {drawEffectAccent,legacyAccentProfile} from './EffectAssetMaterials.js';

const sprites=new Map(), frames=new WeakMap(), effects=new WeakMap(), masks=new WeakMap();
function load(path){
 if(!sprites.has(path)){const image=new Image();image.src=path;sprites.set(path,image);}
 return sprites.get(path);
}
const ready=image=>image.complete&&image.naturalWidth>0;
export function preloadPaintedCombat(actor){
 if(typeof Image==='undefined')return;
 const {hero,form}=actor.dataset;
 const ids=hero==='ara-maru'?['ara','maru']:[castSpriteId(hero,form)];
 for(const id of ids)load('./assets/painted-combat/'+id+'.png');
 for(const file of ['Eff_Charge_01.png','Eff_GroundSlash_01.png','FXT_GlowFlame.png'])
  load('./assets/EffectAsset/Texture/'+file);
}
function bounds(canvas){
 const {width,height}=canvas;
 const pixels=canvas.getContext('2d').getImageData(0,0,width,height).data;
 let l=width,t=height,r=0,b=0;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(pixels[(y*width+x)*4+3]>90){
  l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x+1);b=Math.max(b,y+1);
 }
 return b?{l,t,r,b}:null;
}
function poseOf(image,index){
 if(!frames.has(image))frames.set(image,[]);
 const cells=frames.get(image);
 if(!cells[index]){
  const canvas=document.createElement('canvas');
  canvas.width=Math.floor(image.width/3);canvas.height=Math.floor(image.height/2);
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(image,canvas.width*index,0,canvas.width,canvas.height,0,0,canvas.width,canvas.height);
  const {width,height}=canvas;
  const data=ctx.getImageData(0,0,width,height);
  // Some exports carry a translucent matte around the opaque figure.
  // Sample the margin and narrow alpha coverage only when that matte is present.
  const margin=[];
  for(let y=8;y<height-8;y+=8)for(const x of [8,16,width-17,width-9]){
   margin.push(data.data[(y*width+x)*4+3]);
  }
  margin.sort((a,b)=>a-b);
  const matte=margin[Math.floor(margin.length*.84)];
  if(matte>30){
   const threshold=Math.min(240,matte+9);
   for(let i=3;i<data.data.length;i+=4)data.data[i]=255*clamp((data.data[i]-threshold)/Math.min(18,250-threshold));
   ctx.putImageData(data,0,0);
  }
  const box=bounds(canvas);
  const clean=box&&box.l>2&&box.t>2&&box.r<canvas.width-2&&box.b<canvas.height-2;
  cells[index]={canvas,box:clean?box:null};
 }
 return cells[index];
}
function effectOf(image,index){
 if(!effects.has(image))effects.set(image,[]);
 const cells=effects.get(image);
 if(!cells[index]){
  const canvas=document.createElement('canvas');
  const w=canvas.width=Math.floor(image.width/3),h=canvas.height=Math.floor(image.height/2);
  const ctx=canvas.getContext('2d');
  ctx.drawImage(image,w*index,h,w,h,0,0,w,h);
  const data=ctx.getImageData(0,0,w,h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=(y*w+x)*4;
   const edge=clamp(Math.min(x,w-x-1,y,h-y-1)/(Math.min(w,h)*.13));
   const brightness=Math.max(data.data[i],data.data[i+1],data.data[i+2]);
   const chroma=brightness-Math.min(data.data[i],data.data[i+1],data.data[i+2]);
   const core=clamp(1-Math.hypot(x/w-.5,y/h-.5)*3);
   data.data[i+3]*=edge**1.7*clamp((brightness-45)/125)*Math.max(core,clamp(chroma/65));
  }
  ctx.putImageData(data,0,0);
  cells[index]=canvas;
 }
 return cells[index];
}
function lightMask(image){
 if(masks.has(image))return masks.get(image);
 const canvas=document.createElement('canvas');
 canvas.width=Math.min(image.width,512);canvas.height=Math.min(image.height,512);
 const ctx=canvas.getContext('2d');
 ctx.drawImage(image,0,0,canvas.width,canvas.height);
 const data=ctx.getImageData(0,0,canvas.width,canvas.height);
 for(let i=0;i<data.data.length;i+=4){
  const light=Math.max(data.data[i],data.data[i+1],data.data[i+2])/255;
  data.data[i+3]*=light**2.4;
 }
 ctx.putImageData(data,0,0);
 masks.set(image,canvas);
 return canvas;
}
const clamp=n=>Math.max(0,Math.min(1,n));
export function mountCartoonBattleEffects(root,actor,effect,hit,reduced){
 if(reduced||!actor||!effect||effect.enemy||typeof document==='undefined')return null;
 const profile=heroVfxProfile(effect.command,{form:actor.dataset.form,ultimate:effect.ultimate})||legacyAccentProfile(effect.command);
 if(!profile)return null;
 const canvas=document.createElement('canvas');
 canvas.className='cartoon-battle-effects';
 canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:19';
 root.append(canvas);
 const ctx=canvas.getContext('2d');
 const tier=effect.ultimate?4:HERO_CARDS.find(card=>card.id===effect.command)?.cost??profile.tier;
 const support=effect.side==='party';
 const groundBurst=!support&&['seohwi','mongdol','raon','jeomdong'].includes(profile.hero)&&tier>=2;
 const electric=['sion','yunseo','hwayu'].includes(profile.hero);
 const id=castSpriteId(actor.dataset.hero,actor.dataset.form);
 const particles=makeBattleParticles(id,profile,tier,support);
 const spec=skillPhaseSpec(effect.command,profile);
 const atlas=load('./assets/painted-combat/'+id+'.png');
 const texture=name=>load('./assets/EffectAsset/Texture/'+name);
 const slash=texture('Eff_GroundSlash_01.png'),star=texture('FXT_GlowFlame.png');
 let standing;
 const paint=(image,x,y,w,h,rotation,alpha,cell=null)=>{
  if(!ready(image)||alpha<=0)return;
  ctx.save();ctx.translate(x,y);ctx.rotate(rotation);ctx.globalAlpha=alpha;
  ctx.globalCompositeOperation='lighter';
  if(cell===null)ctx.drawImage(lightMask(image),-w/2,-h/2,w,h);
  else{ctx.drawImage(effectOf(image,cell),-w/2,-h/2,w,h);canvas.dataset.paintedEffect=String(cell);}
  ctx.restore();
 };
 let look='';
 function grade(next){
  if(look===next)return;
  look=next;
  if(next)root.dataset.ultimateGrade=next;
  else delete root.dataset.ultimateGrade;
 }

 return {
  ready:Promise.allSettled([atlas,slash,star].map(image=>image.decode())),
  draw(time,impact=hit){
   const box=root.getBoundingClientRect();
   if(!box.width||!box.height)return;
   const w=root.clientWidth,h=root.clientHeight;
   if(canvas.width!==w)canvas.width=w;
   if(canvas.height!==h)canvas.height=h;
   ctx.clearRect(0,0,w,h);
   const size=Math.min(w/1150,h/690),r=(65+tier*22)*size;
   const local=(node,fx,fy)=>{
    const b=node.getBoundingClientRect();
    return {x:(b.left-box.left+b.width*fx)*w/box.width,y:(b.top-box.top+b.height*fy)*h/box.height};
   };
   const source=local(actor,.64,.48);
   const foot=local(actor,.5,parseFloat(actor.style.getPropertyValue('--idle-foot'))/100||.93);
   const targets=[...root.querySelectorAll('[data-target]')];
   const selected=targets.find(n=>n.dataset.target===effect.target)||targets[0];
   const target=support?source:selected?local(selected.querySelector('.enemy-art')||selected,.5,.45):source;
   const age=time-impact,launch=Math.max(0,impact-(spec.travel||200));
   const frame=actor.getBoundingClientRect();
   const sceneSource={left:(frame.left-box.left)*w/box.width,top:(frame.top-box.top)*h/box.height,width:frame.width*w/box.width,height:frame.height*h/box.height};
   const emitter=groundBurst&&tier===3?foot:sourcePoint(spec,Math.min(time,launch),impact,{source:sceneSource});
   const angle=Math.atan2(target.y-source.y,target.x-source.x);
   canvas.dataset.effectPhase=age>=0?'impact':time<launch?'charge':'release';
   const phase=time<launch?0:age<0?1:2;
   if(ready(atlas)&&age<225){
    standing??=bounds(actor);
    const pose=poseOf(atlas,phase);
    if(standing&&pose.box){
     const scale=(standing.b-standing.t)/(pose.box.b-pose.box.t);
     const x=(standing.l+standing.r-(pose.box.l+pose.box.r)*scale)/2;
     const sprite=actor.getContext('2d');
     sprite.clearRect(0,0,actor.width,actor.height);
     sprite.drawImage(pose.canvas,x,standing.b-pose.box.b*scale,pose.canvas.width*scale,pose.canvas.height*scale);
     canvas.dataset.paintedPose=String(phase);
    }
   }
   if(tier===4){
    grade(age>=0&&age<115?'impact':age>=115&&age<285?'recovery':age<0&&age>=-180?'dim':'');
    if(look==='impact')canvas.dataset.impactFrame='shown';
   }
   if(phase===0){
    const q=clamp(time/Math.max(launch,1));
    paint(atlas,emitter.x,emitter.y,r*(1+q*.7),r*(1+q*.7),0,.22+q*.72,0);
    drawEffectAccent(ctx,profile,'star',time,.12+q*.22,{...emitter,width:r*(.45+q*.65),alpha:.8});
   }else if(phase===1){
    const q=clamp((time-launch)/Math.max(1,impact-launch));
    const x=emitter.x+(target.x-emitter.x)*q,y=emitter.y+(target.y-emitter.y)*q;
    paint(atlas,x,y,r*2.45,r*2.1,angle,.96,1);
    if(/slash|strike|moon/.test(effect.command)&&!['sion','geom','hayeon'].includes(id))paint(slash,x,y,r*2.65,r*.8,angle,.52);
    drawEffectAccent(ctx,profile,'flow',time,.21,{x,y,width:r*2.4,height:r*.58,rotation:angle,alpha:.84});
   }else if(age<620){
    const q=clamp(age/620),reach=r*(1.25+q*.7);
    const burstY=groundBurst?h*.70-reach*.73:target.y;
    paint(atlas,target.x,burstY,reach*2.5,reach*2.5,0,(1-q)**1.4,2);
    if(electric)drawEffectAccent(ctx,profile,'electric',time,.05+q*.9,{x:target.x,y:burstY,width:reach*2.2,height:reach*1.4,alpha:.65});
    if(!particles)for(let i=0;i<6+tier*2;i++){
     const a=i*2.39996,d=reach*(.3+q)*(1+i%4*.15);
     paint(star,target.x+Math.cos(a)*d,target.y+Math.sin(a)*d*.72,r*.38*(1-q),r*.13,a,(1-q)*.82);
    }
    if(!particles)drawEffectAccent(ctx,profile,'smoke',time,.09+q*.88,{x:target.x,y:target.y-q*r*.35,width:reach*1.8,height:reach*1.15,alpha:.52});
   }
   if(particles)canvas.dataset.particleCount=String(particles(ctx,{time,launch,hit:impact,source:emitter,foot,target,angle,scale:size}));
   drawCasterWaves(ctx,profile,time,foot,r,launch);
   drawNoiseSkill(ctx,{id,profile,tier,time,age,launch,impact,source:emitter,target,r,ground:support?foot.y:h*.70,angle});
  },
  dispose(){grade('');canvas.remove();},
 };
}

