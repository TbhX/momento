/* A guided, local call rehearsal. No remote call, bank debit or real entitlement. */
let callDemoFlow=null;
const callDemoLabels={continue:'Prolonger 3 minutes',friend:'Ajouter en ami',date:'Second rendez-vous · 15 min'};
function callDemoAlive(f){return callDemoFlow===f&&accountReady&&salonOwner===f.owner}
function callDemoNow(f){return f.wallStart+Math.max(0,performance.now()-f.monotonicStart)}
function callDemoSave(f){if(!callDemoAlive(f))return;if(['date','vote','private','continued'].includes(f.state.phase)){f.summarySeen??=new Set();f.summarySeen.add(f.state.personId)}if(f.table&&f.state.phase!=='preview')for(const id of f.state.seen||[])MomentoSalon.markTableMet(salonState,f.table.eventKey,id);salonState.conversation=f.state;salonSave()}
function callDemoReleaseDevice(f,kind){f.deviceGeneration[kind]++;f.pending[kind]=false;clearTimeout(f.deviceTimers[kind]);const prepared=f.devices[kind];delete f.devices[kind];if(prepared){prepared.disposeControls?.();for(const track of prepared.rawStream.getTracks())track.onended=null;MomentoMedia.release(prepared)}}
function callDemoSaveOnCleanup(f){if(salonState&&accountReady&&salonOwner===f.owner){salonState.conversation=f.state;salonSave()}}
function callDemoCleanup(){const f=callDemoFlow;MomentoThemes.stopSpotifyPlayers();f?.music?.dispose();if(f?.table)MomentoNotices.leaveRoom();MomentoNotices.clearCall();f?.reactions?.dispose();callDemoFlow=null;if(typeof callSessionClear==='function')callSessionClear(f);if(typeof callMomentDetach==='function')callMomentDetach(true);document.body.classList.remove('roundtable-mode');if(!f)return;const pendingRecord=f.state.records[f.state.personId];if(pendingRecord)for(const q of Object.values(pendingRecord.requests||{}))if(['pending','accepted'].includes(q.status))q.status='cancelled';callDemoSaveOnCleanup(f);if(f.table&&salonState?.started&&salonOwner===f.owner){MomentoSalon.leave(salonState);salonSave()}clearInterval(f.clock);if($('#modal')?.querySelector('[data-call-dialog]'))$('#modal').close();for(const kind of ['audio','video'])callDemoReleaseDevice(f,kind);if(typeof callCleanupLayout==='function')callCleanupLayout();document.body.classList.remove('call-page')}
function callDemoOpen(personId,tableOptions=null){
 if(!accountReady){pendingMemberPage='callDemo';openAccount('signin');return}
 leaveLiveRoom();stop();salonLoad();const state=MomentoConversation.clean(salonState.conversation);for(const id of salonState.blocked){if(!state.blocked.includes(id))state.blocked.push(id);delete state.records[id]}if(state.blocked.includes(state.personId))state.personId=MomentoSalon.people.find(p=>!state.blocked.includes(p.id))?.id||'demo-0';if(MomentoSalon.people.some(p=>p.id===personId)&&!state.blocked.includes(personId))state.personId=personId;
 const f={state,audience:tableOptions?'demo':'members',peerWallet:{...MomentoShop.create(),videoCredits:1},owner:salonOwner,devices:{},pending:{},deviceGeneration:{audio:0,video:0},deviceTimers:{},mode:'av',wallStart:Date.now(),monotonicStart:performance.now()};if(adminSandboxActive&&liveStatus?.admin&&salonPersona==='admin')MomentoShop.setRehearsalUnlimited(f.peerWallet,true);if(tableOptions){f.table={...tableOptions,seen:new Set(tableOptions.event?.met||[])};state.roundMs=tableOptions.format?.roundSeconds*1000||MomentoConversation.ROUND;MomentoConversation.configureParticipants(state,tableOptions.participants,tableOptions.format?.rounds||10);state.windowEndsAt=tableOptions.event.closesAt}callDemoFlow=f;
 document.body.classList.add('call-page');page=tableOptions?'table':'callDemo';publicView='member';syncExperienceShell('member');if(!tableOptions)setExperiencePage(page);
 app.innerHTML=`<section class="conversation-demo"><div class="conversation-heading"><div><span class="home-eyebrow">UN PREMIER BONJOUR, À VOTRE RYTHME</span><h1>Un moment à deux.</h1></div><span class="conversation-demo-badge">DÉMONSTRATION · PROFILS FICTIFS</span></div><p class="conversation-intro">Essayez le format sans autre participant. Vos appareils restent éteints jusqu’à votre accord. Aucun appel réel ni entrée de salon consommée.</p>
 <section class="call-view conversation-view" data-layout="auto" data-fit="contain" data-self="visible" aria-label="Aperçu d’un tête-à-tête"><div class="conversation-call-top"><span id="callDemoPhase">Aperçu avant d’entrer</span><div class="call-moment-top-actions"><button type="button" id="callDemoMomentButton" onclick="callDemoMomentOpen()" hidden>Mes choix</button><span class="conversation-clock" id="callDemoClock" role="timer" aria-live="off" aria-label="Temps restant">05:00</span></div></div><progress class="call-moment-progress" id="callDemoProgress" max="1" value="1" aria-label="Temps de la rencontre restant"></progress><div id="callDemoMomentBanner" class="call-moment-banner" hidden><div class="moment-banner-lead"><span class="moment-banner-symbol">${MomentoNotices.icon('time')}</span><span id="callDemoMomentLabel"></span></div><span id="callDemoMomentRemaining" aria-hidden="true"></span><button type="button" onclick="callDemoMomentOpen()">Voir mes choix</button></div><p class="call-visually-hidden" id="callDemoMomentAnnounce" role="status" aria-live="polite"></p><div class="call-stage" id="callDemoStage" tabindex="0" aria-label="Rencontre de démonstration. Flèche gauche pour passer, flèche droite pour aimer et passer."><div class="call-peer"><div class="call-empty"><span class="call-demo-avatar" id="callDemoAvatar"></span><div class="encounter-deck" id="encounterDeck" hidden></div><h2 id="callDemoName"></h2><p id="callDemoPersonCopy"></p><span class="call-audio-pill">Profil fictif · aucune vidéo distante</span></div><span class="call-name" id="callDemoPeerLabel"></span></div><div class="call-self"><div class="call-empty">${ownAvatarMarkup('call-demo-avatar')}<span id="callDemoOwnLabel">Vos appareils sont éteints</span></div><video id="callDemoLocalVideo" autoplay playsinline muted aria-label="Votre aperçu local privé"></video><span class="call-name">Vous · aperçu privé</span></div></div>
 <div class="call-controls">${callDeviceMarkup('audio','callDemoMic',"callDemoToggleDevice('audio')")}${callDeviceMarkup('video','callDemoCam',"callDemoToggleDevice('video')")}<button class="secondary call-end" onclick="callDemoExit()">${callIcon('end')}<span>Quitter le salon</span></button></div><div class="call-inputs" hidden>
 <label hidden>Micro<select data-input="audio"></select></label>
 <label hidden>Caméra<select data-input="video"></select></label>
 <div hidden class="call-signal">Niveau du micro <meter aria-label="Niveau du micro" min="0" max="100" value="0"></meter></div>
 </div>${callViewTools()}<p id="callDemoDeviceStatus" role="status">Aucun appareil n’est demandé automatiquement.</p></section>
 <section id="callDemoPreflight" class="conversation-preflight"><div><h2>On se voit ? On s’entend ?</h2><p>Choisissez votre mode puis testez les appareils, ou lancez l’essai sans caméra ni micro.</p></div><label>Mode souhaité<select id="callDemoMode"><option value="av">Vidéo + audio</option><option value="audio">Audio seul</option><option value="video">Vidéo seule</option></select></label><aside id="callAccessNote" class="camera-plan-note" hidden><strong>✧ Caméra réservée au Premium</strong><p>Le micro est inclus avec Gratuit. Vous pouvez passer après 15 secondes.</p><button type="button" class="secondary" data-access-kind="premium">Découvrir Premium</button></aside><button class="secondary" onclick="callDemoEnableSelected()">Autoriser et tester</button><button class="primary" onclick="callDemoStart()">Commencer la démonstration ↗</button></section>
 <section id="callDemoInteraction" class="conversation-interaction" hidden><div class="conversation-swipe-bar"><button class="conversation-pass" onclick="callDemoSwipe('pass')">${callIcon('next')}<span>Passer</span></button><button class="conversation-like" id="callDemoLike" aria-pressed="false" onclick="callDemoLike()">${callIcon('heart')}<span>J’aime</span></button><button class="text-button" onclick="callDemoBlock()">Bloquer ce profil fictif</button></div><p class="conversation-swipe-help">« J’aime » reste privé, sauf si l’autre personne fait le même choix. « Passer » permet de continuer sans attendre la fin du chrono.</p><details class="conversation-demo-tools"><summary>Contrôles de démonstration</summary><div class="conversation-response"><div><b>La réponse de l’autre personne</b><p>Contrôle de démonstration : simulez son choix pour tester un vrai accord des deux côtés.</p></div><button class="secondary" onclick="callDemoPeerLike(true)">Simuler son like</button><button class="text-button" onclick="callDemoPeerLike(false)">Simuler son refus</button></div><div class="call-demo-clock-tools"><button class="secondary" onclick="callDemoIncomingExtension()">Simuler une demande reçue</button><button class="secondary" onclick="callDemoSimulateExtensionAnswer(true)">Simuler son acceptation</button><button class="text-button" onclick="callDemoSimulateExtensionAnswer(false)">Simuler son refus de prolonger</button><button class="secondary" onclick="callDemoPreviewEnding()">Voir l’alerte 30 s avant la fin</button><button class="text-button" onclick="callDemoSkipClock()">Voir la fin du chrono</button></div></details><div id="callDemoMatch" aria-live="polite"></div><div class="conversation-next-actions" id="callDemoNextActions"></div><p class="conversation-cost" id="callDemoCost"></p></section></section>`;
 if(f.table)roundtableMount(f);else callSetupMount(f);f.reactions=MomentoReactions.mount(f);callAdminToolsMount(f);callDemoRefresh(f);callDemoBindSwipe(f);f.clock=setInterval(()=>callDemoPulse(f),250);
}
function callAudioOnly(){return accountProfile?.gender==='man'&&!MomentoSalon.isPremium(salonState)}
function callSwipeWait(f){
 if(!['date','vote','private','continued'].includes(f.state.phase))return 0;
 if(f.swipeClock?.state!==f.state||f.swipeClock?.person!==f.state.personId)f.swipeClock={state:f.state,person:f.state.personId,at:performance.now()};
 return callAudioOnly()?Math.max(0,Math.ceil((15000-performance.now()+f.swipeClock.at)/1000)):0;
}
function callAccessControls(f){
 const wait=callSwipeWait(f),restricted=callAudioOnly(),pass=document.querySelector('.conversation-pass'),mode=$('#callDemoMode'),cam=$('#callDemoCam');
 if(pass){pass.disabled=wait>0;const label=wait?'Passer dans '+wait+' s':'Passer';if(pass.querySelector('span')?.textContent!==label)pass.querySelector('span').textContent=label}
 if(mode){for(const option of mode.options)if(option.value!=='audio'){option.disabled=restricted;const label=(option.value==='av'?'Vidéo + audio':'Vidéo seule')+(restricted?' · Premium':'');if(option.textContent!==label)option.textContent=label}if(restricted)mode.value='audio'}
 if(cam&&restricted){if(f.devices.video||f.pending.video)callDemoReleaseDevice(f,'video');cam.disabled=true;cam.dataset.planLocked='true';cam.title='Caméra réservée au Premium pour les hommes';cam.setAttribute('aria-label',cam.title);const label=cam.querySelector('small');if(label&&label.textContent!=='Premium requis')label.textContent='Premium requis'}else if(cam?.dataset.planLocked){delete cam.dataset.planLocked;cam.removeAttribute('title');cam.disabled=!!f.pending.video||['vote','ended'].includes(f.state.phase);callUpdateDeviceControl(cam,'video',!!f.devices.video)}
 const note=$('#callAccessNote');if(note)note.hidden=!restricted;
}
function callDemoPerson(f){return MomentoSalon.people.find(p=>p.id===f.state.personId)}
// One local device consent covers preparation and the first duo, never a rotation.
function callDemoSyncDevices(f){
 const {phase,personId,round}=f.state;
 const previous=f.deviceTurn;
 f.deviceTurn={phase,personId,round};
 const rotated=previous&&previous.phase!=='preview'&&
  (previous.personId!==personId||previous.round!==round||phase==='preview');
 if(rotated||phase==='ended'&&previous?.phase!=='ended')MomentoNotices.clearCall();
 if(!rotated&&!['vote','ended'].includes(phase))return;
 callDemoStopPreview(f);
}
function callDemoStopPreview(f){
 if(!['audio','video'].some(kind=>f.devices[kind]||f.pending[kind]))return false;
 for(const kind of ['audio','video'])callDemoReleaseDevice(f,kind);
 const status=$('#callDemoDeviceStatus');
 if(status)status.textContent='Micro et caméra coupés. Réactivez-les si vous le souhaitez.';
 return true;
}
function callDemoHidden(){return document.hidden||document.visibilityState==='hidden'}
document.addEventListener('visibilitychange',()=>{
 const f=callDemoFlow;
 if(!f||!callDemoHidden())return;
 // A pointer released on return must not vote or switch to another duo.
 f.gestureEpoch=(f.gestureEpoch||0)+1;
 const stopped=callDemoStopPreview(f);
 if(!callDemoAlive(f))return;
 f.deckKey=null;
 if(stopped)callDemoRefresh(f,false);
 else syncEncounterDeck(f);
});
function callDemoRefresh(f=callDemoFlow,prompts=true){if(!callDemoAlive(f))return;
 callDemoSyncDevices(f);f.reactions?.sync();
 if(!MomentoSalon.people.some(person=>!f.state.blocked.includes(person.id))){f.state.phase='ended';for(const kind of ['audio','video'])callDemoReleaseDevice(f,kind);callCleanupLayout();callMomentDetach(true);callDemoSave(f);app.innerHTML='<section class="conversation-demo"><span class="home-eyebrow">DÉMONSTRATION · PROFILS FICTIFS</span><h1>Vous avez fait le tour.</h1><p>Tous les profils de cet essai sont bloqués. Vos choix sont conservés et aucun appel ne peut démarrer.</p><button class="secondary" onclick="go(\'salon\')">Revenir aux salons</button></section>';return}const person=callDemoPerson(f),r=MomentoConversation.record(f.state),match=MomentoConversation.matched(f.state),preview=f.state.phase==='preview',premium=MomentoSalon.isPremium(salonState);
 const adminTools=document.querySelector('[data-call-admin-tools]');if(adminTools)adminTools.hidden=!liveStatus?.admin||f.audience!=='demo';const choosing=!f.table&&!f.choicesConfirmed;document.querySelector('.conversation-view').hidden=choosing;document.querySelector('.conversation-demo').classList.toggle('call-choosing',choosing);$('#callDemoName').textContent=choosing?'Vos envies, d’abord.':person.name;$('#callDemoAvatar').textContent=choosing?'':person.name[0];$('#callDemoAvatar').style.background=person.color;$('#callDemoPersonCopy').textContent=choosing?'Aucune personne proposée avant vos choix.':person.age+' ans · '+person.city+' · '+person.theme;$('#callDemoPeerLabel').textContent=choosing?'':person.name+' · profil fictif';$('#callDemoPhase').textContent=({preview:'Avant votre premier bonjour',date:'Rencontre '+f.state.round+' · même temps pour tous',vote:'Choix privé · J’aime ou Passer',private:'Second rendez-vous · essai local',continued:'Prolongation · reprise automatique à la fin',ended:'Ce moment est terminé'})[f.state.phase];
 $('#callDemoPreflight').hidden=!preview;$('#callDemoInteraction').hidden=preview;$('#callDemoLike').setAttribute('aria-pressed',String(r.mine===true));$('#callDemoLike').classList.toggle('liked',r.mine===true);
 $('#callDemoMatch').innerHTML=match?'<div class="conversation-match"><span aria-hidden="true">♡</span><div><b>C’est un match !</b><p>Vous vous plaisez tous les deux. Prolongez ou proposez de devenir amis.</p></div></div>':`<div class="conversation-match conversation-match-wait"><span aria-hidden="true">♡</span><div><b>${r.mine?'Votre choix reste privé.':'Un like peut ouvrir la suite.'}</b><p>${r.mine?'Un match apparaît seulement si l’autre personne dit aussi oui.':'Like et swipe sont gratuits. Prenez le temps de faire connaissance.'}</p></div></div>`;
 $('#callDemoNextActions').innerHTML=Object.entries(callDemoLabels).filter(([action])=>action!=='date').map(([action,label])=>`<button class="secondary" ${f.state.phase==='ended'||!match&&action!=='friend'||action==='date'&&!r.friend||action==='continue'&&!['date','vote','continued'].includes(f.state.phase)||action==='friend'&&r.friend?'disabled':''} onclick="callDemoRequest('${action}')"><b>${action==='continue'?'◷':action==='friend'?'♡':'▹'}</b><span>${action==='friend'&&r.friend?'Vous êtes amis':action==='continue'&&r.extended?'Prolonger encore · 3 min':label}</span><small>${premium?'Inclus avec Premium':action!=='date'&&r.unlocked&&(action!=='continue'||!r.extensionCount)?'Lien déjà débloqué':'1 accès privé · '+shopMoney(MomentoShop.catalog.video.cents)}</small></button>`).join('');
 $('#callDemoCost').textContent=MomentoShop.isRehearsalUnlimited(salonState.shop)?'Admin illimité : accès ∞, aucun achat fictif. Accord réciproque obligatoire.':premium?'Premium d’essai : options incluses, accord réciproque obligatoire.':MomentoShop.balance(salonState.shop,'videoCredits')+' accès d’essai disponible(s). Un accès couvre le lien ami et la première prolongation de 3 min. Après le premier accord, le même demandeur peut ajouter du temps à cet échange avec un accès par prolongation, sauf Premium. Chacun peut quitter à tout moment. Aucun débit réel.';
 for(const kind of ['audio','video']){const button=$(kind==='audio'?'#callDemoMic':'#callDemoCam');callUpdateDeviceControl(button,kind,!!f.devices[kind]);button.disabled=!!f.pending[kind]||['vote','ended'].includes(f.state.phase)}
 const video=$('#callDemoLocalVideo');document.querySelector('.conversation-view .call-self').classList.toggle('has-video',!!f.devices.video);if(video&&video.srcObject!==f.devices.video?.stream){video.srcObject=f.devices.video?.stream||null;if(video.srcObject)video.play().catch(()=>{})}$('#callDemoOwnLabel').textContent=f.devices.audio?'Votre micro est actif, en local':'Micro coupé · caméra au choix';callDemoClock(f);if(f.table)roundtableRefresh(f);if(prompts)callDemoMomentSync(f);if(f.waitingPeer)callSessionWait(f);
}
// Only fictional participants from the current rehearsal are eligible for these cards.
function encounterNeighbours(f){
 if(f.audience!=='demo'||f.waitingPeer||!['date','vote'].includes(f.state.phase))return [];
 const excluded=new Set([f.state.personId,...(f.state.seen||[]),...(f.state.blocked||[]),...(f.table?.seen||[])]);
 return f.state.round<f.state.roundLimit?(f.state.participants||[]).filter(id=>!excluded.has(id)).slice(0,2):[];
}
function encounterTarget(neighbours,direction){
 const [left,right]=neighbours||[];
 return (direction==='like'?right||left:left)||null;
}
function syncEncounterDeck(f){
 const deck=$('#encounterDeck');if(!deck)return;
 const active=f.audience==='demo'&&!f.waitingPeer&&['date','vote'].includes(f.state.phase);
 const others=active?encounterNeighbours(f):[];
 const premium=active&&MomentoSalon.isPremium(salonState),person=active&&MomentoSalon.people.find(p=>p.id===f.state.personId);
 const key=JSON.stringify([active&&f.state.personId,premium,others]);
 if(key===f.deckKey)return;
 f.deckKey=key;
 // Keep the displayed order separate from the mutable pool until the next render.
 const prior=f.displayedNeighbours||[];
 const arrival=prior.indexOf(f.state.personId);
 f.previewPull=null;
 f.displayedNeighbours=others;
 deck.removeAttribute('data-toward');
 deck.replaceChildren();deck.hidden=!person;if(!person)return;
 const hint=document.createElement('small');
 const idleHint=others.length===2?'← Passer · Aimer et passer →':others.length?'Dernier voisin disponible':premium?'Touchez pour voir la photo':'Photos · Premium';
 const card=(id,center,side)=>{
  const p=MomentoSalon.people.find(item=>item.id===id);if(!p)return;
  const el=document.createElement('button');el.type='button';
  el.className='encounter-card '+side;
  const img=document.createElement('img');img.alt='';img.src='/profile-locked.svg';
  const label=document.createElement('span'),caption=center?'En tête-à-tête':premium?p.name:side==='left'?'← Duo A':'Duo B →';label.textContent=caption;
  el.setAttribute('aria-label',(center?'Rencontre en cours':side==='left'?'Participant à gauche':'Participant à droite')+(premium?' · révéler la photo illustrative':' · photo réservée au Premium'));
  if(!center&&premium)el.setAttribute('aria-label',caption+' · '+el.getAttribute('aria-label'));
  el.append(img,label);deck.append(el);
  const pair=f.table?.theme==='astrology'&&MomentoThemes.zodiacPair(f.table.themePreferences,id);
  if(pair&&!center){
   el.dataset.tone=pair.score;
   const rating=document.createElement('b');rating.textContent=pair.score+'%';el.append(rating);
   el.setAttribute('aria-label',el.getAttribute('aria-label')+' · '+rating.textContent);
  }
  let dragged=false;
  function preview(dx,ready){
   if(!dx){
    el.style.removeProperty('--pull');el.classList.remove('pulling','pull-ready');
    deck.removeAttribute('data-toward');hint.textContent=idleHint;return;
   }
   const wait=callSwipeWait(f);
   const inward=center||(side==='left')===(dx>0);
   const allowed=inward&&!wait;
   const limit=allowed?(center?70:el.offsetWidth*.84):6;
   el.style.setProperty('--pull',Math.sign(dx)*Math.min(limit,Math.abs(dx))+'px');
   el.classList.add('pulling');el.classList.toggle('pull-ready',allowed&&ready);
   if(center&&allowed&&others.length)deck.dataset.toward=dx>0&&others[1]?'right':'left';
   else deck.removeAttribute('data-toward');
   const action=center?(dx>0?'Aimer et passer':'Passer'):'Changer de duo';
   const message=wait?'Encore '+wait+' s':!inward?'Vers le centre':ready?'Relâchez · '+action:'Continuez à glisser';
   if(hint.textContent!==message)hint.textContent=message;
  }
  if(center){
   f.previewPull=preview;
   if(arrival>=0&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
    el.animate?.([{translate:(arrival?'84%':'-84%')+' 0',opacity:.45},{translate:'0 0',opacity:1}],
     {duration:280,easing:'ease-out'});
   }
  }
  bindEncounterGesture(el,f,()=>true,(direction,shown)=>{
   dragged=true;
   if(center){callDemoSwipe(direction,shown);return}
   // Pull a neighbour into the middle. Changing partners never sends a like.
   if((side==='left')!==(direction==='like')||!callDemoCheck(f)||callSwipeWait(f)>0)return;
   syncEncounterDeck(f);
   if(!el.isConnected||!['date','vote'].includes(f.state.phase))return;
   const changed=MomentoConversation.next(f.state,callDemoNow(f),id);
   if(!changed&&f.state.phase!=='ended')return;
   callDemoSave(f);callDemoRefresh(f);
   if(changed){callSessionTransition(f);$('#callDemoStage').focus({preventScroll:true})}
  },value=>{dragged=!!value},true,center?70:36,preview);
  el.addEventListener('click',e=>{
   if(dragged&&e.detail){dragged=false;return}
   if(callDemoHidden()||!callDemoAlive(f)||$('#modal').open)return;
   syncEncounterDeck(f);if(!el.isConnected)return;
   if(!MomentoSalon.isPremium(salonState)){salonPhotoUpsell();return}
   const show=!el.classList.contains('revealed');el.classList.toggle('revealed',show);
   img.src=show?'/home-portrait-'+(Number(p.id.slice(5))%2+1)+'.jpg':'/profile-locked.svg';
   label.textContent=show?p.name:caption;
   el.setAttribute('aria-pressed',String(show));el.setAttribute('aria-label',show?'Masquer la photo de '+p.name:'Révéler la photo illustrative');
  });
 };
 if(others[0])card(others[0],false,'left');if(others[1])card(others[1],false,'right');card(person.id,true,'center');
 hint.textContent=idleHint;deck.append(hint);deck.title='Glissez la carte centrale : à gauche pour passer, à droite pour aimer et passer.';
}
function callDemoClock(f){f.reactions?.sync();syncSalonPhotoAccess();if(f.table&&$('#memberSeats')){const premium=MomentoSalon.isPremium(salonState);if(f.table.photoPremium!==premium){f.table.photoPremium=premium;tableRoomRender(f);if(f.music)tableSyncThemeMoment(f)}}syncEncounterDeck(f);const clock=$('#callDemoClock');if(!clock)return;callAccessControls(f);const remaining=f.state.phase==='preview'?MomentoConversation.roundDuration(f.state)/1000:f.state.phase==='ended'?0:Math.max(0,Math.ceil(((f.state.phase==='vote'?f.state.decideUntil:f.state.endsAt)-callDemoNow(f))/1000));clock.setAttribute('aria-label',f.state.phase==='vote'?'Temps restant pour choisir':'Temps restant');clock.textContent=f.waitingPeer?'En attente':f.table&&f.state.phase==='preview'?'À votre signal':Math.floor(remaining/60)+':'+String(remaining%60).padStart(2,'0');if(f.table&&$('#tableClock'))$('#tableClock').textContent=clock.textContent}
function callDemoStart(){const f=callDemoFlow;if(f&&!f.table&&f.audience==='members')return callMemberSearch(f);if(!callDemoAlive(f)||f.table?.empty)return;if(!f.table&&!callSetupConfirm(f))return;if(f.table&&!tableConfirmPreferences(f))return;if(f.table&&!salonState.started&&!MomentoSalon.remaining(salonState)){callSessionCancelWait(f);f.table.waiting=false;callDemoRefresh(f);$('#tablePreferenceError').textContent='Votre quota d’accès est utilisé. Choisissez un accès supplémentaire ou Premium avant de commencer.';return}f.table?.stopCheck?.();if(f.table&&callDemoNow(f)>=tableClosesAt(f.table.event)){$('#tablePreferenceError').textContent='Cet événement est terminé.';return}if(f.table&&callDemoNow(f)<tableOpensAt(f.table.event)){f.table.waiting=true;callDemoRefresh(f);return}if(!f.peerReady){callSessionWait(f);return}if(f.table&&!salonState.started&&!MomentoSalon.enter(salonState)){callSessionCancelWait(f);callDemoRefresh(f);$('#tablePreferenceError').textContent='Votre quota d’accès est utilisé. Choisissez un accès supplémentaire ou Premium.';return}MomentoConversation.start(f.state,callDemoNow(f));if(f.table)f.table.hasStarted=true;callDemoSave(f);callDemoRefresh(f)}
async function callDemoEnableSelected(){
 if(callDemoHidden())return;
 const f=callDemoFlow;if(!callDemoAlive(f)||!f.table&&!callSetupConfirm(f))return;
 const mode=MomentoMedia.normalize($('#callDemoMode').value);
 const initial={...f.deviceGeneration};
 for(const kind of ['audio','video']){
  // A previous permission prompt may have outlived the duo or the chosen mode.
  if(callDemoHidden()||!callDemoAlive(f)||!callDemoCheck(f)||initial[kind]!==f.deviceGeneration[kind]||
     mode!==MomentoMedia.normalize($('#callDemoMode').value))return;
  if(MomentoMedia.modes[mode][kind]&&!f.devices[kind])await callDemoToggleDevice(kind);
  else if(!MomentoMedia.modes[mode][kind]&&(f.devices[kind]||f.pending[kind])){
   callDemoReleaseDevice(f,kind);callDemoRefresh(f);
  }
 }
}
async function callDemoToggleDevice(kind,source=null){const f=callDemoFlow;if(callDemoHidden()||!callDemoCheck(f)||!f.table&&!f.choicesConfirmed||!['audio','video'].includes(kind)||kind==='video'&&callAudioOnly()||f.pending[kind]||['vote','ended'].includes(f.state.phase))return;if(source&&!f.devices[kind])return;
 if(f.devices[kind]){callDemoReleaseDevice(f,kind);if(!source){callDemoRefresh(f);$('#callDemoDeviceStatus').textContent=kind==='video'?'Caméra arrêtée. Vous pouvez la réactiver.':'Micro arrêté. Vous pouvez le réactiver.';return}}
 const generation=++f.deviceGeneration[kind];f.pending[kind]=true;callDemoRefresh(f);$('#callDemoDeviceStatus').textContent='Autorisez '+(kind==='video'?'la caméra':'le micro')+' dans votre navigateur.';
 const current=()=>callDemoAlive(f)&&generation===f.deviceGeneration[kind];
 const allowed=()=>current()&&!callDemoHidden()&&(kind!=='video'||!callAudioOnly());
 let prepared;
 try{
  prepared=await MomentoMedia.prepare(kind,kind==='video'?accountProfile?.videoBackground||'none':'none',allowed,source||f.inputChoice?.[kind]);
  // The clock may have advanced while the browser was showing its permission prompt.
  if(!allowed()||!callDemoCheck(f)||!allowed()){MomentoMedia.release(prepared);return}
  if(source)(f.inputChoice??={})[kind]=source;
  f.devices[kind]=prepared;
  prepared.disposeControls=callInputControls(kind,prepared,current);
  for(const track of prepared.rawStream.getTracks())track.onended=()=>{if(callDemoAlive(f)&&f.devices[kind]===prepared){callDemoReleaseDevice(f,kind);callDemoRefresh(f);$('#callDemoDeviceStatus').textContent='Appareil déconnecté. Vous pouvez le réactiver.'}};f.deviceTimers[kind]=setTimeout(()=>{if(callDemoAlive(f)&&f.devices[kind]===prepared){callDemoReleaseDevice(f,kind);callDemoRefresh(f);$('#callDemoDeviceStatus').textContent='Aperçu local arrêté après 2 minutes. Réactivez-le si nécessaire.'}},120000);$('#callDemoDeviceStatus').textContent='Appareil actif uniquement sur votre écran. Aucun envoi à un autre membre.';
 }catch(error){
  MomentoMedia.release(prepared);
  if(current()){if(f.inputChoice)delete f.inputChoice[kind];$('#callDemoDeviceStatus').textContent=MomentoMedia.error(error)}
 }finally{
  if(current()){f.pending[kind]=false;callDemoRefresh(f)}
 }
}
function callDemoVote(fromPeer,value){
 const f=callDemoFlow;if(!callDemoCheck(f))return;
 const state=f.state,before=MomentoConversation.matched(state),yes=fromPeer?value===true:!MomentoConversation.record(state).mine;
 if(!(fromPeer?MomentoConversation.peerLike:MomentoConversation.like)(state,yes,callDemoNow(f)))return;
 const matched=MomentoConversation.matched(state);
 if(!fromPeer&&yes&&!matched)callNotice('like','Like envoyé · votre choix reste privé.');
 if(!matched&&f.extensionView==='match'){callMomentDetach();f.extensionView=null}
 callDemoSave(f);callDemoRefresh(f);
 if(!before&&matched&&!f.moments?.matchShown&&!f.extensionView&&document.visibilityState!=='hidden'&&!$('#modal').open){
  const c=callMomentContext(f);if(c.request?.status==='pending')return;
  if(callMomentRender({...c,view:'match'},f)){f.extensionView='match';f.moments.matchShown=true;$('#callDemoMomentAnnounce').textContent='C’est un match ! Vous vous plaisez tous les deux.'}
 }
}
function callDemoLike(){callDemoVote(false)}
function callDemoPeerLike(yes){callDemoVote(true,yes)}
function callDemoSwipe(direction,shown=callDemoFlow?.displayedNeighbours){
 const f=callDemoFlow;
 if(!f||!['like','pass'].includes(direction)||!callDemoCheck(f)||callSwipeWait(f)>0)return;
 if(['private','continued'].includes(f.state.phase)){
  const {personId,round,phase}=f.state;
  modal(`<div data-call-dialog><h2>Passer à la rencontre suivante ?</h2><p>Cet échange privé s’arrête. Son accès reste utilisé.</p><button class="primary wide" data-end-duo>Passer et terminer cet échange</button><button class="secondary wide" data-stay-duo>Rester</button></div>`);
  const dialog=$('#modal'),end=dialog.querySelector('[data-end-duo]');
  end.addEventListener('click',()=>{
   if(!dialog.open||!end.isConnected||!callDemoAlive(f)||f.state.personId!==personId||f.state.round!==round||f.state.phase!==phase)return;
   callDemoConfirmSwipe(direction,shown);
  });
  dialog.querySelector('[data-stay-duo]').addEventListener('click',()=>dialog.close());
  return;
 }
 callDemoConfirmSwipe(direction,shown);
}
function callDemoConfirmSwipe(direction,shown=callDemoFlow?.displayedNeighbours){
 const f=callDemoFlow;
 if(!f||!['like','pass'].includes(direction)||!callDemoCheck(f)||callSwipeWait(f)>0)return;
 const priorPhase=f.state.phase;
 const target=encounterTarget(shown,direction);
 // A refresh during the gesture must not silently select a replacement or cast a vote.
 if(['date','vote'].includes(priorPhase)&&target!==encounterTarget(encounterNeighbours(f),direction)){
  syncEncounterDeck(f);
  callNotice('info','Les cartes ont changé. Glissez à nouveau pour choisir.');
  return;
 }
 const resume=priorPhase==='ended'&&!f.table&&f.state.round<f.state.roundLimit&&f.state.participants?.some(id=>!f.state.seen.includes(id)&&!f.state.blocked.includes(id));
 if(resume)f.state.phase='preview';
 const changed=priorPhase==='ended'?MomentoConversation.next(f.state,callDemoNow(f)):MomentoConversation.swipe(f.state,direction,callDemoNow(f),target);
 if(changed){
  $('#modal').close();callDemoSave(f);callDemoRefresh(f);callSessionTransition(f);$('#callDemoStage').focus({preventScroll:true});
 }else{
  if(resume)f.state.phase='ended';
  if(priorPhase!==f.state.phase)callDemoRefresh(f);
 }
}
function bindEncounterGesture(surface,f,accept,swipe,reset=()=>{},capture=false,threshold=70,preview=null){
 let point=null;
 surface.addEventListener('pointerdown',e=>{
  if(e.isPrimary===false||e.button>0)return;
  point=null;reset();
  if(callDemoHidden()||!callDemoAlive(f)||$('#modal')?.open||!accept(e)||['preview','ended'].includes(f.state.phase))return;
  point={shown:f.displayedNeighbours,epoch:f.gestureEpoch,id:e.pointerId,x:e.clientX,y:e.clientY,person:f.state.personId,round:f.state.round,phase:f.state.phase};
  if(capture&&e.pointerId!=null&&e.isTrusted)surface.setPointerCapture?.(e.pointerId);
 });
 const cancel=e=>{
  if(!point||point.id!==e.pointerId)return;
  point=null;reset(true);preview?.(0);
 };
 if(preview)surface.addEventListener('pointermove',e=>{
  if(!point||point.id!==e.pointerId)return;
  const dx=e.clientX-point.x,dy=e.clientY-point.y;
  if(Math.hypot(dx,dy)>12)reset(true);
  if(Math.abs(dy)>12&&Math.abs(dy)>Math.abs(dx)*1.4){cancel(e);return}
  if(Math.abs(dx)<6||Math.abs(dx)<=Math.abs(dy)*1.4){preview(0);return}
  if(point.epoch!==f.gestureEpoch||point.person!==f.state.personId||point.shown!==f.displayedNeighbours){cancel(e);return}
  preview(dx,Math.abs(dx)>threshold);
 });
 surface.addEventListener('pointercancel',cancel);surface.addEventListener('lostpointercapture',cancel);
 surface.addEventListener('pointerup',e=>{
  if(!point||point.id!==e.pointerId)return;
  const start=point;point=null;preview?.(0);
  if(callDemoHidden()||start.epoch!==f.gestureEpoch||!callDemoAlive(f)||!surface.isConnected||$('#modal')?.open||start.person!==f.state.personId||start.round!==f.state.round||start.phase!==f.state.phase)return;
  const x=e.clientX-start.x,y=e.clientY-start.y;
  if(Math.hypot(x,y)>12)reset(true);
  if(Math.abs(x)>threshold&&Math.abs(x)>Math.abs(y)*1.4)swipe(x>0?'like':'pass',start.shown);
 });
}
function callDemoBindSwipe(f){const stage=$('#callDemoStage');if(!stage)return;
 bindEncounterGesture(stage,f,e=>!e.target.closest('button,a,input,select,textarea,summary,[contenteditable],[data-call-moment],[data-call-reactions],.encounter-deck'),callDemoSwipe,()=>{},true,70,(dx,ready)=>f.previewPull?.(dx,ready));
 stage.onkeydown=event=>{if($('#modal')?.open||event.target!==stage||f.state.phase==='preview')return;if(['ArrowLeft','ArrowRight'].includes(event.key)){event.preventDefault();if(event.repeat)return;callDemoSwipe(event.key==='ArrowRight'?'like':'pass')}}}
