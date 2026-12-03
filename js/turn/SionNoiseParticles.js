const fract=x=>x-Math.floor(x),mix=(a,b,t)=>a+(b-a)*t;
const hash=(x,y,s)=>fract(Math.sin(x*127.1+y*311.7+s*73.3)*43758.5453);
function value(x,y,seed){const ix=Math.floor(x),iy=Math.floor(y),fx=fract(x),fy=fract(y),u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);return mix(mix(hash(ix,iy,seed),hash(ix+1,iy,seed),u),mix(hash(ix,iy+1,seed),hash(ix+1,iy+1,seed),u),v);}
export function noiseField(kind,size=128){
 const out=new Uint8Array(size*size*4),seed=kind==='mist'?307:kind==='shatter'?197:kind==='flow'?29:kind==='cells'?71:113;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x/size,v=y/size;let n;
  if(kind==='mist'){
   const wx=value(u*3.5,v*4.5,seed)*2.3,wy=value(u*4.5+9,v*3.5,seed+7)*2.1;
   n=value(u*6+wx,v*8+wy,seed+11)*.55+value(u*15-wy,v*19+wx,seed+23)*.3+value(u*35+wx,v*29-wy,seed+47)*.15;
  }else if(kind==='shatter'){
   const px=u*9+value(u*3,v*3,17)*1.8,py=v*14,ix=Math.floor(px),iy=Math.floor(py);let d=3,second=3;
   for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const xx=ix+i,yy=iy+j,q=Math.hypot(px-xx-hash(xx,yy,seed),py-yy-hash(xx,yy,seed+1));if(q<d){second=d;d=q;}else second=Math.min(second,q);}
   n=Math.max(0,Math.min(1,(second-d)*1.8+value(u*27,v*31,seed)*.18));
  }else if(kind==='cells'){
   const px=u*12,py=v*12,ix=Math.floor(px),iy=Math.floor(py);let d=2;
   for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const xx=ix+i,yy=iy+j;d=Math.min(d,Math.hypot(px-xx-hash(xx,yy,seed),py-yy-hash(xx,yy,seed+1)));}
   n=Math.max(0,1-d);
  }else if(kind==='flow'){
   const warp=value(u*4,v*4,seed)*3.5;
   const f=value(u*10+warp,v*8-warp,seed+1)*.68+value(u*24-warp,v*19+warp,seed+5)*.32;
   n=1-Math.abs(f*2-1);
  }
  else n=value(u*7,v*7,seed)*.65+value(u*19,v*19,seed+3)*.25+value(u*43,v*43,seed+7)*.1;
  const at=(y*size+x)*4;out[at]=Math.round(n*255);out[at+1]=Math.round(value(u*13,v*13,seed+9)*255);out[at+2]=Math.round(value(u*3,v*3,seed+19)*255);out[at+3]=255;
 }
 return out;
}
export function particleSettings(options={}){
 return {count:Math.max(0,Math.min(64,Math.floor(options.count??18))),speed:options.speed??95,life:Math.max(.1,options.life??.8),spread:options.spread??80,size:options.size??14,seed:options.seed??17};
}
export function particleState(index,time,options={}){
 const p=particleSettings(options),delay=index*.012,age=time-delay;
 const random=hash(index,3,p.seed),angle=hash(index,9,p.seed)*Math.PI*2;
 return {...p,age,active:age>=0&&age<p.life,progress:Math.max(0,Math.min(1,age/p.life)),angle,
  x:Math.cos(angle)*(p.spread*.15+age*p.speed*(.5+random)),y:Math.sin(angle)*p.spread*.2-age*p.speed*(.65+random*.6)+age*age*24,
  rotation:angle+age*(random-.5)*2};
}
let sparkImage;
export function particleImage(){
 if(typeof Image==='undefined')return null;
 if(!sparkImage){sparkImage=new Image();sparkImage.src='./assets/Effect_Texture/sion-spark-particle-v1.png';}
 return sparkImage;
}
export const PARTICLE_FRAGMENT=`
precision highp float;
varying vec2 v_uv;
uniform sampler2D u_sprite,u_noise;
uniform vec4 u_data;
void main(){
 vec2 p=v_uv-.5;float a=u_data.y;
 vec2 uv=mat2(cos(a),-sin(a),sin(a),cos(a))*p+.5;
 float gate=step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);
 vec4 art=texture2D(u_sprite,vec2(clamp(uv.x,0.,1.),1.-clamp(uv.y,0.,1.)));
 float n=texture2D(u_noise,uv*2.+vec2(u_data.z,u_data.x*.8)).r;
 float dissolve=1.-smoothstep(n-.12,n+.12,u_data.x);
 float fade=smoothstep(0.,.10,u_data.x)*(1.-smoothstep(.55,1.,u_data.x));
 float alpha=art.a*dissolve*fade*gate*u_data.w;
 vec3 color=mix(vec3(.35,.12,.75),vec3(.82,.55,1.),art.rgb);
 gl_FragColor=vec4(color*alpha,alpha);
}`;
