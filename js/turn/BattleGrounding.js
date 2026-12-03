import {silhouetteBounds,enemyBoxSize} from './EnemyArt.js';
// Anchor visible feet, not transparent image rectangles, to one floor plane.
const silhouettes=new Map();
const standingHeights=new WeakMap();
export function fittedPoint(rect,width,height,x,y,alignY=.5){
 const scale=Math.min(rect.width/width,rect.height/height);
 return {x:rect.left+(rect.width-width*scale)/2+x*scale,y:rect.top+(rect.height-height*scale)*alignY+y*scale,size:Math.min(width,height)*scale};
}
function imageFoot(image){
 if(!image.complete||!image.naturalWidth)return null;
 if(silhouettes.has(image.src))return silhouettes.get(image.src);
 const c=document.createElement('canvas');c.width=image.naturalWidth;c.height=image.naturalHeight;
 const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0);
 const pixels=ctx.getImageData(0,0,c.width,c.height).data;let bottom=-1;
 for(let y=c.height-1;y>=0&&bottom<0;y--)for(let x=0;x<c.width;x++)if(pixels[(y*c.width+x)*4+3]>=128){bottom=y;break;}
 let mass=0,sum=0;for(let y=Math.max(0,bottom-12);y<=bottom;y++)for(let x=0;x<c.width;x++){const a=pixels[(y*c.width+x)*4+3];if(a>=128){mass+=a;sum+=x*a;}}
 const bounds=silhouetteBounds(pixels,c.width,c.height);
 const result={x:mass?sum/mass:c.width/2,y:bottom+1,bounds};silhouettes.set(image.src,result);return result;
}
export function mountBattleGrounding(root){
 if(!root?.classList?.contains('illustrated-battle'))return ()=>{};
 let stopped=false,frame=0,timer=0,attempt=0;
 const update=()=>{
  frame=0;if(stopped||!root.isConnected)return;
  root.classList.add('ground-measuring');
  const arena=root.getBoundingClientRect(),sy=arena.height/root.clientHeight,sx=arena.width/root.clientWidth;
  const ground=root.clientHeight*.70;let waiting=false;
  let heroHeight=root.clientHeight*.26;
  const hero=root.querySelector('canvas.battle-sprite[data-ready="true"]');
  if(hero){
   let height=standingHeights.get(hero);
   if(!height){
    const pixels=hero.getContext('2d',{willReadFrequently:true}).getImageData(0,0,hero.width,hero.height).data;
    height=silhouetteBounds(pixels,hero.width,hero.height)?.height;
    if(height)standingHeights.set(hero,height);
   }
   if(height){const box=hero.getBoundingClientRect();heroHeight=height*Math.min(box.width/hero.width,box.height/hero.height)/sy;}
  }
  for(const node of root.querySelectorAll('img.nightmare-enemy')){
   const point=imageFoot(node);if(!point?.bounds){waiting=true;continue;}
   const boss=node.closest('.enemy-actor')?.classList.contains('is-boss');
   const size=enemyBoxSize(point.bounds,node.naturalWidth,node.naturalHeight,heroHeight,Number(node.dataset.enemyHeight)||1,root.clientWidth*(boss ? .378 : .205));
   node.style.setProperty('--monster-box-size',`${size}px`);
   node.dataset.coreX=String((point.bounds.left+point.bounds.width*.5)/node.naturalWidth);
   node.dataset.coreY=String((point.bounds.top+point.bounds.height*.42)/node.naturalHeight);
  }
  for(const actor of root.querySelectorAll('.party-actor,.enemy-actor')){
   const node=actor.querySelector('canvas.battle-sprite,img.enemy-art');if(!node)continue;
   actor.style.setProperty('--ground-offset','0px');
   const box=node.getBoundingClientRect();let foot;
   if(node.tagName==='CANVAS'){
    if(node.dataset.ready!=='true'){waiting=true;continue;}
    foot=fittedPoint(box,node.width,node.height,node.width*.5,node.height*494/512);
   }else{
    const point=imageFoot(node);if(!point){waiting=true;continue;}
    foot=fittedPoint(box,node.naturalWidth,node.naturalHeight,point.x,point.y,1);
   }
   node.style.setProperty('--idle-foot',`${(foot.y-box.top)/box.height*100}%`);
   node.style.setProperty('--idle-foot-x',`${(foot.x-box.left)/box.width*100}%`);
   const actorBox=actor.getBoundingClientRect(),offset=ground-(foot.y-arena.top)/sy;
   actor.style.setProperty('--contact-x',`${(foot.x-actorBox.left)/sx}px`);
   actor.style.setProperty('--contact-y',`${(foot.y-actorBox.top)/sy}px`);
   actor.style.setProperty('--contact-width',`${Math.max(24,foot.size/sx*.38)}px`);
   if(node.tagName==='IMG'&&node.classList.contains('nightmare-enemy')){
    const point=imageFoot(node),top=fittedPoint(box,node.naturalWidth,node.naturalHeight,0,point.bounds.top,1).y;
    const visualBox=node.parentElement.getBoundingClientRect();
    actor.style.setProperty('--monster-hud-top',`${(top-visualBox.top)/sy-42}px`);
   }
   actor.style.setProperty('--ground-offset',`${offset}px`);
   actor.dataset.grounded='true';actor.dataset.groundY=String(ground);
  }
  root.classList.remove('ground-measuring');
  if(waiting&&attempt++<30)timer=setTimeout(schedule,80);
 };
 const schedule=()=>{if(!stopped&&!frame)frame=requestAnimationFrame(update);};
 const observer=new ResizeObserver(schedule);observer.observe(root);
 root.addEventListener('load',schedule,true);schedule();
 return ()=>{stopped=true;observer.disconnect();cancelAnimationFrame(frame);clearTimeout(timer);root.removeEventListener('load',schedule,true);};
}
