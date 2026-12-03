import {isMidbossNode} from './data.js';
import {renderExhibitionConcourse,GALLERY_BACKGROUNDS} from './ExhibitionConcourse.js';
import {paintMapPlatform,MapAtmosphere} from './MapPlatforms.js';
import {STAGES} from '../data/stages.js';
import {canVisit,nodeId} from './Campaign.js';

export const ROUTE_SIZE=Object.freeze({width:4600,height:1500});
export const fitRouteViewport=(width,height)=>({scale:height/ROUTE_SIZE.height,width:ROUTE_SIZE.width*height/ROUTE_SIZE.height,height});
export const MAP_THEMES=['onggi','history','stone','porcelain','education','archive'];
// Museum photographs keep the exhibits above a shared foreground walking lane.
export const routePoint=(level,stage=0)=>({x:240+(level-1)*210,y:(.825+.018*Math.sin((level-1)*.7))*ROUTE_SIZE.height});
export function nextRouteLevel(cleared,stage){for(let n=1;n<=20;n++)if(!cleared.includes(nodeId(stage,n)))return n;return 20;}
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=id=>document.getElementById(id);
const labels={battle:'전투',research:'유물 감정',story:'기억 이야기',elite:'정예전',rest:'복원 쉼터',seal:'봉인',boss:'수호자'};

