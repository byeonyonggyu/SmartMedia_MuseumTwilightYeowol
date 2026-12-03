import {curatorSkill,CURATOR_COLORS} from './CuratorSkillDesigns.js';
// Rendering data only: card costs, damage, targeting and turn rules remain in BattleEngine.
const HEROES={
 seohwi:{cell:0,color:['#2ba5ed','#c7ffff'],kind:'flame',names:['불씨 관통','쌍염 궤적','청화 화주','도깨비 청염진']},
 ara:{cell:1,color:['#e4b36b','#fff7d2'],kind:'sling',names:['새총 돌탄','교차 연사','유성 산탄','선사의 유성우']},
 maru:{cell:2,color:['#d18b50','#ffedb1'],kind:'impact',names:['선사 권격','연속 파쇄권','거석 방벽','대지 분쇄권']},
 yunseo:{cell:3,color:['#a278eb','#ffdcff'],kind:'seal',names:['부적 일섬','영혼 현현','퇴마 봉인진','퇴마록 영혼 결계']},
 rosette:{cell:4,color:['#50c9ec','#e0ffff'],kind:'water',names:['물방울 탄','요정의 티타임','물빛 수호막','영원의 물빛 정원']},
 mongdol:{cell:5,color:['#a59362','#fff1bf'],kind:'stone',names:['수석 투척','돌무리 방벽','암석 분출','천년 수석의 공명']},
};
export const HERO_VFX_IDS=Object.freeze(Object.keys(HEROES));
const COSTS={strike:1,flame:2,inferno:3,sling:2,guard:3,reveal:2,exorcism:3,tea:2,fairy:3,wall:2,quake:3};
export function heroVfxProfile(command,{form='maru',ultimate=false}={}){
 const own=curatorSkill(command);if(own)return {...own,id:`${own.hero}-${own.tier}`,color:CURATOR_COLORS[own.hero],phaseOwner:own.hero,ultimate:own.ultimate||ultimate,support:!!own.support,atlas:'curator',columns:4,rows:4,cell:own.tier-1,distortion:own.warp,seed:31+own.tier*7};
 const initial={sion:{base:'yunseo',owner:'yunseo',color:['#73d8f1','#e8fbff'],cost:{moon:2,revelation:3}},hayeon:{base:'rosette',owner:'rosette',color:['#a9e4ca','#ffe2aa'],cost:{bloom:2,chime:3}},geom:{base:'mongdol',owner:'mongdol',color:['#5ac9b7','#e8fff1'],cost:{slice:2,sundering:3}},taeon:{base:'maru',owner:'ara-maru',color:['#d3ac65','#c4f9ea'],cost:{wall:2,bastion:3}}};
 const id=Object.keys(initial).find(id=>command?.startsWith(id+'-'));
 if(id){const d=initial[id],suffix=command.split('-').at(-1),tier=ultimate||suffix==='ultimate'?4:d.cost[suffix]||1,p=heroVfxProfile(d.base+'-'+tier,{ultimate:tier===4});return {...p,hero:id,color:d.color,phaseOwner:d.owner,support:(id==='hayeon'&&tier===2)||(id==='taeon'&&tier>=2),name:command};}
 let hero=Object.keys(HEROES).find(id=>command?.startsWith(id+'-'));
 if(command?.startsWith('ara-maru-'))hero=command.endsWith('-sling')?'ara':command.endsWith('-guard')?'maru':form==='ara'?'ara':'maru';
 if(!hero)return null;
 const suffix=command.split('-').at(-1),tier=ultimate||suffix==='ultimate'?4:Math.max(1,Math.min(3,Number(suffix)||COSTS[suffix]||1)),base=HEROES[hero];
 const support=/guard|wall|tea|fairy/.test(command)||(hero==='rosette'&&tier>=2)||(hero==='maru'&&tier===3)||(hero==='mongdol'&&tier===2);
 return {...base,id:`${hero}-${tier}`,hero,tier,ultimate:tier===4,support,atlas:'hero',columns:3,rows:2,name:base.names[tier-1],distortion:hero==='mongdol'?.018:.028+tier*.008,seed:HERO_VFX_IDS.indexOf(hero)*17+3};
}
const ENEMY_COLORS=[['#ef803b','#ffe5ad'],['#9cbb7d','#edffcf'],['#679fa9','#ddffff'],['#6bbad6','#f6fcff'],['#b386e2','#ffdefe'],['#7d70d7','#f3d5ff']];
const ATTACKS=[
 ['가마 발톱','옹기 파쇄','잿불 소용돌이','점말 가마 폭풍'],
 ['청동 송곳니','간돌검 관통','제례 발톱','흑요 화석 포효'],
 ['괴석 돌출','이끼 반월참','폭포석 낙하','천년 수정 개벽'],
 ['자기 파편창','균열 반월도','유리 가시꽃','도자기 왕관 붕괴'],
 ['먹빛 할퀴기','분필 종잇장','종각 봉쇄진','규율의 금서 소용돌이'],
 ['기록의 그림자','거울 일식','수장고 촉수','망각의 차원 파열'],
];
export function enemyVfxProfile(stage=0,variant=0){
 stage=Math.max(0,Math.min(5,Math.floor(stage)));variant=Math.max(0,Math.min(3,Math.floor(variant)));
 return {id:`enemy-${stage}-${variant}`,atlas:'enemy',columns:6,rows:4,cell:variant*6+stage,stage,variant,tier:variant===3?4:1+variant*.35,ultimate:variant===3,boss:variant===3,color:ENEMY_COLORS[stage],kind:['flame','impact','stone','shards','seal','void'][stage],name:ATTACKS[stage][variant],distortion:.025+stage*.004,seed:stage*19+variant*7};
}
export const ENEMY_VFX_PROFILES=Object.freeze(Array.from({length:6},(_,s)=>Array.from({length:4},(_,v)=>enemyVfxProfile(s,v))).flat());
