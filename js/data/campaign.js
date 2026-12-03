import {NEW_CHARACTERS} from './NewCast.js';
import {STAGES} from './stages.js';
import {RESTORATION_EXHIBITS} from './RepresentativeExhibits.js';
import {ARTIFACTS} from './artifacts.js';
export const LEGACY_CHARACTERS=[
 {id:'sion',name:'시온',role:'거울을 든 학예사',description:'높은 생존력과 유물 감정 능력. 잊힌 시간을 비추는 이야기의 중심.',hp:0,attack:0,speed:1,weapon:0,color:'#bba7ff',art:'sion-animation.png',lobbyArt:'sion-turn.png'},
 {id:'hayeon',name:'하연',role:'자기의 기억을 잇는 복원사',description:'빛과 유약의 흐름을 엮어 균열을 봉합하는 복원사.',hp:-15,attack:4,speed:1.12,weapon:1,color:'#a4e8ff',art:'hayeon-animation.png',lobbyArt:'hayeon-turn.png'},
 {id:'geom',name:'겸',role:'석문을 여는 고고 검사',description:'발굴 기록을 검술로 되살리는 검사. 관통과 파쇄로 단단한 실드를 무너뜨립니다.',hp:8,attack:2,speed:1.04,weapon:2,color:'#7ee8dd',art:'geom-illustrated-sheet-v2.png',lobbyArt:'geom-lobby-portrait-v5.png'},
 {id:'taeon',name:'태온',role:'수장고의 청동 수호자',description:'전시품과 조사단 사이에 서는 수호자. 방울의 공명으로 피해를 막아 냅니다.',hp:28,attack:-2,speed:.88,weapon:3,color:'#b493e8',art:'taeon-illustrated-sheet-v2.png',lobbyArt:'taeon-portrait-v4.png'},
 {id:'jeomdong',name:'점동이',role:'가마의 기억을 지키는 토우',description:'점말 가마터의 흙과 불씨를 다루며 조사단의 이성을 붙드는 옹기 도깨비.',hp:18,attack:1,speed:.96,weapon:0,color:'#e89b59',art:'jeomdong-illustrated-sheet-v1.png',lobbyArt:'jeomdong-portrait-v1.png',unlock:'1:5'},
 {id:'hwayu',name:'화유',role:'왕실 거울에 남은 달빛',description:'화유옹주의 기억이 비친 귀령. 월광과 거울의 잔향으로 침식을 잠재웁니다.',hp:-4,attack:3,speed:1.08,weapon:1,color:'#cbb8ff',art:'hwayu-illustrated-sheet-v1.png',lobbyArt:'hwayu-portrait-v1.png',unlock:'1:20'},
 {id:'raon',name:'라온',role:'수석의 결을 읽는 지질 보존가',description:'산수경석의 지층과 무게를 읽어 대지의 장벽을 세우는 수호자.',hp:22,attack:1,speed:.92,weapon:2,color:'#9aae83',art:'raon-illustrated-sheet-v1.png',lobbyArt:'raon-portrait-v1.png',unlock:'2:5'},
 {id:'yeonwoo',name:'연우',role:'물길을 복원하는 수문 연구원',description:'폭포석에 잠든 물길과 기억을 깨워 생명과 이성을 회복하는 연구원.',hp:-2,attack:3,speed:1.1,weapon:1,color:'#86dbea',art:'yeonwoo-illustrated-sheet-v1.png',lobbyArt:'yeonwoo-portrait-v1.png',unlock:'2:20'},
 {id:'sera',name:'세라',role:'청화 자기 전문 복원사',description:'유약의 균열과 금빛 수복선을 검격으로 이어 실드를 파쇄합니다.',hp:2,attack:5,speed:1.12,weapon:2,color:'#769cff',art:'sera-illustrated-sheet-v1.png',lobbyArt:'sera-portrait-v1.png',unlock:'3:5'},
 {id:'roen',name:'로엔',role:'도자기 공명을 듣는 음향 학예사',description:'찻잔과 자기의 공명을 조율해 적의 행동을 늦추고 조사단을 보호합니다.',hp:12,attack:2,speed:1,weapon:3,color:'#c6a370',art:'roen-illustrated-sheet-v1.png',lobbyArt:'roen-portrait-v1.png',unlock:'3:20'}
];
export const CHARACTERS=NEW_CHARACTERS;
export const characterUnlocked=(data,id)=>!CHARACTERS.find(c=>c.id===id)?.unlock||data?.unlockedCharacters?.includes(id)||data?.expedition?.cleared?.includes(CHARACTERS.find(c=>c.id===id).unlock);
const event=(id,type,target,count=1,phase)=>({id,event:type,target,count,...(phase?{phase}:{})});
export const QUESTS=[
 {id:'welcome',issuer:'doyun',name:'점말 옹기의 첫 전시 목록',description:'도윤이나 점동이의 안내를 듣고 유물을 대하는 마음을 선택하세요. 도윤의 첫 연구 의뢰로 이어집니다.',condition:{all:[event('talk','talk',['jeomdong','curator'],1,'day'),{any:[{flag:'approach',value:'comfort'},{flag:'approach',value:'study'}]}]},reward:{stage:0,amount:3}},
 ...STAGES.flatMap((st,i)=>[
 {id:`trail-${i}`,issuer:'doyun',name:ARTIFACTS[i].trail,description:`${ARTIFACTS[i].short} 2·8·13단계의 전시대를 감정하고 14단계에서 전시 조명을 복구하세요.`,requires:i?[`boss-${i-1}`]:['welcome'],condition:{all:[event('observations','inspect',String(i),3),event('switch','switch',`${i}-gallery:switch`)]},reward:{stage:i,amount:3}},
 {id:`boss-${i}`,issuer:'desk',name:ARTIFACTS[i].boss,description:`${st.name} 마지막 단계에서 ${i===5?'그믐':st.boss}의 원념을 정화하세요.`,condition:event('boss','boss',String(i)),reward:{stage:i,amount:5}},
 {id:`archive-${i}`,issuer:'doyun',name:ARTIFACTS[i].archive,description:`전시관 보스를 정화해 ${ARTIFACTS[i].short}의 전시 기록을 회수한 뒤 도윤에게 보고하세요.`,requires:[`boss-${i}`],condition:{all:[event('memory','collect',`archive-${i}`),{...event('report','talk','curator',1,'day'),after:'memory'}]},reward:{stage:i,amount:6}}
 ]),
 ...STAGES.map((st,i)=>({id:`midboss-${i}`,issuer:'desk',name:`${st.name} 중간 조사`,description:'10단계의 중간보스를 정화하세요.',requires:i?[`boss-${i-1}`]:[],condition:event('midboss','midboss',String(i)),reward:{stage:i,amount:2}})),
 ...RESTORATION_EXHIBITS.slice(0,5).map(({name,stage})=>({id:`exhibit-${stage}`,issuer:'doyun',name:`${name} 전시 준비`,description:'복원 연구에서 유물을 완성해 중앙 진열장에 전시하세요.',requires:[`boss-${stage}`],condition:event('restore','restore-exhibit',String(stage)),reward:{stage:stage+1,amount:2}})),
 {id:'activity-fishing',issuer:'desk',name:'연못의 분실물',description:'체험관 낚시에서 물건을 한 번 건져 올리세요.',condition:event('fish','fish-found','pond'),reward:{stage:0,amount:3}},
 {id:'activity-pottery',issuer:'desk',name:'가마의 첫 완성품',description:'옹기굽기에 성공해 선택한 장비 유물 조각을 얻으세요.',condition:event('pottery','pottery-made','workshop'),reward:{stage:3,amount:3}},
 {id:'equipment-first',issuer:'desk',name:'탐험 준비 점검',description:'조사단 편성에서 복원한 수집 유물을 장착하세요.',condition:event('equip','equip-exhibit','gear'),reward:{stage:1,amount:3}},
 {id:'museum',issuer:'doyun',name:'모든 시대의 방명록',description:'여섯 전시관의 기록을 모으고 마지막 관리자를 정화하세요.',condition:{all:[...STAGES.map((_,i)=>event(`a${i}`,'collect',`archive-${i}`)),event('final','boss','5')]},reward:{stage:5,amount:12}}
];
export const DIALOGUES={
 jeomdong:{start:'hello',nodes:{hello:{speaker:'점동이',text:'옹기도 사람도, 제 이야기를 들어 주는 이를 기다리는 거여. 오늘은 어떤 마음으로 들어갈 텐가?',choices:[{text:'만든 이의 마음을 먼저 위로할게.',flag:'approach',value:'comfort',next:'comfort'},{text:'남은 기록을 살펴 진실을 찾을게.',flag:'approach',value:'study',next:'study'}]},comfort:{speaker:'점동이',text:'좋구먼. 옹기관 2·8·13단계에서 전시대를 조사하고, 14단계에서 조명을 복구해 봐. 수호자를 정화해 원본 기록을 찾으면 안내 데스크에 가져오고.',choices:[{text:'함께 기억해 줄게.',flag:'jeomdongTrust',value:true}]},study:{speaker:'점동이',text:'옹기관 2·8·13단계에서 전시대를 조사하고 14단계에서 조명을 복구해 봐. 전투에서는 적의 재질을 감정하면 약점을 알 수 있어.',choices:[{text:'연구 일지에 남겨 둘게.',flag:'researchPromise',value:true}]}}},
 hwayu:{start:'mirror',nodes:{mirror:{speaker:'화유옹주의 잔향',text:'거울이 보여 주는 것은 얼굴만이 아니랍니다. 기억을 지키실 건가요, 세상에 전하실 건가요?',choices:[{text:'잊힌 이름을 지키겠습니다.',flag:'mirrorVow',value:'protect',next:'end'},{text:'박물관을 찾는 이들에게 전하겠습니다.',flag:'mirrorVow',value:'share',next:'end'}]},end:{speaker:'화유옹주의 잔향',text:'그 마음이라면 빛은 길을 잃지 않을 거예요. 석실의 거울을 순서대로 이어 주세요.',choices:[{text:'거울을 향해 나아간다.'}]}}}
};
