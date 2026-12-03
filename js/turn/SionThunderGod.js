const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x);};
export const GOD_DISSOLVE_SETTINGS=Object.freeze({"coarse":{"scale":[1.35,1.8],"offset":[0.173,0.619],"pan":[-0.075,0.24]},"soft":{"scale":[2.7,2.1],"offset":[0.731,0.283],"pan":[0.16,-0.11]}});
export const THUNDER_GOD_URL='./assets/Effect_Texture/thunder-titan-hammer-sheet-v5.png';
let sharedImage;
export function thunderGodImage(){
 if(typeof Image==='undefined')return null;
 if(!sharedImage){sharedImage=new Image();sharedImage.decoding='async';sharedImage.src=THUNDER_GOD_URL;}
 return sharedImage;
}
// Eight painted poses preserve the same anatomical right gauntlet throughout.
export function thunderGodPose(time,impact=1.6,duration=3.3){
 let frame=0,next=1,mix=0;
 if(time<1.02){mix=ease((time-.72)/.30);}
 else if(time<impact-.25){frame=1;next=2;mix=ease((time-1.02)/(impact-1.27));}
 else if(time<impact-.12){frame=2;next=3;mix=ease((time-impact+.25)/.13);}
 else if(time<impact){frame=3;next=4;mix=ease((time-impact+.12)/.12);}
 else if(time<impact+.12){frame=4;next=5;mix=ease((time-impact)/.12);}
 else if(time<impact+.4){frame=5;next=6;mix=ease((time-impact-.12)/.28);}
 else{frame=6;next=7;mix=ease((time-impact-.4)/.35);}
 const fists=[[.50,.74],[.50,.10],[.50,.10],[.50,.22],[.50,.84],[.50,.84],[.50,.84],[.50,.84]];
 const fistX=fists[frame][0]+(fists[next][0]-fists[frame][0])*mix;
 const fistY=fists[frame][1]+(fists[next][1]-fists[frame][1])*mix;
 return {frame,next,mix,reveal:ease((time-.56)/.46),dissolve:ease((time-duration+.75)/.75),
  fistX,fistY,
  rise:(1-ease((time-.56)/.46))*35,slam:ease((time-impact+.18)/.18),
  visible:time>.56&&time<duration};
}
export const GOD_FRAGMENT=`
precision highp float;
varying vec2 v_uv;
uniform sampler2D u_sprite,u_noise,u_flow,u_dissolve,u_soft;
uniform vec2 u_scaleA,u_scaleB,u_offsetA,u_offsetB,u_panA,u_panB;
uniform float u_fadeTime;
uniform float u_front;
uniform vec2 u_hands;
uniform vec4 u_pose;
uniform vec2 u_life;
uniform float u_time;
vec4 cell(float frame,vec2 uv){
 // The titan atlas has square cells on a regular 4 by 2 grid.
 float row=step(4.,frame);
 vec2 local=clamp(uv,vec2(.004),vec2(.996));
 float y=local.y*.5+row*.5;
 vec4 color=texture2D(u_sprite,vec2((mod(frame,4.)+local.x)/4.,y));

 float key=max(0.,color.g-max(color.r,color.b));
 color.a*=1.-smoothstep(.12,.42,key);
 color.g=min(color.g,max(color.r,color.b)+.04);
 return color;
}
float capsule(vec2 p,vec2 a,vec2 b){vec2 v=b-a;return length(p-a-v*clamp(dot(p-a,v)/dot(v,v),0.,1.));}
void main(){
 vec2 uv=vec2(v_uv.x,1.-v_uv.y);
 vec4 a=cell(u_pose.x,uv),b=cell(u_pose.y,uv);
 vec4 art=mix(a,b,u_pose.z);
 float noise=texture2D(u_noise,uv*1.4+vec2(u_time*.037,-u_time*.063)).r;
 float flow=texture2D(u_flow,uv*2.4+vec2(-u_time*.15,u_time*.43)).r;
 float current=pow(clamp(flow,0.,1.),12.);
 float secondary=texture2D(u_flow,uv.yx*3.2+vec2(u_time*.26,-u_time*.11)).r;
 float branches=pow(clamp(secondary,0.,1.),15.);
 float reveal=smoothstep(1.-u_life.x-.08,1.-u_life.x+.04,uv.y+noise*.08);
 if(u_life.x>.995)reveal=1.;

 // Independent coarse fracture and soft turbulent fields, each with its own
 // UV offset and U/V panner. Both depth passes share the same coordinates.
 vec2 driftA=u_offsetA+u_panA*u_fadeTime;
 vec2 driftB=u_offsetB+u_panB*u_fadeTime;
 vec2 turbulence=(texture2D(u_soft,uv*1.7+driftB).rg-.5)*.15;
 float fracture=texture2D(u_dissolve,uv*u_scaleA+driftA+turbulence).r;
 float mist=texture2D(u_soft,uv*u_scaleB+driftB-turbulence*.6).r;
 float detailNoise=texture2D(u_noise,uv*5.8+vec2(.391,.827)+vec2(-.13,.07)*u_fadeTime).g;
 float erosion=.10+fracture*.30+mist*.32+detailNoise*.12+(1.-uv.y)*.16;
 float threshold=mix(-.12,1.12,u_life.y);
 float survive=(1.-smoothstep(erosion-.085,erosion+.085,threshold))*(1.-smoothstep(.72,1.,u_life.y));
 if(u_life.y<.005)survive=1.;
 float edge=exp(-abs(erosion-threshold)*30.)*smoothstep(0.,.12,u_life.y)*(1.-smoothstep(.75,1.,u_life.y));
 float summonEdge=exp(-abs(uv.y-(1.-u_life.x))*45.)*(1.-step(.99,u_life.x));
 float detail=dot(art.rgb,vec3(.25,.5,.25));
 // Preserve the painted silhouette/armor structure, replace skin/material color
 // with a translucent electrical volume and moving internal filaments.
 vec3 tint=art.rgb*vec3(.82,.80,.90);
 tint+=vec3(.68,.43,1.)*(current*.12+branches*.06);
 tint+=vec3(.80,.55,1.)*(edge*.65+summonEdge*.75);
 float elbow=mix(.40,.73,smoothstep(.25,.82,u_hands.y));
 float arms=min(capsule(uv,vec2(.18,elbow),vec2(.46,u_hands.y)),capsule(uv,vec2(.82,elbow),vec2(.54,u_hands.y)));
 float mask=max(1.-smoothstep(.095,.12,arms),1.-smoothstep(.13,.155,length(uv-u_hands)));
 float alpha=art.a*reveal*survive*u_pose.w*(u_front>.5?mask:1.);
 gl_FragColor=vec4(tint*alpha,alpha);
}`;

