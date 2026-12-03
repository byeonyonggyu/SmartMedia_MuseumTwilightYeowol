import {ELITE_NAMES} from './EnemyArt.js';
import {NEW_CHARACTERS} from '../data/NewCast.js';
export const MATERIALS={
 clay:{name:'토기 · 옹기',weak:['impact','pierce'],resist:['fire'],note:'불에 강하고 충격에 취약한 다공성 흙.'},
 stone:{name:'석기 · 수석',weak:['glaze','corrode'],resist:['impact'],note:'단단한 표면은 유약과 부식으로 약화됩니다.'},
 metal:{name:'금속 · 유기',weak:['fire','corrode','lightning'],resist:['resonance'],note:'전류를 전도하므로 번개에 취약하며, 열과 산화로도 약해집니다.'},
 glass:{name:'자기 · 유리',weak:['impact','resonance'],resist:['light'],note:'빛을 반사하며 물리 충격에는 치명타를 받습니다.'}
};
export const ELEMENTS={impact:'충격',pierce:'관통',fire:'열',glaze:'유약',corrode:'부식',resonance:'공명',light:'빛',lightning:'번개',earth:'대지',moon:'월광',water:'물길'};
export const HERO_AFFINITIES={sion:{element:'lightning',name:'번개',icon:'ϟ',color:'#bdaaff'},hayeon:{element:'light',name:'빛',icon:'✧',color:'#ffe7a5'},geom:{element:'pierce',name:'석문',icon:'◆',color:'#73e0d7'},taeon:{element:'resonance',name:'청동',icon:'◈',color:'#c3a0ec'},jeomdong:{element:'fire',name:'가마불',icon:'♨',color:'#e89b59'},hwayu:{element:'moon',name:'월광',icon:'☾',color:'#cbb8ff'},raon:{element:'earth',name:'대지',icon:'▰',color:'#9aae83'},yeonwoo:{element:'water',name:'물길',icon:'≈',color:'#86dbea'},sera:{element:'glaze',name:'유약',icon:'❖',color:'#769cff'},roen:{element:'resonance',name:'공명',icon:'◉',color:'#c6a370'}};
Object.assign(HERO_AFFINITIES,{seohwi:{element:'fire',name:'도깨비불',icon:'♨',color:'#62d8ff'},'ara-maru':{element:'impact',name:'격투',icon:'◆',color:'#d2ae76'},yunseo:{element:'moon',name:'영혼',icon:'☾',color:'#b9a1ed'},rosette:{element:'water',name:'물 · 요정',icon:'≈',color:'#9dd5ff'},mongdol:{element:'earth',name:'돌',icon:'▰',color:'#b9b08b'}});
export function attackElements(skill){return [skill.element,skill.material].filter(Boolean);}
export const RELICS=[
 {id:'onggi',name:'점말 옹기',skill:'옹기 호신벽',cost:2,fx:1,stage:0,type:'shield',text:'파티 피해 45% 경감 · 화염 70% 경감 · 받은 피해 40% 반사. 적 행동 1회 동안.'},
 {id:'stone',name:'고강동 간돌검',skill:'선사의 쐐기',cost:2,fx:2,stage:1,type:'attack',element:'pierce',hits:2,power:.85,pierce:.5,text:'방어 50% 무시 · 관통 2연타. 감정한 약점은 타격마다 실드 감소.'},
 {id:'bronze',name:'청동 방울',skill:'치유의 공명',cost:2,fx:3,stage:1,type:'heal',healing:.24,revive:0,text:'살아 있는 동료 모두 생명 24% 회복. 청동 방울의 잔잔한 공명으로 기억을 안정시킵니다.'},
 {id:'glaze',name:'유럽 자기꽃',skill:'유약의 잔향',cost:2,fx:4,stage:3,type:'attack',element:'glaze',hits:1,power:1.6,text:'유약 타격 · 방어 약화 2턴. 석기의 약점을 공략합니다.'},
 {id:'weight',name:'산수경석',skill:'침묵의 무게',cost:2,fx:5,stage:2,type:'ward',text:'파티 전원 방어: 다음 적 턴의 피해 50% 경감. 주변 중력으로 모든 적의 다음 공격력도 30% 감소. 공격 피해는 없습니다.'},
 {id:'diploma',name:'옛 출석부',skill:'졸업의 증표',cost:2,fx:6,stage:4,type:'heal',healing:.3,revive:.2,text:'파티 생명 30% 회복. 쓰러진 동료는 생명 20%로 복귀. 출석부의 이름을 불러 기억을 되돌립니다.'},
 {id:'chronicle',name:'수장고 거울',skill:'시공의 복원',cost:4,fx:7,stage:5,type:'attack',element:'light',hits:3,power:1.1,all:true,text:'전체 3연타 · 감정된 적의 실드를 재질과 무관하게 감소.'}
];
export const CARD_ROLES={attack:'⚔ 공격',shield:'◈ 보호 · 반사',ward:'◈ 방어 · 약화',heal:'✚ 회복'};
export const STARTER_DECK=['onggi','stone','bronze','glaze'];
export const FOES=[
 ['갈라진 옹기','흙갑각 포식자','잿불 가마귀','점말의 가마귀'],
 ['청동 탈의 잔향','간돌검 사냥충','녹슨 제례 방울','흑요의 제례충'],
 ['기어가는 괴석','이끼 거석수','폭포석의 숨결','천년의 수석령'],
 ['자기 파쇄수','균열의 사지충','유리 백조','도자기 여왕충'],
 ['먹빛 교과서','분필의 잔영','놋쇠 종각수','규율을 삼킨 괴수'],
 ['기록의 나방','깨진 거울 갑각수','이름 없는 수장충','그믐']
];
export const THEMES=[['clay','clay','metal','clay'],['metal','stone','metal','stone'],['stone','stone','glass','stone'],['glass','glass','metal','glass'],['clay','stone','metal','metal'],['metal','glass','stone','glass']];
export function partyStats(stage,level,restored=0,ids=['taeon','geom','sion','hayeon']){const growth=stage*4+Math.floor(level/3),all=[{id:'taeon',name:'태온',maxHp:208+stage*25+level*4+restored,attack:20+growth,art:'taeon-illustrated-sheet-v2.png',cardArt:'taeon-portrait-v4.png'},{id:'geom',name:'겸',maxHp:162+stage*21+level*3+restored,attack:29+growth,art:'geom-illustrated-sheet-v2.png',cardArt:'geom-portrait-v4.png'},{id:'sion',name:'시온',maxHp:170+stage*22+level*3+restored,attack:25+growth,art:'sion-turn.png',cardArt:'sion-turn.png'},{id:'hayeon',name:'하연',maxHp:145+stage*20+level*3+restored,attack:28+growth,art:'hayeon-turn.png',cardArt:'hayeon-turn.png'},{id:'jeomdong',name:'점동이',maxHp:188+stage*23+level*4+restored,attack:24+growth,art:'jeomdong-portrait-v1.png',cardArt:'jeomdong-portrait-v1.png'},{id:'hwayu',name:'화유',maxHp:158+stage*20+level*3+restored,attack:30+growth,art:'hwayu-portrait-v1.png',cardArt:'hwayu-portrait-v1.png'},{id:'raon',name:'라온',maxHp:202+stage*24+level*4+restored,attack:23+growth,art:'raon-portrait-v1.png',cardArt:'raon-portrait-v1.png'},{id:'yeonwoo',name:'연우',maxHp:154+stage*20+level*3+restored,attack:29+growth,art:'yeonwoo-portrait-v1.png',cardArt:'yeonwoo-portrait-v1.png'},{id:'sera',name:'세라',maxHp:164+stage*21+level*3+restored,attack:32+growth,art:'sera-portrait-v1.png',cardArt:'sera-portrait-v1.png'},{id:'roen',name:'로엔',maxHp:180+stage*22+level*3+restored,attack:27+growth,art:'roen-portrait-v1.png',cardArt:'roen-portrait-v1.png'}];all.push(...NEW_CHARACTERS.map(c=>({id:c.id,name:c.name,maxHp:175+c.hp+stage*22+level*3+restored,attack:26+c.attack+growth,art:c.art,cardArt:c.lobbyArt,portrait:c.portrait,...(c.id==='ara-maru'?{form:'maru'}:{})})));return ids.map(id=>all.findLast(p=>p.id===id)).filter(Boolean);}
export const isMidbossNode=node=>node?.kind==='elite'&&node.level===10;
export function makeEncounter(stage,node,cycle=1){const boss=node.kind==='boss',elite=node.kind==='elite',midboss=isMidbossNode(node),count=boss||midboss?1:elite?2:node.level<4?2:3;return Array.from({length:count},(_,i)=>{const variant=boss?3:(node.level+i)%3,material=THEMES[stage][variant],hp=Math.round((boss?310:midboss?215:elite?105:64)*(1+stage*.12+node.level*.035)*(1+(cycle-1)*.12));return{id:`${stage}-${node.level}-${i}`,name:midboss?ELITE_NAMES[stage]:FOES[stage][variant],midboss,elite:midboss,variant,material,hp,maxHp:hp,attack:Math.round((boss?23:midboss?19:elite?14:10)+stage*2+node.level*.6),defense:boss?14:midboss?12:elite?10:6,shield:boss||midboss?4:elite?3:2,maxShield:boss||midboss?4:elite?3:2,appraised:false,broken:false,weaken:0,slow:0,stage,boss,restorationReady:false,restored:false};});}

