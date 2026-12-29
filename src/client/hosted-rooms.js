/* Personal event drafts are held in memory and stored only by a member action. */
let hostedState=null,hostedDraftId=null,hostedRequestId=null,hostedBusy=false,hostedInvitationTarget=null,hostedInvitation=null;
const hostedThemes=[['music','Goûts musicaux'],['nearby','Près de chez vous'],['culture','Culture et sorties'],['travel','Voyages'],['astrology','Astrologie'],['sport','Sport'],['profession','Univers professionnel']];
function hostedCleanup(){hostedState=null;hostedDraftId=null;hostedRequestId=null;hostedInvitation=null;hostedBusy=false}
function hostedLocalDate(date){const d=new Date(date);return new Date(d-d.getTimezoneOffset()*60000).toISOString().slice(0,16)}
async function hostedNavigate(view,generation){
 if(view==='invite')return hostedLoadInvitation(generation);
 const data=await api('/hosted');if(generation!==liveGeneration||!accountReady)return;hostedState=data;renderHostedBuilder(false);hostedMountJoined(generation);
}
function renderHostedBuilder(preview=true){
 if(preview){renderHostedTeaser();return}
 hostedDraftId=null;hostedRequestId=crypto.randomUUID();
 app.innerHTML=`<section class="hosted-heading"><div><span class="home-eyebrow">UN SALON À VOTRE IMAGE</span><h1>Et si vous donniez<br><em>le premier rendez-vous ?</em></h1><p>Une envie commune, une date, des tête-à-tête.<br>Vous créez l’ambiance. Les rencontres font le reste.</p></div><span class="hosted-flower" aria-hidden="true">✳</span></section><div class="hosted-status">${preview?'<span class="badge">Aperçu du créateur</span><p>Personnalisez votre idée. Un compte est nécessaire pour enregistrer un brouillon.</p>':`<span class="badge">${hostedState.premium?'Premium · compte réel':'Gratuit · compte réel'}</span><p>${hostedState.includedAvailable?'Votre création de 20 places incluse est disponible.':'Premium inclut une création de 20 places tous les 30 jours.'} <b>${Number(hostedState.credits)} crédit(s) de création disponible(s).</b></p>`}</div><div class="hosted-workspace"><form id="hostedForm" class="hosted-form"><div class="hosted-form-heading"><span class="hosted-step">01</span><h2>Imaginez votre soirée.</h2></div><label>Le nom de votre salon<input name="title" required minlength="3" maxlength="80" placeholder="Sur la même fréquence"></label><label>Un petit mot pour vos invités<textarea name="description" maxlength="500" rows="2" placeholder="Une chanson préférée, et tout peut commencer…"></textarea></label><div class="hosted-fields"><label>Votre point commun<select name="theme">${hostedThemes.map(([slug,label])=>`<option value="${slug}">${label}</option>`).join('')}</select></label><label>Ville ou région<input name="city" required maxlength="100" value="France" placeholder="Paris ou France entière"></label></div><div class="hosted-fields"><label>Date et heure de votre appareil<input name="opensAt" type="datetime-local" required value="${hostedLocalDate(Date.now()+86400000)}" min="${hostedLocalDate(Date.now()+11*60000)}" max="${hostedLocalDate(Date.now()+90*86400000)}"></label><label>Format<select name="mode"><option value="both">Audio et vidéo</option><option value="video">Vidéo</option><option value="audio">Audio</option></select></label></div><fieldset class="hosted-capacity"><legend>Combien de places ?</legend>${[20,50,100].map(n=>`<label><input type="radio" name="capacity" value="${n}" ${n===20?'checked':''}><span><b>${n}</b><small>${n/2} femmes · ${n/2} hommes</small></span></label>`).join('')}</fieldset><details class="hosted-details"><summary>Personnaliser davantage</summary><div class="hosted-fields"><label>Âge minimum<input name="minAge" type="number" min="18" max="100" value="18" required></label><label>Âge maximum<input name="maxAge" type="number" min="18" max="100" value="100" required></label><label>Profession (facultatif)<input name="profession" maxlength="120" placeholder="Tous les métiers"></label><label>Qui peut découvrir le salon ?<select name="visibility"><option value="link">Les personnes ayant le lien</option><option value="public">Tous les membres</option></select></label><label>Votre ambiance<select name="color"><option value="duo">Rose & bleu</option><option value="rose">Rose tendre</option><option value="blue">Bleu rêveur</option><option value="lavender">Lavande</option></select></label></div></details><div class="hosted-save"><button class="primary" id="hostedSave">${preview?'Créer mon compte pour enregistrer':'Enregistrer mon brouillon'} ↗</button><p id="hostedFormStatus" role="status">Brouillon gratuit. Aucun crédit consommé.</p></div></form><aside class="hosted-preview-column"><span class="hosted-eyebrow">CE QUE VOS INVITÉS DÉCOUVRIRONT</span><div id="hostedPreview"></div><div class="hosted-price-note"><span aria-hidden="true">✧</span><div><b id="hostedPrice"></b><p id="hostedPriceDetail"></p><button type="button" class="text-button" id="hostedOffers">Voir les offres de création</button></div></div><p class="hosted-fine">La création du salon ne remplace pas l’entrée des participants. Un compte gratuit garde une entrée par jour. Premium donne accès aux salons pendant l’abonnement actif, selon les places disponibles.</p><div class="hosted-notice">${hostedState?.adminTestPublishing?'Publication de test disponible pour votre compte organisateur.':'Retrouvez vos créations dans Mes salons.'} Vous pouvez déjà concevoir votre salon${preview?' et créer votre compte':', enregistrer et modifier votre brouillon'}.</div></aside></div>${preview?'<div class="hosted-bottom-note"><b>Un vrai équilibre pour chaque bonjour.</b><p>Les places sont confirmées par paires femmes/hommes. Les inscriptions en excédent attendent leur tour. Une heure minimum : 10 rencontres pour 20 places, 25 pour 50 et 50 pour 100, selon les présences compatibles.</p></div>':'<section class="hosted-mine"><div class="hosted-form-heading"><span class="hosted-step">02</span><h2>Mes salons.</h2></div><p>Vos 30 derniers salons · 10 brouillons et 3 salons publiés à venir maximum.</p><div id="hostedMyRooms"></div></section>'}`;
 $('#hostedOffers').onclick=()=>roomPremiumOffers($('#modal'),'host',true,{capacity:Number($('#hostedForm').elements.capacity.value)});
 $('#hostedForm').oninput=hostedUpdatePreview;$('#hostedForm').onsubmit=e=>{e.preventDefault();if(preview){pendingMemberPage='hosted';openAccount(accountIdentity?'signin':'signup');return}hostedSave()};
 hostedUpdatePreview();if(!preview)hostedRenderList();
}
function hostedFormData(){
 const f=Object.fromEntries(new FormData($('#hostedForm')));
 return{...(hostedDraftId?{id:hostedDraftId}:{}),title:f.title.trim(),description:f.description.trim(),theme:f.theme,city:f.city.trim(),profession:f.profession.trim(),minAge:Number(f.minAge),maxAge:Number(f.maxAge),capacity:Number(f.capacity),opensAt:new Date(f.opensAt).toISOString(),modes:f.mode==='both'?['audio','video']:[f.mode],color:f.color,visibility:f.visibility};
}
function hostedUpdatePreview(){
 const f=Object.fromEntries(new FormData($('#hostedForm'))),n=Number(f.capacity),cost=n===20?1:n===50?2:4,included=n===20&&hostedState?.includedAvailable;
 $('#hostedPreview').innerHTML=`<article class="hosted-invite-card" data-ambiance="${txt(f.color)}"><div class="hosted-card-top"><span>VOUS ÊTES INVITÉ·E</span><span aria-hidden="true">♡</span></div><div class="hosted-card-symbol" aria-hidden="true">${f.theme==='music'?'♫':f.theme==='astrology'?'✴':'✳'}</div><span class="hosted-card-theme">${txt(hostedThemes.find(t=>t[0]===f.theme)?.[1]||'Faire connaissance')}</span><h2>${txt(f.title.trim()||'Votre prochain bonjour.')}</h2><p>${txt(f.description.trim()||'Une envie commune. Une soirée pour se découvrir.')}</p><div class="hosted-card-meta"><span>◷ ${f.opensAt?txt(when(new Date(f.opensAt))):'Choisissez votre date'}</span><span>⌖ ${txt(f.city||'Votre ville')} · ${Number(f.minAge)}–${Number(f.maxAge)} ans</span><span>♡ ${n} places · ${n/2} femmes & ${n/2} hommes</span></div><div class="hosted-card-footer"><span>${MomentoRoomFormat.get(n).label} · ${MomentoRoomFormat.get(n).roundLabel} par échange</span><span>momento</span></div></article>`;
 $('#hostedPrice').textContent=included?'Inclus avec votre Premium':shopMoney(MomentoShop.catalog['host'+n].cents)+' · création de '+n+' places';
 $('#hostedPriceDetail').textContent=included?'Une création de 20 places tous les 30 jours.':cost+' crédit(s) de création. Un salon de 20 places peut aussi être inclus avec Premium.';
}
async function hostedSave(){
 if(hostedBusy)return;const form=$('#hostedForm'),out=$('#hostedFormStatus');if(!form.reportValidity())return;
 let data;try{data=hostedFormData()}catch{out.textContent='Vérifiez la date et les champs.';return}
 if(data.minAge>data.maxAge){out.textContent='L’âge minimum doit être inférieur ou égal au maximum.';return}
 hostedBusy=true;const generation=liveGeneration;form.querySelectorAll('input,select,textarea,button').forEach(x=>x.disabled=true);out.textContent='Enregistrement de votre idée…';
 try{const value=await api('/hosted/save',{data,requestId:hostedRequestId});if(generation!==liveGeneration)return;hostedDraftId=value.id;hostedState=await api('/hosted');if(generation!==liveGeneration)return;hostedRenderList();out.textContent='Votre brouillon est enregistré. Aucun crédit consommé.'}
 catch(error){if(generation===liveGeneration)out.textContent=error.message}
 finally{if(generation===liveGeneration){hostedBusy=false;form.querySelectorAll('input,select,textarea,button').forEach(x=>x.disabled=false);hostedUpdatePreview()}}
}
function hostedRenderList(){
 $('#hostedMyRooms').innerHTML=hostedState.rooms.length?`<div class="hosted-room-list">${hostedState.rooms.map(r=>`<article class="hosted-room-item"><div><span class="badge">${r.isTest?'SALON DE TEST · ':''}${({draft:'Brouillon',published:'Publié',live:'En cours',cancelled:'Annulé',ended:'Terminé'})[r.status]}</span><h3><button class="hosted-room-open" onclick="hostedView('${r.id}')" aria-label="Voir le salon : ${txt(r.title)}">${txt(r.title)} <span aria-hidden="true">↗</span></button></h3><p>${txt(when(r.opensAt))} · ${r.capacity} places</p><p>${r.women} femme(s) et ${r.men} homme(s) confirmés · ${r.waiting} en attente</p></div><div class="hosted-room-actions">${r.status==='draft'?`<button class="secondary" onclick="hostedEdit('${r.id}')">Modifier</button><button class="primary" onclick="${hostedState.adminTestPublishing?`hostedPublishTestReview('${r.id}')`:`hostedPublishReview('${r.id}')`}" ${!hostedState.publishingEnabled&&!hostedState.adminTestPublishing?'disabled':''}>${hostedState.adminTestPublishing?'Publier pour tester':hostedState.publishingEnabled?'Publier':'Publication à venir'}</button>`:''}${r.status==='published'?`<button class="primary" onclick="hostedShare('${r.id}')">Partager ↗</button><button class="text-button" onclick="hostedRotateReview('${r.id}')">Changer le lien</button>`:''}${['draft','published'].includes(r.status)?`<button class="text-button" onclick="hostedCancelReview('${r.id}')">Annuler le salon</button>`:''}</div></article>`).join('')}</div>`:'<div class="empty"><h3>Une idée suffit pour commencer.</h3><p>Votre premier brouillon apparaîtra ici après enregistrement.</p></div>';
}
function hostedView(id){
 const r=hostedState?.rooms.find(x=>x.id===id);if(!accountReady||!r||hostedBusy)return;
 const theme=MomentoThemes.get(r.theme),published=['published','live'].includes(r.status);
 modal(`<section class="hosted-room-preview" data-ambiance="${txt(r.color)}"><span class="badge">${r.isTest?'Salon de test · ':''}${({draft:'Brouillon privé',published:'Publié',live:'En cours',cancelled:'Annulé',ended:'Terminé'})[r.status]||''}</span><h2>${txt(r.title)}</h2><p>${txt(r.description||'Un thème commun, de nouvelles conversations.')}</p><dl><div><dt>Thème</dt><dd>${txt(theme.label)}</dd></div><div><dt>Départ</dt><dd>${txt(when(r.opensAt))}</dd></div><div><dt>Lieu</dt><dd>${txt(r.city)}</dd></div><div><dt>Capacité</dt><dd>${Number(r.capacity)} places · ${Number(r.capacity)/2} femmes et ${Number(r.capacity)/2} hommes</dd></div><div><dt>Échanges</dt><dd>${(r.modes||[]).map(v=>v==='audio'?'Audio':'Vidéo').join(' + ')} · ${Number(r.minAge)}–${Number(r.maxAge)} ans</dd></div></dl><div class="home-actions">${r.status==='draft'?`<button class="primary" onclick="$('#modal').close();hostedEdit('${r.id}')">Modifier mon brouillon</button>`:''}${published?`<button class="primary" onclick="$('#modal').close();hostedOpenInvitation('${r.id}')">Voir l’invitation</button>`:''}</div><p class="hosted-fine">${r.status==='draft'?'Cet aperçu reste privé. Ouvrir le brouillon ne le publie pas et ne consomme aucun crédit.':'Consulter ce salon ne réserve aucune place et ne consomme aucune entrée.'}</p></section>`);
}
function hostedEdit(id){document.querySelector('#hostedCreatedSection')?.setAttribute('open','');
 const f=$('#hostedForm'),r=hostedState?.rooms.find(x=>x.id===id);if(!accountReady||!f||!app.contains(f)||f.closest('[hidden],[inert]')||!r||r.status!=='draft'||hostedBusy)return;hostedDraftId=id;hostedRequestId=crypto.randomUUID();
 for(const key of ['title','description','theme','city','profession','minAge','maxAge','color','visibility'])f.elements[key].value=r[key]??'';
 f.elements.capacity.value=String(r.capacity);f.elements.opensAt.value=hostedLocalDate(r.opensAt);f.elements.mode.value=r.modes.length===2?'both':r.modes[0];hostedUpdatePreview();f.elements.title.focus({preventScroll:true});app.scrollTop=Math.max(0,app.scrollTop+f.getBoundingClientRect().top-app.getBoundingClientRect().top-16);$('#hostedFormStatus').textContent='Vous modifiez ce brouillon. Aucun crédit consommé.';
}
function hostedPublishTestReview(id){const r=hostedState?.rooms.find(x=>x.id===id);if(!r||!hostedState.adminTestPublishing)return;modal(`<h2>Publier votre salon de test ?</h2><p>${txt(r.title)} · ${r.capacity} places. Aucun crédit réel n’est consommé. Le salon sera accessible par lien uniquement et clairement marqué comme test. Les appels réels restent fermés.</p><button class="primary" onclick="hostedAction('${id}','publish-test')">Publier gratuitement pour tester</button>`)}
function hostedPublishReview(id){
 const r=hostedState?.rooms.find(x=>x.id===id);if(!r||!hostedState.publishingEnabled)return;const cost=r.capacity===20&&hostedState.includedAvailable?0:r.capacity===20?1:r.capacity===50?2:4;
 if(cost>hostedState.credits)return roomPremiumOffers($('#modal'),'host',true,{capacity:r.capacity,short:true});
 modal(`<h2>Publier votre salon ?</h2><p>${txt(r.title)} · ${r.capacity} places.</p><p>${cost?cost+' crédit(s) de création seront consommés.':'Votre création de 20 places incluse sera utilisée.'} Les réservations seront confirmées par paires. Les entrées des participants restent distinctes.</p><p>Le salon publié ne sera plus modifiable. Une annulation avant son début rétablit les crédits de création utilisés, une seule fois.</p><button class="primary" onclick="hostedAction('${id}','publish',${cost})">Confirmer · ${cost} crédit(s)</button>`);
}
function hostedCancelReview(id){modal(`<h2>Annuler ce salon ?</h2><p>Les réservations et le lien seront fermés. Avant son début, les crédits de création utilisés sont rétablis une fois. Cela ne constitue pas un remboursement bancaire.</p><button class="primary" onclick="hostedAction('${id}','cancel')">Confirmer l’annulation</button>`)}
function hostedRotateReview(id){modal(`<h2>Remplacer le lien de partage ?</h2><p>L’ancien lien ne fonctionnera plus. Les personnes déjà confirmées garderont leur accès ; les autres devront ouvrir le nouveau lien.</p><button class="primary" onclick="hostedAction('${id}','rotate')">Créer un nouveau lien</button>`)}
async function hostedAction(id,action,maxCredits=0){
 if(hostedBusy)return;hostedBusy=true;const gen=liveGeneration;$('#modal').querySelectorAll('button').forEach(b=>b.disabled=true);
 try{await api(action==='publish-test'?'/hosted/publish-test':'/hosted/action',action==='publish-test'?{room:id}:{room:id,action,maxCredits});if(gen!==liveGeneration)return;$('#modal').close();hostedState=await api('/hosted');if(gen!==liveGeneration)return;hostedRenderList();hostedUpdatePreview();toast('Votre choix est enregistré.')}
 catch(e){if(gen===liveGeneration)toast(e.message)}finally{if(gen===liveGeneration){hostedBusy=false;$('#modal').querySelectorAll('button').forEach(b=>b.disabled=false)}}
}
function loadInvitationQR(){return import('/invitation-qr.js')}
function invitationPhone(anchor,url,hint,active,preview){
 const panel=document.createElement('details');
 panel.className='invitation-phone';
 panel.innerHTML='<summary>Ouvrir sur mon téléphone</summary><p>'+txt(hint)+'</p><div aria-live="polite"></div>';
 const output=panel.querySelector('div');
 let revision=0;
 panel.addEventListener('toggle',async()=>{
  const current=++revision;
  output.replaceChildren();
  if(preview)preview.hidden=panel.open;
  if(!panel.open||!active())return;
  const valid=()=>current===revision&&panel.open&&panel.isConnected&&active();
  output.textContent='Création du QR code…';
  try{
   const {invitationQR}=await loadInvitationQR();
   if(valid())output.innerHTML=invitationQR(url);
  }catch{
   if(valid())output.textContent='QR code indisponible. Utilisez le lien.';
  }
 });
 anchor.after(panel);
 return panel;
}
function hostedShare(id){
 const r=hostedState?.rooms.find(x=>x.id===id);if(!r||r.status!=='published')return;
 const url=location.origin+'/salon/'+r.shareCode,theme=MomentoThemes.get(r.theme);
 modal(`<section class="hosted-share"><h2>Un lien, un premier bonjour.</h2><img class="hosted-share-image" src="/share-${theme.slug}-link-v1.png" width="1200" height="630" alt="Momento · ${txt(theme.title)}"><label>Lien de votre salon<input id="hostedShareLink" readonly value="${txt(url)}"></label><div class="home-actions">${navigator.share?`<button class="primary" data-hosted-share="native">Partager…</button>`:''}<button class="secondary" data-hosted-share="copy">Copier le lien</button></div><p>Le lien utilise le visuel du thème pour son aperçu. L’affichage final dépend du réseau.</p><div class="hosted-share-formats"><a href="/share-home-square-v1.png" download="momento-publication.png">Image carrée · 1080 × 1080 ↓</a><a href="/share-home-story-v1.png" download="momento-story.png">Story · 1080 × 1920 ↓</a></div><p class="hosted-fine">Pour une publication ou une story, ajoutez votre lien en légende ou avec un sticker. Ces deux images présentent Momento, sans les détails de votre événement. Chaque invité doit créer son compte et réserver.</p><p id="hostedShareStatus" role="status"></p></section>`);
 const dialog=$('#modal'),panel=dialog.querySelector('.hosted-share'),status=panel.querySelector('#hostedShareStatus'),input=panel.querySelector('input'),generation=liveGeneration,title=r.title;
 let closed=false,busy=false;
 let phone;
 dialog.onclose=()=>{closed=true;phone?.remove()};
 const active=()=>!closed&&dialog.open&&panel.isConnected&&dialog.querySelector('.hosted-share')===panel&&generation===liveGeneration&&accountReady&&hostedState?.rooms.some(room=>room.id===id&&room.status==='published'&&location.origin+'/salon/'+room.shareCode===url);
 if(/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(r.shareCode)){
  const preview=panel.querySelector('.hosted-share-image');
  phone=invitationPhone(preview,url,'Scannez pour ouvrir l’invitation. Connectez-vous avec l’autre compte et confirmez la réservation.'+(r.isTest?' Salon de test, sans appel réel.':''),active,preview);
 }
 const buttons=[...panel.querySelectorAll('[data-hosted-share]')];
 for(const button of buttons){
  const action=button.dataset.hostedShare;
  button.addEventListener('click',async()=>{
   if(!active()||busy||button.disabled)return;
   busy=true;buttons.forEach(b=>b.disabled=true);
   try{
    if(action==='native')await navigator.share({title,text:'Un premier bonjour avec Momento.',url});
    else{await navigator.clipboard.writeText(url);if(active())status.textContent='Lien copié.'}
   }catch(error){
    if(!active())return;
    if(action==='copy'){input.focus({preventScroll:true});input.select();status.textContent='Copiez le lien sélectionné.'}
    else if(error.name!=='AbortError')status.textContent='Copiez le lien pour le partager.';
   }finally{busy=false;if(active())buttons.forEach(b=>b.disabled=false)}
  });
 }
}
function hostedOpenInvitation(id){hostedInvitationTarget=id;go('invite')}
async function hostedLoadInvitation(generation){
 const target=hostedInvitationTarget;hostedInvitationTarget=null;const code=new URLSearchParams(location.search).get('salon');
 if(!target&&!code){app.innerHTML='<section class="empty"><h1>Retrouvez votre invitation.</h1><p>Ouvrez le lien partagé par l’organisateur.</p><button class="secondary" onclick="go(\'salon\')">Explorer les salons</button></section>';return}
 const data=await api('/hosted/registration',target?{action:'inspect',room:target}:{action:'resolve',code});
 if(generation!==liveGeneration||!accountReady)return;hostedInvitation=data;hostedRenderInvitation();
}
function hostedRenderInvitation(){
 const modes=Array.isArray(hostedInvitation.modes)?['audio','video'].filter(m=>hostedInvitation.modes.includes(m)).map(m=>m==='audio'?'Audio':'Vidéo').join(' ou '):'';
 const r=hostedInvitation,registered=['waiting','confirmed'].includes(r.registration);
 app.innerHTML=`<section class="hosted-invitation-page"><span class="home-eyebrow">${r.isTest?'SALON DE TEST':'VOTRE INVITATION MOMENTO'}</span><h1>${txt(r.title)}</h1><p>${txt(r.description)}</p><p>${txt(when(r.opensAt))} · ${txt(r.city)} · ${r.minAge}–${r.maxAge} ans</p><div class="hosted-invite-card" data-ambiance="${txt(r.color)}"><h2>${r.capacity} places${modes?' · '+modes:''}</h2><p>${liveStatus?.premium===true?'Premium · entrées sans plafond quotidien selon les places disponibles.':'Gratuit · une entrée par jour, tous salons confondus (heure de Paris).'} Une réservation ne consomme aucune entrée.</p>${liveStatus?.premium===true?'':'<p>Lorsque vous rejoignez un échange, votre entrée reste consommée même si vous quittez le salon.</p><button type="button" class="text-button" data-access-kind="entry" data-access-preview="true">Voir les accès & Premium</button>'}${MomentoRoomSeats.markup(r.id)}<p>${Number(r.rounds||10)} tête-à-tête possibles · ${Math.floor((r.roundSeconds||300)/60)} min ${String((r.roundSeconds||300)%60).padStart(2,'0')} par échange · ${Number(r.breakSeconds??30)} s pour choisir après chaque échange · ${Math.round((Date.parse(r.closesAt)-Date.parse(r.opensAt))/60000)} minutes au total.</p></div><p role="status">${r.registration==='confirmed'?'Votre place est confirmée.':r.registration==='waiting'?'Vous êtes en liste d’attente. Les places sont confirmées par paires, dans l’ordre d’inscription.':'Réservez sans consommer votre entrée quotidienne.'}</p><div class="home-actions">${r.registration==='confirmed'&&Date.parse(r.closesAt)>Date.now()?'<button class="primary" type="button" data-calendar>Ajouter au calendrier</button>':''}<button class="${registered?'secondary':'primary'}" onclick="hostedReserve('${registered?'cancel':'reserve'}')">${registered?'Annuler ma réservation':'Réserver ma place'}</button><button class="secondary" onclick="hostedRefreshInvitation()">Actualiser</button></div>${r.isTest?`<button type="button" class="secondary" data-hosted-rehearsal>Essayer la table ronde · profils fictifs</button>`:''}<div class="hosted-notice">${r.isTest?'Salon de test : les réservations servent uniquement à vérifier l’organisation. Aucun accès à un appel réel. ':''}La réservation et l’entrée sont distinctes. Votre quota ou votre abonnement sera vérifié à l’entrée. Les appels réels sont encore en préparation.</div></section>`;
 const rehearsal=app.querySelector('[data-hosted-rehearsal]');
 rehearsal?.addEventListener('click',()=>{
  if(accountReady&&rehearsal.isConnected&&r===hostedInvitation&&r.isTest)tableDemoOpen(MomentoThemes.get(r.theme).slug,r.id);
 });
 const calendar=app.querySelector('[data-calendar]');
 if(calendar){
  calendar.addEventListener('click',()=>hostedDownloadCalendar(r,calendar));
  const note=document.createElement('small');note.textContent='Fichier .ics personnel, sans lien privé. Les changements et annulations ne sont pas synchronisés.';
  calendar.parentElement.after(note);
 }
 selectedRoomBar(r,()=>hostedOpenInvitation(r.id));MomentoRoomSeats.mount(document.querySelector('#appWorkspace'));
}
async function hostedReserve(action){if(hostedBusy||!hostedInvitation)return;hostedBusy=true;const gen=liveGeneration;app.querySelectorAll('button').forEach(b=>b.disabled=true);try{const r=await api('/hosted/registration',{room:hostedInvitation.id,action});if(gen!==liveGeneration)return;hostedInvitation=r;hostedRenderInvitation()}catch(e){if(gen===liveGeneration)toast(e.message)}finally{if(gen===liveGeneration){hostedBusy=false;app.querySelectorAll('button').forEach(b=>b.disabled=false)}}}
function hostedRefreshInvitation(){if(!hostedInvitation||hostedBusy)return;hostedReserve('inspect')}

