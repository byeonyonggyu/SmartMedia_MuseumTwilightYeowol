import {cardDesign} from './CardSkillArt.js';
import {meleeConfig,meleeHero} from './MeleePlan.js';
import {curatorSkill} from './CuratorSkillDesigns.js';
const tracks={
 'palm-thrust':[[0,.73,.4],[110,.57,.43],[180,.88,.39],[430,.8,.4],[680,.73,.4]],
 'cross-sweep':[[0,.64,.42],[145,.56,.4],[180,.83,.42],[350,.77,.54],[430,.82,.4],[680,.72,.4]],
 'ground-release':[[0,.7,.4],[145,.55,.78],[180,.55,.89],[350,.43,.63],[680,.7,.4]],
 'straight-punch':[[0,.65,.43],[110,.47,.52],[180,.9,.45],[430,.82,.46],[680,.65,.43]],
 'double-sling':[[0,.71,.4],[145,.8,.32],[180,.82,.33],[280,.66,.4],[380,.85,.34],[680,.71,.4]],
 'brace-wall':[[0,.65,.43],[145,.5,.82],[180,.51,.84],[350,.65,.48],[680,.65,.43]],
 'talisman-flick':[[0,.69,.4],[110,.6,.36],[180,.84,.36],[430,.72,.42],[680,.69,.4]],
 'eye-focus':[[0,.68,.4],[145,.65,.27],[180,.73,.21],[430,.73,.21],[680,.68,.4]],
 'book-ritual':[[0,.65,.49],[145,.59,.46],[180,.57,.43],[350,.55,.44],[680,.65,.49]],
 'cup-flick':[[0,.76,.4],[145,.74,.4],[180,.88,.4],[430,.8,.4],[680,.76,.4]],
 'serve-tea':[[0,.73,.44],[145,.7,.45],[180,.78,.45],[430,.76,.47],[680,.73,.44]],
 'fairy-invocation':[[0,.72,.43],[145,.72,.37],[180,.72,.25],[430,.71,.3],[680,.72,.43]],
 'overarm-throw':[[0,.69,.45],[145,.43,.22],[180,.55,.17],[220,.88,.45],[350,.85,.47],[680,.69,.45]],
 'stack-stones':[[0,.68,.47],[145,.6,.75],[180,.61,.7],[280,.66,.5],[350,.66,.49],[680,.68,.47]],
 'ground-slam':[[0,.65,.48],[145,.57,.18],[180,.59,.13],[240,.58,.4],[280,.6,.83],[430,.6,.79],[680,.65,.48]],
};
const kinds={firebolt:'bolt','double-crescent':'slash','ground-flames':'eruption','stone-fist':'fist','paired-stones':'stone','blue-palisade':'wall','flying-talisman':'dart','purple-eye':'beam','chain-seal':'ritual','cup-waterbolt':'water','green-fairies':'heal','blue-fairy-dome':'dome','smooth-stone':'stone','gold-stone-shield':'wall','gold-earth-spikes':'eruption'};
export function skillPhaseSpec(command,profile){
 const own=curatorSkill(command);if(own){const melee=meleeConfig(command,own.hero);return {...cardDesign(command,profile),kind:own.kind,hero:own.hero,color:profile.color,support:!!own.support,ultimate:!!own.ultimate,melee:!!melee,travel:melee?.travel||own.travel,arc:own.arc||0,componentAlpha:!['sion','hayeon'].includes(own.hero),sky:(own.hero==='sion'||own.hero==='hayeon')&&own.tier>=3,wave:own.hero==='taeon'&&own.ultimate,monument:own.hero==='geom'&&own.ultimate,emitter:own.hero==='taeon'&&own.tier>=3?'offhand':null};}
 const d=cardDesign(command,profile),kind=kinds[d.shape]||(profile.hero==='rosette'?'heal':profile.hero==='yunseo'?'ritual':profile.hero==='mongdol'?'eruption':'bolt');
 const initialKind=profile.phaseOwner?(profile.hero==='geom'?'stone':profile.hero==='taeon'?(profile.support?'wall':'fist'):profile.hero==='hayeon'?(profile.support?'heal':'water'):'beam'):null;
 const araBasic=command==='ara-maru-strike'&&profile.hero==='ara',style=initialKind||(araBasic?'stone':kind);
 const melee=meleeConfig(command,profile.hero);
 return {...d,...(profile.phaseOwner?{owner:profile.phaseOwner,motion:profile.hero==='geom'?'carbine-shot':profile.hero==='taeon'?'brace-wall':profile.hero==='hayeon'?'serve-tea':'palm-thrust'}:{}),...(araBasic?{row:1,motion:'double-sling'}:{}),kind:style,tier:profile.tier,ultimate:profile.ultimate,support:profile.support,hero:profile.hero,color:command==='rosette-tea'?['#63dc79','#fff2a6']:command==='ara-maru-guard'?['#4fbaff','#e4fbff']:profile.color,melee:!!melee,travel:melee?.travel||200,arc:style==='stone'?48:style==='heal'||style==='dome'?60:style==='slash'?32:0};
}
export function emitterPose(spec,time,firstImpact=380){
 const track=tracks[spec.motion]||tracks['palm-thrust'],t=Math.max(0,time-firstImpact+skillReleaseTime(spec.command)+(spec.travel||200));
 const b=track.find(k=>k[0]>t),a=[...track].reverse().find(k=>k[0]<=t)||track[0];if(!b)return {x:a[1],y:a[2]};
 let q=(t-a[0])/(b[0]-a[0]);q=q*q*(3-2*q);return {x:a[1]+(b[1]-a[1])*q,y:a[2]+(b[2]-a[2])*q};
}
export function sampleSkillEvent(time,impact,travel=200){
 const launch=impact-travel,age=time-impact;
 return {launch,charging:time>=Math.max(0,launch-180)&&time<launch,flying:time>=launch&&time<impact,q:Math.max(0,Math.min(1,(time-launch)/travel)),impactAge:age,impacting:age>=0&&age<360,residueAge:age-100,lingering:age>=100&&age<850};
}
export function skillVisualHitTimes(effect){
 const own=curatorSkill(effect?.command);if(own){const count=Math.max(1,effect?.beats?.length||0),melee=meleeConfig(effect.command,own.hero),first=own.ultimate?1100:own.release+own.travel+(melee?melee.start+melee.enter:0);return Array.from({length:count},(_,i)=>first+i*(own.ultimate?140:own.support?90:200));}
 const current=!!effect?.command&&['seohwi','ara-maru','yunseo','rosette','mongdol'].some(id=>effect.command.startsWith(id+'-'));
 const melee=current?meleeConfig(effect.command,meleeHero(effect)):null;
 const count=effect?.beats?.length||(current?1:0);
 return Array.from({length:count},(_,i)=>effect.ultimate?900+i*170:current?(melee?melee.start+melee.enter+skillReleaseTime(effect.command)+melee.travel:skillReleaseTime(effect.command)+200)+i*200:280+i*160);
}
export function skillReleaseTime(command){return curatorSkill(command)?.release??(command==='mongdol-strike'?220:command==='mongdol-wall'||command==='mongdol-quake'?280:180);}

