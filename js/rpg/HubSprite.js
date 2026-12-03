const images=new Map();
function load(id){if(!images.has(id))images.set(id,new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>{images.delete(id);reject(Error('안내데스크 캐릭터 로딩 실패'));};im.src=`./assets/hub-cast/${id}-sheet.png`;}));return images.get(id);}
export const walkFrame=elapsed=>1+Math.floor(elapsed/95)%6;
export const walkDuration=(a,b)=>Math.max(220,Math.min(1300,Math.hypot(b.x-a.x,b.y-a.y)*27));
export class HubSprite {
 constructor(avatar,id,{reduced=false}={}){this.avatar=avatar;this.canvas=avatar.querySelector('canvas');this.id=id;this.reduced=reduced;this.position={x:parseFloat(avatar.style.left)||47,y:parseFloat(avatar.style.top)||66};this.frame=0;this.facing=1;this.raf=0;this.timer=0;this.disposed=false;this.paint(0);}
 paint(frame){this.frame=frame;load(this.id).then(im=>{if(this.disposed||!this.canvas.isConnected)return;const ctx=this.canvas.getContext('2d'),s=this.canvas.width;ctx.clearRect(0,0,s,s);ctx.save();if(this.facing<0){ctx.translate(s,0);ctx.scale(-1,1);}ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(im,frame%4*512,Math.floor(frame/4)*512,512,512,0,0,s,s);ctx.restore();this.canvas.dataset.ready='true';this.canvas.dataset.frame=String(frame);this.canvas.dataset.facing=this.facing<0?'left':'right';}).catch(()=>{this.canvas.dataset.ready='error';});}
 moveTo(x,y){if(this.disposed)return;globalThis.cancelAnimationFrame?.(this.raf);clearTimeout(this.timer);const from={...this.position},to={x,y},start=performance.now(),duration=this.reduced?0:walkDuration(from,to);this.facing=x<from.x?-1:1;this.avatar.classList.add('walking');
  const tick=now=>{if(this.disposed)return;const progress=duration?Math.min(1,(now-start)/duration):1;this.position={x:from.x+(to.x-from.x)*progress,y:from.y+(to.y-from.y)*progress};this.avatar.style.left=this.position.x+'%';this.avatar.style.top=this.position.y+'%';this.paint(progress<1?walkFrame(now-start):7);if(progress<1)this.raf=requestAnimationFrame(tick);else{this.avatar.classList.remove('walking');this.timer=setTimeout(()=>{if(!this.disposed)this.paint(0);},450);}};this.raf=requestAnimationFrame(tick);
 }
 dispose(){this.disposed=true;globalThis.cancelAnimationFrame?.(this.raf);clearTimeout(this.timer);this.avatar.classList.remove('walking');}
}
