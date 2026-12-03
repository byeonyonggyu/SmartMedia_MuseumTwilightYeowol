import {meleeConfig,meleeState,meleeContact,meleeDistance} from './MeleePlan.js';
import {paintMeleeTravel} from './MeleeTravelSprites.js';
import {castSpriteId} from './NewCastSprites.js';
import {fittedPoint} from './BattleGrounding.js';
export function mountMeleeChoreography(root,node,effect,impacts,{reduced=false}={}){
 if(reduced||!node||effect?.enemy)return null;
 const id=castSpriteId(node.dataset.hero,node.dataset.form),config=meleeConfig(effect.command,id),actor=node.closest?.('.party-actor');if(!config||!actor)return null;
 const enemies=[...root.querySelectorAll('[data-target]')],target=(enemies.find(el=>el.dataset.target===effect.target)||enemies[0])?.querySelector('.enemy-art'),floor=root.querySelector('.battle-floor');if(!target||!floor)return null;
 let lastX=0,lastTime=-1,disposed=false,state=meleeState(0,config,impacts);const dust=[];
 const canvas=document.createElement('canvas');canvas.className='melee-dash-trail';floor.append(canvas);const c=canvas.getContext('2d');
 actor.dataset.meleeActive='true';root.classList.add('melee-sequence');
 return {get state(){return state;},update(time){
  if(disposed)return;if(time<lastTime)dust.length=0;lastTime=time;state=meleeState(time,config,impacts);
  const scene=root.getBoundingClientRect(),sx=scene.width/root.clientWidth||1,r=node.getBoundingClientRect(),b=target.getBoundingClientRect(),w=target.naturalWidth||512,h=target.naturalHeight||512;
  const foot=fittedPoint(r,512,512,256,494),core=fittedPoint(b,w,h,w*Number(target.dataset.coreX??.5),h*Number(target.dataset.coreY??.43)),footRatio=parseFloat(target.style.getPropertyValue('--idle-foot'))/100,ground=Number.isFinite(footRatio)?b.top+b.height*footRatio:b.bottom;
  const size=Math.min(r.width,r.height),contact=meleeContact(core,b.width,size,ground),origin={x:foot.x-lastX*sx,y:foot.y},goal=meleeDistance(origin,contact,size,config)/sx;
  lastX=goal*state.progress;actor.style.setProperty('--melee-x',lastX+'px');actor.dataset.meleePhase=state.phase;actor.dataset.meleeOffset=String(lastX);actor.dataset.meleeGoal=String(goal);
  const f=floor.getBoundingClientRect();if(canvas.width!==Math.round(f.width))canvas.width=Math.round(f.width);if(canvas.height!==Math.round(f.height))canvas.height=Math.round(f.height);c.clearRect(0,0,canvas.width,canvas.height);
  if(state.phase==='advance'||state.phase==='retreat')dust.push({x:origin.x+lastX*sx-f.left,y:foot.y-f.top,t:time});
  while(dust.length&&time-dust[0].t>220)dust.shift();
  c.save();c.strokeStyle=id==='seohwi'?'#63dfff':'#ddbd88';c.lineWidth=2;for(const p of dust){const age=(time-p.t)/220;c.globalAlpha=(1-age)*.22;c.beginPath();c.ellipse(p.x,p.y-3-age*7,9+age*14,2+age*3,0,0,7);c.stroke();}c.restore();
 },paint(){return !disposed&&paintMeleeTravel(node,id,state);},dispose(){if(disposed)return;disposed=true;actor.style.removeProperty('--melee-x');delete actor.dataset.meleeActive;delete actor.dataset.meleePhase;delete actor.dataset.meleeOffset;delete actor.dataset.meleeGoal;delete node.dataset.meleeTravelFrame;canvas.remove();root.classList.remove('melee-sequence');}};
}
