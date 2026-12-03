let source;
function atlas(){return source||(source=new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>{source=null;reject(Error('태그 시트 로딩 실패'));};im.src='./assets/new-cast/duo-tag-sheet.png';}));}
export function tagPose(t){return t<360?Math.floor(t/90)%2:t<620?2:3;}
export function startDuoTag(root,original,from,to,{reduced=false}={}){
 let cancelled=false,raf=0,finish;const finished=new Promise(resolve=>finish=resolve);let layer;
 const close=()=>{cancelAnimationFrame(raf);layer?.remove();if(original)original.style.visibility='';finish();};
 if(reduced||!original){close();return {finished,dispose:close};}
 atlas().then(im=>{if(cancelled||!root.isConnected){close();return;}
  const r=root.getBoundingClientRect(),c=original.getBoundingClientRect(),sx=r.width/root.clientWidth,sy=r.height/root.clientHeight,w=c.width/sx,h=c.height/sy,x=(c.left-r.left)/sx,y=(c.top-r.top)/sy;
  layer=document.createElement('div');layer.className='duo-tag-layer';layer.setAttribute('aria-label',`${from==='ara'?'아라':'마루'} → ${to==='ara'?'아라':'마루'} 태그`);layer.dataset.from=from;layer.dataset.to=to;root.append(layer);original.style.visibility='hidden';
  const make=()=>{const canvas=document.createElement('canvas');canvas.width=canvas.height=640;canvas.style.cssText=`width:${w}px;height:${h}px;top:${y}px;`;layer.append(canvas);return canvas;};
  const outgoing=make(),incoming=make(),start=performance.now();
  const paint=(canvas,form,frame,left,flip=false)=>{canvas.style.left=left+'px';const ctx=canvas.getContext('2d');ctx.clearRect(0,0,640,640);ctx.save();if(flip){ctx.translate(640,0);ctx.scale(-1,1);}ctx.drawImage(im,frame*512,(form==='ara'?1:0)*512,512,512,0,0,640,640);ctx.restore();canvas.dataset.frame=String(frame);};
  const tick=now=>{if(cancelled||!root.isConnected){close();return;}const t=now-start,enter=Math.min(1,t/430),exit=Math.max(0,Math.min(1,(t-590)/400)),settle=Math.max(0,Math.min(1,(t-620)/340));
   const incomingX=t<620?(-w)+(x+w*.6)*enter:x-w*.4*(1-settle);
   paint(incoming,to,t>=620&&t<920?Math.floor(t/90)%2:tagPose(t),incomingX);
   paint(outgoing,from,t<360?3:t<620?2:Math.floor(t/90)%2,x-(x+w)*exit,t>=360);
   layer.classList.toggle('tag-contact',t>=370&&t<620);if(t<1000)raf=requestAnimationFrame(tick);else close();};raf=requestAnimationFrame(tick);
 }).catch(close);
 return {finished,dispose(){cancelled=true;close();}};
}
