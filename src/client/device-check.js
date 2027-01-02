// Private two-device diagnostic. No external ICE servers or public meeting grants.
window.MomentoDeviceCheck=function(panel,visit,stopPreview,current){
 const box=document.createElement('section');
 box.className='zone-duet';box.hidden=true;
 box.innerHTML='<strong></strong><div role="status"></div><div class="duet-screen"><video playsinline autoplay hidden></video><video playsinline muted autoplay hidden></video></div><div class="duet-actions"><button><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 10v4m4-8v12m5-15v18m5-15v12m4-8v4"/></svg>Audio</button><button><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 6h12v12H3z M15 10l6-4v12l-6-4"/></svg>Vidéo</button><button>Micro</button><button>Caméra</button><button>Écouter</button><button>Raccrocher</button></div><small>Test réservé à vos deux comptes · 5 min · Même Wi-Fi. Connexion directe : les informations réseau sont échangées. Vidéo si vous la choisissez tous les deux.</small>';
 const waiting=document.createElement('div');
 waiting.className='zone-wait';
 waiting.innerHTML='<span>Table ouverte</span><strong>En attente d’un participant</strong>';
 const resume=document.createElement('button');resume.type='button';resume.className='secondary';
 resume.textContent='Revoir les choix';resume.hidden=true;waiting.append(resume);
 resume.onclick=()=>{suppressed=false;refresh(lastNames)};
 waiting.hidden=true;
 panel.append(waiting,box);
 const [audio,video,mic,cam,play,end]=box.querySelectorAll('button');
 const [remote,self]=box.querySelectorAll('video'),label=box.querySelector('div');
 const choices=document.createElement('div');
 choices.className='duet-choices';choices.hidden=true;
 choices.innerHTML='<output></output><button>Passer</button><button>J’aime</button><button>Proposer 3 min · Essai sans débit</button><button>Accepter</button><button>Refuser</button>';
 box.lastElementChild.before(choices);
 const [pass,like,extend,accept,decline]=choices.querySelectorAll('button');
 const screen=box.querySelector('.duet-screen');
 for(const b of box.querySelectorAll('button')){b.type='button';b.className='secondary'}
 const theme=window.MomentoThemes?.get(panel.dataset.roomTheme);
 if(theme){
  box.dataset.duet=theme.slug;
  box.classList.add('theme-'+theme.slug);
  screen.insertAdjacentHTML('beforeend',MomentoThemes.landscape(theme.slug));
  screen.dataset.lounge=MomentoThemes.ambiance(theme.slug).name;
  box.firstElementChild.dataset.salon=theme.label+' · '+screen.dataset.lounge;
 }
 let session,version=0,probing=false,suppressed=false,lastNames=[];
 const valid=s=>session===s&&current()&&!document.hidden&&box.isConnected;
 const request=(action,ticket,value)=>api('/community/device-check',{action,visit,ticket,value});
 function stop(message=''){
  ++version;choices.hidden=true;box.classList.remove('in-call');
  screen.removeAttribute('data-initial');
  box.classList.remove('inviting');
  screen.classList.remove('mutual');
  label.classList.remove('last-minute');
  label.style.removeProperty('--remaining');
  choices.firstElementChild.textContent='';
  const s=session;session=null;
  if(s){
   clearInterval(s.watch);clearTimeout(s.timer);
   s.game?.remove();s.music?.destroy();s.pc?.close();s.stream?.getTracks().forEach(t=>t.stop());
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
 // A late response cannot renew a lapsed session or add network time to a round.
 const maxSilence=11000;
 function expired(s,now=performance.now()){
  return now>=s.until||now-s.last>=maxSilence;
 }
 function confirms(s,data){
  return !data.closed&&data.ticket===s.ticket&&data.peer===s.peer&&data.host===s.host
   &&Number.isInteger(data.remaining)&&data.remaining>0&&data.remaining<=480000
   &&(!s.mode||data.mode===s.mode);
 }
 function offline(){
  ++version;
  if(session)fail(session,'Connexion perdue. Reconnectez-vous puis réessayez.');
 }
 window.addEventListener('offline',offline);
 function controls(s){
  if(!valid(s))return;
  const connected=s.pc?.connectionState==='connected';
  box.hidden=false;box.lastElementChild.hidden=connected;
  box.classList.toggle('in-call',connected);
  box.classList.toggle('inviting',!connected);
  screen.dataset.initial=s.peer.slice(0,1).toUpperCase();
  choices.hidden=!connected;
  s.music?.refresh();
  if(connected){
   if(theme&&!s.game){
    s.game=MomentoThemes.duetGame(theme.slug,s.host);
    screen.after(s.game);
   }
   screen.classList.toggle('mutual',s.match===true);
   like.textContent=s.liked?'Aimé':'J’aime';like.disabled=s.liked||s.busy;
   extend.hidden=!s.match||s.extra!=='none';
   accept.hidden=decline.hidden=s.extra!=='received';
   for(const b of [extend,accept,decline])b.disabled=!!s.busy;
   const note=({extended:'Prolongé de 3 min',sent:'Demande envoyée',received:'Encore 3 minutes ensemble ? · Essai sans débit',ended:'Demande terminée'})[s.extra]
    ||(s.match?'C’est un match !':s.liked?'Like privé envoyé':'');
   const out=choices.firstElementChild;
   if(out.textContent!==note)out.textContent=note;
  }
  box.firstElementChild.textContent='Avec '+s.peer;
  audio.hidden=video.hidden=!!s.choice;
  mic.hidden=!s.stream;cam.hidden=!s.stream?.getVideoTracks().length;
  end.textContent=s.choice?'Raccrocher':'Fermer';
  if(!s.choice)label.textContent=s.host?'Choisissez votre mode':'Invitation au speed dating';
  else if(!s.mode)label.textContent='En attente de l’autre accord…';
  else if(s.pc?.connectionState!=='connected')label.textContent='Connexion…';
  else{
   const seconds=Math.max(0,Math.ceil((s.until-performance.now())/1000));
   label.classList.toggle('last-minute',seconds<=60);
   label.style.setProperty('--remaining',Math.min(1,seconds/(s.extra==='extended'?480:300))*360+'deg');
   label.textContent=(s.mode==='video'?'Vidéo':'Audio')+' · '+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
  }
 }
 async function receive(s,type,signal){
  if(!valid(s)||s.pc.remoteDescription)return;
  const sdp=atob(signal);
  const apps=sdp.split(/\r?\n/).filter(line=>/^m=application/i.test(line));
  if(!sdp.startsWith('v=0')||(s.mode==='audio'&&/m=video/i.test(sdp)))throw Error();
  if(apps.length&&(apps.length!==1||!s.music||!/^m=application \d+ UDP\/DTLS\/SCTP webrtc-datachannel$/.test(apps[0])))throw Error();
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
  if(!confirms(s,result)||expired(s))throw Error();
 }
 async function connect(s){
  const pc=s.pc=new RTCPeerConnection({iceServers:[],bundlePolicy:'max-bundle'});
  // One fixed negotiated stream; reject all unsolicited channels.
  pc.ondatachannel=event=>event.channel.close();
  if(window.MomentoDuetMusic&&pc.createDataChannel){
   const channel=pc.createDataChannel('momento-spotify-v1',{negotiated:true,id:2,ordered:true});
   s.music=MomentoDuetMusic.mount(box,channel,{visit,ticket:s.ticket},s.peer,
    ()=>valid(s)&&!expired(s)&&pc.connectionState==='connected');
  }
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
 async function poll(s,choice,action='state'){
  s.busy=true;
  try{
   const sent=performance.now();
   if(expired(s,sent))return fail(s,'Essai terminé.');
   const data=await request(choice?'ready':action,s.ticket,choice);
   if(!valid(s))return;
   const now=performance.now();
   if(!confirms(s,data)||expired(s,now)||sent+data.remaining<=now)
    return fail(s,'Essai terminé. Vérifiez que vous êtes toujours deux à table.');
   s.last=sent;s.until=sent+data.remaining;
   s.match=data.match;s.liked=data.liked;s.extra=data.extra;
   if(data.mode){
    if(!s.stream||data.mode==='video'&&s.choice!=='video')throw Error();
    s.mode=data.mode;
    if(!s.pc){s.started=s.last;await connect(s)}
    if(valid(s)&&data.signal&&!s.pc.remoteDescription){
     await receive(s,s.host?'answer':'offer',data.signal);
     if(!valid(s))return;
     if(s.host){
      const ack=await request('ack',s.ticket);
      if(!confirms(s,ack)||expired(s))throw Error();
     }else await send(s,'answer');
    }
   }
   if(!valid(s))return;
   s.busy=false;
   controls(s);
   if(s.pending){const next=s.pending;s.pending=null;return poll(s,null,next)}
   s.timer=setTimeout(()=>poll(s),s.pc?.connectionState==='connected'?3000:1500);
  }catch{fail(s)}
 }
 async function choose(choice){
  const s=session;
  if(!s||!valid(s)||s.choice)return;
  if(performance.now()>=s.until)return fail(s,'Invitation expirée.');
  if(!window.RTCPeerConnection)return fail(s,'WebRTC indisponible sur ce navigateur.');
  s.choice=choice;stopPreview();
  const members=panel.querySelector('.zone-members');
  if(members)members.open=false;
  controls(s);label.textContent='Autorisez vos appareils…';
  try{
   const stream=await MomentoMedia.acquire(choice==='video'?'av':'audio');
   if(!valid(s)||performance.now()>=s.until){
    MomentoMedia.stop(stream);
    if(session===s)fail(s,'Invitation expirée.');
    return;
   }
   s.stream=stream;
   for(const t of stream.getTracks())t.onended=()=>fail(s,'Appareil déconnecté.');
   s.last=performance.now();
   s.watch=setInterval(()=>{
    if(!valid(s)||expired(s))return fail(s,'Essai terminé.');
    if(s.pc&&s.pc.connectionState!=='connected'&&performance.now()-s.started>22000)return fail(s,'Connexion directe impossible. Utilisez le même Wi-Fi, hors réseau invité.');
    controls(s);
   },500);
   await poll(s,choice);
  }catch(e){fail(s,MomentoMedia.error(e))}
 }
 for(const [button,action] of [[like,'like'],[extend,'extend'],[accept,'accept'],[decline,'decline']]){
  button.onclick=()=>{
   const s=session;
   if(!s||!valid(s)||s.pc?.connectionState!=='connected')return;
   if(s.busy){s.pending??=action;return}
   clearTimeout(s.timer);void poll(s,null,action);
  };
 }
 pass.onclick=()=>{
  suppressed=true;stop();resume.hidden=false;waiting.hidden=false;
  waiting.querySelector('strong').textContent='En attente d’un autre participant';
 };
 audio.onclick=()=>choose('audio');video.onclick=()=>choose('video');
 end.onclick=()=>{
  const retry=!session;
  suppressed=!retry;stop();
  if(retry)refresh(lastNames);
  else {resume.hidden=false;waiting.hidden=false;waiting.querySelector('strong').textContent='Appel fermé · En attente';}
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
  resume.hidden=!suppressed||names.length!==1;
  waiting.hidden=true;
  if(names.length!==1){
   waiting.querySelector('strong').textContent='En attente d’un participant';
   suppressed=false;stop();return
  }
  if(session&&session.peer!==names[0]){suppressed=false;stop()}
  if(suppressed&&box.hidden){waiting.hidden=false;return}
  if(probing||session?.choice||suppressed||!current()||document.hidden)return;
  const token=version,sent=performance.now();probing=true;
  try{
   const data=await request('discover');
   if(version!==token||!current()||document.hidden||session?.choice)return;
   if(data.closed||!data.ticket||data.peer!==lastNames[0]||!Number.isInteger(data.remaining)
      ||sent+data.remaining<=performance.now()){stop();return}
   session={...data,until:sent+data.remaining};
   mic.textContent='Couper micro';cam.textContent='Couper caméra';play.hidden=true;controls(session);
  }catch{if(version===token&&!session?.choice)stop()}finally{probing=false}
 }
 return {refresh,destroy(){window.removeEventListener('offline',offline);stop();box.remove();waiting.remove()}};
};
