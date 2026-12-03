import {mountCartoonBattleEffects,preloadPaintedCombat} from './CartoonBattleEffects.js';
import {mountSionEffectAccents,mountLegacyEffectAccents,legacyAccentProfile} from './EffectAssetMaterials.js';
import {releaseOriginalMotions} from './OriginalBattleRig.js';
import {loadBattleMotion} from './BattleMotionSheets.js';
import {mountMeleeChoreography} from './MeleeChoreography.js';
import {meleeConfig} from './MeleePlan.js';
import {loadMeleeTravel} from './MeleeTravelSprites.js';
import {loadCardMotion,preloadCardMotions,paintCardAttack} from './CardAttackMotion.js';
import {loadSkillPhases} from './SkillPhaseShader.js';
import {skillVisualHitTimes} from './SkillPhaseData.js';
import {mountEnemyVfxTargets,preloadVfxTextures} from './CombatVfx.js';
import {mountCharacterIdle,paintCharacterRig} from './CharacterIdle.js';
import {drawEnemyEffect} from './EnemyEffectFrames.js';
import {drawIllustratedPose} from './IllustratedSheets.js';
import {CAST_IDS} from '../data/NewCast.js';
import {newCastFrame,castSpriteId} from './NewCastSprites.js';
import {drawNewCastEffect,mountCastEffectTargets} from './NewCastEffects.js';
import {SkillSequenceDirector, SION_SEQUENCES, sionTier} from './SkillSequenceDirector.js';
import {SionWebGLLayer} from './SionWebGLLayer.js';
// Actual painted poses, curated in action order; no repeated four-frame loop.
const clip=poses=>[...poses.map((pose,i)=>[i*70,pose]),[840,0]];
export const CLIPS = {
 'mirror-shot':clip([0,1,2,3,4,5,8,9,10,11,12,13]),
 'porcelain-shot':clip([0,1,2,3,4,5,6,7,8,9,10,11]),
 'moon-cut':clip([21,22,23,24,16,17,18,25,26,19,20,0]),
 'petal-bloom':clip([12,13,14,15,18,19,20,21,16,22,17,23]),
 'mirror-burst':clip([0,35,36,28,29,30,31,32,33,37,38,34]),
 'chime-wave':clip([24,25,26,27,28,29,30,31,32,33,34,0])
};
export const HERO_CLIPS={
 sion:{'mirror-shot':clip([0,4,5,6,7,0]),'moon-cut':clip([0,8,9,10,11,0]),'mirror-burst':clip([0,12,13,14,15,0])},
 hayeon:{'porcelain-shot':clip([0,4,5,6,7,0]),'petal-bloom':clip([0,8,9,10,11,0]),'chime-wave':clip([0,12,13,14,15,0])},
 geom:{'sword-cut':clip([0,4,5,6,7,15]),'sword-rush':clip([0,4,5,6,7,8,9,10,11,15]),'sword-sundering':clip([0,8,9,10,11,6,7,15])},
 taeon:{'shield-bash':clip([0,4,5,6,7,15]),'bronze-wall':clip([0,8,9,10,11,15]),'bronze-bastion':clip([0,8,9,10,11,12,13,15])}
 ,jeomdong:{'clay-fist':clip([0,4,5,6,7,15]),'kiln-anchor':clip([0,8,9,10,11,15]),'kiln-burst':clip([0,12,13,14,15,0])}
 ,hwayu:{'mirror-ripple':clip([0,4,5,6,7,15]),'moon-reflection':clip([0,8,9,10,11,15]),'royal-anchor':clip([0,12,13,14,15,0])}
 ,raon:{'stone-compass':clip([0,4,5,6,7,15]),'stone-ward':clip([0,8,9,10,11,15]),'stone-quake':clip([0,12,13,14,15,0])}
 ,yeonwoo:{'water-ribbon':clip([0,4,5,6,7,15]),'water-heal':clip([0,8,9,10,11,15]),'water-anchor':clip([0,12,13,14,15,0])}
 ,sera:{'porcelain-thrust':clip([0,4,5,6,7,15]),'glaze-shards':clip([0,8,9,10,11,15]),'kintsugi-storm':clip([0,12,13,14,15,0])}
 ,roen:{'tuning-strike':clip([0,4,5,6,7,15]),'teacup-ward':clip([0,8,9,10,11,15]),'grand-resonance':clip([0,12,13,14,15,0])}
};
CLIPS['relic-cast']=CLIPS['mirror-burst'];
const clipFor=(motion,hero)=>HERO_CLIPS[hero]?.[motion]||CLIPS[motion]||CLIPS['relic-cast'];
const resolvedMotion=(motion,hero)=>motion==='relic-cast'?({sion:'mirror-burst',hayeon:'chime-wave',geom:'sword-sundering',taeon:'bronze-bastion',jeomdong:'kiln-anchor',hwayu:'royal-anchor',raon:'stone-quake',yeonwoo:'water-anchor',sera:'kintsugi-storm',roen:'grand-resonance'}[hero]||'mirror-burst'):motion;
export function poseAt(motion,time,hero){const clip=clipFor(motion,hero);return [...clip].reverse().find(([at])=>time>=at)?.[1]??0;}
export function hitTimes(count){return Array.from({length:count},(_,i)=>280+i*160);}
export const HERO_EFFECT_ROWS={'sion-strike':0,'sion-moon':1,'sion-revelation':2,'hayeon-strike':3,'hayeon-bloom':4,'hayeon-chime':5,'geom-strike':0,'geom-slice':1,'geom-sundering':1,'taeon-strike':2,'taeon-wall':3,'taeon-bastion':3,'jeomdong-strike':0,'jeomdong-ward':0,'jeomdong-kiln':0,'hwayu-strike':1,'hwayu-reflection':1,'hwayu-anchor':1,'raon-strike':0,'raon-ward':0,'raon-quake':0,'yeonwoo-strike':1,'yeonwoo-heal':1,'yeonwoo-anchor':1,'sera-strike':2,'sera-shards':2,'sera-kintsugi':2,'roen-strike':3,'roen-ward':3,'roen-grand':3};
Object.assign(HERO_EFFECT_ROWS,{'taeon-ultimate':3,'geom-ultimate':1,'sion-ultimate':2,'hayeon-ultimate':5,'jeomdong-ultimate':0,'hwayu-ultimate':1,'raon-ultimate':0,'yeonwoo-ultimate':1,'sera-ultimate':2,'roen-ultimate':3});
export function heroEffectCell(row,frame){const edges=[0,175,354,539,708,884,1086],y=edges[row],height=edges[row+1]-y;return {size:`800% ${1086/height*100}%`,position:`${frame*100/7}% ${y/(1086-height)*100}%`};}
export const RELIC_EFFECT_ROWS={onggi:0,stone:1,bronze:2,glaze:3,weight:4,diploma:5,chronicle:6,guard:0,heal:2};
const effectAtlases=new Map();
const ULTIMATE_FX=Object.fromEntries(['taeon','geom','sion','hayeon','jeomdong','hwayu','raon','yeonwoo','sera','roen'].map(id=>[id,`./assets/ultimate-fx-${id}-v1.png`]));
function paintEffect(canvas,url,column,row,rows,edges=null){
 if(!canvas?.getContext||typeof Image==='undefined')return false;
 const ctx=canvas.getContext('2d'),paint=image=>{const w=image.naturalWidth||image.width,h=image.naturalHeight||image.height,cellX0=Math.round(column*w/8),cellX1=Math.round((column+1)*w/8),cellY0=edges?Math.round(edges[row]/edges.at(-1)*h):Math.round(row*h/rows),cellY1=edges?Math.round(edges[row+1]/edges.at(-1)*h):Math.round((row+1)*h/rows),padX=Math.max(2,Math.round((cellX1-cellX0)*.035)),padY=Math.max(2,Math.round((cellY1-cellY0)*.035)),x0=cellX0+padX,x1=cellX1-padX,y0=cellY0+padY,y1=cellY1-padY;ctx.clearRect(0,0,canvas.width,canvas.height);ctx.save();ctx.beginPath();ctx.rect(8,8,canvas.width-16,canvas.height-16);ctx.clip();ctx.drawImage(image,x0,y0,x1-x0,y1-y0,0,0,canvas.width,canvas.height);ctx.restore();};
 let image=effectAtlases.get(url);if(!image){image=new Image();image.decoding='async';image.src=url;effectAtlases.set(url,image);}canvas.dataset.effectCell=`${url}:${column}:${row}`;if(image.complete&&image.naturalWidth)paint(image);else image.addEventListener('load',()=>{if(canvas.dataset.effectCell===`${url}:${column}:${row}`)paint(image);},{once:true});return true;
}
function paintGridEffect(canvas,url,index,columns=4,rows=2){
 if(!canvas?.getContext||typeof Image==='undefined')return false;
 const ctx=canvas.getContext('2d'),key=`${url}:${index}`,paint=image=>{const w=image.naturalWidth||image.width,h=image.naturalHeight||image.height,col=index%columns,row=Math.floor(index/columns),sw=w/columns,sh=h/rows,padX=Math.max(2,Math.round(sw*.04)),padY=Math.max(2,Math.round(sh*.04));ctx.clearRect(0,0,canvas.width,canvas.height);ctx.save();ctx.beginPath();ctx.rect(8,8,canvas.width-16,canvas.height-16);ctx.clip();ctx.drawImage(image,col*sw+padX,row*sh+padY,sw-padX*2,sh-padY*2,0,0,canvas.width,canvas.height);ctx.restore();};
 let image=effectAtlases.get(url);if(!image){image=new Image();image.decoding='async';image.src=url;effectAtlases.set(url,image);}canvas.dataset.effectCell=key;if(image.complete&&image.naturalWidth)paint(image);else image.addEventListener('load',()=>{if(canvas.dataset.effectCell===key)paint(image);},{once:true});return true;
}
export function effectFrame(time,lastHit=280){return time<280?Math.max(0,Math.floor(time/70)):Math.min(7,4+Math.floor(Math.max(0,time-lastHit)/70));}
export function sheetCell(index,columns=4,rows=5){return `${index%columns*100/(columns-1)}% ${Math.floor(index/columns)*100/(rows-1)}%`;}
export function effectRow(command,stage=0){return ({'sion-strike':0,'sion-moon':1,'sion-revelation':0,'hayeon-strike':2,'hayeon-bloom':2,'hayeon-chime':3,onggi:4,stone:5,bronze:5,glaze:2,weight:5,diploma:3,chronicle:0})[command]??[4,5,5,2,3,0][stage];}

