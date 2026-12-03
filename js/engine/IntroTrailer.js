export function openIntroTrailer(game,onFinish){
 game.view('intro-trailer',`<section class="intro-trailer" aria-label="게임 시작 트레일러">
  <video id="intro-video" src="./assets/trailer-game.mp4" playsinline preload="auto"></video>
  <div class="intro-trailer-actions">
   <button id="intro-sound" type="button" aria-label="트레일러 소리 켜기"><span class="title-audio-icon" aria-hidden="true"></span></button>
   <button id="intro-skip" type="button" aria-label="트레일러 건너뛰기" title="건너뛰기 (Esc)"><span class="intro-skip-icon" aria-hidden="true"></span></button>
  </div>
 </section>`);
 const video=document.getElementById('intro-video');
 const sound=document.getElementById('intro-sound'),skip=document.getElementById('intro-skip');
 if(!video?.play){onFinish();return;}
 const sceneCleanup=game.sceneDispose;
 let closed=false;
 function finish(){
  if(closed)return;
  onFinish();
 }
 const keys=new AbortController();
 game.sceneDispose=()=>{
  closed=true;
  keys.abort();
  video.pause();
  video.removeAttribute('src');
  video.load();
  sceneCleanup?.();
 };
 video.addEventListener('ended',finish,{once:true});
 video.addEventListener('error',finish,{once:true});
 skip.onclick=finish;
 document.addEventListener('keydown',event=>{
  if(event.key==='Escape'){event.preventDefault();finish();}
 },{signal:keys.signal});
 const allowSound=!game.audioMuted&&game.volume>0;
 video.volume=game.volume/100;
 video.muted=!allowSound;
 const updateSound=()=>{
  sound.dataset.audioMuted=String(video.muted);
  sound.setAttribute('aria-pressed',String(!video.muted));
  sound.title=video.muted?'트레일러 소리 켜기':'트레일러 소리 끄기';
  sound.setAttribute('aria-label',sound.title);
 };
 let soundChosen=false;
 updateSound();
 sound.onclick=async()=>{
  if(closed)return;
  soundChosen=true;
  video.muted=!video.muted;
  if(!video.muted&&video.volume===0)video.volume=.8;
  updateSound();
  try{await video.play();}catch{if(!closed){video.muted=true;updateSound();}}
 };
 video.play().catch(()=>{
  if(closed||soundChosen)return;
  video.muted=true;
  updateSound();
  video.play().catch(()=>{});
 });
}
