// Isolated pilot only. The transport owns the authenticated session and room.
// This panel never captures audio, displays a peer identity or joins a media room.
import '../../src/client/music-room.js';
const catalog=globalThis.MomentoMusicCatalog;
export function mountAudioPanel(host, request, requestMusic) {
 const doc=host.ownerDocument, win=doc.defaultView;
 const affinity=doc.createElement('p');affinity.hidden=true;affinity.setAttribute('role','status');
 const status=doc.createElement('p'), prepare=doc.createElement('button'), leave=doc.createElement('button');
 status.setAttribute('role','status');
 prepare.type=leave.type='button';
 leave.textContent='Quitter ce tour';
 host.replaceChildren(status,prepare,leave,affinity);
 let id=null, version=0, timer, expiry, disposed=false, busy=false;
 function eraseMusic(){affinity.hidden=true;affinity.textContent=''}
 function expire(){
  ++version;busy=false;prepare.disabled=false;leave.disabled=false;
  clear('Tour terminé. Actualisez pour vérifier votre prochaine rencontre.');
 }
 function clear(message) {
  win.clearTimeout(expiry);win.clearTimeout(timer);
  eraseMusic();
  id=null;
  status.textContent=message;
  prepare.textContent='Actualiser';
  prepare.hidden=false;
  leave.hidden=true;
 }
 async function run(action) {
  if(disposed || !host.isConnected || doc.hidden || (busy && action!=='leave'))return;
  const seq=++version, expected=action==='state'?null:id;
  win.clearTimeout(timer);
  eraseMusic();busy=true;prepare.disabled=true;leave.disabled=action==='leave';
  try {
   const result=await request(action,expected);
   if(disposed || seq!==version || !host.isConnected)return;
   if(result?.state==='closed'){clear('Vous avez quitté ce tour.');return}
   if(!['waiting','ready'].includes(result?.state) || !result.encounterId ||
      (expected && result.encounterId!==expected) || result.mediaEnabled!==false) {
    clear('Aucun tour disponible pour le moment.');return;
   }
   const end=Date.parse(result.endsAt);
   if(!Number.isFinite(end)||end<=Date.now()){expire();return}
   win.clearTimeout(expiry);
   id=result.encounterId;
   const turn=id;
   expiry=win.setTimeout(()=>{if(!disposed&&turn===id)expire()},Math.max(0,end-Date.now()));
   prepare.textContent='Je suis prêt pour l’audio';
   prepare.hidden=result.selfReady;
   leave.hidden=false;
   status.textContent=result.bothReady?'Vous êtes tous les deux prêts. Micro éteint.':
    result.selfReady?'En attente de votre partenaire. Micro éteint.':'Votre tour est disponible. Micro éteint.';
   if(requestMusic&&result.bothReady){
    try{
     const common=await requestMusic(id);
     if(disposed||seq!==version||!host.isConnected||doc.hidden||id!==result.encounterId)return;
     if(end<=Date.now()){expire();return}
     const slots=common?.commonSlots;
     if(common?.catalogVersion===catalog.version&&Array.isArray(slots)&&slots.length&&slots.length<=20&&new Set(slots).size===slots.length&&slots.every(n=>Number.isInteger(n)&&n>=0&&n<catalog.titles.length)){
      affinity.textContent=slots.length+' titre'+(slots.length>1?'s':'')+' en commun · '+slots.map(n=>catalog.titles[n][0]).join(', ');affinity.hidden=false;
     }
    }catch(error){
     if(seq!==version)return;
     eraseMusic();
     if(error?.status===401||error?.status===403)throw error;
    }
   }
   if(result.selfReady&&seq===version&&!disposed&&host.isConnected)timer=win.setTimeout(()=>run('heartbeat'),15000);
  } catch (error) {
   if(seq!==version || disposed)return;
   if(error?.status===401||error?.status===403){
    clear('Reconnectez-vous à Momento pour vérifier votre tour.');
   }else if(action==='leave'){
    status.textContent='Départ non confirmé. Réessayez de quitter ce tour.';
    prepare.hidden=true;
   }else if(error?.status===429)clear('Trop de demandes. Patientez avant d’actualiser.');
   else if(error?.status===409)clear('Votre préparation a expiré. Actualisez votre tour.');
   else clear('Connexion interrompue. Actualisez pour vérifier votre tour.');
  } finally {
   if(seq===version){busy=false;prepare.disabled=false;leave.disabled=false}
  }
 }
 prepare.onclick=()=>run(id?'prepare':'state');
 leave.onclick=()=>run('leave');
 function visibility(){
  ++version;busy=false;win.clearTimeout(timer);
  clear('Vérification du tour…');
  if(!doc.hidden)void run('state');
 }
 doc.addEventListener('visibilitychange',visibility);
 visibility();
 return ()=>{disposed=true;++version;win.clearTimeout(timer);win.clearTimeout(expiry);doc.removeEventListener('visibilitychange',visibility);host.replaceChildren()};
}
