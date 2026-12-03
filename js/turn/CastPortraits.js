export function castPortrait(actor){
 if(actor.id==='ara-maru')return `new-cast/${actor.form==='ara'?'ara':'maru'}-portrait.png`;
 return actor.portrait||actor.cardArt||actor.art;
}