export const MAGIC_CIRCLE=`
precision highp float;
varying vec2 v_uv;
uniform vec2 u_size,u_center;
uniform float u_radius,u_time,u_power,u_flat;
float ring(float r,float at,float w){return exp(-abs(r-at)/w);}
void main(){
 vec2 p=vec2(v_uv.x,1.-v_uv.y)*u_size-u_center;p.y/=u_flat;
 float radius=max(1.,u_radius),r=length(p)/radius,a=atan(p.y,p.x);
 float outer=ring(r,.97,.006)+ring(r,.91,.004)+ring(r,.71,.004);
 float runes=step(.4,sin(a*24.+u_time*.7))*step(.79,r)*step(r,.86);
 float ticks=pow(abs(cos(a*16.-u_time*.5)),70.)*step(.88,r)*step(r,.99);
 float hex=abs(cos(mod(a+u_time*.12,1.0472)-.5236))*r;
 float seal=ring(hex,.54,.006)+ring(hex,.38,.004);
 float spokes=pow(abs(cos(a*3.+u_time*.35)),100.)*step(.2,r)*step(r,.7);
 float halo=exp(-abs(r-.88)*12.)*.14;
 float light=(outer+runes*.7+ticks+seal*.7+spokes*.5+halo)*u_power;
 vec3 color=mix(vec3(.40,.04,1.),vec3(.95,.65,1.),clamp(outer+seal,0.,1.))*light;
 gl_FragColor=vec4(color,clamp(light,0.,1.));
}`;

