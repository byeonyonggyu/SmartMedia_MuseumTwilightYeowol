export function fixedSummonAnchor(width,height){return {x:width*.74,y:height*.90};}
export const STAGE_WAVE=`
precision highp float;
varying vec2 v_uv;
uniform vec2 u_size,u_center;
uniform float u_age;
uniform sampler2D u_noise;
void main(){
 vec2 p=vec2(v_uv.x,1.-v_uv.y)*u_size-u_center;
 vec2 ground=vec2(p.x,p.y*2.8);
 float d=length(ground),light=0.;
 float n=texture2D(u_noise,ground/u_size*.8+vec2(u_age*.03,0.)).r;
 for(int i=0;i<3;i++){
  float t=u_age-float(i)*.12;
  float radius=max(0.,t)*u_size.x*2.25;
  float band=exp(-pow((d-radius)/(8.+n*14.+float(i)*5.),2.));
  light+=band*step(0.,t)*(1.-smoothstep(.45,1.05,t))*(1.-float(i)*.23);
 }
 float veins=pow(n,5.)*exp(-abs(p.y)/(u_size.y*.25))*exp(-u_age*3.)*step(0.,u_age);
 vec3 rgb=vec3(.50,.12,1.)*(light+veins*.3)+vec3(.65,.50,.8)*pow(light,3.);
 gl_FragColor=vec4(rgb,clamp(light+veins,0.,1.));
}
`;

