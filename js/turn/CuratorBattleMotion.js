import {curatorTierSkill} from './CuratorSkillDesigns.js';
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const pulse=(t,at,rise=45,fall=140)=>smooth((t-at+rise)/rise)*(1-smooth((t-at)/fall));
// All values deform the approved standing texture; face geometry is never replaced.
export function curatorBattlePose(id,time,{tier=1,ultimate=false,release}={}){
 if(ultimate)tier=4;
 const skill=curatorTierSkill(id,tier,ultimate);if(!skill)return null;
 const t=time,r=release??skill.release,end=skill.duration;
 const wind=smooth(t/Math.max(1,r-55))*(1-smooth((t-r+55)/55));
 const hit=pulse(t,r),double=tier===2&&!skill.support?pulse(t,r+200):0;
 const hold=smooth((t-r)/100)*(1-smooth((t-(end-320))/260));
 const exit=1-smooth((t-(end-160))/160),power=ultimate?1.35:1;
 let lean=0,arm=0,lift=0,reach=0,weapon=0,offArm=0,offLift=0,drop=0,recoil=0;
 if(id==='sion'){
  if(tier<=2){lean=-wind*.025+(hit+double)*.026;arm=wind*.055-(hit+double)*.055;reach=wind*3-(hit+double)*11;weapon=-(hit+double)*.13;offArm=wind*.045;offLift=-wind*(tier===2?12:3);recoil=-(hit+double)*5;}
  else{lean=-wind*.045+hit*.04;arm=wind*.045-hit*.105;reach=hit*12;lift=-wind*4-hit*7;weapon=-wind*.09+hit*.06;offArm=-wind*.14-hold*.10;offLift=-wind*18-hold*14;drop=hit*3;}
 }else if(id==='geom'){
  if(tier<=2){lean=wind*.012-(hit+double)*.035;arm=wind*.035-(hit+double)*.045;reach=-(hit+double)*13;weapon=-(hit+double)*.10;recoil=-(hit+double)*7;offLift=-(hit+double)*2;drop=wind*3+(hit+double)*2;}
  else{lean=-wind*.035+hit*.07;arm=-wind*.14+hit*.17;reach=hit*15;lift=-wind*8+hit*10;weapon=-wind*.12+hit*.08;offArm=-wind*.06+hit*.06;drop=wind*5+hit*7;recoil=-hold*2;}
 }else if(id==='hayeon'){
  if(tier===1){lean=-wind*.018+hit*.035;arm=wind*.12-hit*.22;lift=-wind*4-hit*5;reach=hit*12;weapon=-hit*.12;}
  else if(tier===2){lean=-wind*.025-hold*.015;arm=-wind*.16+Math.sin((t-r)*.012)*hold*.075;lift=-wind*10-hold*13;reach=hold*5;offArm=-wind*.07-hold*.08;offLift=-wind*6-hold*10;}
  else{lean=-wind*.035+hit*.035;arm=wind*.12-hit*.30-hold*.12;lift=-wind*4-hit*18-hold*10;reach=hit*12;offArm=-wind*.10-hold*.10;offLift=-wind*12-hold*10;weapon=-hit*.16;}
 }else if(id==='taeon'){
  if(tier===1){lean=-wind*.045+hit*.09;arm=-wind*.11+hit*.18;reach=-wind*4+hit*24;lift=hit*2;weapon=hit*.05;drop=wind*4+hit*6;offArm=-hit*.06;}
  else if(tier===2){lean=wind*.03+hold*.025;arm=wind*.12-hit*.14;lift=wind*4+hit*12+hold*8;reach=hold*9;drop=wind*4+hold*6;weapon=-hold*.06;offArm=wind*.05;}
  else{lean=-wind*.025+hit*.05;arm=-wind*.07+hit*.12+hold*.06;reach=hit*18+hold*6;weapon=hold*.06;offArm=-wind*.18+Math.sin((t-r)*.009)*hold*.10;offLift=-wind*15-hold*8;drop=hit*4;}
 }
 if(ultimate){if(id==='sion'){arm-=hold*.10;offLift-=wind*10+hold*16;}else if(id==='hayeon'){arm-=hold*.12;offArm-=hold*.10;offLift-=hold*12;}else if(id==='geom'){drop+=hit*5;recoil-=hit*4;lean+=hold*.025;}else if(id==='taeon'){offArm-=wind*.12;reach+=hit*10;lean+=hold*.018;}}
 return {lean:lean*power,arm:arm*power,lift:lift*power,reach:reach*power,weapon:weapon*power,offArm:offArm*power,offLift:offLift*power,drop:drop*power,recoil:recoil*power,step:0,flourish:(wind*.45+hit*.5+hold*.2)*exit*(ultimate?1.2:.5)};
}
