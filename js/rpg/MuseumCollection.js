import {MUSEUM_ITEMS,ITEM_BY_ID,ITEM_GRADES} from '../data/MuseumItems.js';
export const PIECES_REQUIRED=6;
export const freshCollection=()=>({fragments:{},restored:[],equipped:{},secondaryEquipped:{},lastDrop:null});
export const equippedItemIds=(c,hero)=>[c?.equipped?.[hero],c?.secondaryEquipped?.[hero]].filter(Boolean);
export function equipmentOwner(c,id){for(const bag of [c.equipped,c.secondaryEquipped||{}])for(const [hero,item] of Object.entries(bag))if(item===id)return hero;return null;}
export function combinedEffects(c,hero){return equippedItemIds(c,hero).reduce((sum,id)=>{for(const [k,n] of Object.entries(ITEM_BY_ID[id]?.effects||{}))sum[k]=(sum[k]||0)+n;return sum;},{});}
export function effectsForItems(ids){return ids.reduce((sum,id)=>{for(const [k,n] of Object.entries(ITEM_BY_ID[id]?.effects||{}))sum[k]=(sum[k]||0)+n;return sum;},{});}
export function validateCollection(value,heroes){
 const c=value===undefined?freshCollection():structuredClone(value),obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
 if(!obj(c)||!obj(c.fragments)||!Array.isArray(c.restored)||!obj(c.equipped))throw new Error('유물 수집 기록이 손상되었습니다.');c.secondaryEquipped??={};if(!obj(c.secondaryEquipped))throw new Error('잘못된 두 번째 유물 슬롯입니다.');
 for(const [id,n] of Object.entries(c.fragments))if(!ITEM_BY_ID[id]||!Number.isInteger(n)||n<0||n>999999)throw new Error('잘못된 유물 조각입니다.');
 if(new Set(c.restored).size!==c.restored.length||c.restored.some(id=>!ITEM_BY_ID[id]))throw new Error('잘못된 복원 유물입니다.');
 const entries=[...Object.entries(c.equipped),...Object.entries(c.secondaryEquipped)],used=entries.map(([,id])=>id);if(new Set(used).size!==used.length||entries.some(([hero,id])=>!heroes.includes(hero)||!c.restored.includes(id)))throw new Error('잘못된 수집 유물 장착입니다.');
 if(c.lastDrop!==null&&(!obj(c.lastDrop)||!ITEM_BY_ID[c.lastDrop.id]||c.lastDrop.count!==1))throw new Error('잘못된 유물 드랍 기록입니다.');return c;
}
export function dropChance(node){const level=Math.max(1,Math.min(20,Number(node?.level)||1));return Math.min(.85,.35+(level-1)*.25/19+(node?.kind==='elite'?.1:node?.kind==='boss'?.2:0));}
export function rollMuseumDrop(stage,node,rng=Math.random){
 if(!['battle','research','elite','boss'].includes(node?.kind)||rng()>=dropChance(node))return null;
 let roll=rng()*100,grade='C';for(const [g,{weight}] of Object.entries(ITEM_GRADES)){if(roll<weight){grade=g;break;}roll-=weight;}
 const pool=MUSEUM_ITEMS.filter(x=>(stage===5||x.stage===stage)&&x.grade===grade);return {id:pool[Math.min(pool.length-1,Math.floor(rng()*pool.length))].id,count:1};
}
export function collectMuseumDrop(collection,drop){if(!drop)return;const x=ITEM_BY_ID[drop.id];if(!x||drop.count!==1)throw new Error('잘못된 드랍입니다.');collection.fragments[x.id]=Math.min(999999,(collection.fragments[x.id]||0)+1);collection.lastDrop={...drop};}
export function restoreMuseumItem(collection,id){if(!ITEM_BY_ID[id]||collection.restored.includes(id)||(collection.fragments[id]||0)<PIECES_REQUIRED)throw new Error('같은 유물 조각 6개가 필요합니다.');collection.fragments[id]-=PIECES_REQUIRED;collection.restored.push(id);}
export function equipMuseumItem(collection,hero,id,pending=false,slot=0){if(pending)throw new Error('진행 중인 전투를 마친 뒤 장착하세요.');if(![0,1].includes(slot))throw new Error('장비 슬롯은 두 칸입니다.');collection.secondaryEquipped??={};const bag=slot===0?collection.equipped:collection.secondaryEquipped,other=slot===0?collection.secondaryEquipped:collection.equipped;if(id===null){delete bag[hero];return;}if(!collection.restored.includes(id))throw new Error('먼저 유물을 복원하세요.');if(other[hero]===id||[collection.equipped,collection.secondaryEquipped].some(b=>Object.entries(b).some(([h,v])=>h!==hero&&v===id)))throw new Error('이미 다른 슬롯에 장착 중입니다.');bag[hero]=id;}
export function applyMuseumEquipment(party,collection){return party.map(p=>{const ids=equippedItemIds(collection,p.id);if(!ids.length)return p;const e=combinedEffects(collection,p.id);return {...p,maxHp:Math.round(p.maxHp*(1+(e.hpPct||0)/100)),attack:Math.round(p.attack*(1+(e.attackPct||0)/100)),museumItem:ids[0],museumItems:ids,museumEffects:e};});}
export function effectText(item){const labels={hpPct:'최대 생명',attackPct:'공격력',reductionPct:'받는 피해 감소',healingPct:'주는 회복량',sanRecovery:'턴마다 SAN 회복'};return Object.entries(item.effects).map(([key,n])=>`${labels[key]} +${n}${key==='sanRecovery'?'':'%'}`).join(' · ');}
export function validateCollectionBattle(snapshot,collection,stage){
 if(!snapshot)return;
 const drop=snapshot.museumDrop;
 if(drop!==undefined&&drop!==null&&(!ITEM_BY_ID[drop.id]||drop.count!==1||(stage!==5&&ITEM_BY_ID[drop.id].stage!==stage)))throw new Error('전투 유물 드랍 기록 오류');
 if(snapshot.museumDropClaimed!==undefined&&typeof snapshot.museumDropClaimed!=='boolean')throw new Error('전투 유물 수령 기록 오류');
 for(const p of snapshot.party){if(p.museumItem===undefined&&p.museumEffects===undefined)continue;const ids=p.museumItems??[p.museumItem];if(!Array.isArray(ids)||ids.length<1||ids.length>2||new Set(ids).size!==ids.length||ids.some(id=>!ITEM_BY_ID[id]||!collection.restored.includes(id))||p.museumItem!==ids[0]||JSON.stringify(p.museumEffects)!==JSON.stringify(effectsForItems(ids)))throw new Error('전투 장착 효과 기록 오류');}
}
