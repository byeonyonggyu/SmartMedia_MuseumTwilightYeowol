import {drawNewCastPose} from './NewCastSprites.js';
// Discover complete painted silhouettes instead of cutting a nominal grid.
const atlases=new Map();
const MINI_SHEET='./assets/battle-mini-heroes-v1.png';
const MINI_ORDER=['taeon','geom','sion','hayeon','jeomdong','hwayu','raon','yeonwoo','sera','roen'];
let miniAtlas=null;
export const HERO_SHEETS={sion:'sion-illustrated-sheet-v4.png',hayeon:'hayeon-illustrated-sheet-v4.png',geom:'geom-illustrated-sheet-v2.png',taeon:'taeon-illustrated-sheet-v2.png',jeomdong:'jeomdong-illustrated-sheet-v1.png',hwayu:'hwayu-illustrated-sheet-v1.png',raon:'raon-illustrated-sheet-v1.png',yeonwoo:'yeonwoo-illustrated-sheet-v1.png',sera:'sera-illustrated-sheet-v1.png',roen:'roen-illustrated-sheet-v1.png'};
export const POSE_LAYOUT={sion:{count:16,columns:4},hayeon:{count:16,columns:4},geom:{count:16,columns:4},taeon:{count:16,columns:4},jeomdong:{count:16,columns:4},hwayu:{count:16,columns:4},raon:{count:16,columns:4},yeonwoo:{count:16,columns:4},sera:{count:16,columns:4},roen:{count:16,columns:4}};
// Some source sheets contain more transparent breathing room around the body.
// Normalize their perceived height while keeping every character's feet on
// the same battle baseline.
export const HERO_RENDER_SCALE={geom:1.25};
function loadMiniAtlas(){
 if(miniAtlas)return miniAtlas;
 miniAtlas=new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(new Error('전투 미니 캐릭터 로딩 실패'));image.src=MINI_SHEET;});
 return miniAtlas;
}
function drawMiniPose(node,id,frame){
 const heroIndex=MINI_ORDER.indexOf(id);if(heroIndex<0)return Promise.reject(new Error('전투 캐릭터가 없습니다.'));
 return loadMiniAtlas().then(image=>{
  const column=heroIndex%5,baseRow=heroIndex<5?0:2,attacking=Number(frame)!==0&&Number(frame)!==15,row=baseRow+(attacking?1:0);
  const sx=column*image.naturalWidth/5,sy=row*image.naturalHeight/4,sw=image.naturalWidth/5,sh=image.naturalHeight/4;
  const ctx=node.getContext('2d');ctx.clearRect(0,0,node.width,node.height);
  const scale=Math.min((node.width-28)/sw,(node.height-18)/sh)*.96,dw=sw*scale,dh=sh*scale;
  ctx.drawImage(image,sx,sy,sw,sh,(node.width-dw)/2,node.height-dh-7,dw,dh);
  node.dataset.pose=attacking?'attack':'idle';node.dataset.ready='true';
 });
}
export function findPoseRegions(data,w,h,count=16,columns=4){
 const labels=new Int32Array(w*h),queue=new Int32Array(w*h),components=[];let label=0;
 for(let start=0;start<w*h;start++){
  if(labels[start]||data[start*4+3]<24)continue;label++;let head=0,tail=1,minX=w,maxX=0,minY=h,maxY=0;queue[0]=start;labels[start]=label;
  while(head<tail){const n=queue[head++],x=n%w,y=Math.floor(n/w);minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const xx=x+dx,yy=y+dy;if(xx<0||xx>=w||yy<0||yy>=h)continue;const at=yy*w+xx;if(!labels[at]&&data[at*4+3]>=24){labels[at]=label;queue[tail++]=at;}}
  }components.push({label,size:tail,minX,maxX,minY,maxY});
 }
 const bodies=components.slice().sort((a,b)=>b.size-a.size).slice(0,count);
 if(bodies.length!==count)throw new Error('일러스트 포즈 수가 올바르지 않습니다.');
 bodies.sort((a,b)=>(a.minY+a.maxY)-(b.minY+b.maxY));
 const ordered=[];for(let row=0;row<Math.ceil(count/columns);row++)ordered.push(...bodies.slice(row*columns,row*columns+columns).sort((a,b)=>a.minX-b.minX));
 const owner=new Int16Array(label+1).fill(-1);ordered.forEach((b,i)=>owner[b.label]=i);
 for(const c of components){if(owner[c.label]>=0||c.size<6)continue;let best=-1,distance=Infinity;ordered.forEach((b,i)=>{const dx=Math.max(0,b.minX-c.maxX,c.minX-b.maxX),dy=Math.max(0,b.minY-c.maxY,c.minY-b.maxY),d=dx*dx+dy*dy;if(d<distance){best=i;distance=d;}});if(distance<72*72)owner[c.label]=best;}
 const rects=ordered.map(b=>({...b}));for(const c of components){const i=owner[c.label];if(i<0)continue;const b=rects[i];b.minX=Math.min(b.minX,c.minX);b.maxX=Math.max(b.maxX,c.maxX);b.minY=Math.min(b.minY,c.minY);b.maxY=Math.max(b.maxY,c.maxY);}
 return {labels,owner,rects};
}
function loadAtlas(id){if(atlases.has(id))return atlases.get(id);const pending=new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>{try{
 const source=document.createElement('canvas');source.width=image.naturalWidth;source.height=image.naturalHeight;const ctx=source.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0);const pixels=ctx.getImageData(0,0,source.width,source.height),d=pixels.data;
 for(let i=0;i<d.length;i+=4){const v=Math.max(d[i],d[i+1],d[i+2]);if(v<18)d[i+3]=Math.round(d[i+3]*Math.max(0,(v-4)/14));}
 const layout=POSE_LAYOUT[id],{labels,owner,rects}=findPoseRegions(d,source.width,source.height,layout.count,layout.columns);
 const poses=rects.map((r,index)=>{const pad=14,canvas=document.createElement('canvas');canvas.width=r.maxX-r.minX+1+pad*2;canvas.height=r.maxY-r.minY+1+pad*2;const c=canvas.getContext('2d'),out=c.createImageData(canvas.width,canvas.height);
  for(let y=r.minY;y<=r.maxY;y++)for(let x=r.minX;x<=r.maxX;x++){const n=y*source.width+x;if(owner[labels[n]]!==index)continue;const at=((y-r.minY+pad)*canvas.width+x-r.minX+pad)*4;out.data.set(d.subarray(n*4,n*4+4),at);}c.putImageData(out,0,0);
  let sum=0,mass=0;for(let y=Math.floor(canvas.height*.9);y<canvas.height;y++)for(let x=0;x<canvas.width;x++){const a=out.data[(y*canvas.width+x)*4+3];sum+=x*a;mass+=a;}canvas.anchorX=mass?sum/mass:canvas.width/2;return canvas;});
 resolve({poses,width:Math.max(...poses.map(p=>2*Math.max(p.anchorX,p.width-p.anchorX))),height:Math.max(...poses.map(p=>p.height))});
 }catch(error){reject(error);}};image.onerror=()=>reject(new Error('전투 일러스트 로딩 실패'));image.src='./assets/'+HERO_SHEETS[id];});atlases.set(id,pending);pending.catch(()=>atlases.delete(id));return pending;}
