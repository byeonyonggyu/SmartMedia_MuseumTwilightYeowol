export const VERTEX = `
attribute vec2 a_position;
varying vec2 v_uv;
void main(){ v_uv = a_position * .5 + .5; gl_Position=vec4(a_position,0.,1.); }
`;

export const LIGHTNING = `
precision mediump float;
varying vec2 v_uv;
uniform sampler2D u_noise;
uniform vec2 u_size, u_from, u_to;
uniform float u_time, u_power, u_width;
float n(float x,float y){return texture2D(u_noise,vec2(x,y)).r;}
void main(){
 vec2 p=vec2(v_uv.x,1.-v_uv.y)*u_size;
 vec2 d=u_to-u_from; float len=max(1.,length(d)); vec2 axis=d/len;
 vec2 rel=p-u_from; float t=dot(rel,axis)/len;
 float side=dot(rel,vec2(-axis.y,axis.x));
 float clock=floor(u_time*55.)/64.;
 // The CPU builds the large jagged silhouette. Only a few noise samples per
 // segment add micro-jitter; high-frequency atlas sampling broke the white core.
 float jitter=(n(t*.06,clock)-.5)*min(4.,u_width*1.2);
 jitter*=sin(clamp(t,0.,1.)*3.14159);
 float dist=abs(side-jitter), w=max(1.,u_width);
 float core=1.-smoothstep(w*.22,w*.7,dist);
 float glow=exp(-dist/(w*2.6));
 float gate=step(0.,t)*step(t,1.);
 vec3 rim=mix(vec3(.32,.035,.95),vec3(.88,.30,1.),exp(-dist/(w*1.6)));
 vec3 color=(rim*glow*.9+vec3(core)*1.65)*gate*u_power;
 gl_FragColor=vec4(color,clamp(max(color.r,max(color.g,color.b)),0.,1.));
}`;

// Input RGB is ignored: alpha is preserved so transparent sprite pixels stay clear.
export const WHITE_FLASH = `
precision mediump float;
varying vec2 v_uv;
uniform sampler2D u_sprite;
void main(){ float a=texture2D(u_sprite,vec2(v_uv.x,1.-v_uv.y)).a; gl_FragColor=vec4(1.,1.,1.,a); }
`;

// Elliptical ground circuit, expanding corona and directional impact rays.
export const CORONA = `
precision mediump float;
varying vec2 v_uv;
uniform vec2 u_size,u_center;
uniform float u_radius,u_power,u_time,u_flat;
void main(){
 vec2 p=vec2(v_uv.x,1.-v_uv.y)*u_size-u_center;
 p.y/=u_flat;
 float r=length(p),a=atan(p.y,p.x),radius=max(1.,u_radius);
 float rim=exp(-abs(r-radius)/2.2)+.28*exp(-abs(r-radius)/12.);
 float broken=step(.28,sin(a*17.+u_time*14.)*.5+.5);
 float inner=exp(-abs(r-radius*.74)/1.2)*broken*.65;
 float rays=pow(abs(cos(a*4.+.3)),48.)*exp(-r/(radius*.9));
 float star=exp(-abs(p.y)/1.4)*exp(-abs(p.x)/(radius*1.8));
 float core=exp(-r/max(3.,radius*.08));
 vec3 color=vec3(.40,.035,1.)*(rim+inner)*u_power;
 color+=vec3(.95,.24,.85)*(rays*.55+star*.9)*u_power;
 color+=vec3(1.,.83,1.)*(core+rim*.28)*u_power;
 gl_FragColor=vec4(color,clamp(max(color.b,max(color.r,color.g)),0.,1.));
}`;

export const SCREEN = `
precision mediump float;
varying vec2 v_uv;
uniform sampler2D u_scene;
uniform vec2 u_size,u_center,u_shake,u_caster;
uniform float u_radius,u_strength,u_dim,u_desaturation,u_inversion,u_whiteout,u_vignette;
uniform float u_time,u_tier,u_rift;
void main(){
 vec2 uv=vec2(v_uv.x,1.-v_uv.y), p=uv*u_size;
 vec2 delta=p-u_center; float dist=length(delta);
 float ring=exp(-pow((dist-u_radius)/max(10.,u_radius*.10),2.));
 vec2 warp=delta/max(dist,1.)*ring*u_strength;
 vec2 axis=normalize(u_tier>=3.?vec2(.18,1.):vec2(.88,-.48));
 vec2 normal=vec2(-axis.y,axis.x);
 float side=dot(delta,normal),along=dot(delta,axis);
 float tear=exp(-abs(side)/65.)*exp(-abs(along)/max(120.,u_size.y*.65))*u_rift*step(1.5,u_tier);
 warp+=normal*sign(side)*tear*(7.+sin(along*.08+u_time*24.)*3.);
 vec2 sampleUV=clamp(uv+(warp+u_shake)/u_size,vec2(0.),vec2(1.));
 float split=tear*3./u_size.x;
 vec4 col=texture2D(u_scene,sampleUV);
 col.r=texture2D(u_scene,clamp(sampleUV+vec2(split,0.),vec2(0.),vec2(1.))).r;
 col.b=texture2D(u_scene,clamp(sampleUV-vec2(split,0.),vec2(0.),vec2(1.))).b;
 col.rgb=mix(col.rgb,col.rgb*vec3(.72,.48,.95),u_rift*.22*step(3.5,u_tier));
 float light=1.-smoothstep(30.,220.,length(p-u_caster));
 col.rgb*=1.-u_dim*(1.-light*.65);
 float gray=dot(col.rgb,vec3(.2126,.7152,.0722));
 col.rgb=mix(col.rgb,vec3(gray),u_desaturation);
 col.rgb=mix(col.rgb,1.-col.rgb,u_inversion);
 float edge=smoothstep(.25,.72,length(uv-.5));
 col.rgb=mix(col.rgb,vec3(.012,.002,.025),edge*u_vignette*.75);
 col.rgb=mix(col.rgb,vec3(1.),u_whiteout);
 gl_FragColor=vec4(col.rgb,col.a);
}`;

