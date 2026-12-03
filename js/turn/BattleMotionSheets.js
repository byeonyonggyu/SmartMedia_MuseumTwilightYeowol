import {loadOriginalMotion,drawOriginalPose,originalPose,ORIGINAL_ULTIMATE_MOTIONS} from './OriginalBattleRig.js';
import {curatorSkill} from './CuratorSkillDesigns.js';
export const BATTLE_MOTION_IDS=['seohwi','maru','ara','yunseo','rosette','mongdol'];
export const ULTIMATE_MOTION_TIMES=[0,65,125,185,245,305,365,425,500,580,680,780];
export function ultimateMotionFrame(time,impact=900,travel=200){
 const local=time-impact+305+travel;if(local<0||local>=880)return null;
 let frame=0;for(let i=1;i<12;i++)if(local>=ULTIMATE_MOTION_TIMES[i])frame=i;return frame;
}
export {loadOriginalMotion as loadBattleMotion} from './OriginalBattleRig.js';
export function paintBattleTravel(node,id,state){
 if(state.phase!=='advance'&&state.phase!=='retreat'){delete node.dataset.meleeTravelFrame;return false;}
 const atlas=loadOriginalMotion(id).atlas;if(!atlas)return false;
 const duration=state.phase==='advance'?state.ready-(state.start||0):state.end-state.returnAt,progress=Math.max(0,Math.min(1,state.travelTime/duration));
 const painted=drawOriginalPose(node,atlas,originalPose(id,0,{travelPhase:state.phase,progress}));
 if(painted){delete node.dataset.attackFrame;node.dataset.meleeTravelFrame='continuous';node.dataset.battleMotion=state.phase;node.dataset.pose='move';}return painted;
}
export function paintBattleUltimate(node,id,time,impact,travel){
 const own=curatorSkill(id+'-ultimate'),atlas=loadOriginalMotion(id).atlas,local=time-impact+(own?.release||305)+(own?.travel||travel);if(!atlas||local<0||local>=(own?.duration||880))return false;

 const painted=drawOriginalPose(node,atlas,originalPose(id,local,{motion:ORIGINAL_ULTIMATE_MOTIONS[id],tier:3,ultimate:true,release:own?.release}));if(painted){node.dataset.battleMotion='ultimate';node.dataset.attackFrame='continuous';}return painted;
}
