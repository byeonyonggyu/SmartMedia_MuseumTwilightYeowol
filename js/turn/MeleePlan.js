export function meleeConfig(command,hero=''){
 if(command==='taeon-strike')return {enter:300,return:340,start:0,travel:60,reach:.35,gap:18};
 if(command==='seohwi-strike'||command==='seohwi-flame')return {enter:320,return:340,start:0,travel:60,reach:.35,gap:18};
 if((command==='ara-maru-strike'||command==='ara-maru-ultimate')&&hero==='maru')return {enter:360,return:360,start:command.endsWith('ultimate')?300:0,travel:60,reach:.36,gap:16};
 if(command==='mongdol-quake')return {enter:380,return:380,start:0,travel:60,reach:.3,gap:25};
 return null;
}
export function meleeHero(effect){
 const actor=effect?.before?.party?.[effect.actor]||effect?.state?.party?.[effect.actor];
 if(effect?.command?.startsWith('ara-maru-'))return actor?.form==='ara'?'ara':'maru';
 return actor?.id||effect?.command?.split('-')[0]||'';
}
const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
export function meleeState(time,config,impacts){
 const last=impacts.at(-1),ready=config.start+config.enter,returnAt=Math.max(last+160,ready+620),end=returnAt+config.return;
 if(time<config.start)return {phase:'waiting',progress:0,travelTime:0,ready,returnAt,end};
 if(time<ready)return {phase:'advance',progress:ease((time-config.start)/config.enter),travelTime:time-config.start,start:config.start,ready,returnAt,end};
 if(time<returnAt)return {phase:'strike',progress:1,travelTime:0,ready,returnAt,end};
 if(time<end)return {phase:'retreat',progress:1-ease((time-returnAt)/config.return),travelTime:time-returnAt,ready,returnAt,end};
 return {phase:'rest',progress:0,travelTime:0,ready,returnAt,end};
}
export function meleeContact(core,targetWidth,sourceSize,ground){return {x:core.x-Math.min(targetWidth*.12,sourceSize*.24),y:Math.max(core.y,ground-sourceSize*.56)};}
export function meleeDistance(sourceFoot,contact,sourceSize,config){return Math.max(0,contact.x-sourceFoot.x-sourceSize*config.reach-config.gap);}
