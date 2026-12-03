import {curatorBattlePose} from './CuratorBattleMotion.js';
// All battle poses deform the exact standing texture, never substitute redrawn art.
const cache=new Map(),layers=new WeakMap();
export const ORIGINAL_RIG_IDS=['sion','hayeon','geom','taeon','seohwi','ara','maru','yunseo','rosette','mongdol'];
export const RIG_PAD=96;
export const ORIGINAL_ULTIMATE_MOTIONS={sion:'mirror-apotheosis',hayeon:'restoration-flower',geom:'fault-cannon',taeon:'bell-judgement',seohwi:'flame-sweep',maru:'palm-thrust',ara:'double-sling',yunseo:'seal-ritual',rosette:'fairy-lift',mongdol:'ground-slam'};
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const HEAD_BOTTOM={sion:.37,hayeon:.36,geom:.37,taeon:.37,seohwi:.35,maru:.37,ara:.34,yunseo:.38,rosette:.33,mongdol:.36};
// Anchors measured on the normalized standing textures, including each prop.
const JOINTS={sion:{shoulder:[.44,.38],hand:[.63,.39]},hayeon:{shoulder:[.44,.41],hand:[.55,.42]},geom:{shoulder:[.52,.39],hand:[.68,.45]},taeon:{shoulder:[.55,.40],hand:[.66,.49]},seohwi:{shoulder:[.66,.38],hand:[.81,.40]},maru:{shoulder:[.62,.41],hand:[.78,.46]},ara:{shoulder:[.61,.40],hand:[.77,.46]},yunseo:{shoulder:[.61,.43],hand:[.73,.47]},rosette:{shoulder:[.62,.38],hand:[.77,.38]},mongdol:{shoulder:[.58,.43],hand:[.72,.49]}};
export function originalPose(id,local,{motion='palm-thrust',tier=1,ultimate=false,travelPhase=null,progress=0,release:releaseAt}={}){
 if(travelPhase){const t=clamp(progress),envelope=Math.sin(t*Math.PI),stride=Math.sin(t*Math.PI*4)*envelope;return {lean:(travelPhase==='advance'?.05:-.035)*envelope,arm:.08*stride,lift:2*stride,step:stride*.035,reach:0,flourish:stride*.6};}
 const curator=curatorBattlePose(id,local,{tier,ultimate,release:releaseAt});if(curator)return curator;
 const release=ultimate?305:releaseAt??180,t=local,wind=smooth(t/Math.max(1,release-45))*(1-smooth((t-release+45)/45)),hit=smooth((t-release+45)/45)*(1-smooth((t-release)/160)),rest=1-smooth((t-release-160)/300),strength=ultimate?1.25:1;
 const style=motion.includes('ground')||motion.includes('slam')||motion.includes('stones')?'ground':motion.includes('wall')||motion.includes('brace')?'brace':motion.includes('sling')?'sling':motion.includes('ritual')||motion.includes('seal')?'ritual':motion.includes('fairy')||motion.includes('tea')?'lift':motion.includes('slash')||motion.includes('sweep')?'sweep':'thrust';
 const lean=(-wind*.028+hit*(style==='ground'?.08:.045))*strength,arm=(style==='ground'?-wind*.20+hit*.23:style==='sling'?wind*.16-hit*.24:style==='lift'||style==='ritual'?wind*.05-hit*.24:-wind*.06+hit*.19)*strength;
 return {lean,arm,lift:style==='ground'?hit*8-wind*3:style==='lift'||style==='ritual'?-hit*13:0,step:0,reach:hit*(style==='thrust'?15:style==='sweep'?11:6)*strength,flourish:(wind*.5+hit)*Math.min(1,rest)*(tier*.3)};
}
function rotate(p,pivot,angle){if(!angle)return p;const x=p.x-pivot[0],y=p.y-pivot[1],c=Math.cos(angle),s=Math.sin(angle);return {x:pivot[0]+x*c-y*s,y:pivot[1]+x*s+y*c};}
const PROPS={sion:{box:[.58,.33,.77,.42],off:[.64,.49],shoulder:[.56,.40]},hayeon:{box:[.51,.38,.66,.45],off:[.61,.48],shoulder:[.55,.41]},geom:{box:[.51,.35,.80,.49],off:[.55,.45],shoulder:[.44,.40]},taeon:{box:[.60,.33,.77,.62],off:[.41,.65],shoulder:[.42,.42]}};
function propWeight(x,y,box){return smooth((x-box[0])/.025)*smooth((box[2]-x)/.025)*smooth((y-box[1])/.025)*smooth((box[3]-y)/.025);}
export function originalRigPoint(x,y,pose,id){
 const upper=1-smooth((y-.54)/.25),j=JOINTS[id]||JOINTS.maru;
 let p={x,y},armWeight=(1-smooth((Math.hypot((x-j.hand[0])*1.1,y-j.hand[1])-.075)/.16))*smooth((y-(HEAD_BOTTOM[id]||.37))/.045);
 const prop=PROPS[id],faceGuard=smooth((y-(HEAD_BOTTOM[id]||.37))/.04),offWeight=prop?(1-smooth((Math.hypot((x-prop.off[0])*1.3,y-prop.off[1])-.055)/.12))*faceGuard:0;
 if(prop&&id!=='geom')armWeight*=1-offWeight*.8;
 const arm=rotate(p,j.shoulder,pose.arm||0);p.x+=(arm.x-p.x)*armWeight+(pose.reach||0)/512*armWeight;p.y+=(arm.y-p.y)*armWeight+(pose.lift||0)/512*armWeight;
 if(prop){
  const w=propWeight(x,y,prop.box)*faceGuard;
  const pivot=rotate({x:j.hand[0],y:j.hand[1]},j.shoulder,pose.arm||0);pivot.x+=(pose.reach||0)/512;pivot.y+=(pose.lift||0)/512;
  const weapon=rotate(p,[pivot.x,pivot.y],pose.weapon||0);p.x+=(weapon.x-p.x)*w+(pose.recoil||0)/512*Math.max(w,armWeight);p.y+=(weapon.y-p.y)*w;
  const off=rotate(p,prop.shoulder,pose.offArm||0);p.x+=(off.x-p.x)*offWeight;p.y+=(off.y-p.y)*offWeight+(pose.offLift||0)/512*offWeight;
  p.y+=(pose.drop||0)/512*upper;
 }
 // Head, face and upper torso share a rigid rotation; no per-frame scaling.
 const torso=rotate(p,[.5,.73],pose.lean||0);p.x+=(torso.x-p.x)*upper;p.y+=(torso.y-p.y)*upper;
 const leg=smooth((y-.70)/.09)*(1-smooth((y-.89)/.075));p.x+=Math.sin((x-.5)*9)*(pose.step||0)*leg;
 const hair=(1-smooth((y-.4)/.12))*smooth((Math.abs(x-.54)-.16)/.14);p.x+=hair*Math.sin(y*8)*(pose.flourish||0)*.007;
 return {x:p.x,y:p.y};
}
const EMITTERS={sion:[.73,.35],geom:[.77,.39],hayeon:[.63,.43],taeon:[.75,.48]};
export function originalHandPoint(id,local,options={}){const hand=options.emitter==='offhand'&&PROPS[id]?PROPS[id].off:EMITTERS[id]||(JOINTS[id]||JOINTS.maru).hand;return originalRigPoint(hand[0],hand[1],originalPose(id,local,options),id);}
export function loadOriginalMotion(id){
 if(!cache.has(id)){
  const promise=new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>{const sheet=document.createElement('canvas');sheet.width=sheet.height=512;sheet.getContext('2d').drawImage(image,0,0,512,512,0,0,512,512);const atlas={id,sheet,source:image.src,identity:'standing-original'};promise.atlas=atlas;resolve(atlas);};image.onerror=()=>reject(new Error(`Standing battle art: ${id}`));image.src=`./assets/new-cast/${id}-sheet.png`;});cache.set(id,promise);promise.catch(()=>cache.delete(id));
 }return cache.get(id);
}
function surface(atlas){
 if(atlas.mesh)return atlas.mesh;
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512+RIG_PAD*2;
 const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:true,preserveDrawingBuffer:true});if(!gl)return null;
 const shader=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s;},program=gl.createProgram();
 gl.attachShader(program,shader(gl.VERTEX_SHADER,'attribute vec2 point;attribute vec2 tex;varying vec2 uv;void main(){uv=tex;gl_Position=vec4(point.x*2.-1.,1.-point.y*2.,0.,1.);}'));
 gl.attachShader(program,shader(gl.FRAGMENT_SHADER,'precision mediump float;varying vec2 uv;uniform sampler2D art;void main(){gl_FragColor=texture2D(art,uv);}'));gl.linkProgram(program);gl.useProgram(program);
 const points=[];for(let y=0;y<40;y++)for(let x=0;x<40;x++){const a=[x/40,y/40],b=[(x+1)/40,y/40],c=[x/40,(y+1)/40],d=[(x+1)/40,(y+1)/40];points.push(a,b,c,c,b,d);}
 const data=new Float32Array(points.length*4),buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 for(const [name,offset] of [['point',0],['tex',8]]){const a=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,16,offset);}
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas.sheet);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 return atlas.mesh={canvas,draw(pose){for(let i=0;i<points.length;i++){const [x,y]=points[i],p=originalRigPoint(x,y,pose,atlas.id);data[i*4]=(p.x*512+RIG_PAD)/canvas.width;data[i*4+1]=(p.y*512+RIG_PAD)/canvas.height;data[i*4+2]=x;data[i*4+3]=y;}gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLES,0,points.length);}};
}
export function renderOriginalPose(atlas,pose){const mesh=surface(atlas);if(!mesh)return null;mesh.draw(pose);return mesh.canvas;}
export function releaseOriginalMotion(node){const l=layers.get(node);if(l){l.canvas.remove();node.style.visibility=l.visibility;layers.delete(node);}delete node.dataset.originalMotion;}
export function releaseOriginalMotions(root){root?.querySelectorAll('[data-sheet-actor]').forEach(releaseOriginalMotion);}
export function drawOriginalPose(node,atlas,pose){
 const floor=node.closest?.('.battle-floor');if(!floor)return false;
 const mesh=surface(atlas);if(!mesh)return false;
 let layer=layers.get(node);if(!layer){const canvas=document.createElement('canvas');canvas.className='original-battle-motion';canvas.dataset.rigActor=node.dataset.sheetActor;floor.append(canvas);layer={canvas,visibility:node.style.visibility};layers.set(node,layer);node.style.visibility='hidden';}
 const canvas=layer.canvas,b=floor.getBoundingClientRect(),r=node.getBoundingClientRect(),s=Math.min(r.width,r.height)/512,x=r.left-b.left+(r.width-512*s)/2,y=r.top-b.top+(r.height-512*s)/2;
 if(canvas.width!==Math.round(b.width))canvas.width=Math.round(b.width);if(canvas.height!==Math.round(b.height))canvas.height=Math.round(b.height);
 mesh.draw(pose);const c=canvas.getContext('2d');c.clearRect(0,0,canvas.width,canvas.height);c.drawImage(mesh.canvas,x-RIG_PAD*s,y-RIG_PAD*s,mesh.canvas.width*s,mesh.canvas.height*s);
 node.dataset.originalMotion=atlas.id;node.dataset.motionSource=atlas.source;node.dataset.motionRig=atlas.id;node.dataset.ready='true';canvas.dataset.identity='standing-original';return true;
}



