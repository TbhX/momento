// No library, selection or packet survives its view. OAuth stays outside the call.
window.MomentoDuetMusic=(()=>{
 async function request(path,body,signal,channel){
  const response=await fetch('/api/spotify/'+path,{
   method:body?'POST':'GET',credentials:'same-origin',cache:'no-store',signal,
   headers:body?{'Content-Type':'application/json','X-Momento-Request':'1',...(channel?{'X-Momento-Spotify-Window':channel}:{})}:{},
   body:body?JSON.stringify(body):undefined
  });
  const result=await response.json();
  if(!response.ok)throw Error(result.error);
  return result;
 }
 function prepare(current){
  const panel=document.createElement('details');
  panel.className='music-prep';
  panel.innerHTML='<summary>Spotify · Préparer mes titres</summary><small>Accès de 10 min. Rien n’est envoyé avant votre accord dans un appel privé compatible.</small><button type="button" class="secondary">Connecter Spotify</button><button type="button" class="text-button">Déconnecter</button><output></output>';
  const [connect,disconnect]=panel.querySelectorAll('button'),note=panel.querySelector('output');
  let cancel;
  function reset(){
   cancel?.();cancel=null;
   connect.disabled=disconnect.disabled=false;
  }
  connect.onclick=async()=>{
   if(!current())return;
   reset();
   const attempt=MomentoThemes.spotifyWindow();
   if(!attempt){note.textContent='Autorisez la fenêtre Spotify et réessayez.';return}
   const {channel,popup,id}=attempt,controller=new AbortController();
   connect.disabled=true;
   const timer=setTimeout(()=>finish('Connexion expirée.'),180000);
   cancel=()=>{clearTimeout(timer);channel.close();controller.abort();popup.close()};
   function finish(text){
    if(controller.signal.aborted)return;
    reset();
    if(current())note.textContent=text;
   }
   channel.onmessage=({data})=>{
    if(!['return','cancelled','failed'].includes(data))return;
    channel.postMessage('received');
    finish(data==='return'?'Spotify connecté · sélection privée.':'Connexion interrompue.');
   };
   note.textContent='Confirmez dans Spotify.';
   try{
    const result=await request('connect',{},controller.signal,id);
    if(controller.signal.aborted)return;
    const url=new URL(result.url);
    if(!current()||popup.closed||url.origin!=='https://accounts.spotify.com'||url.pathname!=='/authorize'||url.username||url.password)throw Error();
    popup.location.replace(url.href);
   }catch{finish('Connexion indisponible. Réessayez.')}
  };
  disconnect.onclick=async()=>{
   if(!current())return;
   reset();disconnect.disabled=connect.disabled=true;
   try{await request('disconnect',{});note.textContent='Spotify déconnecté.'}
   catch{note.textContent='Déconnexion impossible. Réessayez.'}
   finally{reset()}
  };
  return {panel,reset};
 }
 function rank(theirs,mine){
  const songs=new Set(mine.map(t=>t.id)),artists=new Set(mine.flatMap(t=>t.artistIds||[]));
  return theirs.map(track=>({track,score:songs.has(track.id)?2:
   track.artistIds?.some(id=>artists.has(id))?1:0})).sort((a,b)=>b.score-a.score);
 }
 function mount(box,channel,pair,peer,active){
  const panel=document.createElement('details');
  panel.className='duet-music';panel.setAttribute('name','duet-panels');panel.hidden=true;
  panel.innerHTML=`<summary>Spotify · Nos titres</summary>
   <div class="duet-library">
    <div class="music-switch" role="group" aria-label="Sélections Spotify" hidden>
     <button type="button"></button><button type="button">En commun</button><button type="button">Moi</button>
    </div>
    <section hidden></section>
    <div class="music-own">
     <button type="button" class="secondary" data-load>Voir mes 20 derniers titres aimés</button>
     <div class="music-selection" hidden>
      <button type="button" data-all></button>
      <button type="button" class="secondary" data-share></button>
     </div>
     <fieldset hidden><legend>Ma sélection privée</legend></fieldset>
    </div>
    <output></output>
   </div>`;
  box.querySelector('.duet-screen').after(panel);
  const load=panel.querySelector('[data-load]'),send=panel.querySelector('[data-share]'),list=panel.querySelector('fieldset');
  const summary=panel.firstElementChild,other=panel.querySelector('section'),note=panel.querySelector('output');
  const own=panel.querySelector('.music-own'),all=panel.querySelector('[data-all]'),nav=panel.querySelector('.music-switch');
  const [partner,common,self]=nav.children;
  partner.textContent=peer;
  let view=self;
  function show(button){
   view=button;
   for(const item of nav.children)item.setAttribute('aria-pressed',String(item===button));
   own.hidden=button!==self;
   other.hidden=!own.hidden;
   note.hidden=own.hidden;
   for(const link of other.querySelectorAll('a'))link.hidden=button===common&&!link.querySelector('span');
   other.scrollTop=0;
   nav.parentElement.scrollTop=0;
  }
  for(const item of nav.children)item.onclick=()=>show(item);
  panel.ontoggle=()=>{
   if(panel.open&&theirs.length)show(partner);
  };
  const controller=new AbortController(),signal=controller.signal;
  let mine=[],theirs=[],shared=[],sequence=0,received=0;
  const live=()=>!signal.aborted&&active()&&channel.readyState==='open';
  function row(t){
   const a=document.createElement('a');
   a.href='https://open.spotify.com/track/'+t.id;a.target='_blank';a.rel='noopener noreferrer';
   a.textContent=t.name+(t.artists?' · '+t.artists:'');
   return a;
  }
  function render(){
   other.replaceChildren();
   nav.hidden=!theirs.length;
   summary.textContent=theirs.length?'Spotify · '+peer+' · '+theirs.length:'Spotify · Nos titres';
   if(!theirs.length){show(self);return}
   const ranked=rank(theirs,shared);
   const titles=ranked.filter(item=>item.score===2).length;
   const matches=ranked.filter(item=>item.score>0).length;
   common.hidden=!matches;
   if(titles)summary.textContent='Spotify · '+peer+' · '+titles+(titles===1?' titre commun':' titres communs');
   else if(matches)summary.textContent+=' · Artiste en commun';
   for(const {track,score} of ranked){
    const a=row(track);
    if(score){
     const badge=document.createElement('span');
     badge.textContent=score===2?'Titre en commun':'Artiste en commun';
     a.prepend(badge);
    }
    other.append(a);
   }
   show(view===common&&!matches?partner:view);
  }
  function selection(){
   return mine.filter((_,i)=>list.elements[i].checked);
  }
  function sync(){
   const count=selection().length;
   all.textContent=count===mine.length?'Tout décocher':'Tout cocher';
   send.disabled=!count;
   send.setAttribute('aria-label','Partager avec '+peer+' · '+count);
   send.textContent='Partager · '+count;
  }
  all.onclick=()=>{
   const select=selection().length!==mine.length;
   for(const check of list.elements)check.checked=select;
   sync();
  };
  load.onclick=async()=>{
   if(!live())return;
   load.disabled=true;note.textContent='Chargement…';
   try{
    const {items}=await request('likes',null,signal);
    if(!live())return;
    mine=items.slice(0,20);
    if(!mine.length){note.textContent='Aucun titre aimé disponible.';return}
    load.hidden=true;list.hidden=send.parentElement.hidden=false;
    for(const t of mine){
     const label=document.createElement('label'),check=document.createElement('input');
     check.type='checkbox';check.checked=true;check.onchange=sync;
     const title=document.createElement('span');
     title.textContent=t.name+(t.artists?' · '+t.artists:'');
     label.append(check,title);list.append(label);
    }
    sync();
    note.textContent='Seuls les titres cochés seront partagés avec '+peer+' pour cet appel.';
   }catch(error){
    if(live())note.textContent=error.message==='spotify_reconnect'?'Avant l’appel, ouvrez Options → Spotify pour vous connecter.':'Titres indisponibles. Réessayez.';
   }finally{load.disabled=false}
  };
  send.onclick=async()=>{
   if(!live()||send.disabled)return;
   if(shared.length){
    try{channel.send('withdraw')}catch{channel.close();return}
    shared=[];render();all.hidden=list.hidden=list.disabled=false;sync();
    note.textContent='Demande de retrait envoyée.';return;
   }
   const ids=selection().map(t=>t.id);
   if(!ids.length)return;
   all.disabled=send.disabled=list.disabled=true;
   try{
    const {value,items}=await request('share',{...pair,ids},signal);
    if(!live())return;
    channel.send(value);
    shared=items;render();list.hidden=all.hidden=true;
    if(theirs.length)show(partner);
    send.removeAttribute('aria-label');
    send.textContent='Retirer ma sélection';note.textContent='Sélection envoyée pour cet appel.';
   }catch{
    if(live()){note.textContent='Envoi impossible. Vérifiez votre accès Spotify.';list.disabled=false}
   }finally{all.disabled=send.disabled=false}
  };
  channel.onopen=()=>{if(live())panel.hidden=false};
  channel.onmessage=async({data})=>{
   if(!live())return;
   if(typeof data!=='string'||data.length>63000||++received>40){channel.close();return}
   const token=++sequence;
   const previous=view;
   theirs=[];render();
   if(data==='withdraw')return;
   if(!/^[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]+$/.test(data)){channel.close();return}
   try{
    const {items}=await request('receive',{...pair,value:data},signal);
    if(!live()||sequence!==token)return;
    theirs=items;
    // Do not move a member who is still picking their own tracks.
    if(previous!==self||!mine.length||shared.length)view=partner;
    render();
   }catch{if(live()&&token===sequence)note.textContent='Sélection indisponible.'}
  };
  function destroy(){
   controller.abort();mine=[];theirs=[];shared=[];
   channel.onopen=channel.onmessage=channel.onclose=null;
   channel.close();panel.replaceChildren();panel.remove();
  }
  channel.onclose=destroy;
  return {destroy,refresh(){panel.hidden=!live()}};
 }
 return {mount,prepare,rank};
})();
