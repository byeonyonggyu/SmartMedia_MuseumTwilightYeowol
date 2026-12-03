const directory='./assets/EffectAsset/Texture/';
export const PARTICLE_TEXTURES={
 ember:['Eff_FireMask_01.png',1,'emission'],
 arc:['FXT_TSA_ele copy.png',3,'emission'],
 grit:['Eff_DustDebris.png',1,'debris'],
 spark:['Texture/kenney_particle-pack/PNG (Transparent)/spark_06.png',1,'alpha'],
 leaf:['Texture/Free Collection 1/Static/Nature/leaf.png',1,'alpha'],
 water:['Texture/Free Collection 1/Static/Liquids/splash.png',1,'alpha'],
 bubble:['Texture/Free Collection 1/Static/Bubbles/bubble_1_256.png',1,'alpha'],
 smoke:['FXT_Smoke copy.png',2,'emission'],
 flare:['FXT_GlowLight.png',1,'emission'],
};

// Texture, launch texture, hit texture, residue, velocity, gravity, spin.
const materials={
 seohwi:['ember','ember','spark','smoke',1.06,-.36,.8],
 ara:['grit','spark','grit','smoke',1.48,1.55,4.8],
 maru:['grit','grit','grit','smoke',1.35,1.65,5.8],
 yunseo:['spark','arc','arc','smoke',.78,-.24,2.3],
 rosette:['bubble','water','water','bubble',.78,.72,1.3],
 mongdol:['grit','spark','grit','smoke',.93,1.85,4.1],
 sion:['spark','flare','arc','smoke',1.55,-.16,2.2],
 hayeon:['leaf','spark','leaf','spark',.62,.36,3.7],
 geom:['spark','flare','grit','smoke',1.72,1.28,4.4],
 taeon:['spark','spark','spark','smoke',.98,.5,2.8],
};

// Each event has its own count, lifetime range, spawn window and size curve.
const tiers=[
 {charge:[5,170,290,10,18],release:[4,85,150,15,8],impact:[8,150,350,14,4],residue:[2,250,460,35,64]},
 {charge:[8,210,350,11,23],release:[6,100,190,20,8],impact:[12,180,420,17,6],residue:[3,280,520,37,75]},
 {charge:[11,245,420,12,27],release:[8,110,220,22,9],impact:[16,210,490,20,7],residue:[4,300,580,40,86]},
 {charge:[16,310,570,14,33],release:[11,135,270,26,11],impact:[24,240,630,23,9],residue:[6,330,720,45,98]},
];
const textures=new Map();
function texture(key,color){
 const id=key+color;
 if(textures.has(id))return textures.get(id);
 const cached={};
 textures.set(id,cached);
 const [file,grid,mode]=PARTICLE_TEXTURES[key];
 const image=new Image();
 image.onload=()=>{
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=grid*96;
  const ctx=canvas.getContext('2d');
  ctx.drawImage(image,0,0,canvas.width,canvas.height);
  const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);
  for(let i=0;i<pixels.data.length;i+=4){
   const light=Math.max(pixels.data[i],pixels.data[i+1],pixels.data[i+2])/255;
   if(mode!=='alpha')pixels.data[i+3]*=mode==='debris'?Math.min(1,light*2):light**1.8;
  }
  ctx.putImageData(pixels,0,0);
  ctx.globalCompositeOperation='source-in';
  ctx.fillStyle=color;
  ctx.fillRect(0,0,canvas.width,canvas.height);
  cached.canvas=canvas;
 };
 image.src=directory+file;
 return cached;
}
const clamp=v=>Math.max(0,Math.min(1,v));
const random=n=>{const value=Math.sin(n*78.233)*43758.5453;return value-Math.floor(value);};

export function makeBattleParticles(id,profile,tier,support){
 const material=materials[id];
 if(!material)return null;
 const [charge,release,impact,residue,speed,gravity,spin]=material;
 const config=tiers[tier-1];
 if(!config)return null;
 const groups=Object.entries(config).map(([phase,[count,minLife,maxLife,startSize,endSize]],index)=>{
  const key=[charge,release,impact,residue][index];
  const color=phase==='residue'?profile.color[0]:profile.color[index%2];
  return {phase,key,image:texture(key,color),startSize,endSize,particles:Array.from({length:count},(_,i)=>{
   const seed=(i+1)*17+index*23+id.charCodeAt(0);
   return {spawn:i/count,life:minLife+(maxLife-minLife)*random(seed),direction:random(seed+1)*Math.PI*2,drift:.35+random(seed+2)*.9,scale:.52+random(seed+3)*.92,twist:(random(seed+4)-.5)*spin};
  })};
 });
 return (ctx,{time,launch,hit,source,foot,target,angle,scale})=>{
  let drawn=0;
  for(const group of groups){
   const {phase,key,image,startSize,endSize,particles}=group;
   if(!image.canvas)continue;
   const collecting=phase==='charge',firing=phase==='release',lingering=phase==='residue';
   const begin=collecting?Math.max(0,launch-(tier===4?580:360)):firing?launch:hit+(lingering?90:0);
   const window=collecting?Math.max(30,launch-begin):firing?86:lingering?260:115;
   const origin=collecting||firing?source:support?foot:target;
   ctx.save();
   ctx.globalCompositeOperation=lingering||key==='grit'||key==='leaf'?'source-over':'lighter';
   for(const p of particles){
    const age=time-begin-p.spawn*window;
    if(age<0||age>=p.life||(collecting&&time>launch+35))continue;
    const t=age/p.life;
    const dir=firing?angle+Math.sin(p.direction)*.54:p.direction;
    const radius=scale*p.drift*(collecting?91*(1-t)**1.65:lingering?28+58*t:128*speed*(1-Math.exp(-t*2.4)));
    const x=origin.x+Math.cos(dir)*radius;
    const y=origin.y+Math.sin(dir)*radius*.72+scale*(collecting?0:lingering?-68*t:gravity*59*t*t);
    const size=(startSize+(endSize-startSize)*t)*scale*p.scale;
    const stretch=firing?1.85:key==='water'?1.25:1;
    const grid=PARTICLE_TEXTURES[key][1],frame=Math.min(grid*grid-1,Math.floor(t*grid*grid));
    ctx.save();ctx.translate(x,y);
    ctx.rotate((firing?dir:dir*.5)+p.twist*t);
    ctx.globalAlpha=(lingering?.40:.87)*clamp(t*13+.08)*(1-t)**(lingering?1.35:.85);
    ctx.drawImage(image.canvas,frame%grid*96,Math.floor(frame/grid)*96,96,96,-size*stretch/2,-size/2,size*stretch,size);
    ctx.restore();
    drawn++;
   }
   ctx.restore();
  }
  return drawn;
 };
}
