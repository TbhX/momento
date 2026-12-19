// A local rehearsal: hand-picked Momento titles and synthetic preferences only.
// The Spotify library and the audio file never participate in scoring.
const momentoMusicTitles=Object.freeze([
  ['One More Time','Daft Punk'],['Formidable','Stromae'],['No Scrubs','TLC'],['Dreams','Fleetwood Mac'],
  ['Djadja','Aya Nakamura'],['Blinding Lights','The Weeknd'],['Crazy in Love','Beyoncé'],['La Bohème','Charles Aznavour'],
  ['One Dance','Drake'],['Get Lucky','Daft Punk'],['Imagine','John Lennon'],['Désenchantée','Mylène Farmer'],
  ['Levitating','Dua Lipa'],['Temps mort','Booba'],['Kiss','Prince'],['Back to Black','Amy Winehouse'],
  ['Tombé pour elle','Pascal Obispo'],['Rolling in the Deep','Adele'],['Alors on danse','Stromae'],['September','Earth, Wind & Fire']
 ].map(Object.freeze));
globalThis.MomentoMusicCatalog=Object.freeze({version:1,titles:momentoMusicTitles});
function mountMusicRoom(f,preflight,player){
 const titles=momentoMusicTitles;
 const picks=new Set(),favorites=new Map();
 let prioritize=false,reveal=false;
 for(const [index,person] of MomentoSalon.people.entries()){
  favorites.set(person.id,[0,3,7,12,16].map(offset=>(index+offset)%titles.length));
 }
 // Public examples explicitly assigned to synthetic profiles, never imported likes.
 const examples={0:'0DiWol3AO6WpXZgp0goxAV',2:'1KGi9sZVMeszgZOWivFpxs',3:'0ofHAoxe9vBkTCp2UQIavz',5:'0VjIjW4GlUZAMYd2vXMi3b',8:'1zi7xx7UVEFkmKfv06H8x0',9:'69kOkLUCkxIZYexIgSG8rq',10:'7pKfPomDEeI4TPT6EOYjn9',12:'39LLxExYz6ewLAcYrzQQyP',14:'62LJFaYihsdVrrkgUOJC05',15:'3FAclTFfvUuQYnEsptbK8w',17:'4OSBTYWVwsQhGLF9NHvIbR',19:'2grjqo0Frpf2okIBiifQKs'};
 const sourceBar=document.createElement('div'),label=document.createElement('strong'),toggle=document.createElement('button');
 sourceBar.className='music-source';sourceBar.hidden=true;toggle.type='button';sourceBar.append(label,toggle);player.before(sourceBar);
 let peer=null,mine=false,requested=false,activeTurn='';
 function selectedTrack(visible,key){
  const own=f.table.spotifyTrack;
  if(activeTurn!==key){
   activeTurn=key;mine=false;requested=false;peer=null;
   const person=visible&&MomentoSalon.people.find(p=>p.id===f.state.personId);
   if(person&&!f.state.blocked.includes(person.id)){
    const slot=favorites.get(person.id)?.find(i=>examples[i]&&examples[i]!==own?.id)??favorites.get(person.id)?.find(i=>examples[i]);
    if(slot!==undefined)peer={id:examples[slot],name:titles[slot][0],artists:titles[slot][1],by:person.name};
   }
  }
  sourceBar.hidden=!visible||!peer;
  if(!visible||!peer)return visible?own:null;
  const show=!!own?.id||requested;
  const caption=mine?'Mon titre':peer.by+' aime · '+peer.name;
  if(label.textContent!==caption){label.textContent=caption;label.title=caption}
  const action=mine?'Titre de '+peer.by:show?'Mon titre':'Écouter';
  if(toggle.textContent!==action)toggle.textContent=action;
  toggle.hidden=show&&(!own||own.id===peer.id);
  return show&&!mine?peer:own;
 }
 toggle.addEventListener('click',()=>{
  if(!callDemoAlive(f)||sourceBar.hidden||!peer||!toggle.isConnected)return;
  if(requested||f.table.spotifyTrack?.id)mine=!mine;else requested=true;
  tableSyncThemeMoment(f);
 });
 const common=id=>(favorites.get(id)||[]).filter(key=>picks.has(key));
 const rank=people=>prioritize?people.slice().sort((a,b)=>common(b.id).length-common(a.id).length):people.slice();
 const box=document.createElement('section'),current=document.createElement('p');
 box.className='music-matches';
 box.innerHTML='<button type="button" class="secondary" aria-haspopup="dialog" data-pick-favorites>♡ Mes favoris Momento</button><div role="status" data-music-result></div>';
 preflight.querySelector('.vibe-spotify').before(box);
 current.className='music-current';current.hidden=true;player.after(current);
 const edit=box.querySelector('button'),result=box.querySelector('[data-music-result]');
 const editable=()=>callDemoAlive(f)&&f.state.phase==='preview'&&!f.waitingPeer&&!f.table.waiting;
 edit.addEventListener('click',()=>{
  if(!editable())return;
  modal('<section class="music-catalog"><h2 id="music-pick-title">Nos titres en commun</h2><p>Choisissez vos favoris pour cette visite.</p><div class="music-options"></div><div class="music-consent"><label><input type="checkbox" data-prioritize> Favoriser les goûts communs</label><label><input type="checkbox" data-reveal> Autoriser les affinités visibles avec Premium</label><small>Seuls les titres communs sont visibles. Vos titres Spotify restent privés.</small></div><div class="music-edit-actions"><button type="button" class="secondary" data-clear-favorites>Effacer</button><button type="button" class="primary">Terminé</button></div></section>');
  const dialog=$('#modal'),options=dialog.querySelector('.music-options');
  dialog.onclose=()=>{if(!dialog.open&&dialog.contains(options))dialog.replaceChildren()};
  dialog.setAttribute('aria-labelledby','music-pick-title');
  const done=dialog.querySelector('.music-catalog .primary');
  const draft=new Set(picks),rankOption=dialog.querySelector('[data-prioritize]'),revealOption=dialog.querySelector('[data-reveal]');
  rankOption.checked=prioritize;revealOption.checked=reveal;
  const count=()=>done.textContent=draft.size?'Terminé · '+draft.size+' / '+titles.length:'Terminé';
  titles.forEach(([name,artist],key)=>{
   const label=document.createElement('label'),input=document.createElement('input'),copy=document.createElement('span'),by=document.createElement('small');
   input.type='checkbox';input.checked=draft.has(key);copy.textContent=name;by.textContent=artist;
   input.addEventListener('change',()=>{
    if(!editable()||!input.isConnected||!dialog.open)return;
    if(input.checked)draft.add(key);else draft.delete(key);
    count();
   });
   copy.append(by);label.append(input,copy);options.append(label);
  });
  count();
  dialog.querySelector('[data-clear-favorites]').onclick=()=>{
   draft.clear();rankOption.checked=false;revealOption.checked=false;
   options.querySelectorAll('input').forEach(input=>input.checked=false);count();
  };
  done.onclick=()=>{
   if(!editable()||!done.isConnected||!dialog.open)return;
   picks.clear();
   prioritize=rankOption.checked&&draft.size>0;reveal=revealOption.checked&&draft.size>0;
   if(prioritize||reveal)for(const slot of draft)picks.add(slot);
   dialog.close();refresh(false);tableRoomRender(f);
  };
 });
 let signature='',lastTurn='',audio,source;
 const pause=()=>audio?.pause();
 function release(){
  if(!audio)return;
  pause();audio.removeAttribute('src');audio.load();audio=null;
  URL.revokeObjectURL(source);source=null;
 }
 function localPlayer(file){
  source=URL.createObjectURL(file);
  audio=document.createElement('audio');audio.controls=true;audio.preload='none';audio.volume=.35;
  audio.setAttribute('aria-label','Écouter sur cet appareil');
  const title=document.createElement('span');title.textContent=file.name;
  audio.addEventListener('error',()=>{if(title.isConnected)title.textContent='Ce fichier ne peut pas être lu sur cet appareil.'});
  audio.src=source;player.append(title,audio);
 }
 const onVisibility=()=>{if(document.hidden)pause()};
 document.addEventListener('visibilitychange',onVisibility);
 window.addEventListener('pagehide',pause);
 function refresh(visible){
  const turn=visible?f.state.personId:'',premium=MomentoSalon.isPremium(salonState);
  const file=visible&&player.dataset.track==='device'?f.table.spotifyTrack?.file:null;
  if(turn!==lastTurn){pause();lastTurn=turn}
  if(!file)release();
  else if(!audio)localPlayer(file);
  const shared=turn&&premium&&reveal?common(turn):[];
  current.hidden=!shared.length;
  const note=shared.length?'♫ '+shared.length+' titre'+(shared.length>1?'s':'')+' en commun · '+shared.map(i=>titles[i][0]).join(', '):'';
  if(current.textContent!==note)current.textContent=note;
  edit.disabled=!editable();
  if(f.state.phase!=='preview'){if(signature){signature='';result.replaceChildren()}return}
  const people=f.table.participants.filter(id=>!f.table.seen.has(id)&&!f.state.blocked.includes(id));
  const key=JSON.stringify([premium,people,[...picks],prioritize,reveal]);
  if(key===signature)return;
  signature=key;result.replaceChildren();
  edit.textContent=picks.size?'♥ Mes favoris Momento · '+picks.size:'♡ Mes favoris Momento';
  if(!picks.size)return;
  if(!reveal){result.textContent='Priorité musicale active · affinités privées';return}
  const matches=people.map(id=>({id,songs:common(id)})).filter(r=>r.songs.length).sort((a,b)=>b.songs.length-a.songs.length);
  if(!matches.length){result.textContent='Pas encore de titre en commun.';return}
  if(!premium){
   const count=matches[0].songs.length,cta=document.createElement('button');
   result.textContent='Jusqu’à '+count+' titre'+(count>1?'s':'')+' en commun';
   cta.type='button';cta.className='text-button';cta.textContent='Avec qui ? · Premium';
   cta.onclick=()=>{if(callDemoAlive(f)&&cta.isConnected)roomPremiumOffers($('#modal'))};
   result.append(cta);return;
  }
  const group=document.createElement('details'),summary=document.createElement('summary');
  const rows=matches.map(({id,songs})=>{
   const name=MomentoSalon.people.find(p=>p.id===id).name;
   return {label:name+' · '+songs.length+' titre'+(songs.length===1?'':'s')+' en commun',songs};
  });
  summary.textContent='♫ '+rows[0].label;group.append(summary);
  for(const row of rows){
   const line=document.createElement('p'),label=document.createElement('strong');
   label.textContent=row.label;line.append(label,document.createElement('br'),row.songs.map(i=>titles[i][0]).join(', '));group.append(line);
  }
  result.append(group);
 }
 function seatCount(id){
  if(!reveal||!MomentoSalon.isPremium(salonState)||!f.table.participants.includes(id)||
     f.table.seen.has(id)||f.state.blocked.includes(id))return 0;
  return common(id).length;
 }
 return {selectedTrack,refresh,rank,seatCount,hasPicks:()=>prioritize&&picks.size>0,dispose(){
  document.removeEventListener('visibilitychange',onVisibility);
  window.removeEventListener('pagehide',pause);release();
  picks.clear();prioritize=false;reveal=false;
  if($('#modal .music-catalog')){$('#modal').close();$('#modal').replaceChildren()}
 }};
}
