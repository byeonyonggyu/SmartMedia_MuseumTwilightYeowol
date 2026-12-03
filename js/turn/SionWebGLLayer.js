import {bindEffectMaps,preloadEffectAssets} from './EffectAssetMaterials.js';
import { VERTEX, LIGHTNING, WHITE_FLASH, SCREEN, CORONA } from './SionShaders.js';
import { drawRiftEffects } from './SionRiftEffects.js';
import { RIFT, VEIL, SHARDS } from './SionRiftShaders.js';
import { PLASMA, BLOOM, BLOOM_COMPOSITE } from './SionEnergyShaders.js';
import { thunderGodImage, thunderGodPose, GOD_DISSOLVE_SETTINGS, GOD_FRAGMENT, MAGIC_CIRCLE } from './SionThunderGod.js';
import { sionTextureImages, PAINTED_FX_FRAGMENT } from './SionEffectTextures.js';
import { noiseField, particleImage, particleSettings, particleState, PARTICLE_FRAGMENT } from './SionNoiseParticles.js';
import { drawSingleEffects } from './SionSingleEffects.js';
import { fixedSummonAnchor, STAGE_WAVE } from './SionStageEffects.js';

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
export function noisePixels(size = 64) {
  const pixels = new Uint8Array(size * size * 4);
  let seed = 0x51a7;
  for (let i = 0; i < pixels.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    pixels[i] = pixels[i + 1] = pixels[i + 2] = seed >>> 24;
    pixels[i + 3] = 255;
  }
  return pixels;
}

function program(gl, fragment) {
  const shaders = [];
  const result = gl.createProgram();
  try {
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type);
      shaders.push(shader);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(result, shader);
    }
    gl.linkProgram(result);
    if (!gl.getProgramParameter(result, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(result));
    return result;
  } catch (error) { gl.deleteProgram(result); throw error; }
  finally { shaders.forEach(shader => gl.deleteShader(shader)); }
}

// Capture only the battlefield; HTML HUD remains live above the compositing layer.
// A Canvas/WebGL game can supply sourceCanvas instead to avoid the DOM adapter.
export class BattlefieldSource {
  constructor(root, sourceCanvas = null) {
    this.root = root;
    this.sourceCanvas = sourceCanvas;
    this.canvas = document.createElement('canvas');
    this.ctx = this.canvas.getContext('2d');
    this.images = new Map();
  }
  rect(node) {
    const r = node.getBoundingClientRect(), base = this.root.getBoundingClientRect();
    const sx=(this.root.clientWidth||base.width)/base.width,sy=(this.root.clientHeight||base.height)/base.height;
    return { x: (r.left-base.left)*sx, y: (r.top-base.top)*sy, width:r.width*sx, height:r.height*sy };
  }
  point(node, x = .5, y = .42) {
    const r = this.rect(node);
    return { x: r.x + r.width * x, y: r.y + r.height * y };
  }
  spriteRect(node) {
    const rect = this.rect(node);
    if (node.tagName !== 'IMG' || !node.naturalWidth) return rect;
    const ratio = Math.min(rect.width / node.naturalWidth, rect.height / node.naturalHeight);
    const width = node.naturalWidth * ratio, height = node.naturalHeight * ratio;
    return { x: rect.x + (rect.width - width) / 2, y: rect.y + rect.height - height, width, height };
  }
  background(ctx, width, height) {
    const arena = this.root.closest('.turn-arena') || this.root;
    for (const node of [arena, this.root]) {
      for (const pseudo of [null, '::before']) {
        const style = getComputedStyle(node, pseudo);
        const urls = [...style.backgroundImage.matchAll(/url\(["']?([^"')]+)["']?\)/g)];
        for (const [, url] of urls) {
          let image = this.images.get(url);
          if (!image) { image = new Image(); image.src = url; this.images.set(url, image); }
          if (!image.complete || !image.naturalWidth) continue;
          const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
          const w = image.naturalWidth * scale, h = image.naturalHeight * scale;
          ctx.drawImage(image, (width - w) / 2, (height - h) / 2, w, h);
          return true;
        }
      }
    }
    return false;
  }
  capture(width, height, scale = 1) {
    const canvas = this.canvas, ctx = this.ctx;
    if (canvas.width !== Math.round(width * scale) || canvas.height !== Math.round(height * scale)) {
      canvas.width = Math.max(1, Math.round(width * scale)); canvas.height = Math.max(1, Math.round(height * scale));
    }
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, width, height);
    if (this.sourceCanvas) { ctx.drawImage(this.sourceCanvas, 0, 0, width, height); return canvas; }
    ctx.fillStyle = '#080e18'; ctx.fillRect(0, 0, width, height);
    this.background(ctx, width, height);
    this.omittedPartyCount=0;
    for (const node of this.root.querySelectorAll('.battle-sprite, .enemy-art')) {
      if(node.closest('.party-line')){this.omittedPartyCount++;continue;}
      if (!(node.width || node.naturalWidth) || node.tagName === 'IMG' && (!node.complete || !node.naturalWidth)) continue;
      const rect = this.rect(node), style = getComputedStyle(node);
      ctx.save();
      const fallen = node.closest('.fallen');
      ctx.globalAlpha = fallen ? .3 : Number(style.opacity);
      ctx.filter = style.filter === 'none' ? 'none' : style.filter;
      if (node.tagName === 'IMG') {
        const ratio = Math.min(rect.width / node.naturalWidth, rect.height / node.naturalHeight);
        const w = node.naturalWidth * ratio, h = node.naturalHeight * ratio;
        ctx.drawImage(node, rect.x + (rect.width - w) / 2, rect.y + rect.height - h, w, h);
      } else {
        // Preserve rotation instead of stretching into the rotated bounding box.
        let angle=0;
        for(let el=node;el&&el!==this.root;el=el.parentElement){
          const transform=getComputedStyle(el).transform;
          if(transform&&transform!=='none'){const m=new DOMMatrixReadOnly(transform);angle+=Math.atan2(m.b,m.a);}
        }
        const c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle)),aspect=(node.clientWidth||rect.width)/(node.clientHeight||rect.height);
        const h=Math.min(rect.width/(aspect*c+s),rect.height/(aspect*s+c)),w=h*aspect;
        ctx.translate(rect.x+rect.width/2,rect.y+rect.height/2);ctx.rotate(angle);
        if(style.objectFit==='contain'){
          const fit=Math.min(w/node.width,h/node.height),dw=node.width*fit,dh=node.height*fit;
          const pos=style.objectPosition.split(' '),px=parseFloat(pos[0])/100||.5,py=parseFloat(pos[1])/100||.5;
          ctx.drawImage(node,-w/2+(w-dw)*px,-h/2+(h-dh)*py,dw,dh);
        }else ctx.drawImage(node,-w/2,-h/2,w,h);
      }
      ctx.restore();
    }
    return canvas;
  }
}

