let atlasPromise;
let lampTexture;
function roomLampTexture(){
 if(lampTexture)return lampTexture;
 const canvas=document.createElement('canvas');canvas.width=256;canvas.height=512;const c=canvas.getContext('2d');c.filter='blur(7px)';
 const g=c.createLinearGradient(0,0,0,512);g.addColorStop(0,'#ffe2a5');g.addColorStop(.48,'#ffe8bb');g.addColorStop(1,'#ffe8bb00');c.fillStyle=g;
 c.beginPath();c.moveTo(119,0);c.lineTo(137,0);c.lineTo(250,500);c.lineTo(6,500);c.closePath();c.fill();
 c.globalAlpha=.55;c.fillStyle='#ffe2ac';c.beginPath();c.ellipse(128,489,110,12,0,0,Math.PI*2);c.fill();return lampTexture=canvas;
}
const source='./assets/adventure-maps/stage-platforms-v2.png';
function atlas(){return atlasPromise??=new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=reject;image.src=source;});}
export async function paintMapPlatform(canvas,stage,{locked=false,complete=false}={}){
 if(!canvas?.getContext||typeof Image==='undefined')return;const image=await atlas();
 const ctx=canvas.getContext('2d'),w=image.naturalWidth/3,h=image.naturalHeight/2;
 ctx.clearRect(0,0,canvas.width,canvas.height);ctx.save();
 ctx.filter=locked?'grayscale(.45) brightness(.85)':'none';ctx.globalAlpha=locked ? .82 : 1;
 if(complete){ctx.shadowColor='#ffdd8a';ctx.shadowBlur=5;}
 ctx.drawImage(image,(stage%3)*w,Math.floor(stage/3)*h,w,h,0,0,canvas.width,canvas.height);ctx.restore();
}
export class MapAtmosphere{
 constructor(canvas,viewport,nav,getPoint,{reduced=false,color='#b9e8ff'}={}){Object.assign(this,{canvas,viewport,nav,getPoint,reduced,color});this.dead=false;this.tick=now=>{if(this.dead)return;this.draw(now/1000);if(!this.reduced)this.frame=requestAnimationFrame(this.tick);};this.frame=requestAnimationFrame(this.tick);}
 draw(t){const {canvas,viewport,nav}=this,w=viewport.clientWidth,h=viewport.clientHeight,dpr=Math.min(1.5,globalThis.devicePixelRatio||1);if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}const ctx=canvas.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);ctx.save();ctx.globalCompositeOperation='screen';const p=this.getPoint(),x=p.x*nav.scale-viewport.scrollLeft,y=p.y*nav.scale;
 // Broad moving lamp cones and their floor reflections make the room feel alive.
 for(let i=0;i<3;i++){
  const motion=this.reduced?0:Math.sin(t*.48+i*2),lx=w*(.16+i*.34)+motion*w*.045;
  ctx.save();ctx.translate(lx,-h*.04);ctx.rotate(motion*.045);ctx.globalAlpha=this.reduced?.07:.09+.055*(.5+.5*Math.sin(t*1.7+i*1.9));
  ctx.drawImage(roomLampTexture(),-w*.15,0,w*.3,h*.96);ctx.restore();
 }
 ctx.strokeStyle=this.color;ctx.shadowColor=this.color;ctx.shadowBlur=7;ctx.lineWidth=1.5;ctx.globalAlpha=.24+.08*Math.sin(t*2);ctx.beginPath();ctx.ellipse(x,y,40*nav.scale,18*nav.scale,0,0,Math.PI*2);ctx.stroke();
 for(let i=0;i<35;i++){const u=((i*.6180339)%1)*4600,base=((i*.38197)%1),px=u*nav.scale-viewport.scrollLeft,py=(.2+.55*base)*h+Math.sin(t*.6+i)*12;if(px<-10||px>w+10)continue;ctx.globalAlpha=(.15+.4*(.5+.5*Math.sin(t+i*2)))*(this.reduced ? .5 : 1);ctx.fillStyle=this.color;ctx.beginPath();ctx.arc(px,py,1+(i%3)*.45,0,Math.PI*2);ctx.fill();}ctx.restore();}
 dispose(){this.dead=true;cancelAnimationFrame(this.frame);}
}
