import {EFFECT_MAP_GLSL,bindEffectMaps,preloadEffectAssets,drawPhaseAccents} from './EffectAssetMaterials.js';
import {CURATOR_IDS} from './CuratorSkillDesigns.js';
const atlases=new Map();let renderer;
export function loadSkillPhases(owner){
 preloadEffectAssets().catch(()=>{});
 if(!atlases.has(owner)){const e={};e.promise=new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>{e.image=image;resolve(image);};image.onerror=()=>{atlases.delete(owner);reject(new Error(`Skill phases: ${owner}`));};image.src=CURATOR_IDS.includes(owner)?`./assets/curator-combat-v6/fx/${owner}-components.png`:`./assets/skill-phases-v4/${owner}-components.png`;});atlases.set(owner,e);}return atlases.get(owner).promise;
}
export const SKILL_PHASE_FRAGMENT=`precision highp float;varying vec2 uv;
${EFFECT_MAP_GLSL}
uniform sampler2D art;uniform vec2 cell;uniform float clock;uniform float age;uniform float phase;uniform float warp;uniform float flow;uniform float trail;uniform float textureAlpha;uniform float sliceY;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){return noise(p)*.57+noise(p*2.07)*.28+noise(p*4.21)*.15;}
void main(){vec2 p=uv,pan=vec2(clock*.41,-clock*.66);vec2 n=vec2(fbm(p*6.+pan),fbm(p*7.-pan.yx))-.5;
 if(flow<.5)n.x+=sin(p.y*18.-clock*8.)*.35;
 else if(flow<1.5)n+=vec2(-(p.y-.5),p.x-.5)*sin(clock*4.+length(p-.5)*11.);
 else if(flow<2.5)n+=normalize(p-.5+vec2(.001))*sin(length(p-.5)*30.-clock*7.)*.3;
 p+=(n+fxFlow(p,clock)*1.85)*warp*(phase>2.5?1.+age:1.);
 vec2 q=p;if(trail>.5){q.x=.02+.53*fract(p.x*1.2-clock*.9);q.y=.5+(p.y-.5)*.7;}
 if(sliceY>=0.)q.y=q.y*.5+sliceY*.5;
 vec4 tex=texture2D(art,(cell+clamp(q,vec2(.008),vec2(.992)))/4.);
 float m=max(tex.r,max(tex.g,tex.b)),a=mix(smoothstep(.012,.10,m),tex.a,textureAlpha);
 float feather=smoothstep(0.,.06,p.x)*smoothstep(0.,.06,p.y)*smoothstep(0.,.06,1.-p.x)*smoothstep(0.,.06,1.-p.y);
 float erosion=phase>2.5?smoothstep(age*1.12-.12,age*1.12+.08,mix(fbm(p*14.+pan*.3),fxHeight(p,clock),fxReady*.82)):1.;
 if(trail>.5)a*=pow(clamp(p.x,0.,1.),.6);
 a*=feather*erosion;vec3 color=tex.rgb*(1.+.13*fbm(p*16.-pan));gl_FragColor=vec4(color*a,a);}`;
function create(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512;const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:true,antialias:false});if(!gl)return null;
 const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s;},program=gl.createProgram();
 gl.attachShader(program,shader(gl.VERTEX_SHADER,'precision highp float;attribute vec2 point;varying vec2 uv;void main(){uv=point*.5+.5;gl_Position=vec4(point.x,-point.y,0.,1.);}'));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,SKILL_PHASE_FRAGMENT));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));gl.useProgram(program);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);const p=gl.getAttribLocation(program,'point');gl.enableVertexAttribArray(p);gl.vertexAttribPointer(p,2,gl.FLOAT,false,0,0);
 const u=Object.fromEntries(['cell','clock','age','phase','warp','flow','trail','textureAlpha','sliceY'].map(k=>[k,gl.getUniformLocation(program,k)])),textures=new Map();
 return {canvas,draw(spec,part,time,age,trail,sliceY=-1){
  bindEffectMaps(gl,program);gl.activeTexture(gl.TEXTURE0);const image=atlases.get(spec.owner)?.image;if(!image||gl.isContextLost())return false;let texture=textures.get(spec.owner);if(!texture){texture=gl.createTexture();textures.set(spec.owner,texture);gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);}else gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.uniform2f(u.cell,part,spec.row);gl.uniform1f(u.clock,time/1000);gl.uniform1f(u.age,age);gl.uniform1f(u.phase,part);gl.uniform1f(u.warp,spec.warp);gl.uniform1f(u.flow,spec.flow);gl.uniform1f(u.trail,trail?1:0);gl.uniform1f(u.textureAlpha,spec.componentAlpha?1:0);gl.uniform1f(u.sliceY,sliceY);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLES,0,6);return true;
 }};
}
export function drawSkillPart(c,spec,part,time,age,{x=0,y=0,width=80,height=width,rotation=0,alpha=1,trail=false,flip=false,additive=part!==1,sliceY=-1}={}){
 if(alpha<=0)return false;loadSkillPhases(spec.owner).catch(()=>{});if(renderer===undefined)renderer=create();if(!renderer?.draw(spec,part,time,age,trail,sliceY))return false;
 c.save();c.translate(x,y);c.rotate(rotation);if(flip)c.scale(1,-1);c.globalAlpha*=alpha;if(additive)c.globalCompositeOperation='lighter';c.drawImage(renderer.canvas,-width/2,-height/2,width,height);c.restore();drawPhaseAccents(c,spec,part,time,age,{x,y,width,height,rotation,alpha});if(c.canvas.dataset){c.canvas.dataset.phaseBackend='webgl';c.canvas.dataset.phaseOwner=spec.owner;c.canvas.dataset.phaseRow=String(spec.row);}return true;
}
