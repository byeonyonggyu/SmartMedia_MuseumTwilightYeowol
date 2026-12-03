import {RESTORATION_EXHIBITS} from '../data/RepresentativeExhibits.js';
import {epilogueReady,integratedExhibitionUnlocked,restoreRelic} from '../data/stages.js';

export function openRestorationResearch(game){
 const save=game.save,rpg=game.rpg;
 game.dialog(`<section class="restoration-research">
  <h2 tabindex="-1" autofocus>복원 연구</h2>
  <p>전시관을 정화하고 스테이지와 의뢰에서 얻은 파편을 사용하세요. 대표 유물 다섯 점이 중앙 진열장에 놓이면 통합 전시실이 열립니다.</p>
  <div class="research-exhibits">${RESTORATION_EXHIBITS.map(({stage,name,gallery,icon})=>{
   const progress=save.restored[stage],count=save.fragments[stage],cleared=save.cleared.includes(stage);
   const status=!cleared?'전시관 정화 필요':progress===100?(stage===5?'복원 완료 · 도윤에게 보고':'복원 완료 · 중앙 전시'):count<3?'파편 부족':'파편 3개로 복원';
   return `<article class="research-exhibit ${progress===100?'complete':''}">
    <img src="${icon}" alt=""><div><small>${gallery}</small><h3>${name}</h3>
    <span>파편 ${count.toLocaleString()}개 · 복원 ${progress}%</span><progress value="${progress}" max="100" aria-label="${name} 복원율"></progress></div>
    <button data-research-restore="${stage}" ${!cleared||progress===100||count<3?'disabled':''}>${status}</button></article>`;
  }).join('')}</div>
  <div class="actions"><button data-close>닫기</button>
   ${rpg?.active?'<button id="research-showcases">중앙 진열장</button>':''}
   ${rpg?.active&&epilogueReady(save)?'<button class="primary" id="research-epilogue">도윤에게 보고하기</button>':''}
  </div></section>`);
 document.querySelectorAll('[data-research-restore]').forEach(button=>button.onclick=async()=>{
  if(button.disabled)return;
  const stage=Number(button.dataset.researchRestore),exhibit=RESTORATION_EXHIBITS[stage];
  if(!save.cleared.includes(stage)||!restoreRelic(save,stage))return;
  button.disabled=true;
  if(save.restored[stage]===100)rpg?.event('restore-exhibit',String(stage));
  if(rpg?.active)await rpg.run(()=>rpg.save('restoration-research'));
  else game.persist();
  if(!button.isConnected||!document.getElementById('modal').open)return;
  openRestorationResearch(game);
  if(save.restored[stage]===100){
   game.toast(stage===5?'시간의 빛 복원 완료 · 도윤에게 보고하세요':integratedExhibitionUnlocked(save)?'대표 유물 다섯 점 복원 · 통합 전시실 개방':exhibit.name+' · 중앙 진열장에 전시했습니다');
  }
 });
 const showcases=document.getElementById('research-showcases');
 if(showcases)showcases.onclick=()=>{game.closeDialog();game.exhibitions();};
 const epilogue=document.getElementById('research-epilogue');
 if(epilogue)epilogue.onclick=()=>rpg.conversation.epilogue();
}
