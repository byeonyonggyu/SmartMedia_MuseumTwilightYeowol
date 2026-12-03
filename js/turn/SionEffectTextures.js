import {EFFECT_MAP_GLSL} from './EffectAssetMaterials.js';
export const SION_EFFECT_TEXTURES=Object.freeze({
 volt:{file:'electric-lance-single-v1.png'},cleave:{file:'crescent-rift-single-v1.png'},
 judgement:{file:'judgement-single-v1.png'},summon:{file:'portal-single-v1.png'},
 charge:{file:'charge-single-v1.png'},impact:{file:'impact-single-v1.png'},trail:{file:'trail-single-v1.png'},
 judgementSheet:{file:'judgement-bolt-v1.png'},chargeCrown:{file:'charge-crown-v2.png'},slamImpact:{file:'slam-impact-v2.png'},
});
const images=new Map();
export function sionTextureImages(provided={}){
 const result={};
 for(const [key,entry] of Object.entries(SION_EFFECT_TEXTURES)){
  if(provided[key]){result[key]=provided[key];continue;}
  if(typeof Image==='undefined')continue;
  if(!images.has(key)){const image=new Image();image.decoding='async';image.src='./assets/Effect_Texture/'+entry.file;images.set(key,image);}
  result[key]=images.get(key);
 }
 return result;
}
export function ultimateStage(time,impact=1.6,duration=3.3){
 if(time<.30)return 'circle';
 if(time<.54)return 'summon-flash';
 if(time<1.02)return 'materialize';
 if(time<impact)return 'windup';
 if(time<impact+.36)return 'impact';
 if(time<duration-.75)return 'residual';
 return 'dissolve';
}
// Painted RGBA silhouette is preserved; only micro flow and erosion are procedural.
export const PAINTED_FX_FRAGMENT=`
precision highp float;
varying vec2 v_uv;
${EFFECT_MAP_GLSL}
uniform sampler2D u_sprite,u_noise;
uniform vec2 u_pan,u_grid;
uniform float u_frame;
uniform vec2 u_box,u_shape;
uniform vec4 u_data;
uniform float u_time,u_angle,u_keyed,u_seed;
void main(){
 vec2 p=(vec2(v_uv.x,1.-v_uv.y)-.5)*u_box;
 vec2 uv=vec2(cos(u_angle)*p.x+sin(u_angle)*p.y,-sin(u_angle)*p.x+cos(u_angle)*p.y)/u_shape+.5;
 float border=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));
 float gate=smoothstep(.005,.045,border);
 float flow=mix(texture2D(u_noise,uv*1.8+u_pan*u_time+vec2(u_seed*.071,u_seed*.037)).r,fxHeight(uv,u_time),fxReady*.72);
 vec2 warp=vec2(sin(uv.y*15.+u_time*15.),cos(uv.x*12.-u_time*13.))*(flow-.5)*u_data.y;
 warp+=fxFlow(uv,u_time)*u_data.y*1.55;
 vec2 safe=clamp(uv+warp,vec2(.004),vec2(.996));
 vec2 cell=vec2(mod(u_frame,u_grid.x),floor(u_frame/u_grid.x));
 vec4 art=texture2D(u_sprite,(cell+safe)/u_grid);
 // The painted judgement source includes a purple matte; extract emission rather
 // than add its rectangular backdrop to the battlefield.
 if(u_keyed>.5){
  float signal=max(art.r,art.g)-art.b*.55;
  art.a*=smoothstep(.10,.29,signal);
  art.rgb=max(vec3(0.),art.rgb-vec3(.22,.17,.32));
 }
 float erosion=smoothstep(flow-.10,flow+.10,u_data.x);
 float survive=u_data.x<.005?1.:1.-erosion;
 float edge=exp(-abs(flow-u_data.x)*48.)*step(.005,u_data.x);
 vec3 rgb=art.rgb+vec3(.52,.08,.7)*edge*.55;
 float alpha=art.a*survive*u_data.w*gate;
 gl_FragColor=vec4(rgb*alpha*u_data.z,alpha);
}`;

