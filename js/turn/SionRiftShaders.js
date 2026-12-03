// Shared material functions: two-direction panners, stepped turbulent edge,
// erosion/dissolve and per-instance custom data (age, opening, seed, intensity).
const MATERIAL = `
precision highp float;
varying vec2 v_uv;
uniform sampler2D u_noise;
uniform vec2 u_size,u_center,u_axis,u_shape;
uniform vec4 u_data;
uniform float u_time,u_mode;
float noise(vec2 p){return texture2D(u_noise,p/64.).r;}
float fbm(vec2 p){return noise(p)*.57+noise(p*2.07+13.7)*.28+noise(p*4.13+37.1)*.15;}
float hash(float x){return fract(sin(x*127.1+u_data.z*19.3)*43758.5453);}
vec2 rotate(vec2 p,float a){return mat2(cos(a),-sin(a),sin(a),cos(a))*p;}
`;

export const RIFT = MATERIAL + `
void main(){
 vec2 pixel=vec2(v_uv.x,1.-v_uv.y)*u_size-u_center;
 vec2 local=vec2(dot(pixel,u_axis),dot(pixel,vec2(-u_axis.y,u_axis.x)));
 float halfLen=max(1.,u_shape.x),width=max(1.,u_shape.y);
 float x=local.x/halfLen,y=local.y;
 float progress=u_data.x,opening=u_data.y,power=u_data.w;
 vec2 pan=vec2(x*20.+u_time*18.+u_data.z,y*.035-u_time*6.);
 float flow=fbm(pan),edgeNoise=fbm(vec2(x*33.-u_time*5.,u_data.z+u_time*3.));
 float taper=pow(max(0.,1.-abs(x)),.65);
 float serration=(edgeNoise-.5)*width*.72;
 float bend=sin(x*8.+u_data.z)*width*.2;
 float seam=abs(y-bend)-(width*opening+serration)*taper;
 float cap=1.-smoothstep(.92,1.02,abs(x));
 float erosion=clamp((progress-.58)/.42,0.,1.);
 float dissolve=step(erosion,flow*.68+taper*.32);
 float interior=(1.-smoothstep(-1.,2.,seam))*cap*dissolve;
 float border=exp(-abs(seam)/max(1.3,width*.055))*cap*dissolve;
 float aura=exp(-abs(seam)/max(10.,width*.85))*cap*power;
 float filament=pow(max(0.,1.-abs(sin(x*21.+flow*9.-u_time*25.))),14.);
 float embers=step(.72,flow)*exp(-abs(seam-8.)/7.)*cap;
 vec3 glow=mix(vec3(.24,.035,.8),vec3(1.,.16,.65),flow);
 vec3 inside=vec3(.008,.002,.025)+vec3(.18,.025,.35)*filament*.5;
 vec3 rgb=inside*interior+glow*(aura*.25+border*1.4+embers*.4)*power;
 rgb+=vec3(.98,.85,1.)*pow(border,2.)*power*1.8;
 float alpha=clamp(interior*.97+border*power*.8+aura*.22,0.,1.);
 gl_FragColor=vec4(rgb,alpha);
}`;

export const VEIL = MATERIAL + `
void main(){
 vec2 p=vec2(v_uv.x,1.-v_uv.y)*u_size-u_center;
 vec2 q=vec2(dot(p,u_axis),dot(p,vec2(-u_axis.y,u_axis.x)));
 float r=length(q/vec2(1.,.68)),a=atan(q.y/.68,q.x);
 float radius=max(1.,u_shape.x),width=max(1.,u_shape.y);
 float flow=fbm(vec2(a*18.-u_time*18.,r*.055+u_time*12.+u_data.z));
 float angleMask=smoothstep(-2.8,-2.3,a)*(1.-smoothstep(-.25,.35,a));
 float offset=(flow-.5)*width*1.2;
 float band=1.-smoothstep(width*.45,width,abs(r-radius+offset));
 float streak=pow(max(0.,sin(a*6.-u_time*28.+flow*4.)),6.);
 float erosion=smoothstep(.35,1.,u_data.x);
 float dissolve=step(erosion,flow*.8+.2);
 float core=exp(-abs(r-radius+offset)/max(1.5,width*.08));
 float soft=exp(-abs(r-radius)/max(6.,width*2.));
 vec3 col=vec3(.46,.06,1.)*(band*.7+soft*.28)+vec3(1.,.14,.6)*streak*band*.6+vec3(.95,.8,1.)*core;
 float mask=angleMask*dissolve*u_data.w;
 gl_FragColor=vec4(col*mask,clamp((band+soft*.3)*mask,0.,1.));
}`;

export const SHARDS = MATERIAL + `
void main(){
 vec2 pixel=vec2(v_uv.x,1.-v_uv.y)*u_size-u_center;
 vec3 rgb=vec3(0.);float alpha=0.;
 for(int i=0;i<18;i++){
  float id=float(i),angle=hash(id+1.)*6.28318;
  float speed=70.+hash(id+6.)*u_shape.x;
  float age=u_data.x,fade=max(0.,1.-age/1.1);
  vec2 position=vec2(cos(angle),sin(angle)*.66)*speed*(.20+age);
  position.y+=age*age*80.;
  vec2 q=rotate(pixel-position,angle+age*(hash(id+8.)-.5)*4.);
  float size=(6.+hash(id+3.)*u_shape.y)*(.6+fade*.4);
  float tri=max(abs(q.y)*1.65+q.x*.6,-q.x)-size;
  float fill=1.-smoothstep(-.8,.8,tri),edge=exp(-abs(tri)/1.2);
  float dissolve=step(age*.7,hash(id+11.));
  vec3 facet=mix(vec3(.018,.003,.04),vec3(.22,.035,.37),step(0.,q.y));
  rgb+=(facet*fill+vec3(.7,.15,1.)*edge*.40)*fade*dissolve*u_data.w;
  alpha=max(alpha,fill*fade*dissolve*.96);
 }
 gl_FragColor=vec4(rgb,alpha);
}`;
