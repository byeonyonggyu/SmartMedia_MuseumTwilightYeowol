// Keep the live scene and its pixel buffers while refreshing battle controls.
export function refreshBattleView(screen,html){
 const current=screen.querySelector('.turn-arena');
 if(!current)return false;
 const template=document.createElement('template');
 template.innerHTML=html;
 const next=template.content.firstElementChild;
 if(!next?.classList.contains('turn-arena')||
  next.dataset.battleSegment!==current.dataset.battleSegment||
  next.style.getPropertyValue('--stage-bg')!==current.style.getPropertyValue('--stage-bg'))return false;
 const sprites=new Map([...current.querySelectorAll('canvas.battle-sprite')].map(node=>[node.dataset.hero,node]));
 for(const placeholder of next.querySelectorAll('canvas.battle-sprite')){
  const sprite=sprites.get(placeholder.dataset.hero);
  if(!sprite||sprite.dataset.form!==placeholder.dataset.form)continue;
  sprite.dataset.sheetActor=placeholder.dataset.sheetActor;
  sprite.style.filter='';
  placeholder.replaceWith(sprite);
 }
 const stable=new Set(['turn-backdrop','scene-atmosphere']);
 for(const child of [...current.children]){
  if(![...stable].some(name=>child.classList.contains(name)))child.remove();
 }
 for(const child of [...next.children]){
  if(!child.classList.contains('turn-backdrop'))current.append(child);
 }
 current.className=next.className;
 current.style.cssText=next.style.cssText;
 for(const node of current.querySelectorAll('.battle-chapter>small,.turn-round>small'))node.remove();
 current.querySelectorAll('.party-actor,.enemy-actor').forEach((actor,i)=>actor.style.setProperty('--idle-delay',`${-i*1.17}s`));
 return true;
}
