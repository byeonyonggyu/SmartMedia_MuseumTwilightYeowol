import {migrateCast,CAST_IDS} from '../data/NewCast.js';
import {freshExpedition,validateExpedition} from '../turn/Campaign.js';
import {freshSave,validateSave} from '../data/stages.js';
import {freshCollection,validateCollection,validateCollectionBattle} from './MuseumCollection.js';
export const SAVE_VERSION=1;
export function freshCampaign(character='sion',legacy=freshSave()){
 return {museumCollection:freshCollection(),version:SAVE_VERSION,castVersion:2,unlockedCharacters:[],profile:{nickname:'기록관',level:1},character,assistant:character,favorites:[character],cycle:1,playSeconds:0,phase:'day',location:{room:'desk',spawn:'default'},player:null,inventory:{'museum-coins':1000},equipment:{weapon:0,charm:null,activityRelic:null},minigames:{fishing:{plays:0,best:0,rods:['default'],rod:'default'},pottery:{plays:0,success:0},collection:{},junk:{}},world:{doors:[],switches:[],killed:[],visited:[],collected:[],choices:{}},rooms:{},quests:{},expedition:freshExpedition(legacy),legacy:validateSave(legacy)};
}
const object=v=>v&&typeof v==='object'&&!Array.isArray(v);
export function validateCampaign(input){
 if(!object(input)||input.version!==SAVE_VERSION)throw new Error('지원하지 않는 저장 버전입니다.');
 const d=structuredClone(input);
 d.profile??={nickname:'기록관',level:1};
 if(!object(d.profile)||typeof d.profile.nickname!=='string'||d.profile.nickname.trim().length<1||d.profile.nickname.length>12||!Number.isInteger(d.profile.level)||d.profile.level<1||d.profile.level>999)throw new Error('잘못된 학예사 프로필입니다.');
 d.profile.nickname=d.profile.nickname.trim();
 if(d.unlockedCharacters!==undefined&&(!Array.isArray(d.unlockedCharacters)||d.unlockedCharacters.some(id=>!CAST_IDS.includes(id))))throw new Error('동료 해금 기록 오류');
 const heroes=['seohwi','ara-maru','yunseo','rosette','mongdol','sion','hayeon','geom','taeon','jeomdong','hwayu','raon','yeonwoo','sera','roen'];d.assistant??=d.character;d.favorites??=[d.character];if(!heroes.includes(d.character)||!heroes.includes(d.assistant)||!Array.isArray(d.favorites)||d.favorites.some(id=>!heroes.includes(id))||!Number.isInteger(d.cycle)||d.cycle<1||d.cycle>999||!Number.isFinite(d.playSeconds)||d.playSeconds<0)throw new Error('캐릭터 또는 플레이 기록이 손상되었습니다.');
 if(!['day','night'].includes(d.phase)||!object(d.location)||!(/^(desk|[0-5]-(entry|gallery|archive|sanctum))$/).test(d.location.room))throw new Error('잘못된 방 위치입니다.');
 if(!object(d.world)||!object(d.rooms)||!object(d.quests)||!object(d.inventory)||!object(d.equipment))throw new Error('저장 필드가 누락되었습니다.');
 d.inventory['museum-coins']??=1000;d.equipment.activityRelic??=null;d.minigames??={fishing:{plays:0,best:0,rods:['default'],rod:'default'},pottery:{plays:0,success:0},collection:{},junk:{}};d.minigames.fishing.rods??=['default'];d.minigames.fishing.rod??='default';
 if(!object(d.minigames)||!object(d.minigames.fishing)||!object(d.minigames.pottery)||!object(d.minigames.collection)||!object(d.minigames.junk))throw new Error('잘못된 체험 기록입니다.');
 for(const n of [d.minigames.fishing.plays,d.minigames.fishing.best,d.minigames.pottery.plays,d.minigames.pottery.success])if(!Number.isInteger(n)||n<0||n>999999)throw new Error('잘못된 체험 횟수입니다.');
 const rodIds=['default','C','B','A','S'];if(!Array.isArray(d.minigames.fishing.rods)||!d.minigames.fishing.rods.includes('default')||d.minigames.fishing.rods.some(id=>!rodIds.includes(id))||!d.minigames.fishing.rods.includes(d.minigames.fishing.rod))throw new Error('잘못된 낚싯대 기록입니다.');d.minigames.fishing.rods=[...new Set(d.minigames.fishing.rods)];
 for(const bag of [d.minigames.collection,d.minigames.junk])for(const [id,n] of Object.entries(bag))if(typeof id!=='string'||id.length>80||!Number.isInteger(n)||n<0||n>999999)throw new Error('잘못된 체험 보관함입니다.');
 if(!(d.equipment.activityRelic===null||typeof d.equipment.activityRelic==='string'&&d.equipment.activityRelic.length<=80))throw new Error('잘못된 체험 유물 장착 정보입니다.');
 for(const key of ['doors','switches','killed','visited','collected'])if(!Array.isArray(d.world[key])||d.world[key].some(x=>typeof x!=='string'||x.length>120))throw new Error('잘못된 월드 플래그입니다.');
 if(!object(d.world.choices)||Object.values(d.world.choices).some(x=>typeof x!=='string'&&typeof x!=='boolean'))throw new Error('잘못된 대화 기록입니다.');
 if(![0,1,2].includes(d.equipment.weapon)||!(d.equipment.charm===null||Number.isInteger(d.equipment.charm)&&d.equipment.charm>=0&&d.equipment.charm<6))throw new Error('잘못된 장착 유물입니다.');
 for(const n of Object.values(d.inventory))if(!Number.isInteger(n)||n<0||n>999999)throw new Error('잘못된 인벤토리입니다.');
 if(d.player!==null){if(!object(d.player))throw new Error('잘못된 플레이어입니다.');for(const k of ['x','y','hp','maxHp','attack','focus','potions'])if(!Number.isFinite(d.player[k])||d.player[k]<0)throw new Error('잘못된 플레이어 스탯입니다.');if(d.player.x>1280||d.player.y>720||d.player.hp>d.player.maxHp)throw new Error('플레이어 범위 오류입니다.');}
 // Room snapshots contain data only: no projectiles, DOM handles, Sets or actor references.
 for(const [id,r] of Object.entries(d.rooms)){
  if(!/^[0-5]-(entry|gallery|archive|sanctum)$/.test(id)||!object(r)||!Array.isArray(r.nodes)||!Array.isArray(r.enemies)||!Array.isArray(r.drops))throw new Error('잘못된 방 상태입니다.');
  for(const actor of [...r.enemies,...(r.boss?[r.boss]:[])])if(!object(actor)||!['x','y','hp','maxHp'].every(k=>Number.isFinite(actor[k]))||actor.hp<0||actor.maxHp<=0||actor.hp>actor.maxHp||actor.x<0||actor.x>1280||actor.y<0||actor.y>720)throw new Error('잘못된 몬스터 상태입니다.');
  if(r.nodes.some(n=>!object(n)||typeof n.done!=='boolean'||!Number.isInteger(n.turn)||n.turn<0||n.turn>3)||r.drops.some(n=>!object(n)||!Number.isFinite(n.x)||!Number.isFinite(n.y)))throw new Error('잘못된 유물 상태입니다.');
 }
 if(Object.values(d.quests).some(q=>!object(q)||!object(q.counts)||typeof q.done!=='boolean'||Object.values(q.counts).some(n=>!Number.isInteger(n)||n<0)))throw new Error('잘못된 퀘스트 기록입니다.');
 d.museumCollection=validateCollection(d.museumCollection,heroes);d.legacy=validateSave(d.legacy);d.expedition=validateExpedition(d.expedition,d.legacy);validateCollectionBattle(d.expedition.pending,d.museumCollection,d.expedition.stage);return migrateCast(d);
}
export async function digest(text){if(!globalThis.crypto?.subtle)throw new Error('보안 연결(HTTPS 또는 localhost)에서 저장을 사용해 주세요.');const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');}
export class SaveManager {
 constructor({indexedDB=globalThis.indexedDB,name='yeowol-rpg',hash=digest}={}){this.factory=indexedDB;this.name=name;this.hash=hash;this.db=null;this.opening=null;this.queue=Promise.resolve();}
 open(){if(this.db)return Promise.resolve(this.db);if(this.opening)return this.opening;this.opening=new Promise((resolve,reject)=>{if(!this.factory){reject(new Error('이 환경에서는 IndexedDB 저장을 사용할 수 없습니다.'));return;}const request=this.factory.open(this.name,1);request.onupgradeneeded=()=>{const db=request.result;if(!db.objectStoreNames.contains('slots'))db.createObjectStore('slots',{keyPath:'slot'});};request.onerror=()=>reject(request.error);request.onblocked=()=>reject(new Error('다른 게임 탭을 닫고 다시 시도해 주세요.'));request.onsuccess=()=>{this.db=request.result;this.db.onversionchange=()=>this.close();resolve(this.db);};}).finally(()=>this.opening=null);return this.opening;}
 slot(id){if(!Number.isInteger(id)||id<1||id>3)throw new Error('슬롯은 1~3만 사용할 수 있습니다.');}
 async transaction(mode,action){const db=await this.open();return new Promise((resolve,reject)=>{const tx=db.transaction('slots',mode);let result;const req=action(tx.objectStore('slots'));req.onsuccess=()=>result=req.result;tx.oncomplete=()=>resolve(result);tx.onerror=()=>reject(tx.error||req.error);tx.onabort=()=>reject(tx.error||new Error('저장이 중단되었습니다.'));});}
 save(slot,data,reason='manual'){this.slot(slot);const snapshot=validateCampaign(data);const task=this.queue.catch(()=>{}).then(async()=>{const json=JSON.stringify(snapshot);if(json.length>16*1024*1024)throw new Error('저장 데이터가 허용 용량을 초과했습니다.');const record={slot,json,hash:await this.hash(json),updatedAt:Date.now(),reason,character:snapshot.character,nickname:snapshot.profile.nickname,cycle:snapshot.cycle,playSeconds:snapshot.playSeconds,room:snapshot.location.room};await this.transaction('readwrite',store=>reason==='new'||reason==='import'?store.add(record):store.put(record));return record;});this.queue=task;return task;}
 async list(){await this.queue.catch(()=>{});return this.transaction('readonly',store=>store.getAll());}
 async load(slot){this.slot(slot);await this.queue.catch(()=>{});const record=await this.transaction('readonly',store=>store.get(slot));if(!record)return null;if(await this.hash(record.json)!==record.hash)throw new Error('저장 무결성 검증에 실패했습니다. 원본 슬롯은 보존됩니다.');return validateCampaign(JSON.parse(record.json));}
 async remove(slot){this.slot(slot);await this.queue.catch(()=>{});return this.transaction('readwrite',store=>store.delete(slot));}
 close(){this.db?.close();this.db=null;}
}

