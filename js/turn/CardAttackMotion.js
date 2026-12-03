import {loadOriginalMotion as loadCardMotion,drawOriginalPose,originalPose} from './OriginalBattleRig.js';
import {paintBattleUltimate} from './BattleMotionSheets.js';
import {castSpriteId} from './NewCastSprites.js';
import {heroVfxProfile} from './VfxProfiles.js';
import {cardDesign} from './CardSkillArt.js';
import {skillReleaseTime} from './SkillPhaseData.js';
import {meleeConfig} from './MeleePlan.js';
import {curatorSkill} from './CuratorSkillDesigns.js';
export const CARD_MOTION_TIMES=Object.freeze([0,35,70,110,145,180,220,280,350,430,540,680]);
export function cardMotionFrame(time,impact=380,release=180,travel=200){const t=time-impact+release+travel;if(t<0||t>=760)return null;let frame=0;for(let i=1;i<12;i++)if(t>=CARD_MOTION_TIMES[i])frame=i;return frame;}
export {loadOriginalMotion as loadCardMotion} from './OriginalBattleRig.js';
export function preloadCardMotions(ids){if(typeof Image==='undefined')return Promise.resolve([]);return Promise.all([...new Set(ids)].map(loadCardMotion));}
export function paintCardAttack(node,time,{command,impact=380,reduced=false}={}){
 if(reduced)return false;
 const id=castSpriteId(node.dataset.hero,node.dataset.form),profile=heroVfxProfile(command,{form:node.dataset.form});
 const curator=curatorSkill(command),travel=meleeConfig(command,profile?.hero)?.travel||curator?.travel||200;
 if(!profile)return false;
 if(profile.ultimate)return paintBattleUltimate(node,id,time,impact,travel);
 const release=skillReleaseTime(command),local=time-impact+release+travel;
 if(local<0||local>=(curator?.duration||760)){delete node.dataset.attackFrame;return false;}
 const entry=loadCardMotion(id).atlas;if(!entry)return false;
 const motion=curator?.motion||(profile.phaseOwner?(id==='geom'?'carbine-shot':id==='taeon'?'brace-wall':id==='hayeon'?'serve-tea':'palm-thrust'):cardDesign(command,profile).motion),painted=drawOriginalPose(node,entry,originalPose(id,local,{motion,tier:profile.tier,release}));
 if(painted){node.dataset.attackFrame='continuous';node.dataset.attackVariant=command;node.dataset.attackMotion=motion;}return painted;
}