function callDemoRequest(action){if(action==='continue'){callDemoExtensionCompose();return}const f=callDemoFlow;if(!callDemoCheck(f))return;callMomentDetach();const result=MomentoConversation.request(f.state,action,callDemoNow(f));if(result.error){toast(result.error);return}if(result.done){toast('Vous êtes déjà amis dans cet essai.');return}callDemoSave(f);callDemoRequestSheet(f,action,result.request.token)}
function callDemoRequestSheet(f,action,token){if(!callDemoAlive(f))return;const q=MomentoConversation.record(f.state).requests[action];if(q?.token!==token)return;const cost=MomentoConversation.cost(f.state,action,MomentoSalon.isPremium(salonState)),needsPass=cost&&MomentoShop.balance(salonState.shop,'videoCredits')<1;
 modal(`<div class="conversation-request" data-call-dialog><span class="home-eyebrow">VOTRE DEMANDE · DÉMONSTRATION</span><h2>${callDemoLabels[action]}</h2><p>Avec ${escapeHTML(callDemoPerson(f).name)}, profil fictif. Chaque personne reste libre de refuser.</p>${action==='continue'?'<p>Vous quittez la rotation pour un moment privé de 3 minutes. À la fin de votre aparté, la découverte reprend automatiquement si le salon et les personnes restantes le permettent.</p>':''}${q.status==='pending'?`<div class="notice">Demande envoyée dans la simulation. Aucun accès utilisé.</div><button class="primary wide" onclick="callDemoReply('${action}',${token},true)">Simuler son acceptation</button><button class="secondary wide" onclick="callDemoReply('${action}',${token},false)">Simuler son refus</button>`:q.status==='declined'?'<div class="notice">Proposition refusée. Aucun accès consommé et aucun achat effectué.</div>':q.status==='done'?'<p>Cette étape est déjà confirmée.</p>':`<div class="notice"><b>Son accord est confirmé dans la simulation.</b><p>${cost?needsPass?'Aucun accès disponible. Ajoutez puis utilisez un accès fictif à '+shopMoney(MomentoShop.catalog.video.cents)+'.':'Coût : 1 accès privé de votre solde d’essai.':MomentoSalon.isPremium(salonState)?'Inclus avec votre Premium d’essai.':'Ce lien est déjà débloqué : aucun nouvel accès nécessaire.'}</p></div>${action!=='friend'?'<label class="check"><input type="checkbox" id="callDemoBothPresent"> Confirmer la présence et l’accord simulés des deux personnes.</label>':''}<p id="callDemoConfirmError" role="alert"></p><button class="primary wide" onclick="callDemoCommit('${action}',${token},${needsPass?'true':'false'})">${needsPass?'Simuler l’achat à '+shopMoney(MomentoShop.catalog.video.cents)+' et confirmer':cost?'Utiliser 1 accès d’essai et confirmer':'Confirmer sans nouvel achat'}</button><p class="micro">Aucun débit réel. Le destinataire ne paie pas pour accepter. Aucun achat ne garantit un match ou une réponse.</p>`}<button class="text-button" onclick="callDemoCancelRequest('${action}',${token})">${q.status==='declined'?'Fermer':'Annuler'}</button></div>`);$('#modal').onclose=()=>{if($('#modal').open||!callDemoAlive(f)||MomentoConversation.record(f.state).requests[action]?.token!==token)return;MomentoConversation.cancel(f.state,action,token);callDemoSave(f)};
}
function callDemoReply(action,token,yes){if(action==='continue'){callDemoSimulateExtensionAnswer(yes);return}const f=callDemoFlow;if(!callDemoCheck(f))return;MomentoConversation.reply(f.state,action,token,yes);callDemoSave(f);callDemoRequestSheet(f,action,token)}
function callDemoCancelRequest(action,token){const f=callDemoFlow;if(!callDemoAlive(f))return;MomentoConversation.cancel(f.state,action,token);callDemoSave(f);$('#modal').close();callDemoRefresh(f)}
function callDemoCommit(action,token,buy=false){if(action==='continue')return;const f=callDemoFlow;if(!callDemoCheck(f)||f.committing)return;const error=$('#callDemoConfirmError'),present=action==='friend'||$('#callDemoBothPresent')?.checked===true;if(!present){error.textContent='Confirmez la présence et l’accord des deux personnes.';return}f.committing=true;
 try{const q=MomentoConversation.record(f.state).requests[action];if(q?.token!==token||q.status!=='accepted'||action!=='friend'&&!MomentoConversation.matched(f.state))throw Error('Cette demande n’est plus disponible.');const now=callDemoNow(f),premium=MomentoSalon.isPremium(salonState),trial=MomentoConversation.commit(JSON.parse(JSON.stringify(f.state)),action,token,{videoCredits:1},{premium,bothPresent:present,confirmed:true,now});if(!trial.ok)throw Error(trial.error||'Cette demande n’est plus disponible.');if(buy){const purchased=MomentoShop.buy(salonState.shop,'video',{id:'guided-'+salonOwner+'-'+token+'-'+Date.now()});if(!purchased.ok)throw Error(purchased.error)}const result=MomentoConversation.commit(f.state,action,token,salonState.shop,{premium,bothPresent:present,confirmed:true,now});if(!result.ok)throw Error(result.error||'Ajoutez un accès privé à votre solde d’essai.');if(action==='friend')salonState.relations[f.state.personId]='friends';callDemoSave(f);$('#modal').close();callDemoRefresh(f);toast(action==='friend'?'Lien ami confirmé dans la démonstration.':action==='continue'?'Échange privé de trois minutes démarré dans l’essai.':'Second rendez-vous de 15 minutes démarré dans la démonstration.');}catch(problem){if(error)error.textContent=problem.message}finally{f.committing=false}
}
function callDemoPulse(f=callDemoFlow,prompts=true){if(!callDemoAlive(f))return;if(f.table)tableSynchronizeEvent(f);const phase=f.state.phase,person=f.state.personId,requestStatus=f.state.records[person]?.requests.continue?.status;MomentoConversation.tick(f.state,callDemoNow(f));if(phase!==f.state.phase||person!==f.state.personId){if(person!==f.state.personId||f.state.phase==='ended'){const d=$('#modal');if(d?.querySelector('[data-call-dialog]')){callMomentDetach();d.onclose=null;d.close()}}callDemoSave(f);callDemoRefresh(f,prompts);if(person!==f.state.personId)callSessionTransition(f)}else{if(requestStatus!==f.state.records[person]?.requests.continue?.status)callDemoSave(f);if(prompts)callDemoMomentSync(f)}callDemoClock(f);f.reviewRefresh?.()}
function callDemoCheck(f){if(!callDemoAlive(f)||$('#modal')?.querySelector('[data-call-review]')&&$('#modal').open)return false;const person=f.state.personId,phase=f.state.phase;callDemoPulse(f,false);if(person!==f.state.personId||phase!=='ended'&&f.state.phase==='ended'){callNotice('time','Ce moment vient de se terminer. Retrouvez les choix du tour actuel.');return false}return true}
function callDemoPreviewEnding(){const f=callDemoFlow;if(!callDemoAlive(f)||!['date','private','continued'].includes(f.state.phase))return;f.state.endsAt=callDemoNow(f)+30000;f.state.decideUntil=f.state.endsAt+(f.state.phase==='date'?MomentoConversation.DECISION:0);callDemoSave(f);callDemoPulse(f);callDemoMomentOpen()}
function callDemoSkipClock(){const f=callDemoFlow;if(!callDemoAlive(f)||f.state.phase==='preview')return;const now=callDemoNow(f);if(f.state.phase==='vote')f.state.decideUntil=now;else{f.state.endsAt=now;if(f.state.phase==='date')f.state.decideUntil=now+MomentoConversation.DECISION}callDemoPulse(f)}
function callDemoBlock(){const f=callDemoFlow;if(!callDemoAlive(f))return;const id=f.state.personId;MomentoConversation.block(f.state,id,callDemoNow(f));MomentoSalon.block(salonState,id);callDemoSave(f);callDemoRefresh(f);callNotice('success','Profil fictif bloqué dans cet essai. Aucun signalement réel transmis.')}
function callDemoExit(){go('salon')}
window.addEventListener('pagehide',callDemoCleanup);

