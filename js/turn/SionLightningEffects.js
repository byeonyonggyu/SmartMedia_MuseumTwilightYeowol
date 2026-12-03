const point=(x,y)=>({x,y});
const mix=(a,b,t)=>point(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t);
// Fixed seeds keep silhouettes stable between frames; the shader adds fast micro-jitter.
export function lightningPath(from,to,seed=1,segments=9,spread=24){
 const dx=to.x-from.x,dy=to.y-from.y,len=Math.hypot(dx,dy)||1;
 let n=seed|0;
 const random=()=>{n=(Math.imul(n,1664525)+1013904223)|0;return(n>>>0)/4294967296;};
 return Array.from({length:segments+1},(_,i)=>{
  const t=i/segments,p=mix(from,to,t),offset=(random()-.5)*2*spread*Math.sin(Math.PI*t);
  return point(p.x-dy/len*offset,p.y+dx/len*offset);
 });
}
export function drawLightningEffects(s,caster,center){
 const t=s.time,age=s.age,ult=s.tier==='ultimate',tier=ult?4:s.tier;
 const scale=Math.min(this.width/1100,this.height/560);
 const P=(x,y)=>point(x,y);
 const bolt=(a,b,w,p,seed=1,branches=0)=>{
  if(p<=.005)return;
  const path=lightningPath(a,b,seed,Math.max(3,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/55)),(tier*6+9)*scale);
  for(let i=1;i<path.length;i++)this.bolt(path[i-1],path[i],w*scale,p,t+seed*.17);
  for(let i=0;i<branches;i++){
   const at=path[Math.min(path.length-2,2+i*2)],side=i%2?-1:1;
   const end=P(at.x+side*(45+i*24)*scale,at.y+(35+i*14)*scale);
   const branch=lightningPath(at,end,seed+i+37,3,12*scale);
   for(let j=1;j<branch.length;j++)this.bolt(branch[j-1],branch[j],Math.max(.7,w*.35)*scale,p*.58,t+i);
  }
 };
 const ring=(p,r,power,flat=1)=>this.corona(p,r*scale,power,t,flat);
 if(age<0){
  const progress=t/s.sequence.impact,charge=ult?center:caster;
  ring(charge,(tier===1?16:55)*(1-progress*.65),.25+progress*.55);
  for(let i=0;i<(tier===1?5:10);i++){
   const a=i*2.399+t*3,r=(tier===1?22:100)*(1-progress*.65)*scale;
   const p=P(charge.x+Math.cos(a)*r,charge.y+Math.sin(a)*r*.7);
   bolt(p,mix(p,charge,.30),.8,.45,i+1);
  }
  if(tier>=3){
   for(let i=0;i<(ult?4:2);i++){
    const x=center.x+(i-1)*(ult?140:90)*scale;
    if(ult||Math.floor(t*28)%3===i)bolt(P(x-70*scale,30*scale),P(x+60*scale,65*scale),1.2,.45,i+10,1);
   }
  }
  return;
 }
 const end=s.sequence.duration-s.sequence.impact,fade=Math.max(0,1-age/end);
 const punch=Math.exp(-age/(ult?.20:.075));
 const targets=tier>=3?this.targets:this.targets.slice(0,1);
 for(const [index,node] of (targets.length?targets:[null]).entries()){
  const p=node?this.source.point(node):center;
  const foot=node?this.source.point(node,.5,.94):P(p.x,p.y+100*scale);
  if(tier===1){
   bolt(caster,P(p.x+30*scale,p.y),1.7,punch,7,2);
   bolt(P(p.x-25*scale,p.y-110*scale),P(p.x+25*scale,p.y+90*scale),2.2,punch,8,2);
  }else if(tier===2){
   // Sweeping curved cleave, with a second delayed edge and branched afterimage.
   for(let edge=0;edge<2;edge++){
    const offset=edge*20*scale;
    for(let i=0;i<9;i++){
     const a=-2.2+i*.24,b=a+.24,rx=160*scale,ry=145*scale;
     this.bolt(P(p.x+Math.cos(a)*rx+offset,p.y+Math.sin(a)*ry),P(p.x+Math.cos(b)*rx+offset,p.y+Math.sin(b)*ry), (edge?1.5:4)*scale,(edge?.4:1)*Math.max(punch,fade*.32),t+i*.1);
    }
   }
   bolt(P(p.x-110*scale,p.y-130*scale),P(p.x+90*scale,foot.y),3.3,punch,23,4);
  }else{
   bolt(P(p.x-35*scale,0),foot,ult?7:6,punch*.95+fade*.18,31+index,6);
   bolt(P(p.x+45*scale,0),foot,1.5,punch*.7,55+index,3);
  }
  ring(p,(tier===1?38:90)+age*160,punch*.85);
  if(tier>=2)ring(foot,45+age*(ult?700:380),fade*.65,.3);
  for(let i=0;i<s.sequence.particles;i++){
   const angle=i*2.399,speed=(130+i%7*48)*scale;
   const dist=age*speed,start=P(p.x+Math.cos(angle)*dist,p.y+Math.sin(angle)*dist+100*age*age);
   const length=(10+i%4*6)*scale*fade;
   this.bolt(start,P(start.x+Math.cos(angle)*length,start.y+Math.sin(angle)*length),.8*scale,fade*.8,t+i);
  }
  if(tier>=2&&age>.04){
   for(let i=0;i<(ult?9:5);i++){
    const a=i*2.399,r=(45+i*12)*scale;
    bolt(foot,P(foot.x+Math.cos(a)*r,foot.y+Math.sin(a)*r*.26),1.1,fade*.5,90+i);
   }
  }
 }
 if(ult){
  // Staggered return strokes across the whole arena; distinct from single-target bolt.
  for(let i=0;i<7;i++){
   const local=age-i*.018,power=local<0?0:Math.max(0,1-local/.22)*.7;
   const x=this.width*(.18+i*.115),ground=this.height*.84;
   bolt(P(x+50*scale,0),P(x,ground),2.6,power,120+i,3);
   if(age>.15)bolt(P(x-70*scale,ground),P(x+90*scale,ground+Math.sin(i)*20*scale),1.4,fade*.65,150+i,1);
  }
  if(age>.15){ring(P(this.width*.58,this.height*.83),80+(age-.15)*1800,fade*.8,.4);ring(center,100+(age-.15)*1300,fade*.4);}
 }
}