// Character cards are independent of equipped museum relics.
export const HERO_CARDS=[
 {id:'seohwi-strike',owner:'seohwi',skill:'도깨비 불씨',cost:1,fx:0,type:'attack',element:'fire',power:1,hits:1,motion:'cast',basic:true,text:'푸른 불씨로 단일 적을 정화합니다.'},
 {id:'seohwi-flame',owner:'seohwi',skill:'창염의 궤적',cost:2,fx:0,type:'attack',element:'fire',power:.9,hits:2,motion:'cast',text:'푸른 도깨비불을 두 번 휘감습니다.'},
 {id:'seohwi-inferno',owner:'seohwi',skill:'청화 개벽',cost:3,fx:0,type:'attack',element:'fire',power:1.55,hits:1,all:true,motion:'cast',text:'청염을 펼쳐 모든 적을 공격합니다.'},
 {id:'ara-maru-strike',owner:'ara-maru',skill:'선사의 일격',cost:1,fx:1,type:'attack',element:'impact',power:1,hits:1,motion:'cast',basic:true,text:'현재 교대한 동료가 주먹 또는 새총으로 공격합니다.'},
 {id:'ara-maru-sling',owner:'ara-maru',skill:'아라의 연속 새총',cost:2,fx:1,type:'attack',element:'impact',material:'pierce',power:.85,hits:2,motion:'cast',form:'ara',text:'아라일 때 장전한 돌을 두 번 발사합니다. 마루일 때는 교대가 필요합니다.'},
 {id:'ara-maru-guard',owner:'ara-maru',skill:'마루의 선사 방벽',cost:3,fx:1,type:'ward',element:'impact',motion:'cast',form:'maru',text:'마루일 때 조사단을 보호하고 적 공격을 약화합니다. 아라일 때는 교대가 필요합니다.'},
 {id:'yunseo-strike',owner:'yunseo',skill:'퇴마 부적',cost:1,fx:2,type:'attack',element:'moon',material:'resonance',power:1,hits:1,motion:'cast',basic:true,text:'퇴마록의 부적으로 원념을 공격합니다.'},
 {id:'yunseo-reveal',owner:'yunseo',skill:'숨은 영혼의 이름',cost:2,fx:2,type:'attack',element:'moon',material:'resonance',power:1.45,hits:1,reveal:true,motion:'cast',text:'영혼을 드러내 적을 감정하고 공격합니다.'},
 {id:'yunseo-exorcism',owner:'yunseo',skill:'퇴마록 봉인식',cost:3,fx:2,type:'attack',element:'moon',power:1.5,hits:1,all:true,motion:'cast',text:'봉인식을 펼쳐 모든 적을 공격합니다.'},
 {id:'rosette-strike',owner:'rosette',skill:'찻잔의 물방울',cost:1,fx:3,type:'attack',element:'water',material:'glaze',power:1,hits:1,motion:'cast',basic:true,text:'맑은 물방울로 적을 공격합니다.'},
 {id:'rosette-tea',owner:'rosette',skill:'요정의 티타임',cost:2,fx:3,type:'heal',element:'water',healing:.26,motion:'cast',text:'향기로운 차로 동료들의 생명과 상태 이상을 회복합니다.'},
 {id:'rosette-fairy',owner:'rosette',skill:'물빛 요정의 축복',cost:3,fx:3,type:'anchor',element:'water',sanityHeal:24,motion:'cast',text:'요정의 축복으로 SAN을 회복하고 상태 이상을 해제하며 보호합니다.'},
 {id:'mongdol-strike',owner:'mongdol',skill:'돌멩이 던지기',cost:1,fx:4,type:'attack',element:'earth',material:'impact',power:1,hits:1,motion:'cast',basic:true,text:'아껴 둔 돌멩이를 적에게 던집니다.'},
 {id:'mongdol-wall',owner:'mongdol',skill:'수석 모으기',cost:2,fx:4,type:'ward',element:'earth',motion:'cast',text:'수집한 수석으로 조사단을 보호합니다.'},
 {id:'mongdol-quake',owner:'mongdol',skill:'몽돌의 돌무더기',cost:3,fx:4,type:'attack',element:'earth',material:'corrode',power:1.55,hits:1,all:true,motion:'cast',text:'돌무더기를 솟구쳐 모든 적을 공격합니다.'},
 
 {id:'sion-strike',owner:'sion',skill:'기억의 반사광',cost:1,fx:0,type:'attack',element:'lightning',material:'impact',power:1,hits:1,motion:'mirror-shot',basic:true,text:'번개를 머금은 거울 파편. 번개·충격 약점 공략.'},
 {id:'sion-moon',owner:'sion',skill:'반월의 기록',cost:2,fx:2,type:'attack',element:'lightning',material:'pierce',power:.9,hits:2,pierce:.5,motion:'moon-cut',text:'번개 초승달로 관통 2연타. 방어 50% 무시.'},
 {id:'sion-revelation',owner:'sion',skill:'잊힌 이름의 거울',cost:3,fx:0,type:'attack',element:'lightning',power:1.65,hits:1,all:true,reveal:true,motion:'mirror-burst',text:'모든 적을 감정하고 낙뢰 공격. 금속의 전도 약점 공략.'},
 {id:'hayeon-strike',owner:'hayeon',skill:'광휘의 침',cost:1,fx:4,type:'attack',element:'light',material:'impact',power:1,hits:1,motion:'porcelain-shot',basic:true,text:'빛을 응축한 자기침. 빛·충격 속성의 기본공격.'},
 {id:'hayeon-bloom',owner:'hayeon',skill:'금빛 이음',cost:2,fx:4,type:'heal',element:'light',healing:.24,motion:'petal-bloom',text:'금빛 수복선으로 조사단의 생명을 회복하고 상태 이상을 해제합니다.'},
 {id:'hayeon-chime',owner:'hayeon',skill:'성휘의 합주',cost:3,fx:3,type:'attack',element:'light',material:'resonance',power:1.6,hits:1,all:true,motion:'chime-wave',text:'황금빛 후광의 전체 빛·공명 공격. 자기·유리 약점 공략.'}
 ,{id:'geom-strike',owner:'geom',skill:'지층 파쇄탄',cost:1,fx:0,type:'attack',element:'pierce',material:'impact',power:1,hits:1,motion:'sword-cut',basic:true,text:'지층 관측기로 균열을 조준해 관통 파쇄탄을 발사합니다.'}
 ,{id:'geom-slice',owner:'geom',skill:'발굴선 연사',cost:2,fx:1,type:'attack',element:'pierce',material:'impact',power:.88,hits:2,pierce:.35,motion:'sword-rush',text:'발굴선을 따라 두 번 사격해 방어 일부를 무시합니다.'}
 ,{id:'geom-sundering',owner:'geom',skill:'균열 개방',cost:3,fx:1,type:'attack',element:'pierce',power:1.5,hits:1,all:true,motion:'sword-sundering',text:'무너진 석문을 일으켜 모든 적의 실드를 파쇄합니다.'}
 ,{id:'taeon-strike',owner:'taeon',skill:'청동 방패격',cost:1,fx:2,type:'attack',element:'resonance',material:'impact',power:1,hits:1,motion:'shield-bash',basic:true,text:'청동 방패로 적의 균열을 두드리는 기본 공격.'}
 ,{id:'taeon-wall',owner:'taeon',skill:'수장고의 장벽',cost:2,fx:3,type:'shield',element:'resonance',motion:'bronze-wall',text:'조사단 전체에 보호막을 두르고 받은 피해를 반사합니다.'}
 ,{id:'taeon-bastion',owner:'taeon',skill:'종의 수호 공명',cost:3,fx:3,type:'ward',element:'resonance',motion:'bronze-bastion',text:'청동 방울의 공명으로 다음 적 턴의 피해를 크게 낮춥니다.'}
 ,{id:'jeomdong-strike',owner:'jeomdong',skill:'토우 분쇄권',cost:1,fx:0,type:'attack',element:'fire',material:'impact',power:1,hits:1,motion:'clay-fist',basic:true,text:'가마 불씨를 두른 흙주먹으로 균열을 깨뜨립니다.'}
 ,{id:'jeomdong-ward',owner:'jeomdong',skill:'점말 가마숨',cost:2,fx:1,type:'anchor',element:'fire',sanityHeal:14,motion:'kiln-anchor',text:'기억의 닻을 내려 전원의 SAN을 회복하고 피해를 줄입니다.'}
 ,{id:'jeomdong-kiln',owner:'jeomdong',skill:'옹기 가마폭심',cost:3,fx:1,type:'attack',element:'fire',material:'impact',power:1.5,hits:1,all:true,motion:'kiln-burst',text:'옹기 파편과 불씨를 폭발시켜 모든 적을 공격합니다.'}
 ,{id:'hwayu-strike',owner:'hwayu',skill:'월경의 파문',cost:1,fx:2,type:'attack',element:'moon',material:'resonance',power:1,hits:1,motion:'mirror-ripple',basic:true,text:'왕실 거울의 월광 파문을 적에게 되비춥니다.'}
 ,{id:'hwayu-reflection',owner:'hwayu',skill:'옹주의 반월경',cost:2,fx:3,type:'ward',element:'moon',sanityHeal:10,motion:'moon-reflection',text:'거울 장막으로 방어하며 전원의 SAN을 안정시킵니다.'}
 ,{id:'hwayu-anchor',owner:'hwayu',skill:'왕녀의 기억 닻',cost:3,fx:3,type:'anchor',element:'moon',sanityHeal:22,motion:'royal-anchor',text:'사라진 이름을 달빛에 새겨 전원의 SAN을 크게 회복합니다.'}
 ,{id:'raon-strike',owner:'raon',skill:'지맥 나침격',cost:1,fx:0,type:'attack',element:'earth',material:'impact',power:1,hits:1,motion:'stone-compass',basic:true,text:'수석 나침반으로 지맥을 모아 충격을 가합니다.'}
 ,{id:'raon-ward',owner:'raon',skill:'산수경의 장벽',cost:2,fx:0,type:'ward',element:'earth',motion:'stone-ward',text:'산수경석을 세워 파티를 방어하고 적의 공격을 늦춥니다.'}
 ,{id:'raon-quake',owner:'raon',skill:'억겁의 지층',cost:3,fx:0,type:'attack',element:'earth',material:'corrode',power:1.45,hits:1,all:true,motion:'stone-quake',text:'오랜 지층을 솟구쳐 모든 적의 실드를 흔듭니다.'}
 ,{id:'yeonwoo-strike',owner:'yeonwoo',skill:'물결 채집',cost:1,fx:1,type:'attack',element:'water',material:'glaze',power:1,hits:1,motion:'water-ribbon',basic:true,text:'복원수의 물결로 유약 표면을 적십니다.'}
 ,{id:'yeonwoo-heal',owner:'yeonwoo',skill:'폭포석 세정',cost:2,fx:1,type:'heal',element:'water',healing:.22,motion:'water-heal',text:'맑은 물길로 파티 생명력을 회복합니다.'}
 ,{id:'yeonwoo-anchor',owner:'yeonwoo',skill:'수맥의 기억 닻',cost:3,fx:1,type:'anchor',element:'water',sanityHeal:24,motion:'water-anchor',text:'옛 물길을 복원해 전원의 SAN을 크게 회복합니다.'}
 ,{id:'sera-strike',owner:'sera',skill:'청화 찌르기',cost:1,fx:2,type:'attack',element:'glaze',material:'pierce',power:1,hits:1,motion:'porcelain-thrust',basic:true,text:'청화 자기검으로 정밀하게 찌릅니다.'}
 ,{id:'sera-shards',owner:'sera',skill:'유약 파편무',cost:2,fx:2,type:'attack',element:'glaze',material:'impact',power:.62,hits:3,motion:'glaze-shards',text:'청화 파편을 세 차례 날려 석기와 유리를 파쇄합니다.'}
 ,{id:'sera-kintsugi',owner:'sera',skill:'금빛 수복선',cost:3,fx:2,type:'attack',element:'glaze',power:1.55,hits:1,all:true,reveal:true,motion:'kintsugi-storm',text:'모든 균열을 드러내고 금빛 유약 폭풍을 일으킵니다.'}
 ,{id:'roen-strike',owner:'roen',skill:'음차 타격',cost:1,fx:3,type:'attack',element:'resonance',material:'impact',power:1,hits:1,motion:'tuning-strike',basic:true,text:'음차 지팡이로 자기의 공명점을 두드립니다.'}
 ,{id:'roen-ward',owner:'roen',skill:'찻잔의 화음',cost:2,fx:3,type:'ward',element:'resonance',sanityHeal:8,motion:'teacup-ward',text:'찻잔의 화음으로 파티를 방어하고 SAN을 안정시킵니다.'}
 ,{id:'roen-grand',owner:'roen',skill:'왕실 만찬 공명',cost:3,fx:3,type:'attack',element:'resonance',power:.82,hits:2,all:true,motion:'grand-resonance',text:'만찬장의 공명을 증폭해 모든 적에게 두 차례 파동을 보냅니다.'}
];
export const ALL_CARDS=[...RELICS,...HERO_CARDS];
export const heroCardPool=(owners=null)=>HERO_CARDS.filter(c=>!owners||owners.includes(c.owner)).flatMap(c=>c.basic?[c.id,c.id]:[c.id]);
export function relicOwners(loadout,deck,party=['seohwi','ara-maru','yunseo','rosette']){return Object.fromEntries(deck.map((id,i)=>[id,['seohwi','ara-maru','yunseo','rosette','mongdol','sion','hayeon','geom','taeon','jeomdong','hwayu','raon','yeonwoo','sera','roen'].find(hero=>party.includes(hero)&&loadout?.[hero]?.includes(id))||(party[i%party.length])]));}