export class RouteNavigator{
 constructor(viewport,avatar,{hero='geom',stage=0,scale=1,reduced=false,onMove=()=>{}}={}){
  Object.assign(this,{viewport,avatar,hero,stage,scale,reduced,onMove});this.level=1;this.frame=null;this.busy=false;this.dead=false;
 }
 place(level){this.level=level;const p=routePoint(level,this.stage);this.position(p);this.center(p);}
 position(p){this.avatar.style.left=p.x+'px';this.avatar.style.top=p.y+'px';this.avatar.dataset.x=p.x;this.avatar.dataset.y=p.y;}
 center(p){this.viewport.scrollTo({left:p.x*this.scale-this.viewport.clientWidth*.5,top:0,behavior:'instant'});}
 move(level,onFinish=()=>{}){
  if(this.dead||this.busy)return false;
  const from=this.level,b=routePoint(level,this.stage);this.level=level;
  if(from===level||this.reduced){this.position(b);this.center(b);onFinish();return true;}
  this.busy=true;this.avatar.classList.add('walking');this.onMove(true);
  const duration=Math.min(2600,850+Math.abs(level-from)*140);let start=null;
  const tick=now=>{
   if(this.dead||!this.avatar.isConnected){this.dispose();return;}
   if(start===null)start=now;const t=Math.min(1,(now-start)/duration),q=t*t*(3-2*t);
   const at=from+(level-from)*q,low=Math.floor(at),high=Math.ceil(at),p0=routePoint(low,this.stage),p1=routePoint(high,this.stage),f=at-low;
   const p={x:p0.x+(p1.x-p0.x)*f,y:p0.y+(p1.y-p0.y)*f};this.position(p);this.center(p);
   if(this.hero==='geom'){const frame=Math.floor((now-start)/110)%4;this.avatar.style.backgroundPosition=(frame*100/3)+'% 33.3333%';}
   if(t<1)this.frame=requestAnimationFrame(tick);
   else{this.frame=null;this.busy=false;this.avatar.classList.remove('walking');if(this.hero==='geom')this.avatar.style.backgroundPosition='0 0';this.onMove(false);onFinish();}
  };
  this.frame=requestAnimationFrame(tick);return true;
 }
 dispose(){this.dead=true;this.resizeObserver?.disconnect();this.inputAbort?.abort();this.atmosphere?.dispose();if(this.frame!==null)cancelAnimationFrame(this.frame);this.frame=null;}
}
function header(kicker,title,subtitle,button){return '<header class="atlas-header"><div><small>'+esc(kicker)+'</small><h1>'+esc(title)+'</h1><p>'+esc(subtitle)+'</p></div>'+button+'</header>';}
export const renderWorldMap=renderExhibitionConcourse;
export function renderChapterMap(turn,{fromLevel=null}={}){
 turn.mapView?.dispose();const chapter=turn.chapter,r=turn.rpg,g=turn.g,stage=chapter.stage,hero=r.character?.id||r.data.character||'geom';
 const next=nextRouteLevel(turn.data.cleared,stage),start=fromLevel??next,done=chapter.nodes.filter(n=>turn.data.cleared.includes(nodeId(stage,n.level))).length;
 const points=chapter.nodes.map(n=>routePoint(n.level,stage));
 const path=points.map((p,i)=>i?'C '+(points[i-1].x+105)+' '+points[i-1].y+' '+(p.x-105)+' '+p.y+' '+p.x+' '+p.y:'M '+p.x+' '+p.y).join(' ');
 const nodes=chapter.nodes.map(n=>{
  const p=routePoint(n.level,stage),complete=turn.data.cleared.includes(nodeId(stage,n.level)),open=canVisit(r.data,stage,n.level);
  return '<button class="map-node kind-'+n.kind+' '+(complete?'complete':open?'available':'locked')+'" data-node="'+n.level+'" style="left:'+p.x+'px;top:'+p.y+'px" '+(open?'':'disabled')+' aria-label="'+n.level+'단계 '+esc(n.name)+' '+(complete?'완료':open?'입장 가능':'잠김')+'"><canvas class="map-platform" width="384" height="384" aria-hidden="true"></canvas><img class="node-state-fx" src="./assets/interface-v3/stage-selection-fx-v1.png" alt="" aria-hidden="true">'+(!open?'<img class="node-lock" src="./assets/interface-v3/stage-lock-overlay-v1.png" alt="" aria-hidden="true">':'')+'<strong>'+(stage+1)+'-'+n.level+'</strong><small>'+(complete?'✦ ✦ ✦':open?(isMidbossNode(n)?'중간보스':labels[n.kind]):'잠김')+'</small></button>';
 }).join('');
 const world='<div class="route-world" style="width:'+ROUTE_SIZE.width+'px;height:'+ROUTE_SIZE.height+'px;background-image:url('+GALLERY_BACKGROUNDS[stage]+')"><svg class="route-trail" width="'+ROUTE_SIZE.width+'" height="'+ROUTE_SIZE.height+'" aria-hidden="true"><path class="trail-shadow" d="'+path+'"/><path class="trail-gold" d="'+path+'"/></svg>'+nodes+'</div>';
 g.view('turn-map','<section class="adventure-page chapter-atlas photographic-gallery" style="--theme:'+STAGES[stage].color+'">'+header('EXHIBITION 0'+(stage+1)+' · '+chapter.theme,chapter.name,'20개의 기억 · 5·17단계 정예전 · 10단계 중간보스 · 20단계 수호자','<button id="tb-chapters">전시관 선택</button>')+'<div class="route-viewport" id="route-scroll" tabindex="0" aria-label="'+esc(chapter.name)+' 탐험 지도">'+'<div class="route-track">'+world+'</div></div><canvas class="map-atmosphere" id="map-atmosphere" aria-hidden="true"></canvas><button id="route-prev" class="atlas-arrow prev" aria-label="지도 왼쪽으로 이동">‹</button><button id="route-next" class="atlas-arrow next" aria-label="지도 오른쪽으로 이동">›</button><aside class="map-node-detail" id="map-node-detail"><small id="map-kind"></small><strong id="map-name"></strong><p id="map-description"></p><button id="map-enter" class="primary">탐험하기</button></aside><button id="map-recenter" class="atlas-recenter">현재 단계로 이동</button><footer class="atlas-footer"><button id="tb-deck">조사단 · 유물 편성</button><div class="map-completion"><span>'+done+' / 20 기억 복원</span><i><b style="width:'+done*5+'%"></b></i></div><button id="tb-desk">안내 데스크</button></footer></section>');
 const viewport=$('route-scroll'),actor={style:{},dataset:{},classList:{add(){},remove(){}},isConnected:true},enter=$('map-enter');
 viewport.querySelectorAll('[data-node]').forEach(b=>paintMapPlatform(b.querySelector('canvas'),stage,{locked:b.disabled,complete:b.classList.contains('complete')}));
 
 let selected=next;
 const nav=new RouteNavigator(viewport,actor,{hero,stage,reduced:true,onMove:moving=>{enter.disabled=moving;}});turn.mapView=nav;
 const select=level=>{
  selected=level;const node=chapter.nodes[level-1];
  $('map-kind').textContent=(stage+1)+'-'+level+' · '+labels[node.kind];$('map-name').textContent=node.name;$('map-description').textContent=node.description;
  enter.textContent=turn.data.pending&&turn.data.stage===stage&&turn.data.node===level?'진행 중 전투 이어하기':turn.data.cleared.includes(nodeId(stage,level))?'다시 탐험하기':'탐험하기';
  viewport.querySelectorAll('[data-node]').forEach(b=>{b.classList.remove('clicked');b.classList.toggle('selected',Number(b.dataset.node)===level);b.setAttribute('aria-current',Number(b.dataset.node)===level?'step':'false');});
 };
 viewport.querySelectorAll('[data-node]').forEach(b=>b.onpointerdown=e=>{e.preventDefault();b.focus({preventScroll:true});});
 viewport.querySelectorAll('[data-node]').forEach(b=>b.onclick=()=>{if(nav.busy)return;select(Number(b.dataset.node));b.classList.remove('clicked');void b.offsetWidth;b.classList.add('clicked');g.tone?.(620,.04,.012);});
 enter.onclick=()=>{if(!nav.busy)r.run(()=>turn.enter(selected));};
 $('tb-chapters').onclick=()=>turn.chapters();$('tb-deck').onclick=()=>{nav.dispose();turn.deck();};$('tb-desk').onclick=()=>{nav.dispose();r.desk();};$('map-recenter').onclick=()=>nav.center(routePoint(selected,stage));
 const fit=()=>{if(nav.dead)return;const size=fitRouteViewport(viewport.clientWidth,viewport.clientHeight),track=viewport.querySelector('.route-track'),world=viewport.querySelector('.route-world');if(!track||!world)return;track.style.width=size.width+'px';track.style.height=size.height+'px';world.style.transform='scale('+size.scale+')';world.style.setProperty('--route-scale',size.scale);nav.scale=size.scale;if(!nav.fitted){nav.center(routePoint(next,stage));nav.fitted=true;}nav.atmosphere?.draw(performance.now()/1000);};
 nav.inputAbort=new AbortController();viewport.addEventListener('wheel',e=>{if(e.ctrlKey)return;e.preventDefault();viewport.scrollLeft+=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;},{passive:false,signal:nav.inputAbort.signal});
 if(typeof ResizeObserver!=='undefined'){nav.resizeObserver=new ResizeObserver(fit);nav.resizeObserver.observe(viewport);}
 $('route-prev').onclick=()=>viewport.scrollBy({left:-viewport.clientWidth*.65,behavior:g.fx.reduced?'instant':'smooth'});$('route-next').onclick=()=>viewport.scrollBy({left:viewport.clientWidth*.65,behavior:g.fx.reduced?'instant':'smooth'});
 if($('map-atmosphere')?.getContext)nav.atmosphere=new MapAtmosphere($('map-atmosphere'),viewport,nav,()=>routePoint(selected,stage),{reduced:g.fx.reduced,color:STAGES[stage].color});
 select(next);requestAnimationFrame(()=>{if(nav.dead)return;fit();nav.level=next;});
}



