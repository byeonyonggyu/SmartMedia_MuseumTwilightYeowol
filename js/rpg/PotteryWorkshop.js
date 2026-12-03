import {MUSEUM_ITEMS} from '../data/MuseumItems.js';

export const potteryRelics=grade=>MUSEUM_ITEMS.filter(item=>item.grade===grade&&(item.stage===0||item.stage===3));

export function potteryReading(position,width){
 const distance=Math.abs(position-50);
 return {score:Math.max(0,Math.round(100-distance*2)),quality:distance<=width/2?'good':distance>=38?'miss':'rough'};
}

export function potteryPieces(readings){
 const row=(quality,index)=>`<span class="pottery-piece ${quality}" style="--row:${2-index}"></span>`;
 return `<div class="pottery-silhouette" aria-hidden="true"></div>`+
  readings.map(({quality},index)=>row(quality,index)).join('')+
  (readings.length?`<span class="pottery-join ${readings.at(-1).quality}" style="--row:${2-(readings.length-1)}"></span>`:'');
}

export function potteryActor(id){
 return `<div class="pottery-actor" style="--potter:url('./assets/pottery-workshop/${id}.webp')" data-reaction="idle" aria-hidden="true"></div>`;
}

export async function fitPotteryRelic(preview,src){
 const image=new Image();
 image.src=src;
 await image.decode();
 if(!preview.isConnected)return;
 const canvas=document.createElement('canvas');
 const scale=Math.min(1,384/Math.max(image.width,image.height));
 canvas.width=Math.max(1,Math.round(image.width*scale));
 canvas.height=Math.max(1,Math.round(image.height*scale));
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 ctx.drawImage(image,0,0,canvas.width,canvas.height);
 const {width,height}=canvas,{data}=ctx.getImageData(0,0,width,height);
 let left=width,top=height,right=0,bottom=0;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  if(data[(y*width+x)*4+3]<38)continue;
  left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x+1);bottom=Math.max(bottom,y+1);
 }
 if(right<=left||bottom<=top)return;
 const cropped=document.createElement('canvas');
 cropped.width=right-left;
 cropped.height=bottom-top;
 cropped.getContext('2d').drawImage(canvas,left,top,cropped.width,cropped.height,0,0,cropped.width,cropped.height);
 preview.style.setProperty('--relic',`url('${cropped.toDataURL('image/webp',.92)}')`);
 preview.style.setProperty('--relic-aspect',String(cropped.width/cropped.height));
}
