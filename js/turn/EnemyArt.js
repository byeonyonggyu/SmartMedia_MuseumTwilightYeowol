// Visible body heights relative to an investigator. Slots and encounter order
// stay in TurnCampaign; only the artwork's size changes.
export const ENEMY_HEIGHTS = [
 [.88, 1, .94, 1.674],
 [.92, 1.08, 1.12, 1.6416],
 [.86, 1.25, 1.24, 1.7496],
 [1, 1.03, 1.23, 1.674],
 [.88, 1, 1.25, 1.6416],
 [.95, 1.25, 1.12, 1.782],
];
export const ELITE_NAMES=['가마먹는 와우','청동 공명 해파리','지층 파쇄 집게수','백자 독화','출석부의 공허안','이면경의 포식륜'];
export function enemyArt(stage, variant, elite=false) {
 if(variant===3)return {src:`./assets/bosses-v14/${stage===5?'geumeum':`boss-${stage}`}.png`,height:stage===5?2:ENEMY_HEIGHTS[stage]?.[3]??1.7};
 if(elite)return {src:`./assets/midbosses-v16/midboss-${stage}.png`,height:1.5};
 return {src:`./assets/enemies-nightmare-v5/enemy-${stage}-${variant}.png`, height:ENEMY_HEIGHTS[stage]?.[variant]??1};
}
// Ignore nearly transparent glow when finding the physical silhouette.
export function silhouetteBounds(pixels, width, height) {
 let left=width,top=height,right=0,bottom=0;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(pixels[(y*width+x)*4+3]>=128){
  left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x+1);bottom=Math.max(bottom,y+1);
 }
 return bottom?{left,top,right,bottom,width:right-left,height:bottom-top}:null;
}
export function enemyBoxSize(bounds, imageWidth, imageHeight, heroHeight, ratio, maxWidth) {
 return Math.min(heroHeight*ratio/(bounds.height/imageHeight),maxWidth/(bounds.width/imageWidth));
}
