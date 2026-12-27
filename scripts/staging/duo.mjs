// Standalone local two-device lab. No account, Pages endpoint or hosted signalling.
import {createServer} from 'node:http';
import {randomBytes,randomInt} from 'node:crypto';
import {pathToFileURL} from 'node:url';

const minute=60000;
export function createDuo(now=Date.now){
 const seats=Array.from({length:2},()=>({queue:[],code:String(randomInt(10000000,100000000))}));
 while(seats[0].code===seats[1].code)seats[1].code=String(randomInt(10000000,100000000));
 const deadline=now()+5*minute;
 let attempts=0,end=0,closed=false;
 function close(){
  closed=true;
  for(const seat of seats){seat.queue.length=0;delete seat.token;delete seat.code}
 }
 function check(){
  const time=now();
  if(time>=(end||deadline)||seats.some(s=>s.token&&time-s.last>=10000))close();
  return closed;
 }
 function exchange({action,code,token,frames=[]}){
  if(check())return null;
  if(action==='join'){
   if(++attempts>12){close();return null}
   const seat=seats.find(s=>!s.token&&s.code===code);
   if(!seat)return null;
   seat.token=randomBytes(32).toString('hex');
   seat.last=now();
   delete seat.code;
   return {token:seat.token};
  }
  const seat=seats.find(s=>s.token&&s.token===token);
  if(!seat)return null;
  const peer=seats.find(s=>s!==seat);
  if(action==='leave'){close();return {closed:true}}
  if(action==='ready'){
   if(!peer.token||!Array.isArray(frames)||frames.length)return null;
   seat.ready=true;
   if(peer.ready&&!end)end=now()+5*minute;
   return {ready:true};
  }
  if(action!=='sync')return null;
  if(!Array.isArray(frames)||frames.length>3||(!end&&frames.length)||
     frames.some(x=>typeof x!=='string'||x.length!==2732||!/^[a-zA-Z0-9+/]{2731}=$/.test(x)))return null;
  seat.last=now();
  peer.queue.push(...frames);
  if(peer.queue.length>4)peer.queue.splice(0,peer.queue.length-4);
  return {present:!!peer.token,paired:!!end,remaining:(end||deadline)-now(),frames:seat.queue.splice(0)};
 }
 return {codes:seats.map(s=>s.code),exchange,check,close};
}

