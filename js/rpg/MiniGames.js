import {ITEM_BY_ID} from '../data/MuseumItems.js';
import {collectMuseumDrop,freshCollection} from './MuseumCollection.js';
import {fitPotteryRelic,potteryActor,potteryPieces,potteryReading,potteryRelics} from './PotteryWorkshop.js';
import {FishingActor,fishingCastId} from './FishingCast.js';
import {CHARACTERS,characterUnlocked} from '../data/campaign.js';
const $=id=>document.getElementById(id);

export const ACTIVITY_RELICS=[
 {id:'s-onggi-master-seal',grade:'S',name:'점말 옹기장 금장 낙관',icon:'♨',effect:'생명 +35 · 정화력 +6',hp:35,attack:6},
 {id:'s-celadon-moon-jar',grade:'S',name:'달빛 청화백자 대호',icon:'◯',effect:'생명 +30 · 정화력 +7',hp:30,attack:7},
 {id:'s-royal-bronze-mirror',grade:'S',name:'왕실 연화문 청동거울',icon:'☾',effect:'정화력 +9',hp:0,attack:9},
 {id:'s-school-first-register',grade:'S',name:'소사공립학교 최초 학적부',icon:'▤',effect:'생명 +45 · 정화력 +3',hp:45,attack:3},
 {id:'s-stone-age-jade-axe',grade:'S',name:'고강동 선사 옥빛 돌도끼',icon:'◇',effect:'생명 +20 · 정화력 +8',hp:20,attack:8},
 {id:'a-onggi-dragon',grade:'A',name:'용문양 옹기편',icon:'♨',effect:'생명 +22 · 정화력 +4',hp:22,attack:4},
 {id:'a-porcelain-flower',grade:'A',name:'백자 철화 모란편',icon:'❋',effect:'생명 +18 · 정화력 +5',hp:18,attack:5},
 {id:'a-bronze-chime',grade:'A',name:'청동 풍경의 울림',icon:'♬',effect:'정화력 +6',hp:0,attack:6},
 {id:'a-school-badge',grade:'A',name:'근대 학교 은빛 교표',icon:'▧',effect:'생명 +26 · 정화력 +3',hp:26,attack:3},
 {id:'b-pottery-spatula',grade:'B',name:'옹기장 나무 근개',icon:'⌇',effect:'생명 +14 · 정화력 +2',hp:14,attack:2},
 {id:'b-glaze-bowl',grade:'B',name:'유약 시험 사발',icon:'◡',effect:'생명 +10 · 정화력 +3',hp:10,attack:3},
 {id:'b-archive-key',grade:'B',name:'수장고 황동 열쇠',icon:'⚿',effect:'정화력 +4',hp:0,attack:4},
 {id:'b-ink-stone',grade:'B',name:'학예 기록 벼루',icon:'▰',effect:'생명 +16 · 정화력 +2',hp:16,attack:2},
 {id:'c-clay-bead',grade:'C',name:'옹기토 구슬',icon:'●',effect:'생명 +8',hp:8,attack:0},
 {id:'c-porcelain-chip',grade:'C',name:'푸른 백자 조각',icon:'◆',effect:'정화력 +2',hp:0,attack:2},
 {id:'c-rope-knot',grade:'C',name:'유물 포장 매듭',icon:'⌘',effect:'생명 +6 · 정화력 +1',hp:6,attack:1},
 {id:'c-label-card',grade:'C',name:'빛바랜 전시 라벨',icon:'▱',effect:'생명 +5 · 정화력 +1',hp:5,attack:1}
];
export const JUNK=[
 {id:'junk-ticket',name:'젖은 관람권',icon:'▱'},
 {id:'junk-cap',name:'찌그러진 병뚜껑',icon:'◉'},
 {id:'junk-wrapper',name:'오래된 과자 봉지',icon:'▰'},
 {id:'junk-string',name:'엉킨 낚싯줄',icon:'⌁'},
 {id:'junk-stone',name:'평범한 연못 돌멩이',icon:'●'}
];
export const FISH_RATES=Object.freeze({S:.001,A:.499,B:7.5,C:27,JUNK:65});
export const FISHING_RODS=Object.freeze({
 default:{name:'기본 대나무 낚싯대',cost:0,safe:24,bite:1450,asset:'default',grade:'기본'},
 C:{name:'단단한 목제 낚싯대',cost:800,safe:29,bite:1650,asset:'c',grade:'C'},
 B:{name:'청록 칠목 낚싯대',cost:2500,safe:34,bite:1900,asset:'b',grade:'B'},
 A:{name:'월문 금장 낚싯대',cost:7000,safe:40,bite:2200,asset:'a',grade:'A'},
 S:{name:'옥월 명인의 낚싯대',cost:18000,safe:48,bite:2650,asset:'s',grade:'S'}
});
export const POTTERY_RULES=Object.freeze({C:{cost:150,width:34,need:58},B:{cost:500,width:24,need:70},A:{cost:1500,width:14,need:82},S:{cost:5000,width:7,need:93}});
export function rollFishing(random=Math.random){const n=random()*100;let grade=n<FISH_RATES.S?'S':n<FISH_RATES.S+FISH_RATES.A?'A':n<8?'B':n<35?'C':'JUNK';const pool=grade==='JUNK'?JUNK:ACTIVITY_RELICS.filter(x=>x.grade===grade);return {...pool[Math.min(pool.length-1,Math.floor(random()*pool.length))],grade};}
export function activityBonus(data){const id=data?.equipment?.activityRelic,relic=ACTIVITY_RELICS.find(x=>x.id===id);return relic?{hp:relic.hp,attack:relic.attack}:{hp:0,attack:0};}

