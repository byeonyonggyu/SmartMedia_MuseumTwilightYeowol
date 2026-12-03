export const BATTLE_THEMES=Object.freeze(['onggi','history','stone','porcelain','education','integrated']);
export function battleSegment(level){
 if(!Number.isInteger(level)||level<1||level>20)throw new RangeError('전투 레벨은 1~20입니다.');
 return Math.floor((level-1)/5);
}
export function battleBackground(stage,level){
 if(!Number.isInteger(stage)||!BATTLE_THEMES[stage])throw new RangeError('전시관 번호가 올바르지 않습니다.');
 return `./assets/battle-environments/${BATTLE_THEMES[stage]}/segment-${battleSegment(level)+1}.png`;
}
