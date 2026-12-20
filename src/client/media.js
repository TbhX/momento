/* Device permissions are independent of subscription status. */
(function(root){
const modes={av:{label:'Vidéo + audio',video:true,audio:true},audio:{label:'Audio seul',video:false,audio:true},video:{label:'Vidéo seule',video:true,audio:false}};
function normalize(mode){return Object.hasOwn(modes,mode)?mode:'av'}
function constraints(mode){const m=modes[normalize(mode)];return{video:m.video?{facingMode:'user',width:{ideal:640},height:{ideal:360}}:false,audio:m.audio?{echoCancellation:true,noiseSuppression:true}:false}}
async function acquire(mode,request,source){const devices=root.navigator?.mediaDevices;if(!request&&!devices?.getUserMedia)throw Object.assign(Error('Appareil non compatible.'),{name:'NotSupportedError'});const options=constraints(mode);
 if(source&&['video','audio'].includes(mode)){
  if(mode==='video')delete options.video.facingMode;
  if(source.deviceId)options[mode].deviceId={exact:source.deviceId};
  else if(mode==='video'&&['environment','user'].includes(source.facingMode))options.video.facingMode={exact:source.facingMode};
 }
 return(request||devices.getUserMedia.bind(devices))(options)}
async function prepare(mode,background='none',alive=()=>true,source){background=['none','blur','rose','night','studio','custom'].includes(background)?background:'none';const rawStream=await acquire(mode,undefined,source);let effect;try{if(!alive())throw Error('Aperçu fermé.');if(root.MomentoEffects)effect=await root.MomentoEffects.apply(rawStream,background,alive);else if(background!=='none')throw Error('Le module d’arrière-plan est indisponible.');if(!alive())throw Error('Aperçu fermé.');return{rawStream,stream:effect?.stream||rawStream,effect}}catch(e){effect?.stop();stop(rawStream);if(background!=='none')e.code='background_unavailable';throw e}}
function release(prepared){if(!prepared)return;prepared.effect?.stop();const raw=prepared.rawStream||prepared.stream;stop(raw);if(prepared.stream&&prepared.stream!==raw&&!prepared.effect?.track)stop(prepared.stream)}
function stop(stream){stream?.getTracks().forEach(track=>track.stop())}
function toggle(stream,kind){const tracks=stream?.getTracks().filter(track=>track.kind===kind)||[];if(!tracks.length)return false;const enabled=!tracks.some(track=>track.enabled);tracks.forEach(track=>track.enabled=enabled);return enabled}
function error(e){if(e.code==='background_unavailable')return 'L’arrière-plan choisi ne peut pas être appliqué. La caméra a été coupée. Essayez « Naturel », un autre navigateur ou le mode audio.';return({NotAllowedError:'Accès refusé. Autorisez les appareils choisis dans les paramètres du navigateur, ou choisissez un autre mode.',NotFoundError:'Un appareil demandé est introuvable. Essayez audio seul si vous n’avez pas de caméra.',NotReadableError:'Un appareil est déjà utilisé. Fermez les autres applications puis réessayez.',OverconstrainedError:'Les réglages ne sont pas pris en charge. Essayez un autre mode.',NotSupportedError:'Ce navigateur ne permet pas cet accès. Ouvrez Momento dans Safari ou Chrome avec une connexion HTTPS.'})[e.name]||'Les appareils ne sont pas accessibles. Vérifiez vos autorisations et réessayez.'}
const api={modes,normalize,constraints,acquire,prepare,release,stop,toggle,error};if(typeof module!=='undefined')module.exports=api;else root.MomentoMedia=api;
})(typeof globalThis!=='undefined'?globalThis:this);