export function drawIllustratedPose(node,frame,nextFrame=frame,mix=0){
 if(node?.getContext&&drawNewCastPose(node,frame))return;
 if(!node?.getContext)return;const id=node.dataset.hero;if(!HERO_SHEETS[id])return;
 node.dataset.frame=String(frame);const token=(Number(node.dataset.paintToken)||0)+1;node.dataset.paintToken=String(token);
 drawMiniPose(node,id,frame).catch(()=>{node.dataset.ready='error';node.setAttribute('aria-label','전투 캐릭터 로딩 실패 — 새로고침해 주세요.');});return;
 loadAtlas(id).then(atlas=>{if(!node.isConnected||node.dataset.paintToken!==String(token))return;
  const ctx=node.getContext('2d'),scale=Math.min((node.width-40)/atlas.width,(node.height-24)/atlas.height)*(HERO_RENDER_SCALE[id]||1);
  ctx.clearRect(0,0,node.width,node.height);
  const paint=(index,alpha)=>{const pose=atlas.poses[index]||atlas.poses[0];ctx.globalAlpha=alpha;ctx.drawImage(pose,node.width/2-pose.anchorX*scale,node.height-12-pose.height*scale,pose.width*scale,pose.height*scale);};
  paint(frame,1-mix);if(mix>0)paint(nextFrame,mix);ctx.globalAlpha=1;node.dataset.ready='true';
 }).catch(()=>{node.dataset.ready='error';node.setAttribute('aria-label','일러스트 로딩 실패 — 새로고침해 주세요.');});
}

