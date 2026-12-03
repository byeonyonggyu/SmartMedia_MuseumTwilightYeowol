import {EFFECT_MAP_GLSL,bindEffectMaps,preloadEffectAssets,drawPhaseAccents} from './EffectAssetMaterials.js';
// Shared WebGL surface: two atlas textures, no per-target GPU contexts.
export const VFX_ATLASES=Object.freeze({hero:'./assets/battle-vfx-v2/hero-atlas-v1.png',enemy:'./assets/battle-vfx-v2/enemy-atlas-v1.png'});
let renderer;const images=new Map();
export function preloadVfxTextures(){return Promise.all([...Object.keys(VFX_ATLASES).map(load),preloadEffectAssets()]);}
function load(id){
 if(!images.has(id)){const entry={};entry.promise=new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>{entry.image=image;resolve(image);};image.onerror=()=>{images.delete(id);reject(new Error(`VFX atlas: ${id}`));};image.src=VFX_ATLASES[id];});images.set(id,entry);}return images.get(id).promise;
}
export const VFX_FRAGMENT_SHADER=`precision highp float;
${EFFECT_MAP_GLSL}
varying vec2 uv;uniform sampler2D atlas;uniform vec4 cell;uniform vec3 rim;uniform vec3 core;
uniform float clock;uniform float age;uniform float strength;uniform float warp;uniform float seed;uniform float mode;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7))+seed)*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);}
float fbm(vec2 p){return noise(p)*.57+noise(p*2.03)*.28+noise(p*4.1)*.15;}
void main(){
 vec2 p=uv;vec2 pan=vec2(clock*.27,-clock*.51);
 vec2 flow=vec2(fbm(p*6.+pan),fbm(p*7.-pan.yx))-0.5;
 float envelope=sin(clamp(age,0.,1.)*3.14159265);
 p+=(flow+fxFlow(p,clock)*1.5)*warp*(.25+envelope);
 if(abs(mode)<.5)p.x+=sin(p.y*14.-clock*7.)*.012*envelope;
 if(mode>1.5&&mode<2.5)p+=normalize(p-.5+vec2(.001))*sin(length(p-.5)*32.-clock*9.)*.008*envelope;
 vec2 local=clamp(p,vec2(.006),vec2(.994));vec4 tex=texture2D(atlas,cell.xy+local*cell.zw);
 float lum=dot(tex.rgb,vec3(.299,.587,.114));
 float feather=smoothstep(0.,.065,p.x)*smoothstep(0.,.065,p.y)*smoothstep(0.,.065,1.-p.x)*smoothstep(0.,.065,1.-p.y);
 float dissolve=smoothstep(age*.9-.13,age*.9+.12,mix(fbm(p*13.+pan*.5),fxHeight(p,clock),fxReady*.8));
 float a=tex.a*feather*(.38+.62*lum)*min(1.,age*16.)*pow(1.-clamp(age,0.,1.),.65)*mix(1.,dissolve,smoothstep(.45,.95,age));
 vec3 color=mix(rim,core,smoothstep(.35,.95,lum))*(.75+lum*.5)*strength;
 gl_FragColor=vec4(color*a,a);
}`;
function create(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
 const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:true,antialias:false});if(!gl)return null;
 const shader=(kind,source)=>{const s=gl.createShader(kind);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s;};
 const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,'precision highp float;attribute vec2 point;varying vec2 uv;void main(){uv=point*.5+.5;gl_Position=vec4(point.x,-point.y,0.,1.);}'));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,VFX_FRAGMENT_SHADER));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));gl.useProgram(program);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);const point=gl.getAttribLocation(program,'point');gl.enableVertexAttribArray(point);gl.vertexAttribPointer(point,2,gl.FLOAT,false,0,0);
 const uniforms=Object.fromEntries(['atlas','cell','rim','core','clock','age','strength','warp','seed','mode'].map(n=>[n,gl.getUniformLocation(program,n)])),textures=new Map();
 const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
 return {canvas,draw(profile,time,age){
  bindEffectMaps(gl,program);gl.activeTexture(gl.TEXTURE0);const image=images.get(profile.atlas)?.image;if(!image||gl.isContextLost())return false;
  let texture=textures.get(profile.atlas);if(!texture){texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);textures.set(profile.atlas,texture);}else gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.uniform4f(uniforms.cell,profile.cell%profile.columns/profile.columns,Math.floor(profile.cell/profile.columns)/profile.rows,1/profile.columns,1/profile.rows);
  gl.uniform3fv(uniforms.rim,rgb(profile.color[0]));gl.uniform3fv(uniforms.core,rgb(profile.color[1]));gl.uniform1f(uniforms.clock,time/1000);gl.uniform1f(uniforms.age,age);gl.uniform1f(uniforms.strength,profile.ultimate?1.15:1);gl.uniform1f(uniforms.warp,profile.distortion);gl.uniform1f(uniforms.seed,profile.seed);gl.uniform1f(uniforms.mode,['flame','sling','water'].indexOf(profile.kind));gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLES,0,6);return true;
 }};
}
export function drawVfxTexture(ctx,profile,time,age,{x=0,y=0,size=260,rotation=0,alpha=1}={}){
 if(typeof document==='undefined')return false;
 load(profile.atlas).catch(()=>{});if(renderer===undefined){try{renderer=create();}catch{renderer=null;}}
 ctx.save();ctx.translate(x,y);ctx.rotate(rotation);ctx.globalAlpha*=alpha;
 let drawn=false;
 if(renderer?.draw(profile,time,age)){if(ctx.canvas?.dataset)ctx.canvas.dataset.vfxBackend='webgl';ctx.drawImage(renderer.canvas,-size/2,-size/2,size,size);drawn=true;}
 else {const image=images.get(profile.atlas)?.image;if(image){const w=image.width/profile.columns,h=image.height/profile.rows;ctx.globalAlpha*=Math.sin(Math.min(1,age)*Math.PI);ctx.drawImage(image,profile.cell%profile.columns*w,Math.floor(profile.cell/profile.columns)*h,w,h,-size/2,-size/2,size,size);drawn=true;}}
 ctx.restore();if(drawn)drawPhaseAccents(ctx,profile,age<.45?2:3,time,age,{x,y,width:size,height:size,rotation,alpha:alpha*.65});return drawn;
}
