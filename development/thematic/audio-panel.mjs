// Isolated pilot only. The transport owns the authenticated session and room.
// This panel never captures audio, displays a peer identity or joins a media room.
export function mountAudioPanel(host, request) {
 const doc=host.ownerDocument, win=doc.defaultView;
 const status=doc.createElement('p'), prepare=doc.createElement('button'), leave=doc.createElement('button');
 status.setAttribute('role','status');
 prepare.type=leave.type='button';
 leave.textContent='Quitter ce tour';
 host.replaceChildren(status,prepare,leave);
 let id=null, version=0, timer, disposed=false, busy=false;
 function clear(message) {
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
  busy=true;prepare.disabled=true;leave.disabled=action==='leave';
  try {
   const result=await request(action,expected);
   if(disposed || seq!==version || !host.isConnected)return;
   if(result?.state==='closed'){clear('Vous avez quitté ce tour.');return}
   if(!['waiting','ready'].includes(result?.state) || !result.encounterId ||
      (expected && result.encounterId!==expected) || result.mediaEnabled!==false) {
    clear('Aucun tour disponible pour le moment.');return;
   }
   id=result.encounterId;
   prepare.textContent='Je suis prêt pour l’audio';
   prepare.hidden=result.selfReady;
   leave.hidden=false;
   status.textContent=result.bothReady?'Vous êtes tous les deux prêts. Micro éteint.':
    result.selfReady?'En attente de votre partenaire. Micro éteint.':'Votre tour est disponible. Micro éteint.';
   if(result.selfReady)timer=win.setTimeout(()=>run('heartbeat'),15000);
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
 return ()=>{disposed=true;++version;win.clearTimeout(timer);doc.removeEventListener('visibilitychange',visibility);host.replaceChildren()};
}
