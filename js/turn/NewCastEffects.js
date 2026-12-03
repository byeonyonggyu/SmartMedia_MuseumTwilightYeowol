import {mountCardSkillSequence} from './CardSkillSequence.js';
import {heroVfxProfile} from './VfxProfiles.js';
import {drawCombatVfx} from './CombatVfx.js';
import {curatorSkill} from './CuratorSkillDesigns.js';
import {skillPhaseSpec} from './SkillPhaseData.js';
import {renderSkillPhases} from './SkillPhaseSequence.js';
export function castEffectProfile(command,ultimate=false,form='maru'){const p=heroVfxProfile(command,{ultimate,form});if(p&&command==='rosette-tea')p.color=['#6fd367','#fff1a0'];if(p&&command==='ara-maru-guard')p.color=['#4aa8ff','#d9ffff'];return p;}
export function drawNewCastEffect(canvas,command,time,options={}){
 const profile=castEffectProfile(command,options.ultimate,options.form);
 if(profile&&curatorSkill(command)&&canvas?.getContext){const c=canvas.getContext('2d');c.clearRect(0,0,canvas.width,canvas.height);const spec=skillPhaseSpec(command,profile),hits=options.hitTimes?.length?options.hitTimes:[380];renderSkillPhases(c,spec,time,{source:{left:-canvas.width*.4,top:canvas.height*.25,width:canvas.width*.5,height:canvas.height*.5},targets:[{x:canvas.width*.5,y:canvas.height*.45,ground:canvas.height*.76}],events:hits.map(impact=>({target:0,impact}))},{reduced:options.reduced});return true;}
 return drawCombatVfx(canvas,profile,time,{...options,duo:command?.startsWith('ara-maru-')&&profile?.ultimate});
}

export function mountCastEffectTargets(root,primary,effect,times){
 const form=root.querySelector?.(`[data-sheet-actor="${effect?.actor}"]`)?.dataset.form||'maru';
 const p=castEffectProfile(effect?.command,effect?.ultimate,form),floor=root.querySelector?.('.battle-floor');
 if(!p||!floor||!primary?.getContext||typeof document==='undefined')return null;
 const box=floor.getBoundingClientRect(),groups=[];
 if(effect.side==='party'){
  for(const el of root.querySelectorAll('.party-actor:not(.fallen) .battle-sprite'))groups.push({el,times:[times[0]||380]});
 }else{
  const byTarget=new Map();(effect.beats||[]).forEach((beat,i)=>{if(!beat.target)return;if(!byTarget.has(beat.target))byTarget.set(beat.target,[]);byTarget.get(beat.target).push(times[i]??times[0]);});
  for(const [id,beats] of byTarget){const el=[...root.querySelectorAll('[data-target]')].find(n=>n.dataset.target===id)?.querySelector('.enemy-art');if(el)groups.push({el,times:beats});}
 }
 if(!groups.length)return null;
 root.classList.add('cast-sequence');primary.style.visibility='hidden';
 const source=root.querySelector(`[data-sheet-actor="${effect.actor}"]`),sequence=mountCardSkillSequence(root,source,groups.map(g=>g.el),p,effect.command,times[0]||380,{groups});
 return {get snapshot(){return sequence?.snapshot;},draw(time,reduced){sequence?.draw(time,reduced);},dispose(){sequence?.dispose();primary.style.visibility='';root.classList.remove('cast-sequence');}};
}
