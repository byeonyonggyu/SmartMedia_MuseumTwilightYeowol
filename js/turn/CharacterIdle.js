import {releaseOriginalMotion,loadOriginalMotion,renderOriginalPose,RIG_PAD} from './OriginalBattleRig.js';
import {curatorAmbientPose} from './CuratorAmbientMotion.js';
import {CAST_IDS} from '../data/NewCast.js';
import {castSpriteId} from './NewCastSprites.js';

const textures=new Map();
// One texture, one continuous surface. No generated pose replacement or alpha masks.
export function loadIdleAtlas(id){
 if(!textures.has(id)){
  const promise=new Promise((resolve,reject)=>{
   const image=new Image();image.onload=()=>{const atlas={id,sheet:image};promise.atlas=atlas;resolve(atlas);};
   image.onerror=()=>{textures.delete(id);reject(new Error(`Character texture: ${id}`));};
   image.src=`./assets/new-cast/${id}-sheet.png`;
  });textures.set(id,promise);
 }
 return textures.get(id);
}
export function idleSample(time,offset=0){return {time:(time+offset)/1000};}
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
export function rigDeformation(y,time,action=0){
 const upper=1-smooth((y-.48)/.31),breath=Math.sin(time*2.35);
 return {x:upper*(Math.sin(time*1.48)*1.35+action*7),y:-upper*breath*.85,
  scale:1+Math.exp(-Math.pow((y-.49)/.19,2))*(breath*.003+action*.008)};
}

const HANDS={sion:[.63,.39],hayeon:[.55,.42],geom:[.68,.45],taeon:[.66,.49],seohwi:[.80,.40],ara:[.72,.45],maru:[.72,.46],yunseo:[.72,.48],rosette:[.76,.37],mongdol:[.70,.48]};
// A connected textured mesh lets hands and hair lag behind the torso without
// cutting them out or painting another silhouette over the character.
function surface(atlas){
 if(atlas.surface!==undefined)return atlas.surface;
 const canvas=document.createElement('canvas');canvas.width=640;canvas.height=640;
 const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:true,preserveDrawingBuffer:true});
 if(!gl)return atlas.surface=null;
 const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s;};
 const program=gl.createProgram();
 gl.attachShader(program,shader(gl.VERTEX_SHADER,`precision mediump float;attribute vec2 point;varying vec2 uv;uniform highp float clock;uniform float action;uniform vec2 hand;
 float smoothWeight(float y){return 1.-smoothstep(.48,.79,y);}
 void main(){uv=point;float upper=smoothWeight(point.y);float breath=sin(clock*2.35);float palm=exp(-dot((point-hand)*vec2(9.,10.),(point-hand)*vec2(9.,10.)));
 float hair=exp(-pow((point.y-.24)*9.,2.))*(1.-exp(-pow((point.x-.49)*7.,2.)));
 vec2 move=vec2(upper*(sin(clock*1.48)*1.35+action*7.),-upper*breath*.85);
 move+=palm*vec2(sin(clock*2.0)*2.3+action*7.,sin(clock*2.0+.7)*3.5-action*6.);
 move.x+=hair*sin(clock*1.8+point.y*7.)*1.5;
 move.x+=(point.x-.5)*exp(-pow((point.y-.49)/.19,2.))*breath*1.5;
 vec2 p=point+move/512.;gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.);}`));
 gl.attachShader(program,shader(gl.FRAGMENT_SHADER,`precision mediump float;varying vec2 uv;uniform sampler2D art;uniform highp float clock;uniform float flame;
 void main(){vec4 color=texture2D(art,uv*vec2(.25,.5));float cyan=smoothstep(.12,.35,color.b-color.r)*smoothstep(.3,.6,color.g);float palm=exp(-dot((uv-vec2(.80,.36))*12.,(uv-vec2(.80,.36))*12.));color.rgb*=1.+flame*cyan*palm*.16*(.5+.5*sin(clock*3.1));gl_FragColor=color;}`));
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))return atlas.surface=null;
 gl.useProgram(program);const vertices=[];const nx=32,ny=40;
 for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){const a=[x/nx,y/ny],b=[(x+1)/nx,y/ny],c=[x/nx,(y+1)/ny],d=[(x+1)/nx,(y+1)/ny];vertices.push(...a,...b,...c,...c,...b,...d);}
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);const point=gl.getAttribLocation(program,'point');gl.enableVertexAttribArray(point);gl.vertexAttribPointer(point,2,gl.FLOAT,false,0,0);
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas.sheet);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 const clock=gl.getUniformLocation(program,'clock'),action=gl.getUniformLocation(program,'action');gl.uniform2fv(gl.getUniformLocation(program,'hand'),HANDS[atlas.id]||[.7,.4]);gl.uniform1f(gl.getUniformLocation(program,'flame'),atlas.id==='seohwi'?1:0);
 atlas.surface={canvas,draw(time,amount){gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform1f(clock,time);gl.uniform1f(action,amount);gl.drawArrays(gl.TRIANGLES,0,vertices.length/2);}};
 return atlas.surface;
}

