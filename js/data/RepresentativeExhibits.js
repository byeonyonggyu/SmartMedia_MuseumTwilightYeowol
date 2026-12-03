// Game representative designs selected from each gallery's existing theme.
export const REPRESENTATIVE_EXHIBITS=Object.freeze([
 {stage:0,name:'옹기 항아리',gallery:'옹기전시실'},
 {stage:1,name:'선사 돌도끼',gallery:'부천향토역사관'},
 {stage:2,name:'산수 수석',gallery:'수석전시실'},
 {stage:3,name:'자기 찻잔 세트',gallery:'유럽자기전시실'},
 {stage:4,name:'옛 교과서',gallery:'교육전시실'}
]);
export const RESTORATION_EXHIBITS=Object.freeze([
 ...REPRESENTATIVE_EXHIBITS.map(e=>({...e,icon:`./assets/activity-ui-v13/exhibit-${e.stage}.png`})),
 {stage:5,name:'시간의 빛',gallery:'통합 전시실',icon:'./assets/activity-ui-v13/light-of-time.webp'}
]);
