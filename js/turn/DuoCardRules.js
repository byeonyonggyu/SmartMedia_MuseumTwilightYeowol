// Form-specific skills require the paid tag action; playing a card never tags.
export function duoCardLock(card,member){
 if(card?.owner!=='ara-maru'||!card.form||card.form===(member?.form||'maru'))return null;
 const name=card.form==='ara'?'아라':'마루';
 return {form:card.form,name,message:`${name}로 교대 후 사용`};
}
