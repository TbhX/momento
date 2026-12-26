let accountReference=null,accountReady=false,accountIdentity=false,accountProfile=null,installPrompt=null,accountPersistence='legacy',accountDeletionPending=false,accountEpoch=0,accountInitSequence=0,installBound=false;
async function accountRequest(method='GET',body){const epoch=accountEpoch,owner=accountReference;const res=await fetch('/api/me',{method,credentials:'same-origin',cache:'no-store',headers:method==='GET'?{}:{'Content-Type':'application/json','X-Momento-Request':'1'},...(body?{body:JSON.stringify(body)}:{})});let data;try{data=await res.json()}catch{throw Error('Le service d’inscription ne répond pas correctement.')}if(epoch!==accountEpoch||owner!==accountReference)throw Object.assign(Error('Cette demande appartient à une ancienne session.'),{name:'AbortError'});if(data.error==='mfa_required')throw Object.assign(Error('Confirmez votre double authentification.'),{code:'mfa_required',status:403});if(res.status===401){accountIdentity=false;throw Object.assign(Error('Connectez-vous pour accéder à Momento.'),{status:401})}if(!res.ok)throw Error(res.status===400?'Vérifiez votre prénom, âge, ville et les confirmations demandées.':'Le service de compte est momentanément indisponible. Réessayez.');return data}
function restoreAccountTheme(requested){
 if(requested!=='table')return false;
 const url=new URL(location.href),slug=url.searchParams.get('salon');
 if(!MomentoThemes.catalog.some(theme=>theme.slug===slug))return false;
 MomentoThemes.select(slug);pendingMemberPage='table';url.searchParams.delete('salon');history.replaceState(null,'',url.pathname+url.search+url.hash);return true;
}
function spotifyReturnHint(requested){
 const url=new URL(location.href),hint=url.searchParams.get('spotify');
 if(requested!=='table'||url.searchParams.get('salon')!=='music'||!['return','cancelled'].includes(hint))return;
 url.searchParams.delete('spotify');history.replaceState(null,'',url.pathname+url.search+url.hash);
 return hint;
}
function revealMusicPicker(hint){
 const picker=document.querySelector('.vibe-spotify');
 if(!picker)return;
 picker.open=true;
 picker.querySelector('[data-spotify-status]').textContent=hint==='cancelled'?'Connexion annulée. Vous pouvez aussi coller un lien.':'Ouvrez vos titres aimés pour choisir un morceau.';
 picker.querySelector('[data-spotify-load]').focus();
}
// Keep the app shell; a successful sign-in still requires a new /me read.
function resumeAccount(destination=accountSignInDestination()){
 MomentoAuth.clear();
 history.replaceState(null,'',destination);
 return initAccount({resume:true});
}
async function initAccount({resume=false}={}){
 const epoch=accountEpoch,ticket=++accountInitSequence,current=()=>epoch===accountEpoch&&ticket===accountInitSequence;
 const query=new URLSearchParams(location.search);
 const requested=typeof experiencePageFromURL==='function'?experiencePageFromURL():'salon';
 const musicHint=spotifyReturnHint(requested),themedReturn=restoreAccountTheme(requested);
 const serviceReturn=query.has('shopOrder')?'shop':query.has('billing')||query.has('videoTest')?'admin':null;
 const publicRoute=['concept','plans','privacy','audit','dates','tablePreview','hostedPreview','salon'].includes(requested);
 let initialView;
 if(typeof resetPrivateServiceState==='function')resetPrivateServiceState();
 if(requested==='adminSetup'&&typeof renderAdminSetup==='function'){await MomentoAuth.init();if(!current())return;renderAdminSetup();setupInstall();return}
 if(!resume&&!serviceReturn&&!query.has('authFlow')&&!query.has('authError')&&typeof renderHome==='function'&&(publicRoute||requested==='home')){
  if(publicRoute)initialView=go(requested==='salon'?'tablePreview':requested);else renderHome();
 }else{
  document.body.classList.add('account-gated');
  app.innerHTML='<div class="route-pending" role="status">'+(musicHint?'Retour au salon Musique…':'Connexion à Momento…')+'</div>';
 }
 const waiting=app.querySelector?.('.route-pending');
 try{await MomentoAuth.init();if(!current())return;if(MomentoAuth.mustRecover()){accountIdentity=false;renderAccountGate();setupInstall();return}
 const data=await accountRequest();if(!current())return;accountReference=data.accountRef;accountIdentity=true;accountPersistence=data.persistence||'legacy';accountDeletionPending=data.deletionPending===true;
 try{if(localStorage.getItem('momento-account')!==data.accountRef){state=Momento.cleanState(null);localStorage.setItem('momento-account',data.accountRef)}}catch{state=Momento.cleanState(null)}
 accountProfile=data.profile;refreshOwnAvatars();if(data.profile){state.profile={...state.profile,...data.profile,looking:state.profile?.looking||'Tous les genres',interest:state.profile?.interest||'Proximité'};accountReady=true;if(typeof MomentoPalette!=='undefined')MomentoPalette.sync(data.accountRef);document.body.classList.remove('account-gated');save();const statusRead=accountPersistence==='supabase'&&typeof api==='function'?api('/status').then(status=>{if(!current())return;liveStatus=status;if(accountReady&&typeof refreshAdminNavigation==='function')refreshAdminNavigation()}).catch(()=>{}):Promise.resolve();
 const resuming=waiting?.isConnected;
 const target=resuming?(['signin','signup'].includes(requested)?'home':requested):
  requested==='salon'&&page==='tablePreview'?'salon':['signin','signup'].includes(page)?'home':page!=='home'?page:requested;
 const navigation=go(resuming&&serviceReturn||target);
 if(resuming&&musicHint&&page==='table'){tableDemoOpen('music');revealMusicPicker(musicHint)}
 await Promise.all([statusRead,navigation]);
 }else{
  if(['invite','table','hosted','friends','videos','shop','callDemo'].includes(requested))pendingMemberPage=requested;
  renderAccountGate();
 }
 }catch(e){if(!current())return;accountReady=false;accountIdentity=false;accountProfile=null;if(e.code==='mfa_required'&&typeof MomentoSecurity!=='undefined'){
  const destination=location.pathname+location.search+location.hash;
  const returnPath=themedReturn?accountSignInDestination().replace('#',musicHint?'&spotify='+musicHint+'#':'#'):destination;
  await MomentoSecurity.challenge(()=>resumeAccount(returnPath));
  setupInstall();return
 }
 if(typeof renderHome==='function'){
  if(query.has('authError')||typeof publicView!=='undefined'&&publicView==='account'||['signin','signup'].includes(requested))openAccount(page==='signup'||requested==='signup'?'signup':'signin');
  else if(publicView==='info'||app.querySelector('.public-tour-dialog[open]')){}
  else if(publicRoute)go(requested==='salon'?'tablePreview':requested);
  else if(themedReturn)go('tablePreview');
  else if(requested!=='home'){pendingMemberPage=requested;openAccount('signin')}
  else renderHome(e.status===401?'':e.message)
 }else renderAccountGate(e.message)
 }
 await initialView;if(current())setupInstall();
}
function renderAccountGate(error=''){if(typeof MomentoAuth!=='undefined')MomentoAuth.clear?.();stop();accountReady=false;if(typeof MomentoPalette!=='undefined')MomentoPalette.reset();if(typeof syncExperienceShell==='function')syncExperienceShell('account');document.body.classList.add('account-gated');app.innerHTML=`<button class="account-back" type="button" onclick="go('home')">← Retour à l’accueil</button><section class="onboarding${!accountIdentity?' auth-onboarding':''}"><div class="onboarding-story"><a class="brand" href="/"><img class="momento-wordmark" src="/momento-logo.png" width="2172" height="724" alt="Momento"></a><div class="eyebrow">LE DÉBUT D’UN PEUT-ÊTRE</div><h1>Une rencontre.<br><em>Ça commence<br>par vous.</em></h1><p>Créez votre profil pour découvrir les salons,<br>faire connaissance et retrouver vos amis.</p><div class="onboarding-benefits"><span>♡ 1 entrée gratuite chaque jour</span><span>▹ Audio et/ou vidéo au choix</span><span>✓ Choix privés et réciproques</span></div><span class="micro">Bêta privée · ouverture des rencontres en préparation.</span></div><div class="onboarding-card"><div class="onboarding-tabs"><b>${MomentoAuth.recovering()?'↻':(accountIdentity?'2':'1')+' / 2'}</b><span>${MomentoAuth.recovering()?'Sécurité du compte':accountIdentity?'Votre inscription Momento':'Connexion sécurisée'}</span></div><h2>${MomentoAuth.recovering()?'Un nouveau mot de passe.':accountDeletionPending?'Suppression en cours.':accountIdentity?'Faisons connaissance.':'Bienvenue sur Momento'}</h2>${error?`<p class="filter-error" role="alert">${escapeHTML(error)}</p>`:''}${accountDeletionPending?`<div class="notice"><p>Votre compte est fermé aux rencontres. La suppression doit encore être terminée.</p><button class="primary wide" onclick="deleteAccount()">Terminer la suppression</button><p id="deleteError" role="alert"></p></div>${MomentoAuth.logoutMarkup()}`:accountIdentity?`<form id="enrollForm"><label for="enrollName">Prénom</label><input id="enrollName" name="name" autocomplete="given-name" maxlength="30" required placeholder="Votre prénom"><div class="enroll-row"><div><label for="enrollAge">Âge</label><input id="enrollAge" name="age" inputmode="numeric" type="number" min="18" max="100" required placeholder="18 ans minimum"></div><div><label for="enrollCity">Ville</label><input id="enrollCity" name="city" autocomplete="address-level2" maxlength="70" required placeholder="Votre ville"></div></div><label class="check"><input name="adultConfirmed" type="checkbox" required> Je confirme avoir au moins 18 ans et respecter les autres participants.</label><p class="micro"><a href="/confidentialite.html" target="_blank" rel="noopener">Lire la confidentialité et les règles de la bêta</a></p><label class="check"><input name="storageConsent" type="checkbox" required> J’accepte l’enregistrement de mon prénom, de mon âge et de ma ville pour créer mon profil Momento.</label><p class="micro">Ces informations sont liées à votre connexion et conservées côté serveur jusqu’à suppression du profil. Les préférences de rencontre restent locales à cet appareil dans cette bêta. La majorité est déclarée, pas vérifiée par pièce d’identité.</p><button class="primary wide" id="enrollSubmit">Créer mon profil gratuit ↗</button><p id="enrollError" class="filter-error" role="alert"></p></form>${MomentoAuth.logoutMarkup('Changer de compte','account-exit')}`:`${MomentoAuth.markup()}`}${accountIdentity?'<button class="install-link" onclick="installApp()">▣ Installer Momento sur mon téléphone</button><p class="micro">Web-app mobile · pas encore publiée sur les stores.</p>':''}</div></section>`;if(!accountIdentity)MomentoAuth.bind();if(accountIdentity&&!accountDeletionPending)bindProfilePreview($('#enrollForm'));
 if(accountIdentity&&!accountDeletionPending)$('#enrollForm').onsubmit=async e=>{e.preventDefault();const form=e.currentTarget,button=form.querySelector('#enrollSubmit'),epoch=accountEpoch,owner=accountReference,current=()=>form.isConnected&&epoch===accountEpoch&&owner===accountReference;if(!current()||button.disabled)return;button.disabled=true;try{const data=Object.fromEntries(new FormData(form));data.adultConfirmed=form.elements.adultConfirmed.checked;data.storageConsent=form.elements.storageConsent.checked;const result=await accountRequest('POST',data);if(!current())return;accountProfile=result.profile;refreshOwnAvatars();state.profile={...result.profile,looking:'Tous les genres',interest:'Proximité'};accountReady=true;if(typeof MomentoPalette!=='undefined')MomentoPalette.sync(accountReference);document.body.classList.remove('account-gated');save();go(typeof pendingMemberPage==='string'?pendingMemberPage:'salon');toast('Votre inscription Momento est enregistrée.')}catch(err){if(current()){form.querySelector('#enrollError').textContent=err.message;button.disabled=false}}}}
