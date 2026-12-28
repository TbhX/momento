// Private two-device diagnostic. No external ICE servers or public meeting grants.
window.MomentoDeviceCheck=function(panel,visit,stopPreview,current){
 const box=document.createElement('section');
 box.className='zone-duet';box.hidden=true;
 box.innerHTML='<strong></strong><div role="status"></div><div class="duet-screen"><video playsinline autoplay hidden></video><video playsinline muted autoplay hidden></video></div><div class="duet-actions"><button>Audio</button><button>Vidéo</button><button>Micro</button><button>Caméra</button><button>Écouter</button><button>Raccrocher</button></div><small>Test réservé à vos deux comptes · 5 min · Même Wi-Fi. Connexion directe : les informations réseau sont échangées. Vidéo si vous la choisissez tous les deux.</small>';
 panel.append(box);
 const [audio,video,mic,cam,play,end]=box.querySelectorAll('button');
 const [remote,self]=box.querySelectorAll('video'),label=box.querySelector('div');
 for(const b of box.querySelectorAll('button')){b.type='button';b.className='secondary'}
 let session,version=0,probing=false,suppressed=false,lastNames=[];
 const valid=s=>session===s&&current()&&!document.hidden&&box.isConnected;
 const request=(action,ticket,value)=>api('/community/device-check',{action,visit,ticket,value});
 function stop(message=''){
  ++version;
  const s=session;session=null;
  if(s){
   clearInterval(s.watch);clearTimeout(s.timer);
   s.pc?.close();s.stream?.getTracks().forEach(t=>t.stop());
   void request('leave',s.ticket).catch(()=>{});
  }
  for(const el of [remote,self]){el.srcObject=null;el.hidden=true}
  box.hidden=!message;box.firstElementChild.textContent='Speed dating';label.textContent=message;
  for(const b of [audio,video,mic,cam,play])b.hidden=true;
  end.textContent='Réessayer';box.lastElementChild.hidden=true;
 }
 function fail(s,message='Connexion interrompue. Vérifiez le Wi-Fi et les autorisations.'){
  if(session!==s)return;
  suppressed=true;stop(message);
 }
 function controls(s){
  if(!valid(s))return;
  box.hidden=false;box.lastElementChild.hidden=false;
  box.firstElementChild.textContent='Avec '+s.peer;
  audio.hidden=video.hidden=!!s.choice;
  mic.hidden=!s.stream;cam.hidden=!s.stream?.getVideoTracks().length;
  end.textContent=s.choice?'Raccrocher':'Fermer';
  if(!s.choice)label.textContent=s.host?'Choisissez votre mode':'Invitation au speed dating';
  else if(!s.mode)label.textContent='En attente de l’autre accord…';
  else if(s.pc?.connectionState!=='connected')label.textContent='Connexion…';
  else{
   const seconds=Math.max(0,Math.ceil((s.until-performance.now())/1000));
   label.textContent=(s.mode==='video'?'Vidéo':'Audio')+' · '+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
  }
 }
 async function receive(s,type,signal){
  if(!valid(s)||s.pc.remoteDescription)return;
  const sdp=atob(signal);
  if(!sdp.startsWith('v=0')||/m=application/i.test(sdp)||(s.mode==='audio'&&/m=video/i.test(sdp)))throw Error();
  await s.pc.setRemoteDescription({type,sdp});
 }
 async function send(s,type){
  const pc=s.pc;
  await pc.setLocalDescription(type==='offer'?await pc.createOffer():await pc.createAnswer());
  if(pc.iceGatheringState!=='complete')await new Promise(resolve=>{
   const timeout=setTimeout(resolve,3500);
   pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='complete'){clearTimeout(timeout);resolve()}};
  });
  if(!valid(s))return;
  if(!/^a=candidate:/m.test(pc.localDescription.sdp)){
   fail(s,'Aucun accès au réseau local. Vérifiez le Wi-Fi et les permissions réseau, puis réessayez.');return;
  }
  const result=await request(type,s.ticket,btoa(pc.localDescription.sdp));
  if(result.closed)throw Error();
 }
 async function connect(s){
  const pc=s.pc=new RTCPeerConnection({iceServers:[],bundlePolicy:'max-bundle'});
  pc.onconnectionstatechange=()=>{
   if(!valid(s))return;
   if(['failed','closed'].includes(pc.connectionState))return fail(s);
   controls(s);
  };
  const incoming=new MediaStream();
  pc.ontrack=({track})=>{
   if(!valid(s))return;
   incoming.addTrack(track);remote.srcObject=incoming;remote.hidden=s.mode!=='video';
   remote.play().catch(()=>{if(valid(s)&&remote.paused)play.hidden=false});
  };
  for(const track of s.stream.getTracks()){
   if(track.kind==='video'&&s.mode!=='video'){track.stop();s.stream.removeTrack(track);continue}
   pc.addTrack(track,s.stream);
  }
  if(s.mode==='video'){self.muted=true;self.srcObject=s.stream;self.hidden=false}
  if(s.host)await send(s,'offer');
 }
 async function poll(s,choice){
  try{
   const data=await request(choice?'ready':'state',s.ticket,choice);
   if(!valid(s))return;
   if(data.closed||data.ticket!==s.ticket||data.peer!==s.peer)return fail(s,'Essai terminé. Vérifiez que vous êtes toujours deux à table.');
   s.last=performance.now();s.until=s.last+data.remaining;
   if(data.mode){
    if(!s.stream||data.mode==='video'&&s.choice!=='video')throw Error();
    s.mode=data.mode;
    if(!s.pc){s.started=s.last;await connect(s)}
    if(valid(s)&&data.signal&&!s.pc.remoteDescription){
     await receive(s,s.host?'answer':'offer',data.signal);
     if(!valid(s))return;
     if(s.host)await request('ack',s.ticket);else await send(s,'answer');
    }
   }
   if(!valid(s))return;
   controls(s);
   s.timer=setTimeout(()=>poll(s),s.pc?.connectionState==='connected'?3000:1500);
  }catch{fail(s)}
 }
 async function choose(choice){
  const s=session;
  if(!s||!valid(s)||s.choice)return;
  if(!window.RTCPeerConnection)return fail(s,'WebRTC indisponible sur ce navigateur.');
  s.choice=choice;stopPreview();
  panel.querySelector('.zone-members').open=false;
  controls(s);label.textContent='Autorisez vos appareils…';
  try{
   const stream=await MomentoMedia.acquire(choice==='video'?'av':'audio');
   if(!valid(s)){MomentoMedia.stop(stream);return}
   s.stream=stream;
   for(const t of stream.getTracks())t.onended=()=>fail(s,'Appareil déconnecté.');
   s.last=performance.now();
   s.watch=setInterval(()=>{
    if(!valid(s)||performance.now()-s.last>11000||performance.now()>=s.until)return fail(s,'Essai terminé.');
    if(s.pc&&s.pc.connectionState!=='connected'&&performance.now()-s.started>22000)return fail(s,'Connexion directe impossible. Utilisez le même Wi-Fi, hors réseau invité.');
    controls(s);
   },500);
   await poll(s,choice);
  }catch(e){fail(s,MomentoMedia.error(e))}
 }
 audio.onclick=()=>choose('audio');video.onclick=()=>choose('video');
 end.onclick=()=>{
  const retry=!session;
  suppressed=!retry;stop();
  if(retry)refresh(lastNames);
 };
 for(const [button,kind,title] of [[mic,'audio','micro'],[cam,'video','caméra']]){
  button.onclick=()=>{
   const t=session?.stream?.getTracks().find(track=>track.kind===kind);
   if(t){t.enabled=!t.enabled;button.textContent=(t.enabled?'Couper ':'Réactiver ')+title}
  };
 }
 play.onclick=async()=>{try{await remote.play();play.hidden=true}catch{}};
 async function refresh(names){
  lastNames=names;
  if(names.length!==1){suppressed=false;stop();return}
  if(probing||session?.choice||suppressed||!current()||document.hidden)return;
  const token=version;probing=true;
  try{
   const data=await request('discover');
   if(version!==token||!current()||document.hidden||session?.choice)return;
   if(data.closed||!data.ticket||data.peer!==names[0]){stop();return}
   session={...data,until:performance.now()+data.remaining};
   mic.textContent='Couper micro';cam.textContent='Couper caméra';play.hidden=true;controls(session);
  }catch{if(version===token&&!session?.choice)stop()}finally{probing=false}
 }
 return {refresh,destroy(){stop();box.remove()}};
};