export class MiniGames{
 constructor(rpg,{random=Math.random}={}){this.rpg=rpg;this.random=random;this.timers=new Set();this.frame=0;this.fishAnimTimer=0;this.fishState='idle';this.fishLocked=false;}
 dispose(){this.fishingActor?.dispose();this.fishingActor=null;for(const id of this.timers)clearTimeout(id);this.timers.clear();clearInterval(this.fishAnimTimer);this.fishAnimTimer=0;globalThis.cancelAnimationFrame?.(this.frame);this.frame=0;this.fishState='idle';this.fishLocked=false;}
 delay(fn,ms){const id=setTimeout(()=>{this.timers.delete(id);fn();},ms);this.timers.add(id);return id;}
 get data(){const d=this.rpg.data;d.minigames??={fishing:{plays:0,best:0,rods:['default'],rod:'default'},pottery:{plays:0,success:0},collection:{},junk:{}};d.minigames.fishing.rods??=['default'];d.minigames.fishing.rod??='default';return d.minigames;}
 coins(){return this.rpg.data.inventory['museum-coins']||0;}
 async spend(amount){if(this.coins()<amount)throw new Error(`박물관 주화가 ${amount.toLocaleString()}개 필요합니다.`);this.rpg.data.inventory['museum-coins']-=amount;}
 grant(item){const bag=item.grade==='JUNK'?this.data.junk:this.data.collection;bag[item.id]=Math.min(999999,(bag[item.id]||0)+1);}
 menu(){this.dispose();const g=this.rpg.game,d=this.data,owned=Object.keys(d.collection).length;
  g.view('minigames',`<section class="activity-yard"><header><button id="activity-back">← 안내 데스크</button><div><small>BUCHEON MUSEUM · EXPERIENCE HALL</small><h1>달빛 체험관</h1></div><div class="activity-wallet"><img src="./assets/ui-currency/museum-coin-v1.png" alt=""> <b>${this.coins().toLocaleString()}</b> 박물관 주화</div></header><div class="activity-choices"><button id="activity-fishing" class="activity-choice fishing"><span>낚시 체험</span><strong>달빛 연못의 잃어버린 물건</strong><small>1회 50 주화 · S급 전체 확률 0.001%</small></button><button id="activity-pottery" class="activity-choice pottery"><span>옹기 굽기</span><strong>흙 밟기부터 가마 불까지</strong><small>등급을 정하고 세 제작 공정을 완성하세요</small></button></div><footer><button id="activity-collection">유물 장비 도록 · ${owned}/${ACTIVITY_RELICS.length}</button><span>낚시 ${d.fishing.plays}회 · 옹기 완성 ${d.pottery.success}/${d.pottery.plays}</span></footer></section>`);
  $('activity-back').onclick=()=>this.rpg.desk();$('activity-fishing').onclick=()=>this.fishing();$('activity-pottery').onclick=()=>this.potterySelect();$('activity-collection').onclick=()=>this.collection();
 }
 fishingCharacter(){const id=fishingCastId(this.fishingHero||this.rpg.character?.id||this.rpg.data?.character);return CHARACTERS.find(c=>c.id===id)||CHARACTERS[0];}
 fishing(){this.dispose();const hero=this.fishingCharacter();const g=this.rpg.game,rod=FISHING_RODS[this.data.fishing.rod]||FISHING_RODS.default,half=rod.safe/2;
  g.view('minigame-fishing',`<section class="fishing-game"><header class="minigame-header"><button id="mini-back">← 체험관</button><div><small>MOON POND FISHING</small><h1>달빛 연못 낚시</h1></div><span class="minigame-wallet"><img src="./assets/ui-currency/museum-coin-v1.png" alt=""><b>${this.coins().toLocaleString()}</b><small>박물관 주화</small></span></header><div class="fishing-tension"><b id="fish-meter-label">CASTING</b><div><i id="fish-safe" style="left:${50-half}%;width:${rod.safe}%"></i><em id="fish-needle"></em><u id="fish-distance"></u></div><span id="fish-count">릴을 눌러 시작</span></div><div class="fishing-platform"></div><div class="fish-bubble" id="fish-bubble">…</div><div class="fishing-character"><canvas id="geom-fishing" class="geom-fishing-frame fishing-cast-canvas" width="512" height="512" data-hero="${hero.id}" role="img" aria-label="${hero.name} 낚시 동작"></canvas></div><div class="pond-ripple" id="pond-ripple"></div><aside class="fishing-guide"><strong id="fish-title">물결을 읽어 보세요</strong><p id="fish-guide">50 주화를 사용합니다. 릴을 눌러 던지고, 입질 뒤에는 누르고 떼며 장력을 조절하세요.</p></aside><button id="fish-action" class="fishing-reel" aria-label="낚시 릴"><i></i><span>던지기</span><small id="reel-hint">눌러서 시작</small></button><div class="fishing-tools"><button id="fish-companion">낚시 동료</button><button id="fish-shop">낚싯대 상점</button><button id="fish-rates">획득 확률</button></div></section>`);
  this.fishState='ready';this.fishLocked=false;this.fishingSettled=false;this.startFishingFrames('ready');$('fish-companion').onclick=()=>this.fishingPicker();$('mini-back').onclick=()=>this.menu();$('fish-rates').onclick=()=>this.rates();$('fish-shop').onclick=()=>this.rodShop();const action=$('fish-action'),release=()=>{this.fishHolding=false;if($('reel-hint')&&this.fishState==='reel')$('reel-hint').textContent='놓음 · 장력 감소';};action.onclick=()=>{if(this.fishState!=='reel')this.handleFishingAction();};action.onpointerdown=e=>{if(this.fishState!=='reel')return;e.preventDefault();this.fishHolding=true;this.tension=Math.min(96,this.tension+6);if(this.tension>16&&this.tension<86)this.distance=Math.min(this.requiredDistance,this.distance+1.25);$('reel-hint').textContent='누르는 중 · 감기';action.setPointerCapture?.(e.pointerId);};action.onpointerup=release;action.onpointercancel=release;action.onlostpointercapture=release;action.onkeydown=e=>{if(this.fishState==='reel'&&(e.code==='Space'||e.code==='Enter')){e.preventDefault();this.fishHolding=true;$('reel-hint').textContent='누르는 중 · 감기';}};action.onkeyup=release;
 }
 startFishingFrames(state){const actor=$('geom-fishing');if(!actor)return;if(!this.fishingActor||this.fishingActor.canvas!==actor){this.fishingActor?.dispose();this.fishingActor=new FishingActor(actor,this.fishingCharacter().id,{reduced:!!this.rpg.game.fx?.reduced});}this.fishingActor.play(state);const picker=$('fish-companion');if(picker)picker.disabled=state!=='ready';} setFishVisual(state,title,guide,button,disabled=false){this.fishState=state;const sprite=$('geom-fishing'),b=$('fish-action'),bubble=$('fish-bubble');if(sprite){sprite.className=`geom-fishing-frame fishing-cast-canvas state-${state}`;this.startFishingFrames(state);}if($('fish-title'))$('fish-title').textContent=title;if($('fish-guide'))$('fish-guide').textContent=guide;if(b){b.querySelector('span').textContent=button;b.disabled=disabled;if($('reel-hint'))$('reel-hint').textContent=state==='reel'?'누르고 감기 · 떼어 식히기':state==='ready'?'눌러서 시작':'';b.classList.toggle('bite',state==='bite');b.classList.toggle('holding',!!this.fishHolding);}if(bubble){bubble.textContent=state==='bite'?'!':state==='wait'?'…':state==='success'?'★':state==='fail'?'…':'';bubble.className=`fish-bubble ${state}`;}}
 fishingPicker(){if(this.fishState!=='ready'||this.fishLocked)return;const r=this.rpg,list=CHARACTERS.filter(c=>characterUnlocked(r.data,c.id)),current=this.fishingCharacter().id;r.game.dialog('<section class="fishing-companion-picker"><h2>낚시 동료</h2><div class="fishing-companion-grid">'+list.map(c=>'<button data-fishing-hero="'+c.id+'" aria-pressed="'+(current===c.id)+'"><img src="./assets/hub-cast/'+c.id+'-idle.png" alt=""><b>'+c.name+'</b></button>').join('')+'</div><button data-close>닫기</button></section>');document.querySelectorAll('[data-fishing-hero]').forEach(b=>b.onclick=()=>{this.fishingHero=b.dataset.fishingHero;r.game.closeDialog();this.fishing();});}
 handleFishingAction(){if(this.fishLocked)return;if(this.fishState==='ready')this.castFishing();else if(this.fishState==='bite')this.hookFishing();}
 castFishing(){if(this.fishState!=='ready')return;this.fishLocked=true;this.rpg.run(async()=>{await this.spend(50);this.data.fishing.plays++;await this.rpg.save('fishing-cast');this.setFishVisual('cast','낚싯줄을 펼칩니다','낚싯줄을 물가로 던집니다.','던지는 중',true);$('fish-meter-label').textContent='CASTING';$('pond-ripple')?.classList.add('waiting');this.delay(()=>{this.fishLocked=false;this.setFishVisual('wait','입질을 기다리는 중','말풍선이 느낌표로 바뀌는 순간 릴을 누르세요.','대기',true);this.delay(()=>{if(this.fishState!=='wait')return;const rod=FISHING_RODS[this.data.fishing.rod]||FISHING_RODS.default;this.setFishVisual('bite','입질이다!','느낌표가 사라지기 전에 릴을 누르세요.','낚아채기');$('pond-ripple')?.classList.add('bite');this.delay(()=>{if(this.fishState==='bite')this.fishingFail('물고기가 도망갔다…');},rod.bite);},700+this.random()*1300);},680);}).catch(()=>{this.fishLocked=false;this.fishState='ready';});}
 hookFishing(){if(this.fishState!=='bite')return;$('pond-ripple')?.classList.remove('bite');this.pendingCatch=rollFishing(this.random);this.requiredDistance={S:110,A:82,B:61,C:43,JUNK:28}[this.pendingCatch.grade];this.distance=0;this.tension=42;this.slackTime=0;this.fishHolding=false;this.setFishVisual('reel','릴을 눌렀다 떼며 당기세요','누르면 장력과 거리가 오르고, 놓으면 장력이 내려갑니다. 붉은 구간을 피하세요.','당기기');$('fish-meter-label').textContent='TENSION';this.reelStart=performance.now();this.reelLast=this.reelStart;const tick=now=>this.reelFrame(now);this.frame=requestAnimationFrame(tick);}
 reelFrame(now){if(this.fishState!=='reel')return;const dt=Math.min(.05,(now-this.reelLast)/1000);this.reelLast=now;const rod=FISHING_RODS[this.data.fishing.rod]||FISHING_RODS.default;this.tension=Math.max(0,Math.min(100,this.tension+(this.fishHolding?46:-29)*dt));const stable=this.tension>16&&this.tension<86;if(this.fishHolding&&stable)this.distance+=dt*(10+rod.safe*.075);else if(!stable)this.distance=Math.max(0,this.distance-dt*3.5);this.slackTime=this.tension<3?this.slackTime+dt:0;const needle=$('fish-needle'),fill=$('fish-distance'),b=$('fish-action');if(needle)needle.style.left=this.tension+'%';if(fill)fill.style.width=Math.min(100,this.distance/this.requiredDistance*100)+'%';if($('fish-count'))$('fish-count').textContent=`${Math.floor(this.distance)} / ${this.requiredDistance} m`;b?.classList.toggle('holding',this.fishHolding);if(this.tension>=98)return this.fishingFail('줄의 장력이 너무 높아 끊어졌다…');if(this.slackTime>2.2)return this.fishingFail('줄이 느슨해져 물고기가 도망갔다…');if(this.distance>=this.requiredDistance)return this.fishingWin();this.frame=requestAnimationFrame(t=>this.reelFrame(t));}
 fishingWin(){if(this.fishingSettled)return;this.fishingSettled=true;cancelAnimationFrame(this.frame);this.frame=0;this.fishHolding=false;this.fishLocked=true;const item=this.pendingCatch||rollFishing(this.random);this.grant(item);this.rpg.event?.('fish-found','pond');this.data.fishing.best=Math.max(this.data.fishing.best,{S:5,A:4,B:3,C:2,JUNK:1}[item.grade]);this.setFishVisual('success','낚시 성공!',item.name+(item.effect?' · '+item.effect:''),'성공',true);if($('fish-meter-label'))$('fish-meter-label').textContent='획득';if($('fish-count'))$('fish-count').textContent=item.name;this.delay(()=>this.result('낚시 성공',item,()=>this.fishing()),1050);this.rpg.run(()=>this.rpg.save('fishing-result'));}
 fishingFail(message){if(this.fishingSettled)return;this.fishingSettled=true;cancelAnimationFrame(this.frame);this.frame=0;this.fishHolding=false;this.fishLocked=true;this.setFishVisual('fail','낚시 실패',message,'실패',true);this.delay(()=>this.result('낚시 실패',{grade:'—',name:message,icon:'≈'},()=>this.fishing()),1050);} rodShop(){const owned=this.data.fishing.rods,current=this.data.fishing.rod;this.rpg.game.dialog(`<section class="rod-shop"><small>MOON POND TACKLE SHOP</small><h2>달빛 낚싯대 상점</h2><p>좋은 낚싯대는 안전 구간과 입질 시간이 늘어납니다. 유물 획득 확률은 동일합니다.</p><div class="rod-grid">${Object.entries(FISHING_RODS).map(([id,x])=>`<article class="grade-${x.grade}"><div class="rod-art" style="background-image:url('./assets/fishing-rod-${x.asset}-v2.png')"></div><b>${x.name}</b><small>안전 구간 ${x.safe}% · 입질 ${(x.bite/1000).toFixed(2)}초</small><button data-rod="${id}" ${current===id?'disabled':''}>${current===id?'장착 중':owned.includes(id)?'장착하기':`${x.cost.toLocaleString()} 주화로 구매`}</button></article>`).join('')}</div><button data-close>닫기</button></section>`);document.querySelectorAll('[data-rod]').forEach(b=>b.onclick=()=>this.buyOrEquipRod(b.dataset.rod));}
 buyOrEquipRod(id){this.rpg.run(async()=>{const rod=FISHING_RODS[id];if(!rod)throw new Error('알 수 없는 낚싯대입니다.');if(!this.data.fishing.rods.includes(id)){await this.spend(rod.cost);this.data.fishing.rods.push(id);}this.data.fishing.rod=id;await this.rpg.save('fishing-rod');this.rpg.game.closeDialog();this.fishing();this.rpg.game.toast(`${rod.name} 장착 완료`);});}
 potterySelect(grade=null){
  this.dispose();
  const g=this.rpg.game,rule=POTTERY_RULES[grade];
  const choices=rule
   ? `<div class="pottery-relic-picker" aria-label="제작할 유물">${potteryRelics(grade).map(item=>`<button data-pottery-relic="${item.id}" ${this.coins()<rule.cost?'disabled':''}><img src="${item.icon}" alt=""><b>${item.name}</b></button>`).join('')}</div>`
   : `<div class="pottery-grades">${Object.entries(POTTERY_RULES).map(([key,r])=>`<button data-pottery-grade="${key}" class="grade-${key}"><b>${key}급 제작</b><span>${r.cost.toLocaleString()} 주화</span><small>판정 폭 ${r.width}% · 목표 점수 ${r.need}</small></button>`).join('')}</div>`;
  g.view('minigame-pottery',`<section class="pottery-game select ${rule?'relic-select':''}"><header class="minigame-header"><button id="mini-back">${rule?'← 등급 선택':'← 체험관'}</button><div><h1>${rule?grade+'급 유물 선택':'옹기의 제작 과정'}</h1></div><span class="minigame-wallet"><img src="./assets/ui-currency/museum-coin-v1.png" alt=""><b>${this.coins().toLocaleString()}</b><small>박물관 주화</small></span></header>
   ${rule?'':'<div class="pottery-process"><article><strong>흙 준비</strong></article><article><strong>형태 빚기</strong></article><article><strong>가마 굽기</strong></article></div>'}
   ${choices}<p class="pottery-note">${rule?rule.cost.toLocaleString()+' 주화 · 성공 시 선택한 유물 조각 +1':'세 공정을 마치면 평균 점수로 완성 여부를 판정합니다.'}</p></section>`);
  $('mini-back').onclick=()=>rule?this.potterySelect():this.menu();
  document.querySelectorAll('[data-pottery-grade]').forEach(b=>b.onclick=()=>this.potterySelect(b.dataset.potteryGrade));
  document.querySelectorAll('[data-pottery-relic]').forEach(b=>b.onclick=()=>this.startPottery(b.dataset.potteryRelic,b));
 }
 startPottery(id,button){
  const item=ITEM_BY_ID[id];
  if(this.potteryStarting||!item||!potteryRelics(item.grade).includes(item))return;
  this.potteryStarting=true;
  this.rpg.run(async()=>{
   try{
    await this.spend(POTTERY_RULES[item.grade].cost);
    this.data.pottery.plays++;
    await this.rpg.save('pottery-start');
    if(button.isConnected)this.potteryRound(item);
   }finally{this.potteryStarting=false;}
  });
 }
 potteryRound(item){
  this.dispose();
  const g=this.rpg.game,grade=item.grade,rule=POTTERY_RULES[grade],readings=[];
  const titles=['흙 밟기와 늘이기','바닥 작업과 옹기 빚기','완성하고 말리기 · 가마 굽기'];
  const instructions=['흙의 단단함을 고르게 맞추세요','물레의 중앙에서 형태를 세우세요','중심 구간에서 가마 불을 마무리하세요'];
  g.view('minigame-pottery',`<section class="pottery-game play"><header class="minigame-header"><button id="mini-back">제작 포기</button><div><small id="craft-stage"></small><h1 id="craft-title"></h1></div><span id="craft-average"></span></header>
   ${potteryActor(this.rpg.character.id)}
   <div id="craft-relic" class="pottery-relic-preview" style="--relic:url('${item.icon}')" role="img" aria-label="${item.name}"></div>
   <div class="craft-meter" style="--zone:${rule.width}%"><div class="craft-zone"></div><em id="craft-needle"></em></div>
   <aside class="craft-instruction"><strong id="craft-instruction"></strong><p id="craft-feedback" role="status"></p></aside>
   <div class="craft-control"><button id="craft-hit" class="minigame-action">공정 확정</button></div></section>`);
  $('mini-back').onclick=()=>this.menu();
  const actor=document.querySelector('.pottery-actor'),needle=$('craft-needle'),hit=$('craft-hit'),preview=$('craft-relic');
  fitPotteryRelic(preview,item.icon).catch(()=>{});
  const speed={C:720,B:590,A:470,S:350}[grade];
  let position=0,start=0;
  const tick=now=>{
   position=(1-Math.cos((now-start)/speed*Math.PI))*50;
   needle.style.left=position+'%';
   this.frame=requestAnimationFrame(tick);
  };
  const next=()=>{
   const step=readings.length;
   $('craft-stage').textContent=grade+'급 · '+(step+1)+'/3';
   $('craft-title').textContent=titles[step];
   $('craft-instruction').textContent=instructions[step];
   $('craft-feedback').textContent='바늘이 초록 구간에 올 때 눌러 주세요.';
   $('craft-average').textContent='현재 평균 '+(step?Math.round(readings.reduce((sum,r)=>sum+r.score,0)/step):0);
   actor.dataset.reaction='idle';
   preview.querySelector('.pottery-join')?.remove();
   hit.textContent=step===2?'가마 불 마무리':'공정 확정';
   hit.disabled=false;
   start=performance.now();
   tick(start);
  };
  preview.innerHTML=potteryPieces(readings);
  hit.onclick=()=>{
   if(hit.disabled)return;
   hit.disabled=true;
   cancelAnimationFrame(this.frame);
   const reading=potteryReading(position,rule.width);
   readings.push(reading);
   actor.dataset.reaction=reading.quality==='good'?'happy':'sad';
   preview.innerHTML=potteryPieces(readings);
   preview.querySelectorAll('.pottery-piece')[readings.length-1]?.classList.add('arriving');
   $('craft-feedback').textContent=({good:'정확하게 맞물렸습니다',rough:'조각이 조금 어긋났습니다',miss:'조각이 크게 어긋났습니다'})[reading.quality]+' · '+reading.score+'점';
   this.delay(()=>readings.length===3?this.finishPottery(item,readings,hit):next(),g.fx?.reduced?170:720);
  };
  next();
 }
 finishPottery(item,readings,button){
  const average=Math.round(readings.reduce((sum,r)=>sum+r.score,0)/readings.length);
  const success=average>=POTTERY_RULES[item.grade].need;
  const result=success?item:{id:'junk-pottery',name:'깨진 옹기편',icon:'',grade:'JUNK'};
  if(success){
   collectMuseumDrop(this.rpg.data.museumCollection??=freshCollection(),{id:item.id,count:1});
   this.data.pottery.success++;
   this.rpg.event?.('pottery-made','workshop');
  }else this.grant(result);
  this.rpg.run(async()=>{
   await this.rpg.save('pottery-result');
   if(button.isConnected)this.result(success?'제작 성공 · 평균 '+average:'제작 실패 · 평균 '+average,result,()=>this.potterySelect(item.grade),true);
  });
 }