function renderHostedTeaser(){app.innerHTML=`<section class="hosted-public-teaser table-public-teaser"><div class="table-public-heading"><span class="home-eyebrow">VOTRE AMBIANCE, LEURS PREMIERS BONJOURS</span><h1>Et si vous créiez<br><em>le prochain rendez-vous ?</em></h1><p>Une passion commune, une heure de départ, des conversations qui se découvrent au fil des voix et des regards.</p><div class="home-actions"><button class="primary" onclick="hostedPublicJoin()">Créer mon compte ↗</button></div></div><div class="table-teaser-grid"><div class="table-teaser-copy"><h2>Imaginez la soirée.<br>Gardez la surprise.</h2><ol class="table-teaser-steps"><li><b>Donnez le ton.</b><span>Choisissez votre thème, votre date et votre capacité : 20, 50 ou 100 places.</span></li><li><b>Partagez l’invitation.</b><span>Un lien de salon pour rassembler les personnes autour de la même envie.</span></li><li><b>Laissez les échanges commencer.</b><span>Prénoms seulement, audio ou vidéo, et de nouvelles rencontres à chaque tour.</span></li></ol><button class="primary wide" onclick="hostedPublicJoin()">Créer mon compte pour préparer mon salon ↗</button><button class="text-button wide" onclick="pendingMemberPage='hosted';openAccount('signin')">J’ai déjà un compte</button><p class="table-teaser-note">Enregistrer un brouillon est gratuit. La création de salons se décline avec Premium ou une option dédiée.</p></div><div class="table-teaser-scene" aria-label="Illustration de votre futur salon"><span class="table-teaser-time">◷ Une heure de départ commune</span><div class="table-public-await"><span aria-hidden="true">✳</span><h2>Votre point commun.<br>Le début d’un peut-être.</h2><p>Les réglages et le lien de partage<br>vous attendent dans votre espace.</p></div></div></div></section>`}
function hostedPublicJoin(){pendingMemberPage='hosted';openAccount('signup')}

