export const CURATOR_IDLE_DURATION=6000;
// Closed continuous loops on the approved texture, with planted soles.
export function curatorAmbientPose(id,time){
 if(!['sion','geom','taeon'].includes(id))return null;
 const phase=(time%CURATOR_IDLE_DURATION)/CURATOR_IDLE_DURATION*Math.PI*2;
 const gesture=(1-Math.cos(phase))*.5,breath=Math.sin(phase*2);
 const pose={lean:breath*.003,arm:0,lift:0,reach:0,weapon:0,offArm:0,offLift:0,drop:breath*.7,recoil:0,step:0,flourish:gesture*.25};
 if(id==='sion'){pose.arm=-gesture*.022;pose.weapon=-gesture*.045;pose.offArm=-gesture*.04;pose.offLift=-gesture*5;}
 if(id==='geom'){pose.arm=-gesture*.015;pose.weapon=gesture*.025;pose.offLift=-gesture*2;pose.recoil=-gesture*.8;}
 if(id==='taeon'){pose.arm=gesture*.015;pose.offArm=Math.sin(phase)*.065;pose.offLift=-gesture*2.5;}
 return pose;
}