// Keep device names and identifiers only for this active local preview.
function callInputControls(kind,prepared,current){
 const panel=document.querySelector('.call-inputs');
 if(!panel)return;
 const select=panel.querySelector('[data-input="'+kind+'"]'),label=select.parentElement;
 const devices=navigator.mediaDevices,video=kind==='video';
 const signal=panel.querySelector('.call-signal'),mic=$('#callDemoMic');
 const sync=()=>{panel.hidden=!panel.querySelector(':scope > :not([hidden])')};
 let revision=0;
 async function refresh(){
  const rev=++revision;
  let inputs=[];
  try{inputs=(await devices.enumerateDevices()).filter(d=>d.kind===kind+'input'&&d.deviceId)}catch{}
  if(!current()||rev!==revision)return;
  const track=prepared.rawStream.getTracks().find(t=>t.kind===kind);
  const settings=track?.getSettings?.()||{};
  const items=inputs.map((d,i)=>({name:d.label||(video?'Caméra ':'Micro ')+(i+1),source:{deviceId:d.deviceId},active:d.deviceId===settings.deviceId}));
  if(video&&inputs.length<2&&['user','environment'].includes(settings.facingMode)){
   const back=settings.facingMode==='environment';
   items.push({name:back?'Caméra avant':'Caméra arrière',source:{facingMode:back?'user':'environment'}});
  }
  if(!items.some(x=>x.active))items.unshift({name:track?.label||'Source actuelle',active:true});
  const options=items.map(({name,active},i)=>{
   const option=document.createElement('option');
   option.textContent=name;option.value=String(i);option.selected=!!active;return option;
  });
  select.replaceChildren(...options);
  select.disabled=items.length<2;
  select.onchange=()=>{
   const item=items[select.selectedIndex];
   if(current()&&item?.source)callDemoToggleDevice(kind,item.source);
  };
  label.hidden=false;sync();
 }
 const stopMeter=video?null:callInputMeter(prepared.rawStream,mic,signal,current);
 sync();refresh();
 devices?.addEventListener?.('devicechange',refresh);
 return ()=>{
  ++revision;devices?.removeEventListener?.('devicechange',refresh);
  stopMeter?.();select.onchange=null;select.replaceChildren();label.hidden=true;sync();
 };
}

