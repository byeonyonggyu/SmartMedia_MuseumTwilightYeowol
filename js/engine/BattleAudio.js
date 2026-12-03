const profiles={
 seohwi:[180,1.8,.65],ara:[520,.42,.40],maru:[95,.48,.64],
 yunseo:[330,.75,.30],rosette:[710,1.45,.16],mongdol:[72,.57,.85],
 sion:[255,2.3,.42],hayeon:[445,1.25,.19],geom:[145,.48,.78],
 taeon:[225,.62,.46],jeomdong:[105,.68,.74],hwayu:[380,1.65,.32],
 raon:[540,1.18,.44],yeonwoo:[265,.55,.53],sera:[600,.82,.24],roen:[110,1.55,.48],
};
const cache=new WeakMap();
const masterGains=new WeakMap();
const TAU=2*Math.PI;
const CHIMES=[785,1047,1319,1568,2093];
const gains={cast:.43,guard:.34,heal:.43,hit:.49,hurt:.18,enemy:.30};

function battleSample(cue,rate,tier,[pitch,sweep,grit]){
 const duration=cue==='cast'?.18+tier*.025:cue==='guard'?.29+tier*.045:
  cue==='heal'?.52+tier*.048:cue==='hit'?.12+tier*.027:cue==='hurt'?.24:.22+tier*.02;
 const samples=new Float32Array(Math.ceil(duration*rate));
 let phase=0,body=0,slow=0,fast=0,seed=2339+pitch;
 for(let i=0;i<samples.length;i++){
  const time=i/rate,x=time/duration;
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const noise=seed/2147483648-1;
  slow+=(noise-slow)*.036;
  fast+=(noise-fast)*.26;
  const air=fast-slow;
  let sample;
  if(cue==='cast'){
   // A short filtered sweep and low release transient, with no vowel tones.
   const envelope=Math.sin(Math.PI*x)**1.5;
   const edge=Math.sin(Math.PI*x)**4;
   body+=TAU*(65+(tier===4?94:52)*Math.exp(-time*29))/rate;
   const burst=Math.min(1,time*160)*Math.exp(-time*30)*(1-x);
   sample=(air*(1.4+grit*.6)+(noise-fast)*edge*.3)*envelope
    +slow*(.5+sweep*.25)*envelope+Math.sin(body)*burst*(tier===4?.62:.34);
  }else if(cue==='guard'){
   phase+=TAU*(275-138*x)/rate;
   const sweep=Math.sin(Math.PI*x)**.65;
   sample=(air*2.1+slow*.53)*sweep
    +(Math.sin(phase)+.28*Math.sin(phase*2.41))*.42*Math.min(1,time*125)*Math.exp(-time*15);
  }else if(cue==='heal'){
   sample=air*Math.sin(Math.PI*x)*.65;
   for(let j=0;j<CHIMES.length;j++){
    const age=time-j*.055;
    if(age<0)break;
    const angle=TAU*CHIMES[j]*age*(.95+pitch/7000);
    sample+=(Math.sin(angle)+.32*Math.sin(angle*2.72))*.26*Math.min(1,age*140)*Math.exp(-age*13)*(1-x);
   }
  }else{
   const hit=cue==='hit',hurt=cue==='hurt';
   phase+=TAU*(hurt?pitch*1.65*(1-x*.55):pitch*(1-x*.68))/rate;
   body+=TAU*(58+(hit?95:58)*Math.exp(-x*7))/rate;
   const env=Math.min(1,x*120)*(1-x)**3;
   const tone=Math.sin(phase)+Math.sin(phase*(hurt?2.25:2.01))*(hurt?.34:.17);
   sample=(tone*(hurt?.54:.25)+fast*1.4+Math.sin(body)*.66)*env;
  }
  samples[i]=Math.tanh(sample*1.25);
 }
 return samples;
}
export function battleAudioVolume(context,value){
 let gain=masterGains.get(context);
 if(!gain){gain=context.createGain();gain.connect(context.destination);masterGains.set(context,gain);}
 gain.gain.value=value;
 return gain;
}

// Synthesize short, reusable clips so combat works offline without audio downloads.
export function playBattleAudio(context,cue,hero,tier=1,volume=1){
 let clips=cache.get(context);
 if(!clips){clips=new Map();cache.set(context,clips);}
 const key=[cue,hero,tier].join(':');
 let buffer=clips.get(key);
 if(!buffer){
  const samples=battleSample(cue,context.sampleRate,tier,profiles[hero]||[120,.62,.65]);
  buffer=context.createBuffer(1,samples.length,context.sampleRate);
  buffer.getChannelData(0).set(samples);
  clips.set(key,buffer);
 }
 const source=context.createBufferSource(),gain=context.createGain();
 source.buffer=buffer;
 gain.gain.value=gains[cue]??.4;
 source.connect(gain);
 gain.connect(battleAudioVolume(context,volume));
 source.onended=()=>{source.disconnect();gain.disconnect();};
 source.start();
}
