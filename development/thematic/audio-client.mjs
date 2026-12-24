import {mountAudioPanel} from './audio-panel.mjs';

export function audioTransport(room,fetcher=fetch){
 if(typeof room!=='string'||!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(room))throw Error('invalid_room');
 const path='/api/service/pilot-audio/'+room;
 return async(action,expected)=>{
  const music=action==='music',read=action==='state'||music;
  if(music&&(typeof expected!=='string'||!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(expected)))throw Error('invalid_encounter');
  const response=await fetcher(music?path+'/music/'+expected:path,{
   method:read?'GET':'POST',credentials:'same-origin',cache:'no-store',redirect:'error',
   signal:AbortSignal.timeout(10000),
   ...(!read?{headers:{'Content-Type':'application/json','X-Momento-Request':'1'},
    body:JSON.stringify(action==='check-in'?{action,genders:expected.genders,intentions:expected.intentions,
     minAge:expected.minAge,maxAge:expected.maxAge}:{action,expected})}:{})
  });
  if(!response.ok)throw Object.assign(Error('pilot_unavailable'),{status:response.status});
  return response.json();
 };
}
export function mountPilotAudio(host,room,fetcher){
 const request=audioTransport(room,fetcher);
 return mountAudioPanel(host,request,expected=>request('music',expected));
}

// Mount after a free audio admission, never on opening a shared link.
export function mountPilotCheckIn(host,room,fetcher){
 const send=audioTransport(room,fetcher),doc=host.ownerDocument;
 const form=doc.createElement('form');
 form.innerHTML=`<fieldset><legend>Préparer mon duo audio</legend>
  <label>Rencontrer <select name="gender" required><option value="">Choisir</option>
   <option value="woman">Des femmes</option><option value="man">Des hommes</option>
   <option value="both">Des femmes et des hommes</option></select></label>
  <label>Âge minimum <input name="min" type="number" min="18" max="100" required value="18"></label>
  <label>Âge maximum <input name="max" type="number" min="18" max="100" required value="100"></label>
  <label>Mon envie <select name="intent" required><option value="">Choisir</option>
   <option value="friendship">Amitié</option><option value="love">Amour</option>
   <option value="both">Amitié ou amour</option></select></label>
  <p>Essai privé · Présence confirmée pour 45 secondes maximum. Le micro reste éteint.</p>
  <button type="submit">Confirmer ma présence</button></fieldset><p role="status"></p>`;
 host.replaceChildren(form);
 const field=form.querySelector('fieldset'),message=form.querySelector('[role=status]');
 let disposed=false,stop,busy=false,epoch=0;
 function hide(){
  if(doc.hidden){epoch++;message.textContent='';}
 }
 doc.addEventListener('visibilitychange',hide);
 form.onsubmit=async event=>{
  event.preventDefault();
  if(disposed||busy||doc.hidden||!form.isConnected||!form.reportValidity())return;
  const {gender,intent,min,max}=form.elements;
  const minAge=min.valueAsNumber,maxAge=max.valueAsNumber;
  if(minAge>maxAge){message.textContent='Vérifiez les limites d’âge.';return}
  const prefs={minAge,maxAge,genders:gender.value==='both'?['woman','man']:[gender.value],
   intentions:intent.value==='both'?['friendship','love']:[intent.value]};
  const current=epoch,active=()=>!disposed&&current===epoch&&form.isConnected&&!doc.hidden;
  busy=true;field.disabled=true;message.textContent='Vérification…';
  try{
   const result=await send('check-in',prefs);
   if(!active())return;
   if(result?.checkedIn!==true||result.mediaEnabled!==false)throw Error('invalid_receipt');
   doc.removeEventListener('visibilitychange',hide);
   stop=mountPilotAudio(host,room,fetcher);
  }catch(error){
   if(active())message.textContent=error.status===409?'Vérifiez votre entrée dans le salon.':
    error.status===429?'Patientez avant de réessayer.':'Présence non confirmée. Réessayez.';
  }finally{busy=false;field.disabled=false}
 };
 return ()=>{if(disposed)return;disposed=true;doc.removeEventListener('visibilitychange',hide);form.remove();stop?.()};
}