export function localServer(duo){
 const server=createServer(async(req,res)=>{
  const host='127.0.0.1:'+server.address().port;
  const reply=(status,data,type='application/json')=>{
   res.writeHead(status,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store',
    'Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff',
    'Permissions-Policy':'microphone=(self), camera=(), geolocation=()',
    'Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"});
   res.end(data);
  };
  if(req.headers.host!==host)return reply(403,'{}');
  if(req.method==='GET'&&req.url==='/')return reply(200,page,'text/html');
  if(req.method==='GET'&&req.url==='/mic.js')return reply(200,'('+worklet.toString()+')()','text/javascript');
  if(req.method==='GET'&&req.url==='/duo.js')return reply(200,'('+client.toString()+')()','text/javascript');
  if(req.url!=='/pair'||req.method!=='POST'||req.headers.origin!=='http://'+host||
     req.headers['content-type']!=='application/json')return reply(403,'{}');
  try{
   let size=0;const chunks=[];
   for await(const part of req){
    if((size+=part.length)>24576)return reply(413,'{}');
    chunks.push(part);
   }
   const result=duo.exchange(JSON.parse(Buffer.concat(chunks).toString()));
   reply(result?200:403,JSON.stringify(result));
  }catch{reply(400,'{}')}
 });
 server.requestTimeout=5000;
 return server;
}

// Each packet is 64 ms of mono PCM at 16 kHz.
function worklet(){
 class Capture extends AudioWorkletProcessor{
  constructor(){super();this.samples=new Int16Array(1024);this.offset=0}
  process(inputs){
   const input=inputs[0]?.[0];
   if(input)for(const value of input){
    this.samples[this.offset++]=Math.round(32767*Math.max(-1,Math.min(1,value)));
    if(this.offset===1024){this.port.postMessage(this.samples);this.offset=0}
   }
   return true;
  }
 }
 registerProcessor('capture',Capture);
}

const page=`<!doctype html><html lang="fr"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Momento · Test à deux</title>
<style>
*{box-sizing:border-box}body{margin:0;min-height:100svh;display:grid;place-items:center;
background:linear-gradient(135deg,#ffe6ef,#fff9f9 48%,#deedff);font:16px/1.45 system-ui;color:#32243e}
main{width:min(92%,390px);padding:24px;text-align:center;border-radius:32px;background:#ffffffdf;
box-shadow:0 20px 70px #66436a20}b{letter-spacing:-1px;font-size:23px}h1{font-size:24px;margin:12px 0}
p{color:#655870;font-size:15px}button,input{width:100%;padding:14px;border:0;border-radius:18px;
background:#f6eff8;color:inherit;font:inherit;margin-top:8px}input{text-align:center;letter-spacing:4px;
font-size:20px}button{font-weight:650;cursor:pointer}button:disabled{opacity:.55}
#join,#play{color:white;background:#513757}#end{background:#ffe5ef;color:#902945}
output{display:block;font:600 36px system-ui;font-variant-numeric:tabular-nums}
small{display:block;margin:10px;color:#745674}meter{width:80%;height:18px}
</style><main><b>momento</b><small>ESSAI PRIVÉ · AUDIO</small>
<h1 id="state" role="status">Un micro de chaque côté</h1>
<section id="setup"><p>Reliez le téléphone au PC par USB. Utilisez chacun un code différent affiché sur le PC. Mettez vos écouteurs.</p>
<label>Code de cet appareil<input id="code" inputmode="numeric" maxlength="8" autocomplete="off"></label>
<button id="join">Rejoindre la table</button>
<p>Le micro reste éteint pendant l’attente.</p></section>
<section id="live" hidden><output id="time" aria-live="off"></output>
<button id="ready" hidden>Activer mon micro et commencer</button>
<div id="controls" hidden><label>Mon micro<br><meter id="level" max="1" value="0"></meter></label>
<button id="play" hidden>Écouter l’autre appareil</button>
<button id="mute">Couper mon micro</button></div><button id="end">Quitter</button></section>
<p id="info" role="status"></p></main>
<script src="/duo.js"></script></html>`;

function client(){
 const el=id=>document.getElementById(id);
 const info=text=>el('info').textContent=text;
 const state=text=>el('state').textContent=text;
 let stream,token,context,processor,done=false,busy=false,timer,frame,watch,until,last;
 const send=async body=>{
  const result=await fetch('/pair',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify(body),cache:'no-store',redirect:'error',keepalive:body.action==='leave',signal:AbortSignal.timeout(4500)});
  if(!result.ok)throw Error('refused');
  return result.json();
 };
 function stop(reason){
  if(done)return;
  done=true;clearTimeout(timer);clearInterval(watch);cancelAnimationFrame(frame);
  stream?.getTracks().forEach(t=>t.stop());processor?.disconnect();context?.close().catch(()=>{});
  outgoing.length=0;el('setup').hidden=el('live').hidden=true;
  state(reason);info('Pour un nouvel essai, relancez le programme sur le PC.');
  if(token)send({action:'leave',token}).catch(()=>{});
 }
 function meter(){
  if(!context)return;
  const analyser=context.createAnalyser();
  context.createMediaStreamSource(stream).connect(analyser);
  const bytes=new Uint8Array(256);
  function paint(){
   if(done)return;
   analyser.getByteTimeDomainData(bytes);
   el('level').value=Math.max(...bytes.map(x=>Math.abs(x-128)))/48;
   frame=requestAnimationFrame(paint);
  }
  paint();
 }
 const outgoing=[];
 let paired=false,next=0;
 function capture(){
  processor=new AudioWorkletNode(context,'capture');
  processor.port.onmessage=({data})=>{
   if(done||!paired||!stream.getAudioTracks()[0].enabled)return;
   outgoing.push(btoa(String.fromCharCode(...new Uint8Array(data.buffer))));
   if(outgoing.length>3)outgoing.shift();
  };
  context.createMediaStreamSource(stream).connect(processor);
  processor.connect(context.destination); // silent output; never monitor local audio
 }
 function play(frames){
  if(context.state!=='running'){el('play').hidden=false;return}
  for(const frame of frames){
   const pcm=new Int16Array(Uint8Array.from(atob(frame),x=>x.charCodeAt(0)).buffer);
   const buffer=context.createBuffer(1,pcm.length,16000);
   const channel=buffer.getChannelData(0);
   for(let i=0;i<pcm.length;i++)channel[i]=pcm[i]/32768;
   const source=context.createBufferSource();
   source.buffer=buffer;source.connect(context.destination);
   if(next<context.currentTime)next=context.currentTime+0.07;
   if(next>context.currentTime+0.32)continue;
   source.start(next);next+=buffer.duration;
  }
 }
 async function sync(){
  if(done)return;
  try{
   const sent=performance.now();
   const data=await send({action:'sync',token,frames:outgoing.splice(0)});
   if(done)return;
   last=sent;until=sent+data.remaining;
   if(data.present&&!stream&&!starting&&el('ready').hidden){
    el('ready').hidden=false;
    state('Vous êtes deux à table');
    info('Cinq minutes en tête-à-tête après vos deux accords.');
   }
   if(data.paired&&!paired){
    if(!stream)return stop('Micro indisponible');
    paired=true;state('Vous êtes en duo');info('Parlez à tour de rôle.');
   }
   if(paired)play(data.frames);
   timer=setTimeout(sync,paired?Math.max(0,48-(performance.now()-sent)):350);
  }catch{stop('Duo terminé ou indisponible')}
 }
 el('join').onclick=async()=>{
  const code=el('code').value.trim();
  if(busy||done)return;
  if(!/^[0-9]{8}$/.test(code))return info('Saisissez les huit chiffres du code.');
  busy=true;el('join').disabled=true;
  try{
   const result=await send({action:'join',code});
   token=result.token;
   if(done){send({action:'leave',token}).catch(()=>{});return}
  }catch{
   info('Code refusé ou expiré. Vérifiez le programme sur le PC.');
   busy=false;el('join').disabled=false;return;
  }
  el('code').value='';el('setup').hidden=true;el('live').hidden=false;
  state('En attente des participants');info('Ouvrez la page sur l’autre appareil.');
  last=performance.now();
  watch=setInterval(()=>{
   const now=performance.now();
   if(now-last>8500||now>=until)return stop('Essai terminé');
   const s=Math.ceil((until-now)/1000);
   if(paired&&until)el('time').textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
  },200);
  sync();
 };
 let starting=false;
 el('ready').onclick=async()=>{
  if(done||starting||stream||el('ready').hidden)return;
  starting=true;el('ready').disabled=true;
  try{
   context=new AudioContext({sampleRate:16000});
   await context.resume();
   await context.audioWorklet.addModule('/mic.js');
   if(done)return;
   const media=await navigator.mediaDevices.getUserMedia({audio:true,video:false});
   if(done){media.getTracks().forEach(t=>t.stop());return}
   stream=media;
   stream.getAudioTracks()[0].onended=()=>stop('Micro déconnecté');
   capture();
   await send({action:'ready',token});
   if(done)return;
   el('ready').hidden=true;el('controls').hidden=false;
   if(!paired){state('Micro prêt');info('En attente de l’autre accord. Aucun son transmis.')}
   try{meter()}catch{el('level').hidden=true}
  }catch{
   if(done)return;
   if(stream)return stop('Impossible de démarrer le duo');
   context?.close().catch(()=>{});context=null;
   starting=false;el('ready').disabled=false;
   info('Autorisez le micro, puis réessayez.');
  }
 };
 el('play').onclick=async()=>{await context.resume();el('play').hidden=context.state==='running'};
 el('mute').onclick=()=>{
  const track=stream.getAudioTracks()[0];track.enabled=!track.enabled;outgoing.length=0;
  el('mute').textContent=track.enabled?'Couper mon micro':'Réactiver mon micro';
 };
 el('end').onclick=()=>stop('Vous avez quitté le duo');
 window.addEventListener('pagehide',()=>stop('Essai terminé'));
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&busy)stop('Essai interrompu')});
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const duo=createDuo(),server=localServer(duo);
 server.on('error',()=>{console.error('Port 8787 indisponible. Fermez le précédent essai.');process.exitCode=1});
 server.listen(8787,'127.0.0.1',()=>{
  console.log('Momento · Ouvrez http://127.0.0.1:8787 sur les deux appareils.\nCode PC : '+duo.codes[0]+'   Code téléphone : '+duo.codes[1]+'\nCodes privés à usage unique. Ctrl+C pour arrêter.');
  const cleanup=setInterval(()=>{if(duo.check()){clearInterval(cleanup);setTimeout(()=>server.close(),2000)}},500);
 });
}
