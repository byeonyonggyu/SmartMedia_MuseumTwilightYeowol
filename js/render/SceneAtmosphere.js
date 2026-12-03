// Decorative layers live inside the scene and disappear with its next render.
export function dressGameScene(screen, reduced = false) {
 document.body.classList.toggle('scene-reduced', Boolean(reduced));
 // Remove page introductions, while leaving narrative, item text and help intact.
 screen.querySelectorAll('.atlas-header > div > p,.hub-header > div > p,.roster-list > p,.page-header > p,.page-head > p,.section-heading > p,.title-features,.title-copy > p,.lobby-memory > p,.atlas-header>div>small,.archive-header>div>small,.hub-header>div>small,.battle-chapter>small,.turn-round>small,.splash-foot,.title-touch-start>small,.investigation-record,.main-hero-name>small,.main-location>small,.hub-place-title>small,.hub-dock button>small,.door-plaque>small,.integrated-showcase>span>small').forEach(node=>node.remove());
 const scene=screen.querySelector('.museum-main,.museum-lobby,.reception-hub,.formation-page,.curator-gallery,.illustrated-battle,.adventure-page,.adventure-atlas,.chapter-atlas,.world-atlas');
 if(!scene)return;
 const deskActor=scene.querySelector('#hub-avatar canvas')?.dataset.character;if(deskActor)scene.style.setProperty('--desk-portrait',`url('./assets/new-cast/${deskActor}-portrait.png')`);
 const layer=document.createElement('div');
 layer.className='scene-atmosphere';layer.setAttribute('aria-hidden','true');
 layer.innerHTML='<div class="scene-light"></div><div class="scene-fog fog-back"></div><div class="scene-fog fog-front"></div><div class="scene-motes">'+Array.from({length:12},(_,i)=>`<i style="--mote:${i};left:${(i*37+9)%100}%;top:${(i*23+17)%85}%"></i>`).join('')+'</div><div class="scene-lamp lamp-a"></div><div class="scene-lamp lamp-b"></div><div class="scene-glass glass-a"></div><div class="scene-glass glass-b"></div><div class="scene-image-fog"></div><div class="scene-vignette"></div>';
 scene.append(layer);
 scene.querySelectorAll('.party-actor,.enemy-actor').forEach((actor,i)=>{
  actor.style.setProperty('--idle-delay',`${-i*1.17}s`);
 });
}
