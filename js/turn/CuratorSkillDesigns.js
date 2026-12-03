// Shared visual score: cards, actor motion, shader textures and hit timing use one entry.
export const CURATOR_IDS=Object.freeze(['sion','hayeon','geom','taeon']);
const make=(hero,tier,name,kind,motion,release,travel,duration,extra={})=>Object.freeze({hero,owner:hero,tier,name,kind,motion,release,travel,duration,flow:kind==='beam'?0:kind==='stone'?3:kind==='wall'?3:2,warp:kind==='stone'?.012:.018+tier*.004,...extra});
export const CURATOR_SKILLS=Object.freeze({
 'sion-strike':make('sion',1,'기억의 반사광','beam','prism-recoil',220,180,820),
 'sion-moon':make('sion',2,'반월의 기록','slash','mirror-double',260,180,1080,{arc:42}),
 'sion-revelation':make('sion',3,'잊힌 이름의 거울','ritual','mirror-aperture',360,200,1140,{ground:true}),
 'sion-ultimate':make('sion',4,'만뢰월경','eruption','mirror-apotheosis',450,240,1280,{ground:true,ultimate:true}),
 'hayeon-strike':make('hayeon',1,'광휘의 침','dart','brush-flick',220,200,820),
 'hayeon-bloom':make('hayeon',2,'금빛 이음','heal','repair-weave',300,220,1040,{support:true,arc:60}),
 'hayeon-chime':make('hayeon',3,'성휘의 합주','ritual','porcelain-sun',360,200,1140,{ground:true}),
 'hayeon-ultimate':make('hayeon',4,'백야의 개화','eruption','restoration-flower',450,240,1280,{ground:true,ultimate:true}),
 'geom-strike':make('geom',1,'지층 파쇄탄','stone','caster-recoil',220,170,820,{arc:8}),
 'geom-slice':make('geom',2,'발굴선 연사','stone','caster-double',260,160,1080,{arc:14}),
 'geom-sundering':make('geom',3,'균열 개방','eruption','fault-release',380,200,1160,{ground:true}),
 'geom-ultimate':make('geom',4,'천년 석문포','eruption','fault-cannon',450,240,1280,{ground:true,ultimate:true}),
 'taeon-strike':make('taeon',1,'청동 방패격','fist','shield-drive',200,60,840),
 'taeon-wall':make('taeon',2,'수장고의 장벽','wall','shield-plant',320,160,1060,{support:true,ground:true}),
 'taeon-bastion':make('taeon',3,'종의 수호 공명','dome','lantern-ward',400,180,1180,{support:true,ground:true}),
 'taeon-ultimate':make('taeon',4,'박물관 수호진','eruption','bell-judgement',450,240,1280,{ground:true,ultimate:true}),
});
export const CURATOR_COLORS=Object.freeze({sion:['#8bcfee','#d8c0ff'],hayeon:['#a5e6c9','#ffe8a7'],geom:['#58cfb0','#e9ffe1'],taeon:['#dfac5d','#baf8e6']});
export const curatorSkill=command=>CURATOR_SKILLS[command]||null;
export function curatorTierSkill(hero,tier=1,ultimate=false){return Object.values(CURATOR_SKILLS).find(s=>s.hero===hero&&s.tier===(ultimate?4:tier));}

