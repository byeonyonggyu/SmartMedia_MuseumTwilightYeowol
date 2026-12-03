import {CAST_IDS} from '../data/NewCast.js';
const cache=new Map();
export const castSpriteId=(id,form)=>id==='ara-maru'?(form==='ara'?'ara':'maru'):id;
export function newCastFrame(time,hurt=false){
 if(hurt)return time>=280&&time<470?6:0;
 return time<90?0:time<180?1:time<280?2:time<360?3:time<460?4:time<620?5:time<760?7:0;
}
function load(id){
 if(!cache.has(id))cache.set(id,new Promise((resolve,reject)=>{
  const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>{cache.delete(id);reject(new Error('캐릭터 시트 로딩 실패: '+id));};image.src=`./assets/new-cast/${id}-sheet.png`;
 }));return cache.get(id);
}
export function drawNewCastPose(node,frame){
 if(!CAST_IDS.includes(node.dataset.hero))return false;
 const id=castSpriteId(node.dataset.hero,node.dataset.form),cell=Math.max(0,Math.min(7,Number(frame)||0));
 const token=(Number(node.dataset.paintToken)||0)+1;node.dataset.paintToken=String(token);node.dataset.frame=String(cell);
 load(id).then(image=>{
  if(node.isConnected===false||node.dataset.paintToken!==String(token))return;
  const ctx=node.getContext('2d');ctx.clearRect(0,0,node.width,node.height);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  // Exact, prepacked cells: never infer silhouettes or erase dark face pixels.
  ctx.drawImage(image,cell%4*512,Math.floor(cell/4)*512,512,512,0,0,node.width,node.height);
  node.dataset.ready='true';node.dataset.pose=cell===0?'idle':cell===6?'hurt':'attack';
 }).catch(error=>{node.dataset.ready='error';node.setAttribute('aria-label',error.message);});return true;
}