export function paintIdlePose(node,atlas,{time=0,action=0}={}){
 releaseOriginalMotion(node);
 const c=node.getContext('2d'),w=node.width,h=node.height,scale=w/512;
 c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.clearRect(0,0,w,h);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
 const ambient=curatorAmbientPose(atlas.id,time*1000),original=ambient?loadOriginalMotion(atlas.id):null;
 const rig=original?.atlas?renderOriginalPose(original.atlas,ambient):null;
 const mesh=rig?null:surface(atlas);if(rig){c.drawImage(rig,RIG_PAD,RIG_PAD,512,512,0,0,w,h);}else if(mesh){mesh.draw(time,action);c.drawImage(mesh.canvas,0,0,w,h);}else{
 // Adjacent destination bands share exactly the same boundary. Full texture
 // rows, including face, clothing and hands, deform together; feet stay planted.
 for(let row=0;row<128;row++){
  const y=row/128,y2=(row+1)/128,a=rigDeformation(y,time,action),b=rigDeformation(y2,time,action);
  const top=y*h+a.y*scale,bottom=y2*h+b.y*scale;
  c.drawImage(atlas.sheet,0,y*512,512,4,w*(1-a.scale)/2+a.x*scale,top,w*a.scale,bottom-top+.12);
 }
 }
 node.dataset.idleFrame='continuous';node.dataset.idleSheet='true';node.dataset.ready='true';node.dataset.motionRig=atlas.id;
}
export function paintCharacterRig(node,time,{action=0,reduced=false}={}){
 const id=castSpriteId(node.dataset.hero,node.dataset.form),pending=loadIdleAtlas(id);
 if(!pending.atlas)return false;
 paintIdlePose(node,pending.atlas,{time:reduced?0:time/1000,action:reduced?0:action});return true;
}
export function mountCharacterIdle(root,{raf=fn=>requestAnimationFrame(fn),cancel=id=>cancelAnimationFrame(id),reduced=false}={}){
 const nodes=[...root.querySelectorAll('canvas[data-sheet-actor]')].filter(n=>CAST_IDS.includes(n.dataset.hero)&&typeof n.getContext==='function');
 if(!nodes.length)return ()=>{};
 let stopped=false,frameId=null;const entries=[],media=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
 const limited=()=>reduced||media?.matches||document.body.classList.contains('scene-reduced');
 const paint=now=>{for(const e of entries){const actor=e.node.closest('.party-actor');if(actor?.matches('.fallen,.status-frozen')||actor?.querySelector('.status-game.freeze'))continue;paintIdlePose(e.node,e.atlas,{time:limited()?0:(now+e.offset)/1000});}};
 const tick=now=>{frameId=null;if(stopped||!root.isConnected)return;if(!document.hidden&&!document.querySelector('dialog[open]'))paint(now);if(!limited())frameId=raf(tick);};
 const resume=()=>{if(!stopped&&frameId===null)frameId=raf(tick);};
 nodes.forEach((node,i)=>loadIdleAtlas(castSpriteId(node.dataset.hero,node.dataset.form)).then(atlas=>{if(stopped||!node.isConnected)return;entries.push({node,atlas,offset:i*1070});paint(performance.now());resume();}).catch(e=>{if(!stopped)node.dataset.idleError=e.message;}));
 const changed=()=>{reduced=document.body.classList.contains('scene-reduced');if(limited()){if(frameId!==null)cancel(frameId);frameId=null;paint(0);}else resume();};
 document.addEventListener('scene-motion-change',changed);media?.addEventListener?.('change',changed);
 return ()=>{stopped=true;if(frameId!==null)cancel(frameId);document.removeEventListener('scene-motion-change',changed);media?.removeEventListener?.('change',changed);};
}


