// User-supplied masks. Their RGB luminance is emission/height, not opaque black.
export const EFFECT_ASSETS=Object.freeze({star:'./assets/EffectAsset/Texture/FXT_GlowFlame.png',glow:'./assets/EffectAsset/Texture/FXT_GlowLight.png',smoke:'./assets/EffectAsset/Texture/FXT_Smoke copy.png',electric:'./assets/EffectAsset/Texture/FXT_TSA_ele copy.png',seal:'./assets/EffectAsset/Texture/Tex1.png'});
export const EFFECT_FLOW_MAPS=Object.freeze({
 normal:'./assets/EffectAsset/Texture/FXT_Normal.png',
 noise:'./assets/EffectAsset/Texture/Noise_006.png',
 finishMask:'./assets/EffectAsset/Texture/Eff_AlphaMask_01.png',
 trailMask:'./assets/EffectAsset/Texture/Eff_AlphaMask_03.png',
});
const images=new Map(),gpu=new WeakMap();let loading,normal,renderer;
const clamp=x=>Math.max(0,Math.min(1,x));
export function normalFromHeight(data,width,height,strength=5){
 const out=new Uint8ClampedArray(width*height*4),h=(x,y)=>{const i=(((y+height)%height)*width+(x+width)%width)*4;return (data[i]*.299+data[i+1]*.587+data[i+2]*.114)/255;};
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const dx=(h(x+1,y)-h(x-1,y))*strength,dy=(h(x,y+1)-h(x,y-1))*strength,n=Math.hypot(dx,dy,1),i=(y*width+x)*4;out[i]=(-dx/n*.5+.5)*255;out[i+1]=(-dy/n*.5+.5)*255;out[i+2]=(1/n*.5+.5)*255;out[i+3]=255;}return out;
}
export function preloadEffectAssets(){
 if(typeof Image==='undefined'||typeof document==='undefined')return Promise.resolve(false);
 return loading??=Promise.all(Object.entries({...EFFECT_ASSETS,...EFFECT_FLOW_MAPS}).map(([id,src])=>new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>{images.set(id,image);resolve();};image.onerror=()=>reject(new Error('EffectAsset: '+src));image.src=src;}))).then(()=>{
  normal=images.get('normal');return true;
 }).catch(e=>{loading=null;throw e;});
}
export const EFFECT_MAP_GLSL=`
uniform sampler2D fxNormal,fxNoise;uniform float fxReady;
// Mirrored repeat keeps the panning continuous even on non-seamless source maps.
vec2 fxRepeat(vec2 p){return 1.-abs(mod(p,2.)-1.);}
vec3 fxN(vec2 p,float t){
 if(fxReady<.5)return vec3(0.,0.,1.);
 vec3 a=texture2D(fxNormal,fxRepeat(p+vec2(.14,-.21)*t)).rgb*2.-1.;
 vec3 b=texture2D(fxNormal,fxRepeat(p.yx*1.53+vec2(-.17,.09)*t)).rgb*2.-1.;
 return normalize(vec3(mix(a.xy,b.yx,.38),max(.15,a.z)));
}
float fxHeight(vec2 p,float t){
 if(fxReady<.5)return .5;
 vec2 q=p+fxN(p,t).xy*.16;
 float coarse=texture2D(fxNoise,fxRepeat(q*.67+vec2(-.12,.19)*t)).r;
 float fine=texture2D(fxNoise,fxRepeat(q.yx*1.53+vec2(.24,-.13)*t)).r;
 return clamp((mix(coarse,fine,.35)-.5)*1.65+.39,0.,1.);
}
vec2 fxFlow(vec2 p,float t){return fxN(p*1.7,t).xy;}
`;
function texture(gl,image){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR);for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);return t;}
export function bindEffectMaps(gl,program,normalUnit=1,noiseUnit=2){
 preloadEffectAssets().catch(()=>{});if(!normal){gl.uniform1f(gl.getUniformLocation(program,'fxReady'),0);return false;}
 let state=gpu.get(gl);if(!state){state={textures:new Map(),programs:new Map()};gpu.set(gl,state);}
 for(const [id,image,unit] of [['normal',normal,normalUnit],['noise',images.get('noise'),noiseUnit]]){gl.activeTexture(gl.TEXTURE0+unit);let t=state.textures.get(id);if(!t){t=texture(gl,image);state.textures.set(id,t);}else gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(gl.getUniformLocation(program,id==='normal'?'fxNormal':'fxNoise'),unit);}
 gl.uniform1f(gl.getUniformLocation(program,'fxReady'),1);gl.activeTexture(gl.TEXTURE0);return true;
}
export const EFFECT_ACCENT_FRAGMENT=`precision highp float;varying vec2 uv;
uniform sampler2D mask,finishMask;uniform vec3 tint,hot;uniform float clock,age,mode,power;
${EFFECT_MAP_GLSL}
void main(){
 vec2 p=uv;vec3 n=fxN(p*1.7,clock);p+=n.xy*(.018+.018*sin(age*3.14159));
 float border=smoothstep(0.,.055,min(min(p.x,p.y),min(1.-p.x,1.-p.y)));vec2 q=clamp(p,vec2(.004),vec2(.996));
 if(mode<.5){float f=min(3.,floor(age*4.));q=(vec2(mod(f,2.),floor(f/2.))+q)/2.;}
 else if(mode>2.5&&mode<3.5){float f=min(8.,floor(age*9.));q=(vec2(mod(f,3.),floor(f/3.))+q)/3.;}
 vec4 tex=texture2D(mask,q);float lum=dot(tex.rgb,vec3(.299,.587,.114))*tex.a;
 // Flow is generated directly from the two moving maps.
 if(mode>5.5){
  vec2 d=(uv-.5)*2.;
  vec2 f=d+n.xy*.28;
  float radius=length(f),theta=atan(f.y,f.x);
  float stream=fxHeight(vec2(f.x*1.08,f.y*.31),clock*2.35);
  float ribbons=fxHeight(vec2(f.x*.37,f.y*1.19),-clock*1.7);
  float shape=0.;
  if(mode<6.5)shape=1.-smoothstep(.035,.34,abs(f.y)*(1.25+f.x*.7));
  else if(mode<7.5)shape=(1.-smoothstep(.025,.22,abs(length(f+vec2(.21,0.))-.62)))*smoothstep(-.66,.28,f.x);
  else if(mode<8.5)shape=1.-smoothstep(.018,.16,abs(radius-.66));
  else if(mode<9.5)shape=(1.-smoothstep(.085,.65,abs(f.x)))*smoothstep(-1.,-.32,f.y)*(1.-smoothstep(.2,1.08,abs(f.x)*.65+max(0.,-f.y)));
  else if(mode<10.5)shape=1.-smoothstep(.026,.23,min(abs(f.x-f.y),abs(f.x+f.y)));
  else if(mode<11.5)shape=pow(abs(cos(theta*5.+stream*1.6)),8.)*smoothstep(.04,.24,radius);
  else if(mode<12.5)shape=(1.-smoothstep(.04,.22,abs(radius-.67)))*.8+(1.-smoothstep(.17,.63,radius))*.24;
  else shape=1.-smoothstep(.036,.30,abs(f.y-sin(f.x*3.85-clock*5.)*.43));
  lum=shape*(.24+.76*smoothstep(.31,.81,stream*.68+ribbons*.32));
  lum*=1.-smoothstep(.70,1.12,max(abs(d.x),abs(d.y)));
 }else if(mode>4.5){
  vec2 d=(p-.5)*2.;
  float field=fxHeight(vec2(p.x*.75,p.y*.38),clock*1.55);
  float filament=pow(max(0.,1.-abs(d.y+n.y*.49)),2.8);
  float shell=1.-smoothstep(.23,1.,length(d));
  lum=smoothstep(.25,.82,field)*filament*shell;
 }
 float height=fxHeight(p*1.3,clock);float threshold=smoothstep(.28,1.,age)*1.15-.15;
 float survive=1.-smoothstep(height-.085,height+.085,threshold);float edge=exp(-abs(height-threshold)*35.)*smoothstep(.28,.5,age);
 float lighting=.78+.35*max(0.,dot(n,normalize(vec3(-.4,-.6,1.))));float fade=smoothstep(0.,.07,age)*pow(1.-age,.65);
 vec2 maskUV=mode>8.5&&mode<9.5?vec2(q.y,q.x):q;
 float finish=texture2D(finishMask,clamp(maskUV+n.xy*.045,0.,1.)).r;
 float rim=smoothstep(.07,.53,finish);
 float a=clamp(lum*survive*border*fade*power*mix(.24,1.,rim),0.,1.);vec3 color=mix(tint,hot,clamp(lum*.65+edge*.7,0.,1.))*lighting;
 gl_FragColor=vec4(color*a,a);
}`;
function createAccent(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:true,antialias:false});if(!gl)return null;
 const program=gl.createProgram();for(const [type,source] of [[gl.VERTEX_SHADER,'attribute vec2 point;varying vec2 uv;void main(){uv=point*.5+.5;gl_Position=vec4(point.x,-point.y,0.,1.);}'],[gl.FRAGMENT_SHADER,EFFECT_ACCENT_FRAGMENT]]){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(program,s);gl.deleteShader(s);}gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);const a=gl.getAttribLocation(program,'point');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
 const u=Object.fromEntries(['mask','finishMask','tint','hot','clock','age','mode','power'].map(k=>[k,gl.getUniformLocation(program,k)])),textures=new Map(),rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
 return {canvas,draw(profile,id,time,age,power){if(gl.isContextLost()||!normal||!bindEffectMaps(gl,program))return false;gl.useProgram(program);gl.activeTexture(gl.TEXTURE0);let t=textures.get(id);if(!t){t=texture(gl,images.get(id)||images.get('noise'));textures.set(id,t);}else gl.bindTexture(gl.TEXTURE_2D,t);const maskId=/needle|pillar|flow/.test(id)?'trailMask':'finishMask';gl.activeTexture(gl.TEXTURE3);let finish=textures.get(maskId);if(!finish){finish=texture(gl,images.get(maskId));textures.set(maskId,finish);}else gl.bindTexture(gl.TEXTURE_2D,finish);gl.uniform1i(u.finishMask,3);gl.activeTexture(gl.TEXTURE0);gl.uniform1i(u.mask,0);gl.uniform3fv(u.tint,rgb(profile.color?.[0]||'#79cfff'));gl.uniform3fv(u.hot,rgb(profile.color?.[1]||'#ffffff'));gl.uniform1f(u.clock,time/1000);gl.uniform1f(u.age,clamp(age));gl.uniform1f(u.mode,['smoke','star','glow','electric','seal','flow','noise-needle','noise-crescent','noise-ring','noise-pillar','noise-cross','noise-fan','noise-shell','noise-serpent'].indexOf(id));gl.uniform1f(u.power,power);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLES,0,6);return true;}};
}
export function drawEffectAccent(ctx,profile,id,time,age,{x=0,y=0,width=140,height=width,rotation=0,alpha=.6}={}){
 if(age<=0||age>=1||alpha<=0||typeof document==='undefined')return false;preloadEffectAssets().catch(()=>{});if(!images.has(id)&&id!=='flow'&&!id.startsWith('noise-'))return false;
 if(renderer===undefined){try{renderer=createAccent();}catch{renderer=null;}}
 ctx.save();ctx.translate(x,y);ctx.rotate(rotation);ctx.globalCompositeOperation='lighter';
 let drawn=false;if(renderer?.draw(profile,id,time,age,alpha)){ctx.drawImage(renderer.canvas,-width/2,-height/2,width,height);drawn=true;if(ctx.canvas.dataset){ctx.canvas.dataset.effectAssetBackend='webgl-normal';ctx.canvas.dataset.effectAssetMask=id;}}
 else{const image=images.get(id)||images.get('glow');if(!image){ctx.restore();return false;}const grid=id==='smoke'?2:id==='electric'?3:1,f=Math.min(grid*grid-1,Math.floor(age*grid*grid)),w=image.width/grid,h=image.height/grid;ctx.globalAlpha*=alpha*Math.sin(age*Math.PI);ctx.drawImage(image,f%grid*w,Math.floor(f/grid)*h,w,h,-width/2,-height/2,width,height);drawn=true;}
 ctx.restore();return drawn;
}
export function drawPhaseAccents(c,s,part,time,age,o){
 const tier=s.ultimate?4:s.tier||1,w=o.width||80,h=o.height||w,a=o.alpha??1;
 if(part===0){drawEffectAccent(c,s,'glow',time,Math.max(.08,Math.min(.85,age)),{...o,width:w*1.25,height:h*1.25,alpha:a*.36});drawEffectAccent(c,s,'star',time,Math.max(.08,Math.min(.85,age)),{...o,width:w*.7,height:h*.7,rotation:time*.0007,alpha:a*.5});}
 if(part===1)drawEffectAccent(c,s,'flow',time,.19+age*.35,{...o,width:w*1.3,height:h*1.35,alpha:a*(.45+tier*.13)});
 if(part===2){drawEffectAccent(c,s,'flow',time,age,{...o,width:w*1.18,height:h*.7,alpha:a*.8});drawEffectAccent(c,s,'star',time,age,{...o,width:w*.8,height:h*.8,alpha:a*.65});if(tier>=2)drawEffectAccent(c,s,'electric',time,age,{...o,width:w*1.1,height:h*.7,alpha:a*(s.support?.2:.55)});}
 if(part===3){drawEffectAccent(c,s,'smoke',time,age,{...o,width:w*1.35,height:h*1.3,alpha:a*.46});if(s.support||tier===4)drawEffectAccent(c,s,'seal',time,age,{...o,width:w*.95,height:h*.45,rotation:-time*.0002,alpha:a*.33});}
}
export function mountSionEffectAccents(root,actor,targets){
 if(!root||typeof document==='undefined')return null;const canvas=document.createElement('canvas');canvas.className='effect-asset-sion';canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:14';root.append(canvas);const c=canvas.getContext('2d');preloadEffectAssets().catch(()=>{});
 return {draw(state,reduced){const b=root.getBoundingClientRect();const width=Math.round(root.clientWidth||b.width),height=Math.round(root.clientHeight||b.height);if(canvas.width!==width)canvas.width=width;if(canvas.height!==height)canvas.height=height;c.clearRect(0,0,width,height);if(reduced)return;const sx=canvas.width/b.width,sy=canvas.height/b.height,point=n=>{const r=n.getBoundingClientRect();return {x:(r.left-b.left+r.width*.5)*sx,y:(r.top-b.top+r.height*.43)*sy};},time=state.time*1000,hit=state.sequence.impact*1000,s=state.profile||{color:['#a075ff','#edddff'],tier:state.tier||4,ultimate:state.tier===4};
  if(time<hit){const p=point(actor);drawPhaseAccents(c,s,0,time,clamp(time/hit),{...p,width:115,height:115,alpha:.65});}
  else for(const target of targets){const p=point(target),age=(time-hit)/900;drawPhaseAccents(c,s,2,time,age,{...p,width:360,height:360,alpha:.7});drawPhaseAccents(c,s,3,time,(time-hit-100)/1300,{...p,width:290,height:210,alpha:.7});}
 },dispose(){canvas.remove();}};
}
const LEGACY_COLORS={jeomdong:['#eb9b53','#fff1c1'],hwayu:['#c7afff','#fff0d4'],raon:['#9ebea1','#efffce'],yeonwoo:['#68cde8','#e5ffff'],sera:['#7fafff','#fff1d5'],roen:['#d4ab71','#fff5cf']};
export function legacyAccentProfile(command){const hero=Object.keys(LEGACY_COLORS).find(id=>command?.startsWith(id+'-'));if(!hero)return null;const suffix=command.slice(hero.length+1),ultimate=suffix==='ultimate',tier=ultimate?4:suffix==='strike'?1:['ward','reflection','heal','shards'].includes(suffix)?2:3;return {hero,color:LEGACY_COLORS[hero],tier,ultimate,support:/ward|anchor|heal|reflection/.test(suffix)};}
export function mountLegacyEffectAccents(root,actor,targets,profile,hit){
 const layer=mountSionEffectAccents(root,actor,targets);if(!layer)return null;
 // Reuse the same texture material surface, preserving the legacy painted sheets.
 const draw=layer.draw;
 return {draw(time,reduced){draw({time:time/1000,tier:profile.tier,sequence:{impact:hit/1000},profile},reduced);},dispose:layer.dispose};
}
