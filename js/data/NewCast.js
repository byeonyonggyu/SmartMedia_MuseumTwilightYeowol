import {INITIAL_STORIES} from './InitialStories.js';
// Stable runtime IDs; concept folders are never loaded by the game directly.
export const INITIAL_IDS=['sion','hayeon','geom','taeon'];
export const AWAKENED_IDS=['seohwi','ara-maru','yunseo','rosette','mongdol'];
export const CAST_IDS=[...INITIAL_IDS,...AWAKENED_IDS];
export const DEFAULT_PARTY=[...INITIAL_IDS];
const base='new-cast/';
export const NEW_CHARACTERS=[
 {id:'sion',name:'시온',role:'이름을 비추는 기록 학예사',description:'이전 전시 목록에서 사라진 기증자의 이름을 되찾는 기록 학예사. 청동 거울빛 투사기로 감춰진 원념을 드러냅니다.',color:'#8bd5ef',hp:5,attack:2,speed:1,weapon:0},
 {id:'hayeon',name:'하연',role:'금빛 이음을 놓는 복원사',description:'균열도 유물이 살아온 흔적이라 믿는 자기 복원사. 금빛 수복선으로 동료의 상처와 흐트러진 기억을 잇습니다.',color:'#a9e4ca',hp:0,attack:1,speed:1,weapon:1},
 {id:'geom',name:'겸',role:'지층의 흔적을 읽는 발굴 조사원',description:'파묻힌 이야기를 찾아내는 현장 고고 조사원. 광물 관측 도구와 파쇄 장비로 침식의 단단한 껍질만 갈라 유물을 지켜 냅니다.',color:'#74c7af',hp:12,attack:4,speed:1,weapon:2},
 {id:'taeon',name:'태온',role:'마지막 문을 지키는 수장고지기',description:'전시되지 못한 유물까지 기억하는 수장고 관리자. 청동 방패와 방울 공명으로 조사단 앞에 서는 수호자입니다.',color:'#d4b47e',hp:30,attack:0,speed:1,weapon:2},
 {id:'seohwi',unlock:'0:20',name:'서휘',role:'푸른 도깨비불의 화랑',description:'차갑고 진지한 화랑. 푸른 도깨비불로 유물에 깃든 침식을 정화합니다.',color:'#62d8ff',hp:8,attack:3,speed:1,weapon:0},
 {id:'ara-maru',unlock:'1:20',name:'아라·마루',role:'시간을 건너온 선사의 동료',description:'쾌활한 선사 시대의 두 동료. 마루는 근접 방어, 아라는 새총 원거리 공격을 담당합니다. 전투 중 1 EP로 교대합니다.',color:'#d2ae76',hp:25,attack:2,speed:1,weapon:0},
 {id:'yunseo',unlock:'4:20',name:'윤서',role:'겁 많은 오컬트부 퇴마사',description:'무서워도 퇴마록을 놓지 않는 오컬트부 학생. 영혼의 흔적을 드러내고 침식을 몰아냅니다.',color:'#b9a1ed',hp:0,attack:4,speed:1,weapon:1},
 {id:'rosette',unlock:'3:20',name:'로제트',role:'물과 요정의 티타임',description:'홍차를 사랑하는 귀족 소녀. 찻잔에 담긴 물과 요정의 힘으로 동료를 치유합니다.',color:'#9dd5ff',hp:-5,attack:1,speed:1,weapon:1},
 {id:'mongdol',unlock:'2:20',name:'몽돌',role:'수석을 모으는 해달',description:'좋은 돌을 발견하면 눈이 반짝이는 해달. 수집한 돌로 적을 공격하고 조사단을 지킵니다.',color:'#b9b08b',hp:20,attack:2,speed:1,weapon:2}
].map(c=>({...c,story:INITIAL_STORIES[c.id]||null,art:base+(c.id==='ara-maru'?'maru':c.id)+'-idle.png',lobbyArt:base+c.id+'-illustration.png',portrait:base+c.id+'-portrait.png'}));
export const LEGACY_CAST_MAP={sion:'yunseo',hayeon:'rosette',geom:'seohwi',taeon:'ara-maru',jeomdong:'seohwi',hwayu:'yunseo',raon:'mongdol',yeonwoo:'rosette',sera:'rosette',roen:'mongdol'};
export function migrateCast(data){
 if(data.castVersion===2)return data;
 // Earlier releases offered the gallery companions immediately. Preserve
 // those already selected in a save; new records earn them through chapters.
 const used=[data.character,data.assistant,...(data.expedition?.party||[])];
 data.unlockedCharacters=[...new Set([...(data.unlockedCharacters||[]),...used.filter(id=>AWAKENED_IDS.includes(id))])];
 data.castVersion=2;return data;
}

