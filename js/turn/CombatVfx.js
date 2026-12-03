import {drawVfxTexture,preloadVfxTextures} from './VfxTextureShader.js';
import {heroVfxProfile,enemyVfxProfile} from './VfxProfiles.js';
export {preloadVfxTextures};
const clamp=x=>Math.max(0,Math.min(1,x));
export function vfxPhase(time,impact=280,ultimate=false){const age=(time-impact)/(ultimate?1300:760);return {charge:clamp(time/Math.max(1,impact)),age,active:age>=0&&age<1,fade:age>=0?Math.pow(1-clamp(age),1.4):0};}
function ring(c,r,color,alpha,squash=1,width=2){c.save();c.globalAlpha*=alpha;c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.ellipse(0,0,Math.max(1,r),Math.max(1,r*squash),0,0,Math.PI*2);c.stroke();c.restore();}
function sparks(c,p,t,fade){
 c.save();c.globalAlpha=fade;c.strokeStyle=p.color[1];c.fillStyle=p.color[0];c.lineWidth=1.5;
 const count=p.ultimate?36:8+p.tier*5;
 for(let i=0;i<count;i++){const a=i*2.39996+p.seed,dist=18+t*(100+i%5*15),x=Math.cos(a)*dist,y=Math.sin(a)*dist*.6+(p.kind==='stone'?t*t*75:-t*30);c.beginPath();c.moveTo(x,y);c.lineTo(x-Math.cos(a)*(4+i%4*3),y-Math.sin(a)*(4+i%4*3));c.stroke();}
 c.restore();
}
function support(c,p,age,fade){
 c.save();c.globalAlpha=fade*.8;c.strokeStyle=p.color[0];c.lineWidth=2;
 const r=100+age*24;ring(c,r,p.color[0],1,.33,3);
 if(p.kind==='water'){
  for(let i=0;i<3;i++){c.save();c.rotate(age+i*2.1);c.beginPath();c.ellipse(0,0,r,35+i*5,.4,0,Math.PI*1.4);c.stroke();c.restore();}
 }else{
  // Individually rising stone slabs form a protective wall around each ally.
  for(let i=0;i<6;i++){const a=i*Math.PI/3,x=Math.cos(a)*r,y=Math.sin(a)*r*.33;c.save();c.translate(x,y-25*Math.sin(age*Math.PI));c.fillStyle='#4b504d';c.beginPath();c.moveTo(-14,24);c.lineTo(-18,-13);c.lineTo(0,-31);c.lineTo(18,-17);c.lineTo(14,24);c.closePath();c.fill();c.stroke();c.restore();}
 }c.restore();
}
function impact(c,p,time,at,index){
 const state=vfxPhase(time,at,p.ultimate&&p.atlas!=='enemy');if(!state.active)return;
 const a=state.age,fade=state.fade,base=p.atlas==='enemy'?(p.boss?390:270):205+p.tier*35;
 c.save();
 if(p.tier===1||p.atlas==='enemy'&&!p.boss){
  drawVfxTexture(c,p,time,a,{size:base*(.76+.24*Math.sin(a*Math.PI/2)),rotation:p.kind==='sling'?-.18:0});
 }else if(p.tier===2){
  // Cost 2: converging streams / crossing projectiles rather than a larger cost-1.
  for(const sign of [-1,1])drawVfxTexture(c,p,time,a,{x:sign*65*(1-a),y:sign*22*(1-a),size:base*.85,rotation:sign*(.3+a*.35),alpha:.8});
 }else if(p.tier===3){
  // Cost 3: a ground field plus an erupting central column.
  for(let j=0;j<3;j++)drawVfxTexture(c,p,time,clamp(a+j*.045),{x:(j-1)*65,y:-a*28-j*9,size:base*(j===1?1.1:.72),rotation:(j-1)*.25,alpha:j===1?1:.55});
  ring(c,65+a*145,p.color[0],fade,.3,3);
 }else{
  // Ultimate: precharged core, orbital texture echoes, lingering field.
  drawVfxTexture(c,p,time,a,{size:base*1.12,y:-20*a});
  for(let j=0;j<2;j++){const angle=time*.0015+j*Math.PI;drawVfxTexture(c,p,time,clamp(a+.12),{x:Math.cos(angle)*125,y:Math.sin(angle)*70,size:base*.55,rotation:angle*.4,alpha:.65});}
  ring(c,70+a*190,p.color[0],fade,.35,4);ring(c,125+a*100,p.color[1],fade*.5,1,1);
  c.save();c.rotate(-a*.35);c.strokeStyle=p.color[0];c.globalAlpha=fade*.5;
  for(let i=0;i<12;i++){c.rotate(Math.PI/6);c.strokeRect(165,-4,12,8);}c.restore();
 }
 if(p.support)support(c,p,a,fade);
 ring(c,20+a*(p.ultimate?210:125),p.color[1],fade*.55,.42,2);
 sparks(c,p,a,fade);
 if(a<.12){c.save();c.globalAlpha=(1-a/.12)*.7;c.fillStyle=p.color[1];c.beginPath();c.ellipse(0,0,10+a*220,3+a*65,0,0,Math.PI*2);c.fill();c.restore();}
 c.restore();
}
export function drawCombatVfx(canvas,profile,time,{hitTimes=[280],reduced=false,duo=false}={}){
 if(!canvas?.getContext||!profile)return false;
 const c=canvas.getContext('2d');c.clearRect(0,0,canvas.width,canvas.height);canvas.dataset.vfxProfile=profile.id;canvas.dataset.vfxRenderer='texture-flow';if(reduced)return true;
 const times=hitTimes.length?hitTimes:[profile.ultimate?900:280],first=times[0],phase=vfxPhase(time,first,profile.ultimate);
 c.save();c.translate(canvas.width/2,canvas.height/2);c.scale(canvas.width/640,canvas.height/640);
 if(time<first){
  const q=phase.charge;c.save();c.globalAlpha=q*.75;c.strokeStyle=profile.color[0];c.lineWidth=2;
  ring(c,(profile.ultimate?150:58)*(1-q*.22),profile.color[0],1,.45);
  for(let i=0;i<(profile.ultimate?20:8);i++){const a=i*2.39996+time*.002,r=30+(1-q)*150;c.fillStyle=profile.color[i%2];c.beginPath();c.arc(Math.cos(a)*r,Math.sin(a)*r*.6,2+q*2,0,7);c.fill();}c.restore();
 }
 times.forEach((at,i)=>impact(c,profile,time,at,i));
 if(duo&&profile.ultimate){const other=heroVfxProfile(profile.hero==='ara'?'maru-ultimate':'ara-ultimate');c.save();c.translate(profile.hero==='ara'?45:-45,25);impact(c,other,time,first+190,1);c.restore();}
 c.restore();return true;
}
export function mountVfxFlight(root,source,targets,profile,hit=280){
 const floor=root.querySelector('.battle-floor');if(!floor||!source||!targets.length)return null;
 const box=floor.getBoundingClientRect(),r=source.getBoundingClientRect(),canvas=document.createElement('canvas');canvas.className='vfx-flight';canvas.width=Math.max(1,Math.round(box.width));canvas.height=Math.max(1,Math.round(box.height));floor.append(canvas);
 const start={x:r.left-box.left+r.width*(profile.atlas==='enemy'?.36:.72),y:r.top-box.top+r.height*.43};
 const ends=targets.map(el=>{const b=el.getBoundingClientRect();return {x:b.left-box.left+b.width*.5,y:b.top-box.top+b.height*.43};}),c=canvas.getContext('2d');
 return {draw(time,reduced){
  c.clearRect(0,0,canvas.width,canvas.height);if(reduced||time>hit+40)return;
  const travel=profile.atlas==='hero'?110:profile.ultimate?330:210,q=clamp((time-hit+travel)/travel);if(q<=0)return;
  for(const end of ends){
   const point=t=>({x:start.x+(end.x-start.x)*t,y:start.y+(end.y-start.y)*t-Math.sin(t*Math.PI)*(profile.kind==='sling'?75:30)});
   c.save();c.globalAlpha=time>hit?Math.max(0,1-(time-hit)/40):.8;c.shadowColor=profile.color[0];c.shadowBlur=12;
   const a=point(Math.max(0,q-.25)),b=point(q),g=c.createLinearGradient(a.x,a.y,b.x+.01,b.y+.01);g.addColorStop(0,profile.color[0]+'00');g.addColorStop(1,profile.color[1]);c.strokeStyle=g;c.lineWidth=profile.ultimate?7:2+profile.tier;
   c.beginPath();for(let i=0;i<=12;i++){const p=point(Math.max(0,q-.25)+Math.min(.25,q)*i/12);i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y);}c.stroke();
   c.translate(b.x,b.y);c.rotate(time*.01);c.fillStyle=profile.color[1];
   if(profile.kind==='stone'||profile.kind==='impact'||profile.kind==='sling'){c.fillRect(-5,-5,10,10);}else if(profile.kind==='seal'){c.fillRect(-5,-11,10,22);}else{c.beginPath();c.ellipse(0,0,6,10,0,0,7);c.fill();}c.restore();
  }
 },dispose(){canvas.remove();}};
}
export function mountEnemyVfxTargets(root,primary,effect,times){
 if(!effect?.enemy||effect.kind==='break'||!primary?.getContext)return null;
 const floor=root.querySelector?.('.battle-floor');if(!floor)return null;
 const profile=enemyVfxProfile(effect.stage,effect.variant),box=floor.getBoundingClientRect(),layers=[],victims=[];
 for(const hit of effect.hits||[]){const actor=root.querySelector(`.party-line [data-actor="${hit.index}"] .battle-sprite`);if(!actor)continue;
  const r=actor.getBoundingClientRect(),canvas=primary.cloneNode(false);canvas.classList.remove('hostile-sheet');canvas.classList.add('monster-target-effect');canvas.style.cssText=`left:${r.left-box.left+r.width*.5}px;top:${r.top-box.top+r.height*.45}px;transform:translate(-50%,-50%);visibility:visible;pointer-events:none;`;
  canvas.style.width=profile.boss?'clamp(260px,34vw,560px)':'clamp(170px,23vw,360px)';floor.append(canvas);layers.push(canvas);victims.push(actor);
 }
 if(!layers.length)return null;
 root.classList.add('monster-vfx-sequence');primary.style.visibility='hidden';
 const source=[...root.querySelectorAll('[data-target]')].find(el=>el.dataset.target===effect.enemy)?.querySelector('.enemy-art'),flight=mountVfxFlight(root,source,victims,profile,times[0]||280);
 return {draw(time,reduced){flight?.draw(time,reduced);for(const c of layers)drawCombatVfx(c,profile,time,{hitTimes:times,reduced});},dispose(){flight?.dispose();layers.forEach(c=>c.remove());primary.style.visibility='';root.classList.remove('monster-vfx-sequence');}};
}
