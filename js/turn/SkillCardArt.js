import {curatorSkill} from './CuratorSkillDesigns.js';
const owners=new Set(['seohwi','ara-maru','yunseo','rosette','mongdol']);
export function skillCardArt(card){if(curatorSkill(card.id))return `./assets/curator-combat-v6/cards/${card.id}.png`;return owners.has(card.owner)?`./assets/skill-card-art-v2/${card.id}.png`:null;}
export function cardPattern(card){
 if(card.type==='heal')return '전체 회복';
 if(card.type==='anchor')return '정화 · 보호';
 if(card.type==='shield'||card.type==='ward')return '전체 방어';
 return `${card.all?'전체':'단일'} · ${card.hits||1}타${card.reveal?' · 감정':''}`;
}