function hostedMountJoined(generation){
 const created=document.createElement('details');created.id='hostedCreatedSection';created.className='hosted-created-section';
 const summary=document.createElement('summary');summary.textContent='Mes salons créés · créer ou gérer';created.append(summary);
 while(app.firstChild)created.append(app.firstChild);app.append(created);
 const section=document.createElement('section');section.className='hosted-joined-section';section.innerHTML='<span class="home-eyebrow">MES RENDEZ-VOUS</span><h1>Salons rejoints</h1><p>Vos réservations confirmées et en attente, dans l’ordre des prochains départs. Réserver ne signifie pas être entré.</p><div data-joined-list></div><nav data-joined-pager aria-label="Pages des salons rejoints"></nav>';
 app.prepend(section);const cursors=[null];let sequence=0;
 async function load(){const ticket=++sequence,list=section.querySelector('[data-joined-list]'),pager=section.querySelector('[data-joined-pager]');list.textContent='Chargement de vos salons…';pager.replaceChildren();MomentoRoomSeats.stop();
  const current=()=>section.isConnected&&accountReady&&generation===liveGeneration&&ticket===sequence;
  try{const cursor=cursors.at(-1),params=cursor?'?'+new URLSearchParams({after:cursor.at,afterId:cursor.id}):'',data=await api('/hosted/joined'+params);if(!current())return;
   list.innerHTML=data.items.length?'<div class="hosted-room-list">'+data.items.map(r=>`<article class="hosted-room-item"><div><span class="badge">${r.registration==='confirmed'?'Place confirmée':'En liste d’attente'}${r.isTest?' · Salon de test':''}</span><h2>${txt(r.title)}</h2><p>${txt(when(r.opensAt))} · ${txt(r.city)} · ${Number(r.capacity)} places</p>${MomentoRoomSeats.markup(r.id)}</div><button class="primary" data-joined-open="${txt(r.id)}">Retrouver ce salon</button></article>`).join('')+'</div>':'<div class="empty"><h2>Votre prochain salon vous attend.</h2><p>Aucune réservation à venir. Choisissez un salon et réservez votre place pour le retrouver ici.</p><button class="primary" data-joined-discover>Découvrir les salons</button></div>';
   list.querySelector('[data-joined-discover]')?.addEventListener('click',()=>{if(current())go('salon')});
   list.querySelectorAll('[data-joined-open]').forEach(button=>{const id=button.dataset.joinedOpen;button.addEventListener('click',()=>{if(current())hostedOpenInvitation(id)})});
   pager.innerHTML='<button class="secondary" data-joined-prev>← Précédent</button><span>Page '+cursors.length+'</span><button class="secondary" data-joined-next>Suivant →</button>';
   const prev=pager.querySelector('[data-joined-prev]'),next=pager.querySelector('[data-joined-next]');pager.hidden=cursors.length===1&&!data.hasMore;prev.disabled=cursors.length===1;next.disabled=!data.hasMore||!data.next;
   prev.addEventListener('click',()=>{if(current()&&cursors.length>1){cursors.pop();load()}});next.addEventListener('click',()=>{if(current()&&data.hasMore&&data.next){cursors.push(data.next);load()}});MomentoRoomSeats.mount(section);
  }catch(error){if(!current())return;list.textContent='Vos réservations ne peuvent pas être chargées. '+error.message;const retry=document.createElement('button');retry.className='secondary';retry.textContent='Réessayer';retry.addEventListener('click',()=>{if(current())load()});list.append(retry)}
 }
 load();
}