export function ordinarySionFrame(t,tier,hit=280){
 const sequence=SION_SEQUENCES[tier],time=t<hit?t/hit*sequence.impact:sequence.impact+(t-hit)/1000;
 const age=t<hit?-1:(t-hit)/1000;
 return {tier,sequence,time:Math.min(time,sequence.duration),age,actorTime:t/1000,whiteFlash:age>=0&&age<sequence.flash,whiteout:false,dim:0,desaturation:0,inversion:false,shock:-1,trauma:0,cutin:false,vignette:0,finished:time>sequence.duration};
}
export class BattleAnimator {
 constructor(root,{reduced=false,sionEffects='shader',raf=fn=>requestAnimationFrame(fn),cancel=id=>cancelAnimationFrame(id)}={}){this.root=root;this.reduced=reduced;this.sionEffects=sionEffects;this.raf=raf;this.cancel=cancel;this.id=null;this.stopped=false;if(typeof Image!=='undefined')preloadVfxTextures().catch(()=>{});}
 frame(node,cell,rows=4,next=cell,mix=0){if(node?.getContext){if(node.dataset.frame!==String(cell)||mix>0||node.dataset.blending==='true')drawIllustratedPose(node,cell,next,mix);node.dataset.blending=String(mix>0);}else if(node)node.style.backgroundPosition=sheetCell(cell,4,rows);}
 start(effect=null,onImpact=()=>{},onDone=()=>{},onStart=()=>{}){
  const sionActor=[...this.root.querySelectorAll('[data-sheet-actor]')].find(el=>Number(el.dataset.sheetActor)===effect?.actor&&el.dataset.hero==='sion'&&!CAST_IDS.includes(el.dataset.hero));
  if(this.sionEffects!=='sheet'&&this.root.dataset?.sionEffects!=='sheet'&&sionActor&&effect?.ultimate&&sionTier(effect?.command)!==null&&!effect?.enemy&&typeof document!=='undefined'&&document.createElement&&this.root.querySelector('.battle-floor')){
   onStart();this.startSion(effect,sionActor,onImpact,onDone);return;
  }
  let start=null,next=0;const hits=effect?.beats||[],times=skillVisualHitTimes(effect),duration=effect?.ultimate?2350:CAST_IDS.some(id=>effect?.command?.startsWith(id+'-'))?Math.max(1180,(times.at(-1)||380)+900):effect?.enemy&&effect.variant===3?1060:Math.max(effect?.cinematic?1260:920,(times.at(-1)||280)+(effect?.cinematic?520:350));
  const actors=[...this.root.querySelectorAll('[data-sheet-actor]')],fx=this.root.querySelector('.sheet-effect');
  actors.forEach(preloadPaintedCombat);
  preloadCardMotions(actors.filter(el=>CAST_IDS.includes(el.dataset.hero)).flatMap(el=>el.dataset.hero==='ara-maru'?['ara','maru']:[el.dataset.hero])).catch(()=>{});
  let attackReady=true;const attacker=actors.find(el=>Number(el.dataset.sheetActor)===effect?.actor);
  if(effect&&!effect.enemy&&!this.reduced&&attacker&&CAST_IDS.includes(attacker.dataset.hero)&&typeof Image!=='undefined'){attackReady=false;Promise.all([effect.ultimate?loadBattleMotion(castSpriteId(attacker.dataset.hero,attacker.dataset.form)):loadCardMotion(castSpriteId(attacker.dataset.hero,attacker.dataset.form)),loadSkillPhases(attacker.dataset.hero),meleeConfig(effect.command,castSpriteId(attacker.dataset.hero,attacker.dataset.form))?loadMeleeTravel(castSpriteId(attacker.dataset.hero,attacker.dataset.form)):Promise.resolve()]).then(()=>{attackReady=true;},()=>{attackReady=true;});}
  const legacyProfile=legacyAccentProfile(effect?.command);if(legacyProfile&&attacker&&!this.reduced){const targets=effect.side==='party'?actors:[...this.root.querySelectorAll('.enemy-art')];this.legacyAssetLayer=mountLegacyEffectAccents(this.root.querySelector('.battle-floor'),attacker,targets,legacyProfile,times[0]||280);}
  if(!effect){actors.forEach(el=>this.frame(el,0));this.idleDispose=mountCharacterIdle(this.root,{raf:this.raf,cancel:this.cancel,reduced:this.reduced});return;}
  if(sionActor&&!effect.ultimate&&this.sionEffects!=='sheet'&&this.root.dataset?.sionEffects!=='sheet'&&sionTier(effect.command)!==null&&typeof document!=='undefined'&&this.root.querySelector('.battle-floor')){
   this.ordinarySionLayer=new SionWebGLLayer(this.root.querySelector('.battle-floor'),{caster:sionActor,targets:[...this.root.querySelectorAll('[data-target]')].filter(n=>(effect.beats||[]).some(b=>b.target===n.dataset.target)||n.dataset.target===effect.target).map(n=>n.querySelector('.enemy-art')).filter(Boolean),effectsOnly:true});this.root.classList.add('sion-sequence-active');
  }
  this.root.classList?.toggle('cinematic-focus',Boolean(effect.cinematic));
  this.root.classList?.toggle('basic-lunge',Boolean(effect.role==='attack'&&!effect.cinematic));
  if(fx&&effect?.target&&!effect.enemy&&effect.side!=='party'){
   const floor=this.root.querySelector('.battle-floor'),target=[...this.root.querySelectorAll('[data-target]')].find(el=>el.dataset.target===effect.target);
   if(floor&&target){
    const visual=target.querySelector?.('.enemy-art')||target,a=visual.getBoundingClientRect(),b=floor.getBoundingClientRect();
    // Aim at the torso/core rather than the visual cell midpoint, which sits too low
    // because enemy atlas cells include floor and shadow padding.
    const coreX=Number(visual.dataset?.coreX??.5),coreY=Number(visual.dataset?.coreY??.42),rawX=a.left+a.width*coreX-b.left,half=Math.min(fx.offsetWidth/2,b.width*.32),x=Math.max(half+14,Math.min(b.width-half-14,rawX)),y=Math.max(fx.offsetHeight*.18,Math.min(b.height-fx.offsetHeight*.35,a.top+a.height*coreY-b.top));
    fx.style.left=x+'px';fx.style.top=y+'px';fx.style.transform='translate(-50%,-50%)';
    this.root.style?.setProperty('--impact-x',x+'px');this.root.style?.setProperty('--impact-y',y+'px');
    this.root.style?.setProperty('--ultimate-pan',Math.max(-7,Math.min(5,(.5-rawX/b.width)*14))+'%');
   }
  }
  if(fx&&effect?.enemy&&effect.hurt?.length){
   const floor=this.root.querySelector('.battle-floor'),party=[...this.root.querySelectorAll('.party-line [data-actor]')],victims=effect.hurt.map(i=>party[i]?.querySelector?.('.battle-sprite')||party[i]).filter(Boolean);
   if(floor&&victims.length){
    const b=floor.getBoundingClientRect(),rects=victims.map(el=>el.getBoundingClientRect()),cx=rects.reduce((n,r)=>n+r.left+r.width*.5,0)/rects.length-b.left,cy=rects.reduce((n,r)=>n+r.top+r.height*.47,0)/rects.length-b.top;
    const half=Math.min((fx.offsetWidth||220)/2,b.width*.24),x=Math.max(half+10,Math.min(b.width-half-10,cx)),y=Math.max(70,Math.min(b.height-90,cy));
    fx.style.left=(x-(fx.offsetWidth||220)/2)+'px';fx.style.top=(y-(fx.offsetHeight||220)/2)+'px';
    this.root.style?.setProperty('--hostile-impact-x',x+'px');this.root.style?.setProperty('--hostile-impact-y',y+'px');
   }
  }
  actors.forEach((el,i)=>{if(CAST_IDS.includes(el.dataset.hero)&&typeof el.getContext==='function')paintCharacterRig(el,performance.now()+i*1070,{reduced:this.reduced});});
  this.castFxTargets=mountCastEffectTargets(this.root,fx,effect,times);
  this.enemyVfxTargets=mountEnemyVfxTargets(this.root,fx,effect,times);
  this.cartoon=mountCartoonBattleEffects(this.root,attacker,effect,times[0]||280,this.reduced);
  let paintedReady=!this.cartoon;
  this.cartoon?.ready.then(()=>{paintedReady=true;});
  this.melee=mountMeleeChoreography(this.root,attacker,effect,times,{reduced:this.reduced});
  const tick=now=>{if(this.stopped)return;if(!attackReady||!paintedReady){actors.forEach((el,i)=>{if(CAST_IDS.includes(el.dataset.hero)&&typeof el.getContext==='function'){if(!paintCharacterRig(el,now+i*1070,{reduced:this.reduced}))this.frame(el,0);}else this.frame(el,0);});this.id=this.raf(tick);return;}if(start===null){start=now;onStart();}const t=now-start;this.melee?.update(t);
   actors.forEach(el=>{const i=Number(el.dataset.sheetActor);let frame=0;
    if(effect?.actor===i)frame=CAST_IDS.includes(el.dataset.hero)?newCastFrame(effect.ultimate?Math.max(0,t-620):t):poseAt(resolvedMotion(effect.motion,el.dataset.hero),t,el.dataset.hero);
    if(effect?.hurt?.includes(i)&&t>=280&&t<470){frame=CAST_IDS.includes(el.dataset.hero)?6:0;el.style.filter='brightness(1.7)';}else el.style.filter='';
    if(this.reduced)frame=0;
    const motion=resolvedMotion(effect.motion,el.dataset.hero);
    const clip=clipFor(motion,el.dataset.hero),nextPose=clip?.find(([at])=>at>t),previous=clip?.filter(([at])=>at<=t).at(-1);
    const span=nextPose&&previous?Math.max(1,nextPose[0]-previous[0]):1,progress=nextPose&&previous?Math.max(0,Math.min(1,(t-previous[0])/span)):0;
    const mix=!CAST_IDS.includes(el.dataset.hero)&&!this.reduced&&effect.actor===i&&nextPose&&previous?progress*progress*(3-2*progress):0;
    if(CAST_IDS.includes(el.dataset.hero)&&typeof el.getContext==='function'){const moving=effect.actor===i&&this.melee?.paint();const attacking=!moving&&effect.actor===i&&!effect.enemy&&paintCardAttack(el,t,{command:effect.command,impact:times[0]||380,reduced:this.reduced});if(!moving&&!attacking&&!paintCharacterRig(el,now+i*1070,{reduced:this.reduced}))this.frame(el,0);}else this.frame(el,frame,4,nextPose?.[1]??frame,mix);
   });
   if(fx&&effect){
    const frame=effectFrame(t,times.at(-1)||280),heroRow=HERO_EFFECT_ROWS[effect.command],relicRow=RELIC_EFFECT_ROWS[effect.command],ultimateHero=effect.ultimate&&effect.command?.replace('-ultimate','');
    fx.style.opacity=t<(CAST_IDS.some(id=>effect.command?.startsWith(id+'-'))?duration:(times.at(-1)||280)+280)?'1':'0';
    if(this.enemyVfxTargets){this.enemyVfxTargets.draw(t,this.reduced);}
    else if(this.castFxTargets){this.castFxTargets.draw(t,this.reduced);}
    else if(drawNewCastEffect(fx,effect.command,t,{ultimate:effect.ultimate,support:effect.side==='party',hitTimes:times,reduced:this.reduced})){}
    else if(effect.enemy&&effect.kind!=='break')drawEnemyEffect(fx,effect.stage,Math.min(3,Math.floor(t/120)));
    else if(ultimateHero&&ULTIMATE_FX[ultimateHero]){const sequence=[0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,6,7];fx.classList.add('generated-ultimate-sheet');paintGridEffect(fx,ULTIMATE_FX[ultimateHero],sequence[Math.min(sequence.length-1,Math.floor(t/130))],4,2);}
    else if(heroRow!==undefined){if(['raon-','yeonwoo-','sera-','roen-'].some(prefix=>effect.command.startsWith(prefix)))paintEffect(fx,'./assets/chapter34-heroes-effects-v1.png',frame,heroRow,4);else if(effect.command.startsWith('jeomdong-')||effect.command.startsWith('hwayu-'))paintEffect(fx,'./assets/jeomdong-hwayu-effects-v1.png',frame,heroRow,2);else if(['geom-strike','geom-slice','geom-sundering','taeon-strike','taeon-wall','taeon-bastion'].includes(effect.command))paintEffect(fx,'./assets/geom-taeon-elements-v2.png',frame,heroRow,4);else paintEffect(fx,'./assets/hero-elements-v3.png',frame,heroRow,6,[0,175,354,539,708,884,1086]);}
    else if(relicRow!==undefined)paintEffect(fx,'./assets/relic-arts-v2.png',frame,relicRow,7);
    else this.frame(fx,effectRow(effect.command,effect.stage)*4+Math.min(3,Math.floor(t/90)),6);
   }
   this.legacyAssetLayer?.draw(t,this.reduced);
   this.cartoon?.draw(t);
   if(this.ordinarySionLayer){const state=ordinarySionFrame(t,sionTier(effect.command),times[0]||280);if(state.finished||this.reduced)this.ordinarySionLayer.clear();else this.ordinarySionLayer.render(state);}
   while(next<hits.length&&(this.reduced||t>=times[next])){this.root.classList?.remove('impact-pulse');void this.root.offsetWidth;this.root.classList?.add('impact-pulse');onImpact(hits[next++]);}
   if(effect&&(this.reduced||t>=duration)){this.cartoon?.dispose();this.cartoon=null;this.legacyAssetLayer?.dispose();this.legacyAssetLayer=null;this.root.classList?.remove('cinematic-focus','basic-lunge','impact-pulse','sion-sequence-active');this.ordinarySionLayer?.dispose();this.ordinarySionLayer=null;this.castFxTargets?.dispose();this.castFxTargets=null;this.melee?.dispose();this.melee=null;this.enemyVfxTargets?.dispose();this.enemyVfxTargets=null;releaseOriginalMotions(this.root);onDone();return;}
   if(this.reduced)return;
   this.id=this.raf(tick);
  };this.id=this.raf(tick);
 }
 startSion(effect,actor,onImpact,onDone){
  const floor=this.root.querySelector('.battle-floor'),hits=effect.beats||[],ids=new Set(hits.map(b=>b.target).filter(Boolean));
  if(effect.target)ids.add(effect.target);
  const enemies=[...this.root.querySelectorAll('[data-target]')].filter(node=>ids.has(node.dataset.target));
  // Primary target first; all-target attacks keep every affected silhouette.
  enemies.sort((a,b)=>Number(b.dataset.target===effect.target)-Number(a.dataset.target===effect.target));
  const targets=enemies.map(node=>node.querySelector('.enemy-art')).filter(Boolean);
  this.cartoon=mountCartoonBattleEffects(this.root,actor,effect,0,this.reduced);
  const layer=new SionWebGLLayer(floor,{caster:actor,targets});this.sionAssetLayer=mountSionEffectAccents(floor,actor,targets);
  let next=0;
  const flush=()=>{while(next<hits.length)onImpact(hits[next++]);};
  this.root.classList.add('sion-sequence-active');
  this.root.classList.toggle('cinematic-focus',Boolean(effect.cinematic));
  this.root.classList.toggle('basic-lunge',Boolean(effect.role==='attack'&&!effect.cinematic));
  const cleanup=()=>{this.cartoon?.dispose();this.cartoon=null;this.sionAssetLayer?.dispose();this.sionAssetLayer=null;layer.dispose();this.root.classList.remove('sion-sequence-active','sion-hitstop','cinematic-focus','basic-lunge','impact-pulse');this.frame(actor,0);};
  this.sionSkillDirector=new SkillSequenceDirector({renderer:layer,raf:this.raf,cancel:this.cancel,reduced:this.reduced,
   onImpact:()=>{},
   onUpdate:state=>{
    this.sionAssetLayer?.draw(state,this.reduced);
    this.cartoon?.draw(state.time*1000,state.sequence.impact*1000);
    if(this.root.dataset.ultimateGrade==='impact'){
     state.whiteout=false;
     state.whiteFlash=false;
     state.inversion=false;
     state.desaturation=0;
    }
    this.root.classList.toggle('sion-hitstop',state.frozen);
    const poseTime=Math.min(840,state.actorTime*1000);
    this.frame(actor,this.reduced?0:poseAt(resolvedMotion(effect.motion,'sion'),poseTime,'sion'));
    const impactTimes=hits.map((beat,i)=>state.sequence.impact+(state.sequence.duration-state.sequence.impact)*(effect.ultimate?0:.45)*i/Math.max(1,hits.length-1));
    while(next<hits.length&&(this.reduced||state.time+1e-8>=impactTimes[next]))onImpact(hits[next++]);
   },
  });
  this.sionSkillDirector.play(sionTier(effect.command),targets,()=>{if(this.stopped)return;flush();cleanup();onDone();});
 }
 dispose(){this.cartoon?.dispose();this.cartoon=null;this.legacyAssetLayer?.dispose();this.legacyAssetLayer=null;this.sionAssetLayer?.dispose();this.sionAssetLayer=null;this.stopped=true;releaseOriginalMotions(this.root);this.castFxTargets?.dispose();this.castFxTargets=null;this.melee?.dispose();this.melee=null;this.enemyVfxTargets?.dispose();this.enemyVfxTargets=null;this.idleDispose?.();this.idleDispose=null;this.ordinarySionLayer?.dispose();this.ordinarySionLayer=null;this.sionSkillDirector?.dispose();this.sionSkillDirector=null;if(this.id!==null)this.cancel(this.id);this.root?.classList?.remove('cinematic-focus','basic-lunge','impact-pulse','sion-sequence-active','sion-hitstop');this.id=null;}
}


