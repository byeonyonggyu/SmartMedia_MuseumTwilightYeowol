import {skillPhaseSpec} from './SkillPhaseData.js';
import {loadSkillPhases} from './SkillPhaseShader.js';
import {renderSkillPhases} from './SkillPhaseSequence.js';
import {fittedPoint} from './BattleGrounding.js';
import {meleeContact} from './MeleePlan.js';
export function mountCardSkillSequence(root,source,targets,profile,command,hit=380,{groups=null}={}){
 const floor=root.querySelector('.battle-floor');if(!floor||!source||!targets.length)return null;
 const spec=skillPhaseSpec(command,profile),canvas=document.createElement('canvas');canvas.className='card-skill-sequence skill-phases-v4';canvas.dataset.cardSkill=command;canvas.dataset.cardShape=spec.shape;canvas.dataset.phaseOwner=spec.owner;canvas.dataset.vfxPhases='';floor.append(canvas);
 canvas.dataset.phaseRow=String(spec.row);loadSkillPhases(spec.owner).catch(()=>{});const c=canvas.getContext('2d'),events=(groups||targets.map(el=>({el,times:[hit]}))).flatMap((g,i)=>g.times.map(impact=>({target:i,impact})));let snapshot={};
 function scene(){
  const b=floor.getBoundingClientRect(),r=source.getBoundingClientRect(),sceneSource={left:r.left-b.left,top:r.top-b.top,width:r.width,height:r.height};if(canvas.width!==Math.round(b.width))canvas.width=Math.round(b.width);if(canvas.height!==Math.round(b.height))canvas.height=Math.round(b.height);
  return {source:sceneSource,targets:targets.map(el=>{
   const r=el.getBoundingClientRect(),w=el.naturalWidth||el.width||512,h=el.naturalHeight||el.height||512,core=fittedPoint(r,w,h,w*Number(el.dataset.coreX??.5),h*Number(el.dataset.coreY??.43)),ratio=parseFloat(el.style.getPropertyValue('--idle-foot'))/100,foot=fittedPoint(r,w,h,w*.5,h*494/512);
   const ground=Number.isFinite(ratio)?r.top+r.height*ratio:foot.y,contact=spec.melee&&spec.kind!=='eruption'?meleeContact(core,r.width,Math.min(sceneSource.width,sceneSource.height),ground):core;
   return {x:contact.x-b.left,y:contact.y-b.top,ground:ground-b.top};
  }),events};
 }
 return {get snapshot(){return snapshot;},draw(time,reduced){const layout=scene();c.clearRect(0,0,canvas.width,canvas.height);snapshot=renderSkillPhases(c,spec,time,layout,{reduced});canvas.dataset.vfxPhases=Object.entries(snapshot).filter(([,n])=>n>0).map(([k])=>k).join(',');canvas.dataset.phaseCounts=JSON.stringify(snapshot);if(canvas.dataset.phaseBackend==='webgl')canvas.dataset.cardVfxBackend='webgl';},dispose(){canvas.remove();}};
}