async function updateServerProfile(profile){if(!accountReady)throw Error('Inscription requise.');const data=await accountRequest('POST',{name:profile.name,age:profile.age,city:profile.city,adultConfirmed:true,storageConsent:true});accountProfile=data.profile}
function accountControls(){return `<section class="account-controls"><h3>Mon compte Momento</h3><p>Votre profil et vos images sont enregistrés sur votre compte. Les préférences, échanges et achats des salons d’essai restent sur cet appareil ; ce sont des simulations.</p><button type="button" class="secondary" onclick="MomentoSecurity.open()">Sécurité et double authentification</button><button type="button" class="secondary" onclick="exportAccount()">Exporter mes données</button><button type="button" class="secondary" onclick="installApp()">Installer la version mobile</button>${MomentoAuth.logoutMarkup()}<button type="button" class="text-button" onclick="deleteAccountPrompt()">${accountPersistence==='supabase'?'Supprimer mon compte Momento':'Supprimer mon profil Momento'}</button></section>`}
function clearLocalBeforeLogout(){accountEpoch++;accountReady=false;accountIdentity=false;accountProfile=null;accountDeletionPending=false;if(typeof MomentoAuth!=='undefined')MomentoAuth.clear?.();if(typeof MomentoNotices!=='undefined')MomentoNotices.clear();if(typeof MomentoSecurity!=='undefined')MomentoSecurity.clear();accountReference=null;if(typeof MomentoPalette!=='undefined')MomentoPalette.reset();if(typeof resetPrivateServiceState==='function')resetPrivateServiceState();if(typeof leaveLiveRoom==='function')leaveLiveRoom();stop();try{localStorage.removeItem('momento-v1');localStorage.removeItem('momento-account')}catch{}}
function deleteAccountPrompt(){modal(`<h2>Supprimer ${accountPersistence==='supabase'?'votre compte':'votre profil'} Momento ?</h2><p>Votre profil, réservations, choix et conversations Momento seront effacés. ${accountPersistence==='supabase'?'Votre identité de connexion, vos photos et votre décor seront également supprimés.':MomentoAuth.standalone()?'Votre identité de connexion sera conservée.':'Votre compte ChatGPT restera intact.'}</p><button class="primary wide" onclick="deleteAccount()">Confirmer la suppression</button><p id="deleteError" class="filter-error" role="alert"></p>`)}
async function deleteAccount(){try{const result=await accountRequest('DELETE');if(typeof MomentoPalette!=='undefined')MomentoPalette.reset(true);if(result.identityDeleted)accountIdentity=false;accountDeletionPending=false;try{const owner=localStorage.getItem('momento-account');for(const role of ['free','premium','admin']){localStorage.removeItem('momento-salon:'+owner+':'+role);sessionStorage.removeItem('momento-salon:'+owner+':'+role)}}catch{}salonState=null;salonOwner=null;clearLocalBeforeLogout();state=Momento.cleanState(null);accountProfile=null;accountReady=false;$('#modal').close();renderAccountGate();toast('Profil Momento supprimé.')}catch(e){$('#deleteError').textContent=e.message}}
function setupInstall(){if(installBound)return;installBound=true;if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e});window.addEventListener('appinstalled',()=>{installPrompt=null;toast('Momento a été ajouté à votre écran d’accueil.')})}
async function installApp(){if(installPrompt){await installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;return}modal('<div class="eyebrow">MOMENTO SUR VOTRE TÉLÉPHONE</div><h2>Votre prochaine rencontre, à portée de main.</h2><p><b>iPhone / iPad :</b> ouvrez le site dans Safari, puis Partager → Sur l’écran d’accueil.</p><p><b>Android :</b> ouvrez le site dans Chrome, puis menu ⋮ → Ajouter à l’écran d’accueil ou Installer l’application, si proposé.</p><p><b>Ordinateur :</b> utilisez l’option d’installation de votre navigateur si elle est disponible.</p><div class="notice">La connexion Internet est nécessaire. Cette web-app installable reprend votre compte Momento ; ce n’est pas encore une application native App Store ou Google Play.</div>')}

function bindProfilePreview(form){
 if(!form)return;
 const preview=document.createElement('div');
 preview.className='member-preview';
 const initial=document.createElement('span'),text=document.createElement('strong');
 initial.setAttribute('aria-hidden','true');
 preview.append(initial,text);form.prepend(preview);
 function refresh(){
  const {name,age,city}=form.elements;
  const first=name.value.trim();
  initial.textContent=Array.from(first)[0]?.toUpperCase()||'♡';
  text.textContent=[first||'Votre aperçu',age.value&&age.validity.valid?age.value+' ans':'',city.value.trim()].filter(Boolean).join(' · ');
 }
 form.addEventListener('input',refresh);refresh();
}
