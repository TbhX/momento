// A local rehearsal: hand-picked Momento titles and synthetic preferences only.
// The Spotify library and the audio file never participate in scoring.
function mountMusicRoom(f,preflight,player){
 const titles=[
  ['One More Time','Daft Punk'],['Formidable','Stromae'],['No Scrubs','TLC'],['Dreams','Fleetwood Mac'],
  ['Djadja','Aya Nakamura'],['Blinding Lights','The Weeknd'],['Crazy in Love','Beyoncé'],['La Bohème','Charles Aznavour'],
  ['One Dance','Drake'],['Get Lucky','Daft Punk'],['Imagine','John Lennon'],['Désenchantée','Mylène Farmer'],
  ['Levitating','Dua Lipa'],['Temps mort','Booba'],['Kiss','Prince'],['Back to Black','Amy Winehouse'],
  ['Tombé pour elle','Pascal Obispo'],['Rolling in the Deep','Adele'],['Alors on danse','Stromae'],['September','Earth, Wind & Fire']
 ];
 const picks=new Set(),favorites=new Map();
 for(const [index,person] of MomentoSalon.people.entries()){
  favorites.set(person.id,[0,3,7,12,16].map(offset=>(index+offset)%titles.length));
 }
 const common=id=>(favorites.get(id)||[]).filter(key=>picks.has(key));
 const rank=people=>people.slice().sort((a,b)=>common(b.id).length-common(a.id).length);
 const box=document.createElement('section'),current=document.createElement('p');
 box.className='music-matches';
 box.innerHTML='<button type="button" class="secondary" aria-haspopup="dialog" data-pick-favorites>♡ Mes favoris Momento</button><div role="status" data-music-result></div>';
 preflight.querySelector('.vibe-spotify').before(box);
 current.className='music-current';current.hidden=true;player.after(current);
 const edit=box.querySelector('button'),result=box.querySelector('[data-music-result]');
 const editable=()=>callDemoAlive(f)&&f.state.phase==='preview'&&!f.waitingPeer&&!f.table.waiting;
 edit.addEventListener('click',()=>{
  if(!editable())return;
  modal('<section class="music-catalog"><h2 id="music-pick-title">Nos titres en commun</h2><p>Choisissez vos favoris Momento pour rencontrer en priorité les personnes qui les aiment aussi.</p><div class="music-options"></div><button type="button" class="primary wide">Terminé</button></section>');
  const dialog=$('#modal'),options=dialog.querySelector('.music-options');
  dialog.setAttribute('aria-labelledby','music-pick-title');
  const done=dialog.querySelector('.music-catalog .primary');
  const count=()=>done.textContent=picks.size?'Terminé · '+picks.size+' / '+titles.length:'Terminé';
  titles.forEach(([name,artist],key)=>{
   const label=document.createElement('label'),input=document.createElement('input'),copy=document.createElement('span'),by=document.createElement('small');
   input.type='checkbox';input.checked=picks.has(key);copy.textContent=name;by.textContent=artist;
   input.addEventListener('change',()=>{
    if(!editable()||!input.isConnected||!dialog.open)return;
    if(input.checked)picks.add(key);else picks.delete(key);
    count();refresh(false);tableRoomRender(f);
   });
   copy.append(by);label.append(input,copy);options.append(label);
  });
  count();done.onclick=()=>dialog.close();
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
  const file=visible?f.table.spotifyTrack?.file:null;
  if(turn!==lastTurn){pause();lastTurn=turn}
  if(!file)release();
  else if(!audio)localPlayer(file);
  const shared=turn&&premium?common(turn):[];
  current.hidden=!shared.length;
  const note=shared.length?'♫ '+shared.length+' titre'+(shared.length>1?'s':'')+' en commun · '+shared.map(i=>titles[i][0]).join(', '):'';
  if(current.textContent!==note)current.textContent=note;
  edit.disabled=!editable();
  if(f.state.phase!=='preview'){if(signature){signature='';result.replaceChildren()}return}
  const people=f.table.participants.filter(id=>!f.table.seen.has(id)&&!f.state.blocked.includes(id));
  const key=JSON.stringify([premium,people,[...picks]]);
  if(key===signature)return;
  signature=key;result.replaceChildren();
  edit.textContent=picks.size?'♥ Mes favoris Momento · '+picks.size:'♡ Mes favoris Momento';
  if(!picks.size)return;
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
  if(!MomentoSalon.isPremium(salonState)||!f.table.participants.includes(id)||
     f.table.seen.has(id)||f.state.blocked.includes(id))return 0;
  return common(id).length;
 }
 return {refresh,rank,seatCount,hasPicks:()=>picks.size>0,dispose(){
  document.removeEventListener('visibilitychange',onVisibility);
  window.removeEventListener('pagehide',pause);release();
  if($('#modal .music-catalog'))$('#modal').close();
 }};
}
