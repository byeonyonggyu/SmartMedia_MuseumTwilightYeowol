import {CAST_IDS} from '../data/NewCast.js';
const images=new Map();
export const FISHING_ROWS=Object.freeze({idle:0,ready:0,cast:1,wait:2,bite:3,brace:4,reel:5,pull:5,success:6,fail:7});
const durations={idle:300,ready:300,cast:145,wait:340,bite:110,brace:125,reel:95,pull:95,success:260,fail:260};
export const fishingCastId=id=>CAST_IDS.includes(id)?id:'sion';
export function fishingFrame(state,time){const frame=Math.max(0,Math.floor(time/(durations[state]||250)));return ['cast','success','fail'].includes(state)?Math.min(3,frame):frame%4;}
function load(id){if(!images.has(id))images.set(id,new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>{images.delete(id);reject(Error('낚시 동료 시트 로딩 실패: '+id));};image.src=`./assets/fishing-cast-v12/${id}-sheet.png`;}));return images.get(id);}
export class FishingActor{
 constructor(canvas,id,{reduced=false}={}){this.canvas=canvas;this.id=fishingCastId(id);this.reduced=reduced;this.token=0;this.disposed=false;this.frame=0;}
 play(state='ready'){
  const token=++this.token;cancelAnimationFrame(this.frame);this.state=state;
  load(this.id).then(image=>{
   if(this.disposed||token!==this.token||!this.canvas.isConnected)return;
   let start=null;const draw=now=>{
    if(this.disposed||token!==this.token||!this.canvas.isConnected)return;
    start??=now;const col=this.reduced?0:fishingFrame(state,now-start),row=FISHING_ROWS[state]??0,c=this.canvas.getContext('2d'),cw=image.width/4,ch=image.height/8;
    c.clearRect(0,0,this.canvas.width,this.canvas.height);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(image,col*cw,row*ch,cw,ch,0,0,this.canvas.width,this.canvas.height);
    Object.assign(this.canvas.dataset,{ready:'true',hero:this.id,state,frame:String(col),row:String(row)});
    if(!this.reduced&&(!['cast','success','fail'].includes(state)||col<3))this.frame=requestAnimationFrame(draw);
   };draw(performance.now());
  }).catch(e=>{if(!this.disposed&&token===this.token){this.canvas.dataset.ready='error';this.canvas.setAttribute('aria-label',e.message);}});
 }
 dispose(){this.disposed=true;this.token++;cancelAnimationFrame(this.frame);}
}
