/* Public views share the app frame. Member spaces still require a completed profile. */
let publicView='home',pendingMemberPage='salon',experienceHistory=false;
const experienceRoutes={table:'table-ronde',tablePreview:'apercu-table-ronde',home:'',hostedPreview:'creer-un-salon',hosted:'mes-salons',invite:'salon-invite',callDemo:'tete-a-tete',concept:'concept',plans:'formules',privacy:'confidentialite',signin:'connexion',signup:'inscription',salon:'salons',friends:'amis',videos:'invitations',shop:'boutique',profile:'profil',events:'sessions',bookings:'mes-sessions',matches:'mes-matchs',dates:'bientot',audit:'informations',admin:'admin',adminSetup:'activer-admin'};
const experienceTitles={table:'La table ronde',tablePreview:'Découvrir la table ronde',home:'Pour vous',hostedPreview:'Créer un salon',hosted:'Mes rendez-vous',invite:'Mon invitation',callDemo:'Un moment à deux',concept:'Le concept',plans:'Les formules',privacy:'Confidentialité et règles',signin:'Se connecter',signup:'Créer mon compte',salon:'Salons',friends:'Rencontres',videos:'Mes invitations',shop:'La boutique',profile:'Mon profil',events:'Les sessions',bookings:'Mes sessions',matches:'Mes matchs',dates:'Bientôt en vrai',audit:'Le projet',admin:'Administration',adminSetup:'Activer mon accès organisateur'};
function normalizeExperiencePage(p){if(p==='offers')return'shop';return Object.hasOwn(experienceRoutes,p)?p:'home'}
function experiencePageFromURL(){const hash=location.hash.slice(1);return (hash?Object.keys(experienceRoutes).find(k=>experienceRoutes[k]===hash):null)||(typeof MomentoPublicSEO!=='undefined'?MomentoPublicSEO.pageFromPath(location.pathname):null)||'home'}
function syncRoleNavigation(authPage=document.body.classList.contains('account-gated')){
 const status=typeof liveStatus==='undefined'?null:liveStatus;
 document.querySelectorAll('[data-admin-nav]').forEach(el=>{el.hidden=authPage||!accountReady||!(status?.admin||status?.moderator);const label=el.querySelector('[data-role-nav-label]');if(label)label.textContent=status?.moderator&&!status?.admin?'Modération':'Administration'});
 const plan=document.querySelector('[data-plan-nav-label]');if(plan)plan.textContent=status?.premium===true?'Mes extras':status?.premium===false?'Premium et extras':'Boutique';
}
function syncExperienceShell(view='member'){
 const publicPage=view==='home',authPage=view==='account';if(typeof syncPlanBadge==='function')syncPlanBadge();
 const more=document.querySelector('.sidebar-more'),audience=accountReady&&!authPage?'member':'visitor';
 if(more&&more.dataset.audience!==audience){more.open=false;more.dataset.audience=audience}
 document.querySelectorAll('[data-discovery-nav]').forEach(el=>el.hidden=audience==='member');
 syncRoleNavigation(authPage);
 document.body.classList.toggle('public-view',publicPage);document.body.classList.toggle('account-gated',authPage);
 document.querySelectorAll('[data-member-nav]').forEach(el=>el.hidden=authPage||!accountReady);
 document.querySelectorAll('[data-visitor-action]').forEach(el=>el.hidden=accountReady||authPage);
 document.querySelectorAll('[data-member-action]').forEach(el=>el.hidden=!accountReady||authPage);
}
function setExperiencePage(p){
 document.body.dataset.page=p;if(typeof MomentoPublicSEO!=='undefined')MomentoPublicSEO.apply(p);else document.title='Momento — '+(experienceTitles[p]||'Vos rencontres');
 const label=document.querySelector('#shellPageLabel');if(label)label.textContent=experienceTitles[p]||'Votre espace';
 document.querySelectorAll('[data-page]').forEach(b=>{const active=b.dataset.page===p;b.classList.toggle('active',active);if(active){b.setAttribute('aria-current','page');const more=b.closest('.sidebar-more');if(more&&!b.closest('[hidden]'))more.open=true}else b.removeAttribute('aria-current')});
 if(!experienceHistory){const hash=experienceRoutes[p],publicPath=typeof MomentoPublicSEO!=='undefined'?MomentoPublicSEO.pages[p]?.path:null,target=publicPath?publicPath+location.search:'/'+location.search+(hash?'#'+hash:'');if(hash!==undefined&&location.pathname+location.search+location.hash!==target)history.pushState(null,'',target)}
}
function homeSection(id){go(({'le-concept':'concept','les-envies':'salon','les-offres':'plans','bientot-en-vrai':'dates'})[id]||'home')}
// Keep a known Momento destination, never an external return URL.
function themedAccountAction(mode,slug){
 if(!MomentoThemes.catalog.some(theme=>theme.slug===slug))return;
 MomentoThemes.select(slug);
 if(accountReady)return go('table');
 pendingMemberPage='table';
 return openAccount(mode);
}
function accountSignInDestination(){
 if(pendingMemberPage==='table')return '/?salon='+encodeURIComponent(MomentoThemes.selected())+'#table-ronde';
 if(pendingMemberPage==='invite'){
  const code=new URLSearchParams(location.search).get('salon');
  if(/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(code))return '/?salon='+code+'#salon-invite';
 }
 const allowed=['hosted','callDemo','friends','videos','shop','profile','bookings','matches','admin'];
 return allowed.includes(pendingMemberPage)?'/#'+experienceRoutes[pendingMemberPage]:'/';
}
function openAccount(mode='signin'){
 if(accountReady&&accountIdentity&&accountProfile&&!accountDeletionPending&&!MomentoAuth.recovering())return go('home');
 return MomentoNavigation.run(mode,()=>{
 if(typeof leaveLiveRoom==='function')leaveLiveRoom();stop();publicView='account';page=mode;setExperiencePage(mode);renderAccountGate();
 if(!accountIdentity&&!MomentoAuth.recovering())MomentoAuth.selectMode(mode);
 app.focus({preventScroll:true});
})}
function homeAccountAction(){if(accountReady)go('salon');else openAccount(MomentoAuth.signupEnabled?.()===true?'signup':'signin')}
const discoveryBound=new WeakSet();
function bindDiscoveryActions(){
 const root=app.firstElementChild;
 const routes=new Set(['home','concept','plans','shop','salon','friends','videos','hosted','audit','privacy']);
 const actions={account:()=>homeAccountAction(),install:()=>installApp()};
 app.querySelectorAll('button[data-discovery-page],button[data-discovery-action]').forEach(button=>{
  if(discoveryBound.has(button))return;
  const route=button.dataset.discoveryPage,action=button.dataset.discoveryAction;
  const run=routes.has(route)?()=>route==='shop'&&accountReady?quickShop():go(route):Object.hasOwn(actions,action)?actions[action]:null;
  if(!run)return;
  discoveryBound.add(button);
  button.addEventListener('click',()=>{
   if(!button.isConnected||!app.contains(button)||app.firstElementChild!==root||button.disabled||button.closest('[hidden],[inert]'))return;
   run();
  });
 });
}
function discoveryTabs(active){return `<nav class="home-view-tabs" aria-label="Découvrir Momento">${[['home','Pour vous'],['concept','Le concept'],['plans','Les formules']].map(([route,label])=>`<button ${active===route?'aria-current="page" class="selected"':''} data-discovery-page="${route}">${label}</button>`).join('')}</nav>`}
function prepareDiscovery(view){if(typeof leaveLiveRoom==='function')leaveLiveRoom();stop();page=view;publicView=view==='home'?'home':'info';syncExperienceShell('home');setExperiencePage(view)}
function publicTourActions(){
 if(accountReady)return '';
 return '<div class="home-actions public-tour-actions"><button class="primary" type="button" data-public-tour>Essayer un tour sans compte <span aria-hidden="true">→</span></button><button class="home-text-action" type="button" data-public-pilot>Démo longue <small>· Musique, 3 min</small></button></div>';
}
function bindPublicTour(){
 app.querySelectorAll('[data-public-tour],[data-public-pilot]').forEach(button=>button.addEventListener('click',()=>openPublicTour(button,button.hasAttribute('data-public-pilot'))));
}
function tourConversation(theme){
 const scenes={
  music:['On danse sur quoi ?','Plutôt soul','Plutôt électro','Un slow sous les étoiles ?','Tu me fais ta playlist pour la route ?'],
  travel:['On s’échappe où ce week-end ?','À la mer','À la montagne','On part assez tôt pour voir le soleil se lever ?','On tente la rando de nuit ?'],
  nearby:['Dimanche, on fait quoi ?','Café en terrasse','Balade','Je connais une terrasse au soleil. Tu prends quoi ?','Je prends les croissants. Tu choisis le chemin ?'],
  culture:['Tu m’emmènes où ce soir ?','Au ciné','Au musée','Tu choisis le film, je prends le pop-corn ?','On invente la vie des gens sur les tableaux ?'],
  astrology:['Tu te fies à quoi en amour ?','Mon intuition','Les petits signes','Et là, elle te dit quoi ?','Un sourire, ça compte ?'],
  sport:['Pour bouger à deux ?','Une danse','Une course','Tu m’apprends ton premier pas ?','Le dernier offre le petit déj ?'],
  profession:['Après le boulot, tu décompresses comment ?','Je cuisine','Je sors','Ton plat signature, c’est quoi ?','Une adresse que tu gardes secrète ?'],
  random:['Tu choisis quoi pour un premier rendez-vous ?','Une surprise','Un classique','Un pique-nique de nuit, ça te tente ?','Un verre à deux, en terrasse ?']
 };
 return Object.hasOwn(scenes,theme)?scenes[theme]:scenes.random;
}
const tourGuests=[
 {name:'Camille',portrait:'/tour-hello.jpg',clip:'/tour-hello.mp4'},
 {name:'Noé',portrait:'/tour-noe.jpg',clip:'/tour-noe.mp4'},
 {name:'Inès',portrait:'/home-portrait-1.jpg'}
];
function tourTable(met,current,premium){
 const seats=tourGuests.map((guest,i)=>{
  const done=met.has(i),active=i===current;
  const label=active?'En duo':done?'Déjà vu':current===null?'Rencontrer':'Passer ici';
  return `<button type="button" class="tour-seat" data-seat="${i}" ${done||active?'disabled':''} ${active?'aria-current="true"':''}><img src="${premium?guest.portrait:'/profile-locked.svg'}" alt=""><b>${guest.name}</b><small>${label}</small></button>`;
 });
 return `<div class="tour-table" role="group" aria-label="Table ronde · profils fictifs">
  ${!premium?'<button type="button" class="tour-coaster" data-tour-photos>Voir les photos<small>✧ Premium</small></button>':'<div class="tour-coaster">Premium<small>3 profils fictifs</small></div>'}
  ${seats.join('')}<div class="tour-seat tour-self"><span aria-hidden="true">♡</span>Vous</div></div>`;
}
function renderTourCall(body,theme,bindStep,guest,loop){
 const scene=tourConversation(theme);
 const [question,a,b,replyA,replyB]=guest===tourGuests[0]?scene:guest===tourGuests[1]?
  (theme==='music'?['Ton concert idéal ?','Festival','Petit club','Au premier rang ou dans la foule ?','Jazz à minuit, ça te tente ?']:['On improvise la suite ?','Surprends-moi','Je choisis','Et si on partait sans carte ?','Je te suis. On va où ?']):
  (theme==='music'?['Tu chantes où ?','Sous la douche','Au karaoké','Tes voisins connaissent le refrain ?','On tente un duo ?']:['On échange un secret ?','Un rêve','Un fou rire','Le mien ? Voir les aurores boréales. Et toi ?','Je ris quand je suis timide. Et toi ?']);
 const portrait=guest.portrait;
 const icon=path=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>';
 body.innerHTML=`<div class="tour-call">
  <div class="tour-scene">
   <video muted playsinline poster="${portrait}" aria-hidden="true"></video>
   <div class="tour-top"><div><small>Démo · ${escapeHTML(MomentoThemes.get(theme).label)}</small><h2 id="publicTourTitle" tabindex="-1">${guest.name}</h2></div>
   <span role="timer" aria-label="Temps d’échange restant"></span></div>
   <div class="tour-speech"><small>1:1 · Profil fictif</small><strong aria-live="polite">${escapeHTML(question)}</strong></div>
  </div>
  <div class="tour-dock">
   <div class="tour-replies"><button type="button">${escapeHTML(a)}</button><button type="button">${escapeHTML(b)}</button></div>
   <div class="tour-modes" role="group" aria-label="Mode de démonstration">
    <button type="button" aria-pressed="true" data-tour-video>${icon('M3 6h12v12H3z M15 10l6-4v12l-6-4')}${guest.clip?'Vidéo':'Portrait'}</button>
    <button type="button" aria-pressed="false" data-tour-audio>${icon('M3 10v4m4-8v12m5-15v18m5-15v12m4-8v4')}Audio</button>
   </div>
   <small role="status">Micro et caméra éteints.</small>
   <div class="tour-decide"><button type="button" data-tour-pass>Passer</button><button type="button" data-tour-end>Faire mon choix →</button></div>
  </div></div>`;
 const call=body.querySelector('.tour-call'),video=call.querySelector('video'),caption=call.querySelector('strong');
 const audioButton=call.querySelector('[data-tour-audio]'),videoButton=call.querySelector('[data-tour-video]');
 const status=call.querySelector('[role=status]'),idle=status.textContent;
 call.style.setProperty('--tour-face','url("'+portrait+'")');
 let generation=0,disposed=false;
 function pause(){
  generation++;video.pause();video.hidden=true;
 }
 function resume(){
  if(disposed||call.hidden||document.hidden||call.classList.contains('is-audio')||!video.hasAttribute('src')||video.error)return;
  const ticket=++generation;
  video.hidden=false;
  video.play()?.catch(()=>{if(ticket===generation)video.hidden=true});
 }
 function mode(audio){
  call.classList.toggle('is-audio',audio);
  audioButton.setAttribute('aria-pressed',String(audio));
  videoButton.setAttribute('aria-pressed',String(!audio));
  status.textContent=audio?'Audio simulé · micro éteint':idle;
  if(audio)pause();else resume();
 }
 bindStep('[data-tour-audio]',()=>mode(true));
 bindStep('[data-tour-video]',()=>mode(false));
 const replies=call.querySelector('.tour-replies');
 [replyA,replyB].forEach((line,i)=>bindStep('.tour-replies button:nth-child('+(i+1)+')',()=>{
  if(replies.dataset.answered)return;
  replies.dataset.answered='yes';
  caption.textContent=line;
  replies.textContent='Vous · '+(i?b:a);
  call.querySelector('[data-tour-end]').focus({preventScroll:true});
 }));
 video.onended=video.onerror=()=>{video.hidden=true};
 video.muted=true;video.loop=loop;
 if(guest.clip&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
  video.src=guest.clip;resume();
 }
 const visibility=()=>{if(document.hidden)pause();else if(!video.ended)resume()};
 document.addEventListener('visibilitychange',visibility);
 return {pause,resume,dispose(){
  disposed=true;document.removeEventListener('visibilitychange',visibility);pause();
 }};
}
function openPublicTour(button,pilot){
 if(accountReady||!button.isConnected||!app.contains(button)||button.closest('[hidden],[inert]')||app.querySelector('.public-tour-dialog'))return;
 button.closest('dialog[open]')?.close();
 const dialog=document.createElement('dialog');dialog.className='lounge-window public-tour-dialog';dialog.setAttribute('aria-labelledby','publicTourTitle');
 dialog.innerHTML='<form method="dialog" class="lounge-window-bar"><span>Bar Momento</span><button aria-label="Fermer">Fermer ×</button></form><section class="public-tour-body"></section>';
 const body=dialog.querySelector('section');
 const met=new Set();
 const premium=false;
 let current,guest;
 const face=()=>'<img class="tour-face" alt="" src="'+guest.portrait+'">';
 let interval,releaseCall;
 const stopTour=()=>{clearInterval(interval);interval=null;releaseCall?.();releaseCall=null};
 dialog.onclose=()=>{stopTour();dialog.remove();if(button.isConnected&&!button.closest('dialog:not([open])'))button.focus({preventScroll:true});else app.querySelector('.lounge-board [aria-pressed="true"]')?.focus({preventScroll:true})};
 const theme=pilot?'music':page==='tablePreview'?MomentoThemes.selected():'music';
 const title='<span class="home-eyebrow">DÉMO · PROFIL FICTIF · '+escapeHTML(MomentoThemes.get(theme).label)+'</span>';
 function bindStep(selector,callback){
  const control=body.querySelector(selector);
  control?.addEventListener('click',()=>{if(control.isConnected&&dialog.open)callback()});
 }
 const shopLink='<button type="button" class="tour-shop" data-tour-shop>Voir la boutique ↗</button>';
 dialog.addEventListener('click',event=>{
  if(!dialog.open||!event.target.closest('[data-tour-shop]'))return;
  dialog.close();
  if(accountReady)quickShop();else go('plans');
 });
 function joinTour(mode){
  dialog.close();
  themedAccountAction(mode,theme);
 }
 function showBenefit(kind,trigger){
  if(dialog.querySelector('.tour-benefit'))return;
  const photos=kind==='photos',signup=!accountReady&&MomentoAuth.signupEnabled?.()===true;
  const panel=document.createElement('section');
  panel.className='tour-benefit';
  panel.innerHTML=`<span class="home-eyebrow">DÉMO · MOMENTO PREMIUM</span>
   ${photos?`<h2 tabindex="-1" id="tourBenefitTitle">3 participants fictifs</h2>
   <div class="tour-gallery">${tourGuests.map(p=>`<figure><img alt="" src="${p.portrait}"><figcaption>${p.name}</figcaption></figure>`).join('')}</div>
   <p>Avec Premium, voyez les photos disponibles avant le premier duo.</p>`:
   `<img class="tour-face" src="${guest.portrait}" alt="">
   <h2 tabindex="-1" id="tourBenefitTitle">Encore 3 minutes à deux ?</h2>
   <p>Après un match, proposez un aparté. Il faut deux accords. Inclus avec Premium ou accessible à l’unité.</p>`}
   <small>Aucun achat réel · ${shopLink}</small>
   <button type="button" class="primary" data-benefit-account>${accountReady?'Préparer mes envies':signup?'Créer mon compte gratuit':'Se connecter'}</button>
   ${signup?'<button type="button" class="home-text-action" data-benefit-login>J’ai déjà un compte</button>':''}
   <button type="button" class="secondary" data-benefit-back>Continuer la démo</button>`;
  const bar=dialog.querySelector('.lounge-window-bar');
  body.hidden=true;bar.hidden=true;
  dialog.append(panel);dialog.setAttribute('aria-labelledby','tourBenefitTitle');
  panel.querySelector('h2').focus();
  function back(){
   dialog.removeEventListener('cancel',cancel);
   panel.remove();body.hidden=false;bar.hidden=false;
   dialog.setAttribute('aria-labelledby','publicTourTitle');
   trigger.focus({preventScroll:true});
  }
  function cancel(event){event.preventDefault();back()}
  dialog.addEventListener('cancel',cancel);
  panel.addEventListener('click',event=>{
   if(!panel.isConnected||!dialog.open)return;
   if(event.target.closest('[data-benefit-back]'))back();
   else if(event.target.closest('[data-benefit-account]'))joinTour(signup?'signup':'signin');
   else if(event.target.closest('[data-benefit-login]'))joinTour('signin');
  });
 }
 function bindPhotos(){
  const button=body.querySelector('[data-tour-photos]');
  bindStep('[data-tour-photos]',()=>showBenefit('photos',button));
 }
 function countdown(end,done,duration=end-Date.now()){
  const timer=body.querySelector('[role="timer"]');
  function tick(){
   if(!dialog.isConnected||!dialog.open){stopTour();return}
   const left=Math.ceil((end-Date.now())/1000);
   if(left<=0){stopTour();done();return}
   const label=Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
   if(timer.textContent!==label){
    timer.textContent=label;
    timer.style.setProperty('--remaining',Math.min(100,left*100000/duration)+'%');
   }
  }
  interval=setInterval(tick,250);
  tick();
 }
 function showResult(expired=false){
  stopTour();
  met.add(current);
  const accountLabel=accountReady?'Préparer mes envies':MomentoAuth.signupEnabled?.()===true?'Créer mon compte':'Se connecter';
  const next=!pilot&&met.size<tourGuests.length;
  const heading=next?'Qui voulez-vous rencontrer ?':pilot?'Tour terminé.':'Fin de la soirée';
  const note=expired?'Temps écoulé. Sans réponse, vous passez sans envoyer de « J’aime ».':next?'Choisissez une place à la table.':pilot?'Vous avez passé ce tour.':'Vous avez rencontré les trois profils fictifs.';
  body.innerHTML=(next?title.replace('PROFIL FICTIF','PROFILS FICTIFS'):title)+(next?'':face())+'<h2 id="publicTourTitle" tabindex="-1">'+heading+'</h2><p>'+note+'</p>'+
   (next?tourTable(met,null,premium):'')+
   '<div class="home-actions"><button class="primary" type="button" data-tour-account>'+accountLabel+'</button><button class="home-text-action" type="button" data-tour-replay>Rejouer depuis le début</button></div><small>Aucun choix n’a été envoyé ni enregistré.</small>'+(next?'':shopLink);
  body.querySelector('h2').focus();
  bindPhotos();
  if(next)tourGuests.forEach((_,i)=>bindStep('[data-seat="'+i+'"]',()=>{if(!met.has(i))startTour(i)}));
  bindStep('[data-tour-replay]',()=>{met.clear();startTour()});
  bindStep('[data-tour-account]',()=>joinTour(MomentoAuth.signupEnabled?.()===true?'signup':'signin'));
 }
 function showMatch(){
  const signup=MomentoAuth.signupEnabled?.()===true;
  const next=pilot?-1:tourGuests.findIndex((_,i)=>i!==current&&!met.has(i));
  body.innerHTML=title+face()+'<h2 id="publicTourTitle" tabindex="-1">Match avec '+guest.name+' !</h2>'+
   '<p>'+guest.name+' a aussi choisi « J’aime ». Après un match, vous pouvez proposer un deuxième rendez-vous.</p>'+
   '<small>Démo : ce match ne sera pas enregistré.</small>'+
   '<div class="home-actions"><button class="primary" type="button" data-match-account>'+(signup?'Créer mon profil gratuitement':'Se connecter')+'</button>'+
   (next<0?'':'<button class="secondary" type="button" data-match-next>Continuer avec '+tourGuests[next].name+' →</button>')+
   '<button class="home-text-action" type="button" data-tour-meet>'+(next<0?'Voir le bilan':'Revoir la table')+'</button></div>';
  bindStep('[data-match-account]',()=>joinTour(signup?'signup':'signin'));
  bindStep('[data-match-next]',()=>{met.add(current);startTour(next)});
  if(!premium){
   body.insertAdjacentHTML('beforeend','<button type="button" class="tour-extend" data-tour-extend>Prolonger · +3 min <span>✧ Premium</span></button>');
   const extend=body.querySelector('[data-tour-extend]');
   bindStep('[data-tour-extend]',()=>showBenefit('extend',extend));
  }
  body.querySelector('h2').focus();bindStep('[data-tour-meet]',()=>showResult());
 }
 function passTour(index,offset=0){
  if(pilot)return showResult();
  met.add(current);
  const next=index??tourGuests.findIndex((_,i)=>!met.has(i));
  if(next<0)return showResult();
  const previous=guest.portrait;
  stopTour();
  startTour(next);
  if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
  const scene=body.querySelector('.tour-scene');
  if(!scene.animate)return;
  const distance=(offset>0?1:-1)*scene.clientWidth;
  const old=document.createElement('div');
  old.className='tour-departing';
  old.style.backgroundImage='url("'+previous+'")';
  scene.parentElement.append(old);
  const timing={duration:280,easing:'cubic-bezier(.22,.72,.24,1)'};
  const move=x=>({transform:'translateX('+x+'px)'});
  scene.animate([move(offset-distance),move(0)],timing);
  old.animate([move(offset),move(distance)],timing).onfinish=()=>old.remove();
 }
 function showChoice(at){
  stopTour();
  const deadline=at+15000;
  const expire=()=>showResult(true);
  if(pilot&&Date.now()>=deadline)return expire();
  body.innerHTML=title+face()+'<h2 id="publicTourTitle" tabindex="-1">Envie de revoir '+guest.name+' ?</h2><p>Choix privé · Deux « J’aime » pour un match.</p>'+
   (pilot?'<p>15 secondes pour choisir. Sans réponse, vous passez.</p><p class="public-tour-clock" role="timer" aria-label="Temps de choix restant"></p>':'<p>Prenez votre temps.</p>')+
   '<div class="home-actions"><button type="button" class="primary" data-tour-like>J’aime</button><button type="button" class="secondary" data-tour-pass>Passer</button></div>';
  body.querySelector('h2').focus();
  bindStep('[data-tour-like]',()=>{
   if(pilot&&Date.now()>=deadline)return expire();
   stopTour();showMatch();
  });
  bindStep('[data-tour-pass]',()=>passTour());
  if(pilot)countdown(deadline,expire);
 }
 function startTour(index=0){
  current=index;guest=tourGuests[index];
  dialog.dataset.tourActive='';
  let end=Date.now()+(pilot?180000:20000);
  const release=renderTourCall(body,theme,bindStep,guest,!pilot);
  const call=body.querySelector('.tour-call');
  const bar=dialog.querySelector('.lounge-window-bar');
  let toggle,pausedAt;
  if(!pilot){
   const scene=call.querySelector('.tour-scene');
   call.querySelector('[data-tour-pass]').textContent='↔ Passer';
   const frame=document.createElement('div');
   frame.className='tour-swipe-frame';
   scene.replaceWith(frame);frame.append(scene);
   scene.classList.add('tour-swipe');
   let drag;
   scene.addEventListener('pointerdown',event=>{
    if(drag||!event.isPrimary||event.button!==0)return;
    scene.setPointerCapture(event.pointerId);
    drag={id:event.pointerId,x:event.clientX,y:event.clientY};
   });
   scene.addEventListener('pointermove',event=>{
    if(drag?.id!==event.pointerId)return;
    const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
    if(Math.abs(dx)>Math.abs(dy)&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
     scene.style.transform='translateX('+dx+'px)';
   });
   function resetDrag(){
    drag=null;scene.style.transform='';
   }
   scene.addEventListener('lostpointercapture',resetDrag);
   scene.addEventListener('pointercancel',resetDrag);
   scene.addEventListener('pointerup',event=>{
    if(drag?.id!==event.pointerId)return;
    const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
    resetDrag();
    if(!call.isConnected||call.hidden||!dialog.open||Date.now()>=end)return;
    if(Math.abs(dx)>Math.max(46,scene.clientWidth*.17)&&Math.abs(dx)>1.5*Math.abs(dy))passTour(undefined,dx);
   });
   toggle=document.createElement('button');
   toggle.type='button';toggle.className='tour-map-toggle';
   toggle.innerHTML=tourGuests.map((p,i)=>'<img alt="" src="'+(premium?p.portrait:'/profile-locked.svg')+'">').join('')+'<span>Voir la table · '+(met.size+1)+'/3</span>';
   bar.querySelector('span').hidden=true;bar.prepend(toggle);
   const label=toggle.querySelector('span'),initial=label.textContent;
   toggle.setAttribute('aria-expanded','false');
   toggle.addEventListener('click',()=>{
    if(!toggle.isConnected||!dialog.open||(!call.hidden&&Date.now()>=end))return;
    const map=body.querySelector('.tour-map');
    if(map){
     end+=Date.now()-pausedAt;map.remove();call.hidden=false;release.resume();
     label.textContent=initial;toggle.setAttribute('aria-expanded','false');toggle.focus();
     countdown(end,()=>showChoice(end),20000);return;
    }
    label.textContent='Retour au duo';
    pausedAt=Date.now();clearInterval(interval);release.pause();
    call.hidden=true;toggle.setAttribute('aria-expanded','true');
    body.insertAdjacentHTML('beforeend','<div class="tour-map"><h2 tabindex="-1">Table ronde</h2><small>Profils fictifs · Chrono en pause</small>'+tourTable(met,current,premium)+'<button class="primary" type="button" data-tour-resume>Retrouver '+guest.name+'</button></div>');
    body.querySelector('.tour-map h2').focus();
    bindPhotos();
    tourGuests.forEach((_,i)=>{
     if(i!==current&&!met.has(i))bindStep('[data-seat="'+i+'"]',()=>passTour(i));
    });
    bindStep('[data-tour-resume]',()=>toggle.click());
   });
  }
  releaseCall=()=>{release.dispose();toggle?.remove();bar.querySelector('span').hidden=false};
  body.querySelector('h2').focus();
  bindStep('[data-tour-end]',()=>showChoice(Math.min(end,Date.now())));
  bindStep('[data-tour-pass]',()=>passTour());
  countdown(end,()=>showChoice(end));
 }
 app.append(dialog);
 if(pilot){
  body.innerHTML='<span class="home-eyebrow">MOMENTO · SOIRÉE PILOTE</span><h2 id="publicTourTitle">Musique à 19 h</h2><p>Une seule table, environ 20 places, à 19 h (Paris). La date reste à confirmer et les alertes par e-mail ne sont pas ouvertes. Aucune réservation pour le moment.</p><p>Essayez le rythme proposé avec Camille, un profil fictif : 3 minutes pour discuter, puis 15 secondes pour choisir en privé.</p><button class="primary" type="button" data-tour-pilot-start>Tester le format · 3 min + 15 s</button>';
  bindStep('[data-tour-pilot-start]',startTour);
 }
 dialog.showModal();
 if(!pilot)startTour();
}
let favoriteVisit=null;
function visitThemes(){
 if(!favoriteVisit||favoriteVisit.owner!==accountReference||favoriteVisit.epoch!==accountEpoch)
  favoriteVisit={owner:accountReference,epoch:accountEpoch,slugs:new Set()};
 return favoriteVisit.slugs;
}
function memberWelcome(){
 const name=escapeHTML(accountProfile?.name||'');
 app.innerHTML=`<div class="discover-page member-welcome">
  <section class="welcome-card"><span class="home-eyebrow">MON ESPACE</span>
   <h1>Bonjour${name?' '+name:''} !</h1>
   <div data-welcome-booking aria-live="polite">Les rencontres entre membres se préparent. Découvrez les ambiances du Bar.</div>
   <div class="home-actions"><button class="primary" data-discovery-action="account">Voir les salons →</button><button class="secondary" data-discovery-page="hosted">Mes rendez-vous</button></div>
   ${accountPersistence==='supabase'?'<details class="welcome-activity"><summary>Demandes et invitations du compte</summary><div data-activity-list aria-live="polite"></div></details>':'<button class="home-text-action" data-discovery-page="videos">Mes invitations</button>'}
  </section>
  <nav class="welcome-favorites" aria-label="Thèmes favoris de cette visite"></nav>
  <section class="home-envies" aria-labelledby="homeEnvies"><div class="home-envies-heading"><span>Bar Momento · Démonstration</span><h2 id="homeEnvies">Quelle ambiance <em>aujourd’hui ?</em></h2></div>${MomentoThemes.tiles('homeThemeOpen')}</section>
 </div>`;
 bindDiscoveryActions();MomentoThemes.bindTiles(app,homeThemeOpen);
 const saved=app.querySelector('.welcome-favorites');
 for(const slug of visitThemes()){
  const button=document.createElement('button');
  button.type='button';button.className='secondary';button.textContent='♥ '+MomentoThemes.get(slug).label;
  button.addEventListener('click',()=>{if(button.isConnected&&accountReady&&visitThemes().has(slug))homeThemeOpen(slug)});
  saved.append(button);
 }
 welcomeBooking(app.querySelector('[data-welcome-booking]'));
 const activity=app.querySelector('.welcome-activity');
 if(activity)welcomeActivity(activity);
}
function renderHome(connectionError=''){return MomentoNavigation.run('home',()=>{
 prepareDiscovery('home');if(accountReady)return memberWelcome();
 const signupReady=MomentoAuth.signupEnabled?.()===true,authKnown=MomentoAuth.initialized?.()!==false;
 app.innerHTML=`<div class="discover-page">${discoveryTabs('home')}
 <section class="home-hero home-entry home-cinema" aria-labelledby="homeTitle"><div class="home-hero-copy"><span class="home-eyebrow">LE SPEED DATING, À VOTRE FAÇON</span><h1 id="homeTitle">Des rencontres. <br>De vraies <em>conversations.</em></h1><p class="home-entry-availability">Démo disponible · rencontres réelles à venir</p><p>Un thème, un tête-à-tête en audio ou en vidéo. À vous de choisir la suite.</p>${publicTourActions()}<details class="tour-guide"><summary>Comment ça marche ?</summary>
 <ol class="home-entry-steps" aria-label="Comment se passe une rencontre"><li><b>01</b><strong>Un salon</strong></li><li><b>02</b><strong>Un duo</strong></li><li><b>03</b><strong>Votre choix</strong></li></ol>
 <button class="home-text-action" data-discovery-page="concept">Voir le concept <span aria-hidden="true">→</span></button></details>
 <div class="home-entry-reassurance theme-facts">${MomentoThemes.hint('audio','La démo n’utilise ni votre micro ni votre caméra.','Démo sans micro ni caméra')}</div></div>
 <div class="home-film"><img src="/home-lounge.jpg" width="1280" height="720" alt="" decoding="async"><video hidden muted loop playsinline preload="none" poster="/home-lounge.jpg" data-src="/home-lounge.mp4" width="1280" height="720" aria-hidden="true" tabindex="-1"></video><small class="home-entry-illustration">Illustration · aucun appel en cours</small><button hidden type="button" class="home-brand-toggle" aria-label="Mettre en pause la vidéo">Pause</button></div></section>
 ${connectionError?'<p class="home-connection-note" role="status">Votre connexion au compte est momentanément indisponible.</p>':''}
 <section class="home-envies" aria-labelledby="homeEnvies"><div class="home-envies-heading"><span>Bar Momento</span><h2 id="homeEnvies">Quelle ambiance <em>ce soir ?</em></h2></div>${MomentoThemes.tiles('homeThemeOpen')}</section><p class="home-account-note">${!authKnown?'Démo sans compte.':signupReady?'Un compte gratuit pour retrouver votre espace.':'Connexion disponible · inscriptions momentanément fermées'}</p><button class="home-text-action" data-discovery-action="account">${signupReady?'Créer mon compte':'Se connecter'}</button></div>`;
 bindDiscoveryActions();bindPublicTour();MomentoThemes.bindTiles(app,homeThemeOpen);
 if(typeof MomentoHomeMotion!=='undefined')MomentoHomeMotion.mount(app.querySelector('.home-film'));
})}
function renderDiscovery(view){
 prepareDiscovery(view);
 if(view==='privacy')return renderPrivacyPanel(liveGeneration);
 const signupReady=MomentoAuth.signupEnabled?.()===true;
 if(view==='concept'){app.innerHTML=`<div class="discover-page concept-page">${discoveryTabs(view)}<section class="home-concept"><div class="home-section-heading"><span class="home-eyebrow">FAITES PLACE À LA RENCONTRE</span><h1>Un salon, deux voix.<br><em>Et si ça collait ?</em></h1><p>${accountReady?'Choisissez un salon et préparez vos envies avant le premier duo.':'Essayez un duo de 20 secondes ou prenez 3 minutes dans la démo Musique.'}</p></div><div class="home-steps"><article><span class="home-step-number">01</span><span class="home-step-symbol" aria-hidden="true">✧</span><h2>Trouvez votre point commun.</h2><p>Une ville, la musique, les voyages… Découvrez un salon avant d’y entrer. L’aperçu ne consomme aucune entrée.</p></article><article><span class="home-step-number">02</span><span class="home-step-symbol" aria-hidden="true">◷</span><h2>Osez le premier bonjour.</h2><p>Discutez à deux, en audio ou en vidéo selon votre formule.${accountReady?'':' Dans la démo, imaginez votre réponse sans micro ni caméra.'}</p></article><article><span class="home-step-number">03</span><span class="home-step-symbol" aria-hidden="true">♡</span><h2>Envie de vous revoir ?</h2><p>Choisissez en privé « J’aime » ou « Passer ». Seuls deux « J’aime » créent un match. Vous pouvez alors proposer de vous revoir.</p></article></div>${publicTourActions()}</section><details class="tour-guide"><summary>Voir les commandes et les durées des tours</summary>${typeof callInterfaceSample==='function'?callInterfaceSample():''}<div class="concept-bottom"><div><b>Dans la répétition membre</b><p>Le format dépend de la capacité : 5 min 30 à 20 places, 2 min 30 à 50 ou 100 places. Les 30 secondes suivantes servent à choisir en privé.</p></div></div></details><div class="home-actions"><button class="primary" data-discovery-action="account">${accountReady?'Découvrir mes salons':signupReady?'Créer mon compte':'Se connecter'} ↗</button></div></div>`;bindDiscoveryActions();bindPublicTour();return}
 const money=n=>(n/100).toLocaleString('fr-FR',{style:'currency',currency:'EUR'}),catalog=MomentoShop.catalog;
 app.innerHTML=`<div class="discover-page plans-page">${discoveryTabs(view)}<section class="home-pricing"><div class="home-section-heading"><span class="home-eyebrow">À VOTRE RYTHME</span><h1>Gratuit ou Premium ?<br><em>À vous de choisir.</em></h1><p>Tarifs indicatifs · aucun achat réel disponible.</p></div><div class="home-plan-grid"><article class="home-plan"><span class="home-plan-label">POUR DÉCOUVRIR</span><h2>Momento gratuit</h2><div class="home-price">0 €</div><ul><li>Aperçu des salons sans consommer d’entrée</li><li>Une entrée gratuite par jour, heure de Paris</li><li>Micro inclus ; caméra avec Premium pour les hommes</li><li>Demandes d’ami et choix réciproques</li></ul><p>Une sortie volontaire consomme l’entrée du jour.</p><button class="secondary wide" data-discovery-action="account">${accountReady?'Découvrir les salons':signupReady?'Créer mon compte':'Se connecter'}</button></article><article class="home-plan home-plan-featured"><span class="home-plan-label">PLUS DE PLACE AU FEELING</span><h2>Momento Premium <span aria-hidden="true">✧</span></h2><div class="home-price">${money(catalog.month.cents)} <small>/ mois</small></div><ul><li>Tous les salons pendant l’abonnement actif</li><li>Audio et vidéo au choix</li><li>Photos des participants dans les salons</li><li>Entrées et réentrées sans plafond quotidien</li><li>Échanges privés après accord réciproque</li><li>Un salon de 20 places à créer tous les 30 jours</li><li>Résiliation du renouvellement à tout moment</li></ul><p>Annuel : ${money(catalog.year.cents)} en une fois. Découverte : ${money(catalog.week.cents)} pour 7 jours, sans renouvellement automatique.</p><button class="primary wide" data-discovery-page="shop">${accountReady?'Voir la boutique de démonstration':'Se connecter pour explorer la boutique'} ↗</button></article></div><p class="home-price-note">Tarifs TTC. Accès selon les places disponibles. Entrées et échanges privés également disponibles à l’unité dans le catalogue. </p><details class="tour-guide"><summary>Organiser un salon</summary><p>20 places à 6,90 €, 50 à 12,90 € ou 100 à 24,90 €.</p></details></section></div>`;
 bindDiscoveryActions();
}
async function renderPrivacyPanel(generation){
 try{
  const response=await fetch('/confidentialite.html',{credentials:'same-origin',cache:'no-store'});if(!response.ok)throw Error();const html=await response.text();
  if(generation!==liveGeneration||page!=='privacy')return;
  const source=new DOMParser().parseFromString(html,'text/html'),copy=source.querySelector('.legal-copy'),nav=source.querySelector('.legal-nav'),notice=source.querySelector('.legal-intro .notice');if(!copy||!nav||!notice)throw Error();
  app.innerHTML=`<section class="privacy-panel"><div class="privacy-heading"><div><span class="home-eyebrow">VOTRE CONFIANCE COMPTE</span><h1>Confidentialité & règles.</h1></div><a class="secondary" href="/confidentialite.html" target="_blank" rel="noopener">Ouvrir à part ↗</a></div><p>Votre profil et vos images sont liés à votre compte. Vos choix de démonstration restent sur cet appareil. Retrouvez la double authentification et l’export de vos données dans Mon profil → Sécurité et compte.</p><div class="notice">${notice.innerHTML}</div><div class="legal-grid">${nav.outerHTML}${copy.outerHTML}</div></section>`;
  const panel=app.querySelector('.privacy-panel');
  panel.querySelectorAll('a[href="/"],a[href^="#"]').forEach(link=>{
   const href=link.getAttribute('href'),target=href==='/'?null:[...panel.querySelectorAll('[id]')].find(node=>node.id===href.slice(1));
   link.addEventListener('click',event=>{
    event.preventDefault();
    if(generation!==liveGeneration||page!=='privacy'||!panel.isConnected||!app.contains(panel)||!panel.contains(link)||link.closest('[hidden],[inert]'))return;
    if(href==='/'){go('home');return}
    if(!target?.isConnected||!panel.contains(target)||target.closest('[hidden],[inert]'))return;
    app.scrollTop=Math.max(0,app.scrollTop+target.getBoundingClientRect().top-app.getBoundingClientRect().top-16);
   });
  });
 }catch{if(generation===liveGeneration&&page==='privacy')app.innerHTML='<section class="prepared-page"><h1>Confidentialité & règles.</h1><p role="alert">Le document est momentanément indisponible. Réessayez ou ouvrez sa version complète.</p><div class="home-actions"><button class="primary" data-discovery-page="privacy">Réessayer</button><a class="secondary" href="/confidentialite.html">Ouvrir le document ↗</a></div></section>'}
 bindDiscoveryActions();
}
function renderPreparedPage(p){
 const content={events:['Les premiers salons se préparent.','Les sessions entre de vrais membres ne sont pas encore ouvertes. Retrouvez le catalogue des salons et la démonstration dans votre espace.','Découvrir les salons','salon','◷'],bookings:['Votre agenda commence ici.','Aucune réservation réelle n’est disponible. Vous retrouverez ici vos sessions lorsque les rencontres seront ouvertes.','Explorer le format','salon','◷'],matches:['Une envie, des deux côtés.','Les matchs apparaîtront ici après des rencontres et choix réciproques. Vos amis et invitations sont déjà enregistrés dans votre espace personnel.','Retrouver mes liens','friends','♡'],admin:['L’espace organisateur se prépare.','Les comptes, salons, amis, invitations et signalements disposent de données persistantes. L’interface de gestion, les appels réels et les paiements restent à finaliser.','Voir l’état du projet','audit','✦']}[p];
 if(!content)return false;
 const [title,copy,label,target,icon]=content;
 app.innerHTML=`<section class="prepared-page"><span class="home-eyebrow">VOTRE ESPACE MOMENTO</span><div class="prepared-icon" aria-hidden="true">${icon}</div><h1>${title}</h1><p>${copy}</p><div class="home-actions"><button class="primary" data-discovery-page="${target}">${label} ↗</button><button class="secondary" data-discovery-page="home">Retour à l’accueil</button></div><aside>En préparation · aucune session réelle ni vente activée</aside></section>`;bindDiscoveryActions();return true;
}
window.addEventListener('popstate',()=>{if(location.hash&&!Object.values(experienceRoutes).includes(location.hash.slice(1)))return;experienceHistory=true;try{go(experiencePageFromURL())}finally{experienceHistory=false}});
function renderPhysicalPreview(){app.innerHTML=`<section class="home-physical physical-full"><div><span class="home-eyebrow">BIENTÔT, À LA MÊME TABLE</span><h1>Un match en ligne.<br><em>Un dîner à deux ?</em></h1><p>Vous avez envie de vous revoir ? Imaginez la suite autour d’un dîner, d’un café en terrasse ou d’un concert de votre groupe préféré.</p><span class="home-soon">Dates et lieux à confirmer · Réservations fermées</span><button class="secondary" data-discovery-page="home">Découvrir le format en ligne ↗</button></div><div class="home-coffee" aria-hidden="true"><span>♡</span><i></i><b>À suivre…</b></div></section><section class="release-card"><h2>Et si on se rencontrait directement à table ?</h2><p>Momento imagine aussi des soirées de speed dating dans des cafés et restaurants. Quelques minutes à deux entre les plats, puis chacun choisit en privé qui il aimerait revoir.</p><button class="text-button" data-discovery-page="audit">Voir les prochaines étapes →</button></section>`;bindDiscoveryActions()}
function renderProjectStatus(){const signupReady=MomentoAuth.signupEnabled?.()===true;app.innerHTML=`<section class="profile-page-heading"><span class="home-eyebrow">MOMENTO PREND FORME</span><h1>Des étapes claires.<br><em>De futurs vrais bonjours.</em></h1><p>Voici ce que vous pouvez utiliser aujourd’hui et ce qui se prépare encore.</p></section><div class="home-release"><span class="home-release-icon" aria-hidden="true">✦</span><div><b>${signupReady?'Les comptes sont ouverts.':'Les nouvelles inscriptions sont momentanément fermées.'}</b><p>L’inscription par e-mail et mot de passe ${signupReady?'est disponible':'est momentanément fermée sur ce site'}. Les rencontres réelles et les achats restent fermés.</p></div></div><section class="release-grid"><article class="release-card"><span class="badge">Compte et profil · ${signupReady?'disponibles':'préparés'}</span><h2>Votre espace personnel.</h2><p>Inscription simple par e-mail et mot de passe, profil, photo, décor vidéo, export et suppression sont reliés à votre compte. Aucun compte ChatGPT n’est nécessaire.</p><p>Votre adresse n’est pas vérifiée. La récupération par e-mail n’est pas disponible pour le moment.</p></article><article class="release-card"><span class="badge">Salons et liens · enregistrés</span><h2>Des liens qui vous suivent.</h2><p>Le catalogue affiche les vrais salons publiés, avec filtres et aperçu gratuit. Amis, demandes et invitations sont enregistrés dans la base et accessibles depuis votre compte.</p><p>Chaque ajout exige un accord réciproque. Blocages et signalements sont conservés. Les appels et entrées restent fermés ; la démonstration est un parcours séparé avec profils fictifs.</p></article><article class="release-card"><span class="badge">Audio et vidéo · prochaine étape</span><h2>Choisir votre façon d’échanger.</h2><p>Les invitations audio ou vidéo entre amis expirent après 24 heures. Accepter ne lance aucun appel et ne consomme aucun crédit.</p><p>Les appels réels, la qualité sur téléphone et les rotations entre participants restent à valider.</p></article><article class="release-card"><span class="badge">Boutique · aucun débit réel</span><h2>Une offre à découvrir.</h2><p>Une entrée gratuite par jour, des extras et Premium sans plafond quotidien d’entrées pendant la période active. Les tarifs prévus sont les mêmes pour tous les genres.</p><p>Les formules peuvent être explorées en démonstration. Les paiements, droits et remboursements réels doivent encore être validés.</p></article></section><section class="release-card"><span class="home-eyebrow">LA SUITE</span><h2>Du premier compte à l’ouverture.</h2><ol class="release-steps"><li><b>Valider les échanges.</b> Appels audio/vidéo, consentement et rotations chronométrées.</li><li><b>Préparer la modération.</b> Gestion des salons, signalements, suspensions et support.</li><li><b>Tester l’expérience.</b> Parcours sur téléphone et ordinateur, conditions, sauvegardes et exploitation avant ouverture.</li></ol><div class="home-actions"><button class="primary" data-discovery-page="home">Revenir à l’accueil ↗</button><button class="secondary" data-discovery-action="install">La version mobile</button><a class="home-text-action" href="/confidentialite.html">Confidentialité et règles →</a></div></section>`;bindDiscoveryActions()}

function homeThemeOpen(slug){MomentoThemes.select(slug);if(slug==='nearby'&&accountReady)return go('table');return Promise.resolve(go('tablePreview')).then(()=>{if(page==='tablePreview'&&MomentoThemes.selected()===slug)tablePreviewTheme(slug)})}

// Keep the original controls mounted: changing sections must not discard a draft.
function sectionPicker(anchor,label,groups){
 const nav=document.createElement('div');
 nav.className='section-picker';
 nav.setAttribute('role','group');nav.setAttribute('aria-label',label);
 anchor.before(nav);
 const options=groups.filter(([,nodes])=>nodes.some(Boolean));
 function choose(index){
  options.forEach(([,nodes],i)=>{
   nav.children[i].setAttribute('aria-pressed',String(i===index));
   for(const node of nodes)if(node)node.hidden=i!==index;
  });
 }
 for(const [i,[name]] of options.entries()){
  const button=document.createElement('button');
  button.type='button';button.textContent=name;
  button.addEventListener('click',()=>choose(i));
  nav.append(button);
 }
 choose(0);
}
function profileSections(){
 const form=app.querySelector('#profileForm');
 if(form)bindProfilePreview(form);
 const photo=app.querySelector('.profile-photo-card'),background=app.querySelector('.profile-background-card');
 const appearance=app.querySelector('.profile-appearance');
 const palette=app.querySelector('.palette-settings'),account=app.querySelector('.account-controls');
 if(!form||!appearance||!photo||!background||!account)return;
 appearance.classList.add('profile-compact');
 sectionPicker(palette||appearance,'Mon profil',[
  ['Profil et envies',[photo,form]],['Apparence',[background,palette]],['Sécurité et compte',[account]]
 ]);
}

// No background polling or persisted reservation data. The invitation is re-read on open.
async function welcomeBooking(node){
 const owner=accountReference,epoch=accountEpoch,generation=liveGeneration;
 const current=()=>node.isConnected&&page==='home'&&accountReady&&owner===accountReference&&epoch===accountEpoch&&generation===liveGeneration;
 if(!current()||accountPersistence!=='supabase')return;
 try{
  const data=await api('/hosted/joined');
  if(!current())return;
  const room=data.items.find(r=>r.registration==='confirmed'&&Date.parse(r.opensAt)<Date.parse(r.closesAt)&&Date.parse(r.closesAt)>Date.now());
  if(!room){
   if(data.hasMore)node.textContent='Retrouvez toutes vos réservations dans Mes rendez-vous.';
   else if(data.items.some(r=>r.registration==='waiting'))node.textContent='En liste d’attente · aucune place confirmée pour le moment.';
   return;
  }
  const link=document.createElement('button');
  link.type='button';link.className='secondary';link.dataset.resumeBooking='';
  link.textContent='Retrouver ce salon →';
  link.addEventListener('click',()=>{
   if(!current()||!link.isConnected)return;
   if(Date.parse(room.closesAt)<=Date.now())go('hosted');
   else hostedOpenInvitation(room.id);
  });
  const title=document.createElement('strong');
  title.textContent=room.title;
  node.className='welcome-booking';
  node.replaceChildren(room.isTest?'Salon de test · place confirmée':'Place confirmée',title,when(room.opensAt),link);
 }catch{
  if(current())node.textContent='Agenda indisponible. Consultez Mes rendez-vous pour réessayer.';
 }
}

function welcomeActivity(panel){
 const epoch=accountEpoch,owner=accountReference,generation=liveGeneration;
 let sequence=0;
 const current=()=>panel.isConnected&&page==='home'&&accountReady&&owner===accountReference&&epoch===accountEpoch&&generation===liveGeneration;
 panel.addEventListener('toggle',async()=>{
  const ticket=++sequence,body=panel.querySelector('[data-activity-list]');
  body.replaceChildren();
  if(!panel.open||!current())return;
  const entries=[['requests','Demandes d’amitié','friends'],['invitations','Invitations à deux','videos']];
  body.textContent='Actualisation…';
  const results=await Promise.allSettled(entries.map(([kind])=>api('/community/page?kind='+kind+'&direction=incoming')));
  if(!current()||ticket!==sequence||!panel.open)return;
  body.replaceChildren();
  if(results.some(r=>r.reason?.status===401||r.reason?.status===403)){body.textContent='Reconnectez-vous pour voir vos demandes.';return}
  entries.forEach(([kind,label,route],i)=>{
   const data=results[i].value,button=document.createElement('button');
   const count=Array.isArray(data?.items)?data.items.filter(row=>row.outgoing===false&&(kind==='requests'||row.status==='pending'&&Date.parse(row.expires_at)>Date.now())).length:null;
   button.textContent=label+' · '+(count===null?'indisponible':data.hasMore?'voir la liste':count);
   button.className='secondary';button.type='button';
   button.addEventListener('click',async()=>{
    if(!current()||!button.isConnected)return;
    await go(route);
    if(epoch!==accountEpoch||owner!==accountReference||page!==route)return;
    if(kind==='invitations'){
     const direction=app.querySelector('#communityFilters select[name="direction"]');
     if(direction){direction.value='incoming';direction.dispatchEvent(new Event('input',{bubbles:true}))}
    }else app.querySelector('[data-kind="requests"][data-direction="incoming"]')?.click();
   });
   body.append(button);
  });
 });
}
