export const ENEMY_EFFECT_SHEETS=Object.freeze(['fire','earth','water','porcelain','education','void'].map(n=>'./assets/enemy-effects/'+n+'-v1.png'));
const atlases=new Map();
export function enemyEffectCell(stage,frame,width,height){
 const index=Math.max(0,Math.min(3,Math.floor(frame))),column=index%2,row=Math.floor(index/2),x=Math.round(column*width/2),y=Math.round(row*height/2);
 return {x,y,width:Math.round((column+1)*width/2)-x,height:Math.round((row+1)*height/2)-y};
}
export function paintEnemyFrame(canvas,image,stage,frame){
 const cell=enemyEffectCell(stage,frame,image.naturalWidth||image.width,image.naturalHeight||image.height),ctx=canvas.getContext('2d');
 ctx.clearRect(0,0,canvas.width,canvas.height);
 // Dedicated 2×2 atlases with gutters: preserve each complete quadrant.
 const scale=Math.min(canvas.width*.82/cell.width,canvas.height*.82/cell.height),w=cell.width*scale,h=cell.height*scale,x=(canvas.width-w)/2,y=(canvas.height-h)/2;
 ctx.drawImage(image,cell.x,cell.y,cell.width,cell.height,x,y,w,h);
 // Feather only the outer glow, keeping any atlas boundary from becoming a hard edge.
 ctx.save();ctx.globalCompositeOperation='destination-in';
 for(const axis of [0,1]){const gradient=ctx.createLinearGradient(x,y,axis?x:x+w,axis?y+h:y);gradient.addColorStop(0,'transparent');gradient.addColorStop(.025,'#fff');gradient.addColorStop(.975,'#fff');gradient.addColorStop(1,'transparent');ctx.fillStyle=gradient;ctx.fillRect(0,0,canvas.width,canvas.height);}
 ctx.restore();canvas.dataset.enemyEffectStage=String(stage);canvas.dataset.enemyEffectFrame=String(frame);
}
export function drawEnemyEffect(canvas,stage,frame){
 if(!canvas?.getContext||typeof Image==='undefined')return false;
 const index=Math.max(0,Math.min(5,Math.floor(stage)));let atlas=atlases.get(index);
 if(!atlas){atlas=new Image();atlas.decoding='async';atlas.src=ENEMY_EFFECT_SHEETS[index];atlases.set(index,atlas);}
 const key=stage+':'+frame;canvas.dataset.enemyEffectRequest=key;
 canvas.style.background='none';canvas.style.clipPath='none';canvas.style.maskImage='none';
 const paint=()=>{if(canvas.dataset.enemyEffectRequest===key)paintEnemyFrame(canvas,atlas,stage,frame);};
 if(atlas.complete&&atlas.naturalWidth)paint();else atlas.addEventListener('load',paint,{once:true});return true;
}