export class SionWebGLLayer {
  constructor(root, { caster, targets = [], sourceCanvas = null, maxWidth = 1600, godImage = null, effectImages = {}, effectsOnly = false } = {}) {
    Object.assign(this, { root, caster, targets, maxWidth, effectsOnly });
    this.source = new BattlefieldSource(root, sourceCanvas);
    this.godImage=godImage||thunderGodImage();
    this.effectImages=sionTextureImages(effectImages);
    this.particleImage=effectImages.particle||particleImage();
    this.particleDensity=1;
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'sion-webgl-layer';
    this.canvas.setAttribute('aria-hidden', 'true');
    this.canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:12;opacity:0';
    root.appendChild(this.canvas);
    this.programs = []; this.textures = [];
    this.gl = this.canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false, antialias: false });
    this.available = false;
    this.onLost = event => { event.preventDefault(); this.available = false; this.clear(); };
    this.onRestored = () => { this.programs = []; this.textures = []; this.initialize(); };
    this.canvas.addEventListener('webglcontextlost', this.onLost);
    this.canvas.addEventListener('webglcontextrestored', this.onRestored);
    if (this.gl) this.initialize();
  }
  initialize() {
    const gl = this.gl;
    try {
      this.screen = program(gl, SCREEN); this.programs.push(this.screen);
      this.lightning = program(gl, LIGHTNING); this.programs.push(this.lightning);
      this.flash = program(gl, WHITE_FLASH); this.programs.push(this.flash);
      this.foregroundProgram=program(gl,"precision mediump float;varying vec2 v_uv;uniform sampler2D u_sprite;uniform float u_opacity;void main(){vec4 c=texture2D(u_sprite,vec2(v_uv.x,1.-v_uv.y));float a=c.a*u_opacity;gl_FragColor=vec4(c.rgb*a,a);}");this.programs.push(this.foregroundProgram);
      this.glare = program(gl, CORONA); this.programs.push(this.glare);
      this.riftProgram = program(gl, RIFT); this.programs.push(this.riftProgram);
      this.veilProgram = program(gl, VEIL); this.programs.push(this.veilProgram);
      this.shardProgram = program(gl, SHARDS); this.programs.push(this.shardProgram);
      this.plasmaProgram=program(gl,PLASMA);this.programs.push(this.plasmaProgram);
      this.bloomProgram=program(gl,BLOOM);this.programs.push(this.bloomProgram);
      this.compositeProgram=program(gl,BLOOM_COMPOSITE);this.programs.push(this.compositeProgram);
      this.waveProgram=program(gl,STAGE_WAVE);this.programs.push(this.waveProgram);
      this.godProgram=program(gl,GOD_FRAGMENT);this.programs.push(this.godProgram);
      this.circleProgram=program(gl,MAGIC_CIRCLE);this.programs.push(this.circleProgram);
      preloadEffectAssets().catch(()=>{});this.paintedProgram=program(gl,PAINTED_FX_FRAGMENT);this.programs.push(this.paintedProgram);
      this.particleProgram=program(gl,PARTICLE_FRAGMENT);this.programs.push(this.particleProgram);
      this.buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
      this.sceneTexture = this.texture(); this.spriteTexture = this.texture(); this.noise = this.texture();
      this.postTexture=this.texture();this.bloomTextures=[this.texture(),this.texture()];
      this.godTexture=this.texture();this.godUploaded=false;
      this.effectTextures=new Map();
      this.particleTexture=this.texture();this.particleUploaded=false;
      this.noiseFields={};
      for(const kind of ['erosion','flow','cells','shatter','mist']){
        const texture=this.texture();gl.bindTexture(gl.TEXTURE_2D,texture);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,128,128,0,gl.RGBA,gl.UNSIGNED_BYTE,noiseField(kind));
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);this.noiseFields[kind]=texture;
      }
      this.bloomBuffers=[gl.createFramebuffer(),gl.createFramebuffer()];this.postSize='';
      gl.bindTexture(gl.TEXTURE_2D, this.noise);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 64, 64, 0, gl.RGBA, gl.UNSIGNED_BYTE, noisePixels());
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
      this.available = true;
    } catch (error) { this.available = false; this.error = error; this.clear(); }
  }
  setTarget(target) {
    if (!target) return;
    const nodes = (Array.isArray(target) ? target : [target]).map(item => item?.sprite || item?.node || item)
      .map(node => node?.querySelector?.('.enemy-art') || node).filter(node => node?.getBoundingClientRect);
    if (nodes.length) this.targets = nodes;
  }
  texture() {
    const gl = this.gl, texture = gl.createTexture(); this.textures.push(texture);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    for (const key of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, key, gl.LINEAR);
    for (const key of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, key, gl.CLAMP_TO_EDGE);
    return texture;
  }
  draw(prog, uniforms, texture) {
    const gl = this.gl; gl.useProgram(prog);if(prog===this.paintedProgram)bindEffectMaps(gl,prog,3,4); gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    const at = gl.getAttribLocation(prog, 'a_position'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texture);
    for (const [key, value] of Object.entries(uniforms)) {
      const loc = gl.getUniformLocation(prog, key);
      if (key.startsWith('u_scene') || key === 'u_sprite' || key === 'u_noise' || key === 'u_flow' || key === 'u_dissolve' || key === 'u_soft' || key === 'u_bloom') gl.uniform1i(loc, value);
      else if (Array.isArray(value)) {
        if(value.length===4)gl.uniform4f(loc,...value);
        else gl.uniform2f(loc,...value);
      }
      else gl.uniform1f(loc, value);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }
  bolt(from, to, width, power, time) {
    if (power <= .005) return;
    if (!this.available) {
      const ctx=this.fallbackContext;
      if (!ctx) return;
      ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=Math.min(1,power);
      ctx.beginPath();ctx.moveTo(from.x,from.y);ctx.lineTo(to.x,to.y);
      ctx.strokeStyle='#8432ff';ctx.shadowColor='#a02aff';ctx.shadowBlur=14;ctx.lineWidth=width*4;ctx.stroke();
      ctx.strokeStyle='#e7a5ff';ctx.shadowBlur=5;ctx.lineWidth=width*1.6;ctx.stroke();
      ctx.strokeStyle='#fff';ctx.shadowBlur=0;ctx.lineWidth=Math.max(.6,width*.65);ctx.stroke();ctx.restore();return;
    }
    this.scissor(Math.min(from.x,to.x)-width*12-50,Math.min(from.y,to.y)-width*12-50,Math.abs(to.x-from.x)+width*24+100,Math.abs(to.y-from.y)+width*24+100);
    this.draw(this.lightning, { u_noise: 0, u_size: [this.width, this.height], u_from: [from.x, from.y], u_to: [to.x, to.y], u_width: width, u_power: power, u_time: time }, this.noise);
    this.gl.disable(this.gl.SCISSOR_TEST);
  }
  scissor(x,y,w,h) {
    const gl=this.gl,sx=this.canvas.width/this.width,sy=this.canvas.height/this.height;
    const left=clamp(Math.floor(x*sx),0,this.canvas.width),right=clamp(Math.ceil((x+w)*sx),0,this.canvas.width);
    const bottom=clamp(Math.floor((this.height-y-h)*sy),0,this.canvas.height),top=clamp(Math.ceil((this.height-y)*sy),0,this.canvas.height);
    gl.enable(gl.SCISSOR_TEST);gl.scissor(left,bottom,Math.max(0,right-left),Math.max(0,top-bottom));
  }
  corona(center,radius,power,time,flat=1) {
    if(power<=.005)return;
    if(!this.available){
      const ctx=this.fallbackContext;if(!ctx)return;
      ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=Math.min(1,power);ctx.strokeStyle='#daa2ff';ctx.shadowColor='#862bff';ctx.shadowBlur=18;ctx.lineWidth=2;
      ctx.beginPath();ctx.ellipse(center.x,center.y,radius,radius*flat,0,0,Math.PI*2);ctx.stroke();ctx.restore();return;
    }
    this.scissor(center.x-radius*3-30,center.y-radius*flat*3-30,radius*6+60,radius*flat*6+60);
    this.draw(this.glare,{u_size:[this.width,this.height],u_center:[center.x,center.y],u_radius:radius,u_power:power,u_time:time,u_flat:flat},this.noise);
    this.gl.disable(this.gl.SCISSOR_TEST);
  }
  render(state) {
    if (!this.available || !this.root.isConnected) { this.fallback(state); return; }
    if(this.fallbackCanvas)this.fallbackCanvas.style.opacity='0';
    const gl = this.gl, r = this.root.getBoundingClientRect();
    this.width = Math.max(1, this.root.clientWidth||r.width); this.height = Math.max(1, this.root.clientHeight||r.height);
    // Cut holes for the original HUD even if an ancestor establishes a stacking context.
    let clip = `M0 0H${this.width}V${this.height}H0Z`;
    for (const hud of this.root.querySelectorAll('.team-status, .enemy-overhead')) {
      const box = this.source.rect(hud), x = box.x - 3, y = box.y - 3;
      clip += `M${x} ${y}h${box.width + 6}v${box.height + 6}h${-box.width - 6}Z`;
    }
    this.canvas.style.clipPath = `path(evenodd, "${clip}")`;
    const scale = Math.min(globalThis.devicePixelRatio || 1, 1.5, this.maxWidth / this.width);
    const w = Math.max(1, Math.round(this.width * scale)), h = Math.max(1, Math.round(this.height * scale));
    if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; }
    const target = this.targets[0];
    const center = state.tier==='ultimate'?fixedSummonAnchor(this.width,this.height):target ? this.source.point(target) : { x: this.width * .72, y: this.height * .65 };
    const caster = this.caster ? this.source.point(this.caster, .7, .4) : { x: this.width * .24, y: this.height * .65 };
    this.canvas.style.opacity = '1';
    if(this.effectsOnly&&state.tier!=='ultimate'){
      gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
      this.effects(state,caster,center);this.postprocess();return;
    }
    const scene = this.source.capture(this.width, this.height, scale);
    gl.bindTexture(gl.TEXTURE_2D, this.sceneTexture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, scene);
    gl.viewport(0, 0, w, h); gl.disable(gl.BLEND);
    const shake = state.trauma ** 2 * 12;
    this.draw(this.screen, {
      u_scene: 0, u_size: [this.width, this.height], u_center: [center.x, center.y], u_caster: [caster.x, caster.y],
      u_shake: [Math.sin(state.time * 127) * shake, Math.sin(state.time * 173) * shake],
      u_radius: state.shock < 0 ? -100 : Math.min(1, state.shock / (state.tier==='ultimate'?.5:.2)) * (state.tier==='ultimate'?Math.hypot(this.width,this.height)*1.05:state.sequence.radius),
      u_strength: state.shock < 0 ? 0 : (state.tier === 'ultimate' ? 22 : 12) * Math.max(0, 1 - state.shock / .4),
      u_dim: state.dim, u_desaturation: state.desaturation, u_inversion: state.inversion ? 1 : 0,
      u_whiteout: state.whiteout ? 1 : 0, u_vignette: state.vignette,
      u_time: state.time, u_tier: state.tier==='ultimate'?4:state.tier,
      u_rift: state.age<0?0:Math.max(0,1-state.age/(state.tier==='ultimate'?1.1:.6)),
    }, this.sceneTexture);
    gl.enable(gl.BLEND);
    if (state.whiteFlash && !state.whiteout) {
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      for (const node of this.targets) {
        if (node.tagName === 'IMG' && (!node.complete || !node.naturalWidth)) continue;
        const box = this.source.spriteRect(node);
        gl.bindTexture(gl.TEXTURE_2D, this.spriteTexture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, node);
        gl.viewport(Math.round(box.x * scale), Math.round((this.height - box.y - box.height) * scale), Math.max(1, Math.round(box.width * scale)), Math.max(1, Math.round(box.height * scale)));
        this.draw(this.flash, { u_sprite: 0 }, this.spriteTexture);
      }
    }
    gl.viewport(0, 0, w, h); gl.blendFunc(gl.ONE, gl.ONE);
    this.effects(state, caster, center);
    this.postprocess();
    if (state.whiteout) {
      gl.disable(gl.BLEND); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    }
    this.cutin(state);
  }
  effects(s, caster, center) {
    this.particleDraws=0;
    if(Object.values(this.effectImages).every(image=>image.complete&&image.naturalWidth))return drawSingleEffects.call(this,s,caster,center);
    return drawRiftEffects.call(this,s,caster,center);
  }
  artEffect(key,center,width,height,frame,{power=1,dissolve=0,angle=0,time=0,pan=[.1,-.09],distortion=.004,seed=0,blend='add',grid=[1,1]}={}){
    const image=this.effectImages[key];if(!image?.complete||!image.naturalWidth||power<=0)return false;
    frame=Math.max(0,Math.min(7,Math.floor(frame)));
    if(!this.available){
      let source=image;
      if(key==='judgement'||key==='judgementSheet'||key==='slamImpact'){
        this.keyedFallbacks??=new Map();
        if(!this.keyedFallbacks.has(key)){
          const c=document.createElement('canvas');c.width=image.naturalWidth;c.height=image.naturalHeight;
          const cctx=c.getContext('2d');cctx.drawImage(image,0,0);const data=cctx.getImageData(0,0,c.width,c.height),d=data.data;
          for(let i=0;i<d.length;i+=4){const v=clamp((Math.max(d[i],d[i+1])-d[i+2]*.55-25.5)/48.45,0,1);d[i+3]*=v*v*(3-2*v);d[i]=Math.max(0,d[i]-56);d[i+1]=Math.max(0,d[i+1]-43);d[i+2]=Math.max(0,d[i+2]-82);}
          cctx.putImageData(data,0,0);this.keyedFallbacks.set(key,c);
        }
        source=this.keyedFallbacks.get(key);
      }
      const ctx=this.fallbackContext;
      ctx.save();ctx.translate(center.x,center.y);ctx.rotate(angle);ctx.globalCompositeOperation=blend==='alpha'?'source-over':'lighter';ctx.globalAlpha=Math.min(1,power*(1-dissolve));
      const sw=source.width/grid[0],sh=source.height/grid[1];
      ctx.drawImage(source,(frame%grid[0])*sw,Math.floor(frame/grid[0])*sh,sw,sh,-width/2,-height/2,width,height);ctx.restore();return true;
    }
    const gl=this.gl;let texture=this.effectTextures.get(key);
    if(!texture){texture=this.texture();gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);this.effectTextures.set(key,texture);}
    const c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle)),w=width*c+height*s,h=width*s+height*c;
    const sx=this.canvas.width/this.width,sy=this.canvas.height/this.height;
    gl.viewport(Math.round((center.x-w/2)*sx),Math.round((this.height-center.y-h/2)*sy),Math.max(1,Math.round(w*sx)),Math.max(1,Math.round(h*sy)));
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,this.noiseFields[key==='judgement'?'cells':key==='cleave'?'flow':'erosion']);gl.blendFunc(gl.ONE,blend==='alpha'?gl.ONE_MINUS_SRC_ALPHA:gl.ONE);
    this.draw(this.paintedProgram,{u_sprite:0,u_noise:1,u_pan:pan,u_grid:grid,u_frame:frame,u_seed:seed,u_box:[w,h],u_shape:[width,height],u_angle:angle,u_data:[dissolve,distortion,1,power],u_time:time,u_keyed:(key==='judgement'||key==='judgementSheet'||key==='slamImpact')?1:0},texture);
    gl.viewport(0,0,this.canvas.width,this.canvas.height);gl.activeTexture(gl.TEXTURE0);gl.blendFunc(gl.ONE,gl.ONE);return true;
  }
  magicCircle(center,radius,power,time,flat=.28){
    if(power<=.005)return;
    if(!this.available){this.corona(center,radius,power,time,flat);this.corona(center,radius*.72,power*.7,-time,flat);return;}
    this.scissor(center.x-radius*1.2,center.y-radius*flat*1.3,radius*2.4,radius*flat*2.6);
    this.draw(this.circleProgram,{u_size:[this.width,this.height],u_center:[center.x,center.y],u_radius:radius,u_power:power,u_time:time,u_flat:flat},this.noise);
    this.gl.disable(this.gl.SCISSOR_TEST);
  }
  particles(center,time,options={}){
    const art=this.particleImage;if(!art?.complete||!art.naturalWidth)return;
    const cfg=particleSettings({...options,count:(options.count??18)*this.particleDensity}),scale=Math.min(this.width/1100,this.height/560);
    const gl=this.gl;
    if(this.available&&!this.particleUploaded){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.particleTexture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,art);this.particleUploaded=true;}
    for(let i=0;i<cfg.count;i++){
      const p=particleState(i,time,cfg);if(!p.active)continue;
      this.particleDraws++;
      const size=cfg.size*(.65+(i%5)*.12)*scale*(1-p.progress*.4),x=center.x+p.x*scale,y=center.y+p.y*scale;
      if(!this.available){const ctx=this.fallbackContext;ctx.save();ctx.globalAlpha=(1-p.progress)*.5;ctx.translate(x,y);ctx.rotate(p.rotation);ctx.drawImage(art,-size/2,-size/2,size,size);ctx.restore();continue;}
      const sx=this.canvas.width/this.width,sy=this.canvas.height/this.height;
      gl.viewport(Math.round((x-size/2)*sx),Math.round((this.height-y-size/2)*sy),Math.max(1,Math.round(size*sx)),Math.max(1,Math.round(size*sy)));
      gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,this.noiseFields.erosion);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      this.draw(this.particleProgram,{u_sprite:0,u_noise:1,u_data:[p.progress,p.rotation,(i*.137+cfg.seed)*.07,.65]},this.particleTexture);
    }
    if(this.available){gl.viewport(0,0,this.canvas.width,this.canvas.height);gl.activeTexture(gl.TEXTURE0);gl.blendFunc(gl.ONE,gl.ONE);}
  }

  summonGround(center){
    const ground=fixedSummonAnchor(this.width,this.height);
    this.lastSummonGround={...ground,fixed:true};return ground;
  }
  foregroundEnemies(state){
    const nodes=[...this.root.querySelectorAll('.enemy-art')];
    this.lastForegroundCount=0;
    for(const node of nodes){
      if(!node.complete||!node.naturalWidth)continue;
      const box=this.source.spriteRect(node),opacity=node.closest('.fallen')?.3:1;
      this.lastForegroundCount++;
      if(!this.available){const ctx=this.fallbackContext;ctx.save();ctx.globalAlpha=opacity;if(state.whiteFlash)ctx.filter='brightness(0) invert(1)';ctx.drawImage(node,box.x,box.y,box.width,box.height);ctx.restore();continue;}
      const gl=this.gl,sx=this.canvas.width/this.width,sy=this.canvas.height/this.height;
      gl.bindTexture(gl.TEXTURE_2D,this.spriteTexture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,node);
      gl.viewport(Math.round(box.x*sx),Math.round((this.height-box.y-box.height)*sy),Math.max(1,Math.round(box.width*sx)),Math.max(1,Math.round(box.height*sy)));
      gl.blendFunc(state.whiteFlash?gl.SRC_ALPHA:gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      this.draw(state.whiteFlash?this.flash:this.foregroundProgram,{u_sprite:0,u_opacity:opacity},this.spriteTexture);
    }
    if(this.available){this.gl.viewport(0,0,this.canvas.width,this.canvas.height);this.gl.blendFunc(this.gl.ONE,this.gl.ONE);}
  }
  stageShockwave(center,age){
    if(age<0||age>1.25)return;
    this.lastStageWave={age,center,radius:age*this.width*2.25};
    if(!this.available){const c=this.fallbackContext;c.save();c.translate(center.x,center.y);c.scale(1,1/2.8);c.strokeStyle="rgba(185,115,255,"+Math.max(0,1-age)+")";c.lineWidth=12;c.beginPath();c.arc(0,0,age*this.width*2.25,0,Math.PI*2);c.stroke();c.restore();return;}
    const gl=this.gl;gl.viewport(0,0,this.canvas.width,this.canvas.height);gl.blendFunc(gl.ONE,gl.ONE);
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,this.noiseFields.shatter);
    this.draw(this.waveProgram,{u_noise:1,u_size:[this.width,this.height],u_center:[center.x,center.y],u_age:age},this.noise);gl.activeTexture(gl.TEXTURE0);
  }
  thunderGod(state,impact,front=false){
    const pose=thunderGodPose(state.time,state.sequence.impact,state.sequence.duration);
    const art=this.godImage;if(!pose.visible||!art?.complete||!art.naturalWidth){this.lastGodPose=null;return;}
    const size=Math.max(1,Math.min(this.height*.98,(impact.y-12)/.94,(this.height-impact.y-6)/.06));
    const h=size,w=Math.max(1,Math.min(h*1.35,this.width*.86,2*Math.min(impact.x-12,this.width-impact.x-12)));
    // Impact gauntlet in the lower-right of the painted cell lands on this point.
    const box={x:impact.x-w*.50,y:impact.y-h*.94,width:w,height:h};
    this.lastGodPose={...pose,box};this.lastGodFront=front;
    if(!this.available){
      const ctx=this.fallbackContext,frame=pose.mix>.5?pose.next:pose.frame;
      if(!this.godFallback){const c=document.createElement('canvas');c.width=art.naturalWidth;c.height=art.naturalHeight;const cc=c.getContext('2d');cc.drawImage(art,0,0);const data=cc.getImageData(0,0,c.width,c.height),d=data.data;for(let i=0;i<d.length;i+=4){const key=Math.max(0,d[i+1]-Math.max(d[i],d[i+2]))/255;const q=clamp((key-.12)/.30,0,1);d[i+3]*=1-q*q*(3-2*q);d[i+1]=Math.min(d[i+1],Math.max(d[i],d[i+2])+10);}cc.putImageData(data,0,0);this.godFallback=c;}
      const sw=art.naturalWidth/4,sh=art.naturalHeight/2;
      const sourceY=Math.floor(frame/4)*sh,sourceH=sh,offset=0;
      ctx.save();ctx.globalAlpha=pose.reveal*(1-pose.dissolve);
      if(front){
        const c=this.godArmCanvas||(this.godArmCanvas=document.createElement('canvas'));c.width=Math.max(1,Math.ceil(w));c.height=Math.max(1,Math.ceil(h));
        const cc=c.getContext('2d');cc.drawImage(this.godFallback,frame%4*sw,sourceY,sw,sourceH,0,offset,w,h-offset);
        const mask=document.createElement('canvas');mask.width=c.width;mask.height=c.height;const mc=mask.getContext('2d');mc.scale(w,h);mc.strokeStyle='white';mc.fillStyle='white';mc.lineWidth=.21;mc.lineCap='round';
        const q=Math.max(0,Math.min(1,(pose.fistY-.25)/.57)),elbow=.40+(.73-.40)*q*q*(3-2*q);
        mc.beginPath();mc.moveTo(.18,elbow);mc.lineTo(.46,pose.fistY);mc.moveTo(.82,elbow);mc.lineTo(.54,pose.fistY);mc.stroke();mc.beginPath();mc.arc(pose.fistX,pose.fistY,.145,0,Math.PI*2);mc.fill();
        cc.globalCompositeOperation='destination-in';cc.drawImage(mask,0,0);ctx.drawImage(c,box.x,box.y,w,h);
      }else ctx.drawImage(this.godFallback,frame%4*sw,sourceY,sw,sourceH,box.x,box.y+offset,w,h-offset);
      ctx.restore();return;
    }
    const gl=this.gl;
    if(!this.godUploaded){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.godTexture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,art);this.godUploaded=true;}
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,this.noiseFields.cells);
    gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,this.noiseFields.flow);
    gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,this.noiseFields.shatter);
    gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,this.noiseFields.mist);
    const fade=GOD_DISSOLVE_SETTINGS;
    const sx=this.canvas.width/this.width,sy=this.canvas.height/this.height;
    gl.viewport(Math.round(box.x*sx),Math.round((this.height-box.y-h)*sy),Math.round(w*sx),Math.round(h*sy));
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    this.draw(this.godProgram,{u_sprite:0,u_noise:1,u_flow:2,u_dissolve:3,u_soft:4,u_scaleA:fade.coarse.scale,u_scaleB:fade.soft.scale,u_offsetA:fade.coarse.offset,u_offsetB:fade.soft.offset,u_panA:fade.coarse.pan,u_panB:fade.soft.pan,u_fadeTime:Math.max(0,state.time-state.sequence.duration+.75),u_front:front?1:0,u_hands:[pose.fistX,pose.fistY],u_pose:[pose.frame,pose.next,pose.mix,1.],u_life:[pose.reveal,pose.dissolve],u_time:state.time},this.godTexture);
    gl.viewport(0,0,this.canvas.width,this.canvas.height);gl.blendFunc(gl.ONE,gl.ONE);gl.activeTexture(gl.TEXTURE0);
  }
  postprocess(){
    const gl=this.gl,w=this.canvas.width,h=this.canvas.height,bw=Math.max(1,Math.ceil(w/3)),bh=Math.max(1,Math.ceil(h/3));
    gl.disable(gl.BLEND);gl.disable(gl.SCISSOR_TEST);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.postTexture);
    gl.copyTexImage2D(gl.TEXTURE_2D,0,gl.RGBA,0,0,w,h,0);
    if(this.postSize!==`${bw}x${bh}`){
      for(let i=0;i<2;i++){
        gl.bindTexture(gl.TEXTURE_2D,this.bloomTextures[i]);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,bw,bh,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
        gl.bindFramebuffer(gl.FRAMEBUFFER,this.bloomBuffers[i]);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,this.bloomTextures[i],0);
        if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw new Error('Sion bloom framebuffer incomplete');
      }
      this.postSize=`${bw}x${bh}`;
    }
    for(let i=0;i<2;i++){
      gl.bindFramebuffer(gl.FRAMEBUFFER,this.bloomBuffers[i]);gl.viewport(0,0,bw,bh);
      this.draw(this.bloomProgram,{u_scene:0,u_extract:i===0?1:0,u_direction:i===0?[1/bw,0]:[0,1/bh]},i===0?this.postTexture:this.bloomTextures[0]);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,this.bloomTextures[1]);
    this.draw(this.compositeProgram,{u_scene:0,u_bloom:1,u_texel:[1/bw,1/bh]},this.postTexture);
    gl.activeTexture(gl.TEXTURE0);
  }
  material(kind,center,shape,angle,data,time) {
    // Premultiplied material pass can darken a tear, unlike additive lightning.
    if(!this.available){
      const ctx=this.fallbackContext;if(!ctx)return;
      ctx.save();ctx.translate(center.x,center.y);ctx.rotate(angle);ctx.globalAlpha=Math.min(1,data[3]);
      if(kind==='rift'){
        ctx.fillStyle='#0b0219';ctx.strokeStyle='#c468ff';ctx.lineWidth=3;ctx.shadowColor='#b038ff';ctx.shadowBlur=24;
        ctx.beginPath();ctx.moveTo(-shape[0],0);ctx.lineTo(-shape[0]*.35,-shape[1]*data[1]);ctx.lineTo(shape[0],0);ctx.lineTo(shape[0]*.2,shape[1]*data[1]);ctx.closePath();ctx.fill();ctx.stroke();
      }else if(kind==='veil'){
        ctx.strokeStyle='#dba0ff';ctx.lineWidth=shape[1]*.5;ctx.shadowColor='#8d24ff';ctx.shadowBlur=20;ctx.beginPath();ctx.ellipse(0,0,shape[0],shape[0]*.68,0,-2.6,1.1);ctx.stroke();
      }else if(kind==='plasma'){
        ctx.globalCompositeOperation='lighter';
        const grad=ctx.createRadialGradient(0,0,0,0,0,shape[0]);grad.addColorStop(0,'#fff2ff');grad.addColorStop(.18,'#eaa4ff');grad.addColorStop(.5,'#7835ee99');grad.addColorStop(1,'#5d12df00');
        ctx.scale(1,shape[1]/shape[0]);ctx.fillStyle=grad;ctx.fillRect(-shape[0],-shape[0],shape[0]*2,shape[0]*2);
      }else{
        for(let i=0;i<12;i++){const a=i*2.399,r=(30+i*12)*(data[0]+.1),x=Math.cos(a)*r,y=Math.sin(a)*r*.6;ctx.fillStyle=i%2?'#1b082c':'#8032a8';ctx.strokeStyle='#c578ff';ctx.beginPath();ctx.moveTo(x,y-8);ctx.lineTo(x+7,y+5);ctx.lineTo(x-6,y+7);ctx.closePath();ctx.fill();ctx.stroke();}
      }
      ctx.restore();return;
    }
    const gl=this.gl;
    gl.blendFunc(gl.ONE,kind==='veil'||kind==='plasma'?gl.ONE:gl.ONE_MINUS_SRC_ALPHA);
    const extent=kind==='shards'?shape[0]*(data[0]+.1)+60:shape[0]*1.55+shape[1]*3+40;
    this.scissor(center.x-extent,center.y-extent,extent*2,extent*2);
    this.draw(kind==='rift'?this.riftProgram:kind==='veil'?this.veilProgram:kind==='plasma'?this.plasmaProgram:this.shardProgram,{u_noise:0,u_size:[this.width,this.height],u_center:[center.x,center.y],u_axis:[Math.cos(angle),Math.sin(angle)],u_shape:shape,u_data:data,u_time:time,u_mode:0},this.noise);
    gl.disable(gl.SCISSOR_TEST);gl.blendFunc(gl.ONE,gl.ONE);
  }
  cutin(state) {
    // Portrait CSS timing belongs to the shared battle presentation.
  }
  fallback(state) {
    if(!this.root.isConnected)return;
    if(!this.fallbackCanvas){
      this.fallbackCanvas=document.createElement('canvas');this.fallbackCanvas.className='sion-canvas-fallback';
      this.fallbackCanvas.style.cssText=this.canvas.style.cssText;this.root.appendChild(this.fallbackCanvas);
      this.fallbackContext=this.fallbackCanvas.getContext('2d');
    }
    const r=this.root.getBoundingClientRect();this.width=Math.max(1,this.root.clientWidth||r.width);this.height=Math.max(1,this.root.clientHeight||r.height);
    const canvas=this.fallbackCanvas,ctx=this.fallbackContext;
    if(canvas.width!==Math.round(this.width)||canvas.height!==Math.round(this.height)){canvas.width=Math.round(this.width);canvas.height=Math.round(this.height);}
    canvas.style.opacity='1';ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle=`rgba(0,3,14,${state.dim||0})`;ctx.fillRect(0,0,canvas.width,canvas.height);
    const caster=this.caster?this.source.point(this.caster,.7,.4):{x:this.width*.24,y:this.height*.65};
    const center=this.targets[0]?this.source.point(this.targets[0]):{x:this.width*.72,y:this.height*.65};
    this.effects(state,caster,center);
    if(state.whiteout){ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);}
    // Alpha silhouettes are retained by brightness(0) + invert(1), including PNG holes.
    for (const node of this.targets) {
      if (!this.savedFilters) this.savedFilters = new Map();
      if (!this.savedFilters.has(node)) this.savedFilters.set(node, node.style.filter);
      node.style.filter = state.whiteFlash ? 'brightness(0) invert(1)' : this.savedFilters.get(node);
    }
    this.cutin(state);
  }
  clear() {
    this.canvas.style.opacity = '0';
    if(this.fallbackCanvas)this.fallbackCanvas.style.opacity='0';
    if (this.available) { this.gl.clearColor(0, 0, 0, 0); this.gl.clear(this.gl.COLOR_BUFFER_BIT); }
    for (const [node, filter] of this.savedFilters || []) node.style.filter = filter;
    this.savedFilters?.clear();
  }
  dispose() {
    this.clear();
    const gl = this.gl;
    if (gl && !gl.isContextLost()) {
      this.programs.forEach(p => gl.deleteProgram(p)); this.textures.forEach(t => gl.deleteTexture(t));
      if (this.buffer) gl.deleteBuffer(this.buffer);
      this.bloomBuffers?.forEach(f=>gl.deleteFramebuffer(f));
    }
    this.canvas.removeEventListener('webglcontextlost', this.onLost);
    this.canvas.removeEventListener('webglcontextrestored', this.onRestored);
    this.canvas.remove();
    this.fallbackCanvas?.remove();
  }
}