function callInputMeter(stream,button,signal,current){
 const Audio=window.AudioContext||window.webkitAudioContext;
 if(!Audio)return;
 const meter=signal.querySelector('meter');
 let context,input,frame,last=-Infinity,level=0;
 function stop(){
  if(frame!=null)cancelAnimationFrame(frame);
  try{input?.disconnect();context?.close()?.catch(()=>{})}catch{}
  input=context=null;signal.hidden=true;meter.value=0;
  button.style.removeProperty('--mic-level');button.classList.remove('has-input-level');
 }
 try{
  context=new Audio();
  const analyser=context.createAnalyser();
  analyser.fftSize=1024;
  const samples=new Float32Array(analyser.fftSize);
  input=context.createMediaStreamSource(stream);
  input.connect(analyser); // Never route the microphone to the speakers.
  function sample(time){
   if(!context||!current())return;
   if(time-last>=70){
    last=time;
    analyser.getFloatTimeDomainData(samples);
    let sum=0;
    for(const n of samples)sum+=n*n;
    const db=10*Math.log10(Math.max(1e-6,sum/samples.length));
    level=Math.max(level*.72,(db+60)*100/60);
    meter.value=Math.round(level);
    button.style.setProperty('--mic-level',meter.value+'%');
   }
   frame=requestAnimationFrame(sample);
  }
  signal.hidden=false;button.classList.add('has-input-level');
  frame=requestAnimationFrame(sample);
  if(context.state==='suspended')context.resume().catch(()=>{if(context&&current())stop()});
 }catch{stop()}
 return stop;
}
