// Local synthetic seats only; local media relay, no media written to disk.
const key=location.hash.slice(1), el=id=>document.getElementById(id);
history.replaceState(null,'','/');
let id=null,stream,recorder,url,until=0,active=false,timer,watch,proposal,pending=false,last=0;
let resumeRequested=false,switching=false,gesture=null;
function neighbours(rows){
 const root=el('adjacent');
 if(rows.length===root.children.length&&rows.every((r,i)=>root.children[i].dataset.token===r.token))return;
 root.replaceChildren();
 for(const [i,row] of rows.entries()){
  const button=document.createElement('button');
  button.textContent=i?row.name+' →':'← '+row.name;
  button.dataset.token=row.token;
  button.onclick=()=>{if(button.isConnected)change(row.token)};
  root.append(button);
 }
}
async function change(target){
 if(!active||!id||switching||!target)return;
 switching=true;
 const expected=id;
 try{
  const result=await request('switch',{target});
  if(!active||expected!==id)return;
  if(result.changed)release();
  else if(result.stale){neighbours([]);label('Cette personne n’est plus disponible.')}
  else leave();
 }catch{leave()}finally{switching=false}
}
for(const area of [el('peer'),document.querySelector('section')]){
 area.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0||!active||!id)return;
  gesture={x:e.clientX,y:e.clientY,pointer:e.pointerId,targets:Array.from(el('adjacent').children,b=>b.dataset.token)};
  area.setPointerCapture(e.pointerId);
 };
 area.onpointercancel=area.onlostpointercapture=()=>{gesture=null};
 area.onpointerup=e=>{
  const g=gesture;gesture=null;
  if(!g||g.pointer!==e.pointerId)return;
  const dx=e.clientX-g.x;
  if(Math.abs(dx)>60&&Math.abs(dx)>1.4*Math.abs(e.clientY-g.y))change(g.targets[dx>0?1:0]);
 };
}
function release(){
 gesture=null;neighbours([]);
 id=null;pending=false;proposal=null;until=0;
 if(recorder?.state==='recording')recorder.stop();
 recorder=null;
 if(url)URL.revokeObjectURL(url);
 url=null;el('remote').removeAttribute('src');el('remote').load();
 stream?.getTracks().forEach(t=>t.stop());stream=null;
 for(const tag of ['remote','self']){el(tag).srcObject=null;el(tag).hidden=true}
 for(const button of el('table').querySelectorAll('button'))button.hidden=button.id!=='leave';
 el('clock').textContent='';
 el('peer').textContent='En attente des participants';label('Micro et caméra éteints.');
 el('camera').textContent='Couper la caméra';el('mute').textContent='Couper le micro';
}
async function request(action,extra={}){
 const response=await fetch('/round',{method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({key,id,action,...extra}),keepalive:action==='leave',signal:AbortSignal.timeout(3500)});
 if(!response.ok)throw Error();
 return response.json();
}
function leave(){
 if(!active)return;
 active=false;clearTimeout(timer);clearInterval(watch);release();
 el('peer').textContent='Table quittée';el('table').hidden=true;el('status').textContent='';
 request('leave').catch(()=>{});
}
function label(message){el('status').textContent=message}
function connect(data){
 if(!data.video)stream.getVideoTracks().forEach(track=>{track.stop();stream.removeTrack(track)});
 if(data.video){el('self').srcObject=stream;el('self').hidden=false}
 const remote=el('remote'),source=new MediaSource(),round=id;
 const mimeType=data.video?'video/webm;codecs=vp8,opus':'audio/webm;codecs=opus';
 const out=recorder=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:450000,audioBitsPerSecond:48000});
 const queue=[];
 let buffer,sending=Promise.resolve(),backlog=0;
 function drain(){
  if(out!==recorder||!buffer||buffer.updating||!queue.length)return;
  try{
   if(remote.currentTime>15&&buffer.buffered.length&&buffer.buffered.start(0)<remote.currentTime-12){
    buffer.remove(0,remote.currentTime-10);return;
   }
   buffer.appendBuffer(queue.shift());
  }catch{leave()}
 }
 out.receive=frames=>{
  for(const frame of frames)queue.push(Uint8Array.from(atob(frame),c=>c.charCodeAt(0)));
  if(queue.length>20)return leave();
  drain();
 };
 source.onsourceopen=()=>{
  if(out!==recorder)return;
  try{
   buffer=source.addSourceBuffer(mimeType);
   buffer.onupdateend=drain;buffer.onerror=()=>{if(out===recorder)leave()};
   drain();
  }catch{leave()}
 };
 remote.hidden=!data.video;remote.src=url=URL.createObjectURL(source);
 remote.play().catch(()=>{if(out===recorder)el('play').hidden=false});
 out.onerror=()=>{if(out===recorder)leave()};
 out.ondataavailable=({data:blob})=>{
  if(out!==recorder||!blob.size)return;
  if(++backlog>10)return leave();
  sending=sending.then(async()=>{
   const bytes=new Uint8Array(await blob.arrayBuffer());
   if(out!==recorder||id!==round)return;
   let str='';
   for(let i=0;i<bytes.length;i+=8192)str+=String.fromCharCode(...bytes.subarray(i,i+8192));
   await request('signal',{signal:btoa(str)});
   backlog--;
  }).catch(()=>{if(out===recorder)release()});
 };
 out.start(200);
}
async function render(data,sent){
 el('resume').hidden=true;
 if(data.paused){
  if(id)release();
  el('peer').textContent='Rencontres en pause';
  label('Délai de réponse écoulé. Micro et caméra éteints.');
  el('resume').hidden=false;
  return;
 }
 if(id!==(data.id||null))release();
 if(data.waiting){
  el('peer').textContent='En attente des participants';label('Recherche d’une nouvelle personne. Micro et caméra éteints.');return;
 }
 id=data.id;neighbours(data.neighbours||[]);
 el('peer').textContent=data.name;
 el('pass').hidden=false;
 el('audio').hidden=data.ready||pending;
 el('video').hidden=!data.premium||data.ready||pending;
 until=sent+(data.remaining||data.choiceMs);
 if(performance.now()>=until&&(data.remaining||!stream))return release();
 if(!data.remaining){
  label(data.ready?'En attente de l’autre accord.':pending?'Autorisez votre appareil.':'Choisissez votre mode. Vidéo uniquement si vous la choisissez tous les deux.');
  return;
 }
 if(!stream)return leave();
 if(!recorder)connect(data);
 recorder.receive(data.frames||[]);
 if(!recorder)return;
 el('mute').hidden=false;el('camera').hidden=!data.video;
 proposal=data.proposal;
 el('extend').hidden=!!proposal||data.extended;
 el('cancel').hidden=!proposal||proposal.incoming;
 el('accept').hidden=el('decline').hidden=!proposal?.incoming;
 label(proposal?(proposal.incoming?'Trois minutes de plus ?':'Demande envoyée'):data.extended?'Trois minutes ajoutées':data.video?'En vidéo':'En audio');
}
async function sync(action='sync',extra={}){
 if(resumeRequested){action='resume';resumeRequested=false}
 const expected=id,sent=performance.now();
 try{
  const result=await request(action,extra);
  if(!active)return;
  last=performance.now();
  if(!switching&&expected===id)await render(result,sent);
  if(active)timer=setTimeout(sync,350);
 }catch{if(active&&(id===expected||stream))leave();else if(active)timer=setTimeout(sync,350)}
}
el('resume').onclick=()=>{
 if(!active||id||el('resume').hidden)return;
 el('resume').hidden=true;
 resumeRequested=true;
};
el('wishes').onsubmit=event=>{
 event.preventDefault();
 if(!key||active||document.hidden)return;
 const minAge=el('minAge').valueAsNumber,maxAge=el('maxAge').valueAsNumber;
 if(minAge>maxAge)return label('L’âge minimum doit être inférieur ou égal au maximum.');
 const gender=el('gender').value,intent=el('intent').value;
 const preferences={minAge,maxAge,interest:el('interest').value,
  genders:gender==='all'?['woman','man','nonbinary','other','unspecified']:[gender],
  intentions:intent==='both'?['friendship','love']:[intent]};
 active=true;last=performance.now();el('wishes').hidden=true;el('table').hidden=false;
 watch=setInterval(()=>{
  const now=performance.now();
  if(now-last>5500)return leave();
  if(!until)return;
  const seconds=Math.max(0,Math.ceil((until-now)/1000));
  el('clock').textContent=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
  // Allow the last in-flight consent poll to confirm a call before dropping
  // an already prepared stream. No recorder runs during this short grace.
  if(!seconds&&(recorder||!stream||now>=until+1000))release();
 },200);
 sync('join',{preferences});
};
for(const mode of ['audio','video'])el(mode).onclick=async()=>{
 if(!active||!id||pending)return;
 const expected=id;pending=true;
 try{
  const media=await navigator.mediaDevices.getUserMedia({audio:true,video:mode==='video'});
  if(id!==expected||!active||document.hidden||performance.now()>=until){media.getTracks().forEach(t=>t.stop());return}
  stream=media;
  for(const track of media.getTracks())track.onended=()=>{if(media===stream)leave()};
  await request('ready',{mode});
 }catch{if(expected===id){if(stream)release();else{pending=false;label('Autorisez le micro ou la caméra puis réessayez.')}}}
};
el('pass').onclick=async()=>{
 if(!active||!id||switching)return;
 const sent=request('pass');release();label('Changement de personne…');
 try{await sent}catch{leave()}
};
for(const action of ['extend','cancel','accept','decline'])el(action).onclick=()=>{
 if(active&&id)request(action,{request:proposal?.id}).catch(()=>{});
};
for(const [button,kind,name] of [['mute','audio','le micro'],['camera','video','la caméra']]){
 el(button).onclick=()=>{
  const track=stream?.getTracks().find(t=>t.kind===kind);
  if(!track)return;
  track.enabled=!track.enabled;
  el(button).textContent=(track.enabled?'Couper ':'Réactiver ')+name;
 };
}
el('play').onclick=async()=>{await el('remote').play();el('play').hidden=true};
el('leave').onclick=leave;
window.addEventListener('pagehide',leave);
document.addEventListener('visibilitychange',()=>{if(document.hidden)leave()});
