const tracks={
 main:['Main_Bgm.mp3',2.65],
 lobby:['MuseumLobby_Bgm.mp3',0],
 hub:['MuseumHub_Bgm.mp3',0],
 minigame:['MiniGame_Bgm.mp3',0],
 battle:['Battle_Bgm.mp3',14],
 boss:['BossBattle_Bgm.mp3',3],
 victory:['BattelVictory_Bgm.mp3',0],
 defeat:['BattleDie_Bgm.mp3',0],
};

export function sceneMusic(scene){
 if(scene==='intro-trailer')return null;
 if(scene==='minigames'||scene.startsWith('minigame-'))return 'minigame';
 if(['hub','turn-map','museum-collection','turn-formation','turn-roster'].includes(scene))return 'hub';
 if(['lobby','main-lobby'].includes(scene))return 'lobby';
 if(['story','result','ending'].includes(scene))return 'victory';
 if(scene==='defeat')return 'defeat';
 return 'main';
}

export function battleMusic(node,result,midboss){
 if(result==='defeat')return 'defeat';
 if(result==='victory'||node.kind==='research')return 'victory';
 return node.kind==='boss'||midboss?'boss':'battle';
}

export class BackgroundMusic {
 constructor({enabled=true,makeAudio=src=>typeof Audio==='function'?new Audio(src):null}={}){
  this.enabled=enabled;
  this.volume=.38;
  this.makeAudio=makeAudio;
  this.key=null;
  this.audio=null;
 }

 select(key){
  if(key===this.key||(key!==null&&!tracks[key]))return;
  this.stop();
  this.key=key;
  if(this.enabled&&key)this.start();
 }

 start(){
  if(!this.key||this.audio||this.loading)return;
  const [file,offset]=tracks[this.key];
  const src='./assets/BGM/'+file;
  if(!offset){this.playTrack(src,0);return;}
  // A local blob supports seeking even on hosts that ignore HTTP range requests.
  const loading=new AbortController();
  this.loading=loading;
  fetch(src,{signal:loading.signal}).then(response=>{
   if(!response.ok)throw new Error('BGM request failed');
   return response.blob();
  }).then(blob=>{
   if(this.loading!==loading)return;
   this.objectUrl=URL.createObjectURL(blob);
   this.playTrack(this.objectUrl,offset);
  }).catch(()=>{
   if(this.loading===loading)this.playTrack(src,offset);
  }).finally(()=>{
   if(this.loading===loading)this.loading=null;
  });
 }

 playTrack(src,offset){
  const audio=this.makeAudio(src);
  if(!audio)return;
  this.audio=audio;
  audio.volume=this.volume;
  audio.loop=offset===0&&this.key!=='victory'&&this.key!=='defeat';
  this.finished=false;
  audio.currentTime=offset;
  audio.addEventListener('ended',()=>{
   if(this.audio!==audio)return;
   if(!offset){this.finished=true;return;}
   audio.currentTime=offset;
   this.resume();
  });
  this.resume();
 }

 resume(){
  const audio=this.audio;
  if(!this.enabled||!audio?.paused||this.finished)return;
  audio.play()?.catch(()=>{}); // Retry on the next pointer or keyboard gesture.
 }

 setVolume(value){
  this.volume=value;
  if(this.audio)this.audio.volume=value;
 }

 setEnabled(enabled){
  this.enabled=enabled;
  if(enabled){this.start();this.resume();}
  else this.stop();
 }

 stop(){
  this.loading?.abort();
  this.loading=null;
  if(this.audio){
   this.audio.pause();
   this.audio.removeAttribute('src');
   this.audio.load();
   this.audio=null;
  }
  if(this.objectUrl){
   URL.revokeObjectURL(this.objectUrl);
   this.objectUrl=null;
  }
 }
}