 result(title,item,again,pottery=false){this.dispose();this.rpg.game.dialog(`<section class="minigame-result ${pottery?'pottery-result':''} grade-${item.grade}"><span class="result-relic ${pottery&&item.grade==='JUNK'?'broken-pottery':''}">${pottery?(item.icon?'<img src="'+item.icon+'" alt="">':''):item.icon}</span><small>${item.grade==='JUNK'?'박물관 주변 정리품':item.grade+' GRADE RELIC'}</small><h2>${title}</h2><h3>${item.name}</h3>${pottery&&item.grade!=='JUNK'?'<p>선택한 유물 조각 +1 · 같은 조각 6개로 장비를 복원할 수 있습니다.</p>':item.effect?`<p>${item.effect}<br>유물 장비 도록에서 장착할 수 있습니다.</p>`:'<p>장비로 사용할 수 없지만 체험 기록에 보관됩니다.</p>'}<div class="actions"><button id="mini-again">한 번 더</button><button id="mini-collection">유물 장비 도록</button><button id="mini-menu">체험관</button></div></section>`);$('mini-again').onclick=()=>{this.rpg.game.closeDialog();again();};$('mini-collection').onclick=()=>{this.rpg.game.closeDialog();if(pottery)this.rpg.equipment();else this.collection();};$('mini-menu').onclick=()=>{this.rpg.game.closeDialog();this.menu();};}
 rates(){this.rpg.game.dialog(`<small>MOON POND DROP RATE</small><h2>달빛 낚시 획득 확률</h2><div class="rate-table">${Object.entries(FISH_RATES).map(([g,n])=>`<div class="grade-${g}"><b>${g==='JUNK'?'박물관 주변 물건':g+'급 유물'}</b><span>${n}%</span></div>`).join('')}</div><p>S급은 최고급 유물 5종이며 각 유물의 개별 확률은 0.0002%입니다. 매 낚시는 독립 확률로 판정됩니다.</p><button data-close>확인</button>`);}
 collection(){this.dispose();const d=this.data,equipped=this.rpg.data.equipment.activityRelic;this.rpg.game.view('minigame-collection',`<section class="activity-collection"><header class="minigame-header"><button id="mini-back">← 체험관</button><div><small>ACTIVITY RELIC COLLECTION</small><h1>유물 장비 도록</h1></div><span>${Object.keys(d.collection).length}/${ACTIVITY_RELICS.length}</span></header><div class="collection-grid">${ACTIVITY_RELICS.map(x=>{const count=d.collection[x.id]||0;return `<button data-activity-equip="${x.id}" class="grade-${x.grade} ${count?'owned':'locked'}" ${count?'':'disabled'}><span>${count?x.icon:'?'}</span><b>${count?x.name:`${x.grade}급 미발견 유물`}</b><small>${count?x.effect:'낚시 또는 옹기 굽기에서 획득'}</small><em>${equipped===x.id?'현재 장착':count?`보유 ${count} · 장착하기`:'미발견'}</em></button>`;}).join('')}</div><footer><span>장착 효과는 밤의 전시실 탐험 능력에 적용됩니다.</span><button id="collection-unequip" ${equipped?'':'disabled'}>장착 해제</button></footer></section>`);$('mini-back').onclick=()=>this.menu();document.querySelectorAll('[data-activity-equip]').forEach(b=>b.onclick=()=>this.equip(b.dataset.activityEquip));$('collection-unequip').onclick=()=>this.equip(null);}
 equip(id){this.rpg.run(async()=>{if(id&&!this.data.collection[id])throw new Error('보유하지 않은 유물입니다.');this.rpg.data.equipment.activityRelic=id;await this.rpg.save('activity-equip');this.collection();this.rpg.game.toast(id?`${ACTIVITY_RELICS.find(x=>x.id===id).name} 장착 완료`:'체험 유물 장착 해제');});}
}









