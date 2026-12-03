import {curatorSkill} from './CuratorSkillDesigns.js';
export const CARD_DESIGNS=Object.freeze({
 'seohwi-strike':{shape:'firebolt',motion:'palm-thrust',flow:0,warp:.024},
 'seohwi-flame':{shape:'double-crescent',motion:'cross-sweep',flow:1,warp:.038},
 'seohwi-inferno':{shape:'ground-flames',motion:'ground-release',flow:0,warp:.045,ground:true},
 'ara-maru-strike':{shape:'stone-fist',motion:'straight-punch',flow:3,warp:.006},
 'ara-maru-sling':{shape:'paired-stones',motion:'double-sling',flow:1,warp:.012},
 'ara-maru-guard':{shape:'blue-palisade',motion:'brace-wall',flow:3,warp:.009,ground:true},
 'yunseo-strike':{shape:'flying-talisman',motion:'talisman-flick',flow:1,warp:.018},
 'yunseo-reveal':{shape:'purple-eye',motion:'eye-focus',flow:2,warp:.012},
 'yunseo-exorcism':{shape:'chain-seal',motion:'book-ritual',flow:2,warp:.018,ground:true},
 'rosette-strike':{shape:'cup-waterbolt',motion:'cup-flick',flow:1,warp:.025},
 'rosette-tea':{shape:'green-fairies',motion:'serve-tea',flow:1,warp:.018},
 'rosette-fairy':{shape:'blue-fairy-dome',motion:'fairy-invocation',flow:2,warp:.025,ground:true},
 'mongdol-strike':{shape:'smooth-stone',motion:'overarm-throw',flow:3,warp:.006},
 'mongdol-wall':{shape:'gold-stone-shield',motion:'stack-stones',flow:3,warp:.007,ground:true},
 'mongdol-quake':{shape:'gold-earth-spikes',motion:'ground-slam',flow:3,warp:.014,ground:true},
});
export function cardDesign(command,profile){
 const curator=curatorSkill(command);if(curator)return {...curator,shape:curator.kind,command,row:curator.tier-1,source:curator.ultimate?null:`./assets/curator-combat-v6/cards/${command}.png`,atlas:`./assets/curator-combat-v6/fx/${curator.hero}-components.png`};
 const owner=profile.hero==='ara'||profile.hero==='maru'?'ara-maru':profile.hero;
 const design=CARD_DESIGNS[command]||{shape:`${owner}-ultimate`,motion:'ultimate',flow:profile.hero==='seohwi'?0:2,warp:.028,ground:true};
 return {...design,command,owner,row:profile.tier-1,source:`./assets/skill-card-art-v2/${command}.png`,atlas:`./assets/card-vfx-v3/${owner}-sheet.png`};
}
