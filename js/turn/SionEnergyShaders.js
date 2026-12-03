// Volume impostor: turbulent emissive plasma, a white-hot core, filament shell,
// travelling axial lobes and ground-facing light. No video textures are used.
export const PLASMA = `
precision highp float;
varying vec2 v_uv;
uniform sampler2D u_noise;
uniform vec2 u_size,u_center,u_axis,u_shape;
uniform vec4 u_data;
uniform float u_time,u_mode;
float n(vec2 p){return texture2D(u_noise,p/64.).r;}
float fbm(vec2 p){return .56*n(p)+.29*n(p*2.07+18.)+.15*n(p*4.1+37.);}
void main(){
 vec2 pixel=vec2(v_uv.x,1.-v_uv.y)*u_size-u_center;
 vec2 q=vec2(dot(pixel,u_axis),dot(pixel,vec2(-u_axis.y,u_axis.x)));
 float life=u_data.x,power=u_data.w,seed=u_data.z;
 vec2 shape=max(u_shape,vec2(1.));
 vec2 uv=q/shape;
 // Long instances taper in the firing direction rather than forming a capsule.
 float beam=step(2.5,shape.x/shape.y);
 uv.y/=mix(1.,clamp(.8+uv.x*.5,.2,1.4),beam);
 float radial=length(uv),angle=atan(uv.y,uv.x);
 float turbulence=fbm(vec2(angle*15.+u_time*7.+seed,radial*27.-u_time*25.));
 float small=fbm(q*.075+vec2(-u_time*40.,u_time*12.+seed));
 float envelope=max(0.,1.-life);
 float outline=radial+(.5-turbulence)*.24;
 float body=exp(-outline*outline*3.6);
 float core=exp(-radial*radial*20.);
 float shell=exp(-abs(outline-.77)/.065);
 float curls=pow(max(0.,sin(angle*7.+turbulence*11.-u_time*16.)),7.);
 float erosion=1.-smoothstep(.38,1.,life);
 float dissolve=smoothstep(life*.75,life*.75+.12,small*.7+body*.3);
 float mist=exp(-radial*radial*.95)*(.2+small*.3);
 float filaments=shell*(.25+curls)*dissolve;
 vec3 color=vec3(.29,.035,1.)*(body*.8+mist*.45);
 color+=vec3(.85,.18,1.)*(body*small+filaments)*1.5;
 color+=vec3(1.,.88,1.)*(core*2.6+filaments*.5)*erosion;
 color*=power*dissolve*envelope;
 gl_FragColor=vec4(color,clamp(max(color.r,max(color.g,color.b)),0.,1.));
}`;

// Half-resolution separable bloom. Threshold once, then blur the result vertically.
export const BLOOM = `
precision mediump float;
varying vec2 v_uv;
uniform sampler2D u_scene;
uniform vec2 u_direction;
uniform float u_extract;
vec3 sampleLight(vec2 uv){vec3 c=texture2D(u_scene,clamp(uv,vec2(0.),vec2(1.))).rgb;float bright=max(c.r,max(c.g,c.b));return mix(c,c*smoothstep(.55,.95,bright),u_extract);}
void main(){
 vec3 c=sampleLight(v_uv)*.20;
 c+=(sampleLight(v_uv+u_direction*1.5)+sampleLight(v_uv-u_direction*1.5))*.20;
 c+=(sampleLight(v_uv+u_direction*3.5)+sampleLight(v_uv-u_direction*3.5))*.12;
 c+=(sampleLight(v_uv+u_direction*6.)+sampleLight(v_uv-u_direction*6.))*.08;
 gl_FragColor=vec4(c,1.);
}`;
export const BLOOM_COMPOSITE = `
precision mediump float;
varying vec2 v_uv;
uniform sampler2D u_scene,u_bloom;
uniform vec2 u_texel;
void main(){
 vec4 scene=texture2D(u_scene,v_uv);
 vec3 bloom=texture2D(u_bloom,v_uv).rgb*.65;
 bloom+=(texture2D(u_bloom,v_uv+u_texel*7.).rgb+texture2D(u_bloom,v_uv-u_texel*7.).rgb)*.24;
 gl_FragColor=vec4(scene.rgb+bloom*.85,scene.a);
}`;