// A local calendar copy: no participant, room identifier, invitation URL or alarm.
function hostedCalendar(room,now=Date.now()){
 const start=Date.parse(room.opensAt),end=Date.parse(room.closesAt);
 if(room.registration!=='confirmed'||!(start<end&&end>now))return null;
 const utc=value=>new Date(value).toISOString().replace(/[-:]|\.\d{3}/g,'');
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Momento//Salons//FR','BEGIN:VEVENT',
  'UID:'+crypto.randomUUID()+'@momento.invalid','DTSTAMP:'+utc(now),'DTSTART:'+utc(start),'DTEND:'+utc(end),
  'SUMMARY:Momento - '+(room.isTest?'Salon de test':'Rendez-vous en ligne'),
  'CLASS:PRIVATE','END:VEVENT','END:VCALENDAR',''].join('\r\n');
}
async function hostedDownloadCalendar(room,button){
 if(!accountReady||room!==hostedInvitation||!button.isConnected||hostedBusy)return;
 const generation=liveGeneration,epoch=accountEpoch;
 if(button.disabled)return;
 button.disabled=true;
 const current=()=>accountReady&&epoch===accountEpoch&&generation===liveGeneration&&button.isConnected&&room===hostedInvitation;
 let fresh;
 try{fresh=await api('/hosted/registration',{room:room.id,action:'inspect'})}
 catch{if(current())toast('Confirmation indisponible. Actualisez votre réservation.');return}
 finally{if(current()&&!hostedBusy)button.disabled=false}
 if(!current()||hostedBusy||fresh?.id!==room.id)return;
 const ics=hostedCalendar(fresh);
 if(!ics||fresh.opensAt!==room.opensAt||fresh.closesAt!==room.closesAt){
  hostedInvitation=fresh;hostedRenderInvitation();toast('Réservation modifiée. Vérifiez le nouveau statut.');return;
 }
 const link=document.createElement('a');
 link.download='momento.ics';
 link.href=URL.createObjectURL(new Blob([ics],{type:'text/calendar;charset=utf-8'}));
 document.body.append(link);link.click();link.remove();
 setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}
