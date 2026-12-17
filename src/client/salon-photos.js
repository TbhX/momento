/* Locked previews are a neutral asset, never a blurred copy of a private photo. */
function salonPhotoMarkup(name,source,premium=false,illustrative=false,personId=null){return `<div class="salon-photo-card"><button class="salon-photo-button ${premium?'':'is-locked'}" ${premium?`data-photo-src="${txt(source)}" data-photo-name="${txt(name)}" data-illustrative="${illustrative}" data-photo-person="${txt(personId||'')}" onclick="salonPhotoOpen(this)"`:'onclick="salonPhotoUpsell()"'} aria-label="${premium?'Voir la photo de '+txt(name):'Découvrir les photos avec Premium'}"><img src="${premium?txt(source):'/profile-locked.svg'}" alt="${premium?'Photo de '+txt(name):'Photo masquée'}" loading="lazy" ${premium?'onerror="this.hidden=true;this.nextElementSibling.hidden=false"':''}><span class="salon-photo-fallback" ${premium?'hidden':''}>${premium?'Photo indisponible':'✧ Premium'}</span></button><b>${txt(name)}</b></div>`}
function salonPhotoUpsell(place=''){
 modal(`<div class="room-premium">
  ${place?`<div class="seat-private"><img src="/profile-locked.svg" width="72" height="72" alt=""><p>${txt(place)} · Profil privé</p></div>`:''}
  <h2 id="roomOfferTitle">Découvrir ce profil</h2>
  <p>Avec Premium, découvrez les photos disponibles autour de la table.</p>
  <button type="button" class="primary wide" data-room-offers>Découvrir Premium</button>
  <button type="button" class="text-button wide" data-room-close>Revenir au salon</button>
 </div>`);
 const dialog=$('#modal');
 dialog.setAttribute('aria-labelledby','roomOfferTitle');
 dialog.querySelector('[data-room-close]').onclick=()=>dialog.close();
 dialog.querySelector('[data-room-offers]').onclick=()=>roomPremiumOffers(dialog);
}
function roomPremiumOffers(dialog){
 const flow=callDemoFlow, wallet=salonState?.shop;
 const current=()=>dialog.open&&flow&&callDemoAlive(flow)&&wallet&&salonState?.shop===wallet;
 const demo=current()&&!MomentoSalon.isPremium(salonState);
 const labels={week:'7 jours',month:'1 mois',year:'1 an'};
 const offers=Object.entries(labels).map(([sku,label])=>{
  const product=MomentoShop.catalog[sku];
  const disabled=!demo||sku==='week'&&wallet.trialUsed;
  return `<button type="button" data-formula="${sku}" ${disabled?'disabled':''}>
   <span>${label}<small>${sku==='week'?(demo&&wallet.trialUsed?'Déjà utilisée':'Sans renouvellement'):sku==='month'?'Mensuel':'Annuel'}</small></span>
   <strong>${shopMoney(product.cents)}</strong></button>`;
 }).join('');
 const show=html=>{
  modal(`<div class="room-premium">${html}<button type="button" class="text-button wide" data-room-close>Revenir au salon</button></div>`);
  const heading=dialog.querySelector('h2');
  heading.id='roomOfferTitle';heading.tabIndex=-1;
  dialog.setAttribute('aria-labelledby',heading.id);
  dialog.querySelector('[data-room-close]').onclick=()=>dialog.close();
  dialog.scrollTop=0;heading.focus({preventScroll:true});
 };
 show(`<h2>Momento Premium</h2>
  <p>Photos du salon, entrées illimitées et prolongations avec accord mutuel.</p>
  <div class="room-offers">${offers}</div>
  <p class="micro">${demo?'Abonnement simulé · Aucun débit. Le chrono continue.':'Les abonnements réels ne sont pas encore ouverts.'}</p>`);
 if(!demo)return;
 for(const button of dialog.querySelectorAll('[data-formula]'))button.onclick=()=>{
  if(!button.isConnected||!current())return;
  const sku=button.dataset.formula;
  if(!Object.hasOwn(labels,sku))return;
  const pending={sku,id:crypto.randomUUID()};
  show(salonReviewMarkup(sku,true)+'<button type="button" class="text-button wide" data-room-change>Changer de formule</button>');
  dialog.querySelector('[data-room-change]').onclick=()=>roomPremiumOffers(dialog);
  const confirm=dialog.querySelector('#shopConfirm');
  confirm.onclick=()=>{
   if(!confirm.isConnected||!current()||confirm.disabled)return;
   const status=dialog.querySelector('#shopReviewStatus');
   if(!dialog.querySelector('#shopTerms').checked){status.textContent='Confirmez les conditions de cet achat fictif.';return}
   if(MomentoSalon.isPremium(salonState)){dialog.close();return}
   const error=salonApplyPurchase(pending);
   if(error){status.textContent=error;return}
   confirm.disabled=true;
   salonSave();dialog.close();callDemoRefresh(flow,false);
   if(typeof syncPlanBadge==='function')syncPlanBadge();
   toast('Premium activé en démo · Aucun débit.');
  };
 };
}
// Photo reactions are separate from encounter votes. Rehearsal drafts stay in memory.
let salonPhotoDrafts=new WeakMap();
// The dialog is shared with account and call controls. Only clear our own view.
function dismissSalonPhoto(){
 const dialog=document.querySelector('#modal');
 if(!dialog?.querySelector('.salon-photo-full'))return;
 dialog.replaceChildren();
 if(dialog.open)dialog.close();
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)dismissSalonPhoto()});
function salonPhotoOpen(button){
 if(!button?.isConnected||button.disabled||document.hidden)return;
 const source=button.dataset.photoSrc,name=button.dataset.photoName,illustrative=button.dataset.illustrative==='true',personId=button.dataset.photoPerson;
 const allowedSource=illustrative?/^\/home-portrait-[12]\.jpg$/:/^\/api\/profile-photo\/room\/[0-9a-f-]{36}\/[0-9a-f-]{36}$/i;
 if(!allowedSource.test(source||''))return;
 if(!accountReady||!(illustrative?MomentoSalon.isPremium(salonState):liveStatus?.premium===true)){salonPhotoUpsell();return}
 const owner=salonState,person=illustrative&&MomentoSalon.people.find(p=>p.id===personId);
 if(person&&owner.blocked.includes(person.id))return;
 const available=Boolean(person),records=available?(salonPhotoDrafts.get(owner)||new Map()):null;
 if(records)salonPhotoDrafts.set(owner,records);
 const reaction=records?.get(person.id)||{liked:false,message:''};
 modal(`<h2>${txt(name)}</h2><img class="salon-photo-full" src="${txt(source)}" alt="${illustrative?'Portrait illustratif de la répétition':'Photo de '+txt(name)}"><p class="micro">${illustrative?'Portrait illustratif · profil fictif':'Les photos restent personnelles. Respectez le choix de chaque personne.'}</p><section class="photo-reactions"><button type="button" class="secondary" id="photoLike" aria-pressed="${reaction.liked}" ${available?'':'disabled'}>${reaction.liked?'♥ Photo aimée':'♡ J’aime cette photo'}</button><p class="micro">Un like sur une photo ne crée pas de match.</p><form id="photoMessageForm"><label for="photoMessage">Un petit mot</label><textarea id="photoMessage" rows="3" maxlength="500" placeholder="Un premier bonjour…" ${available?'':'disabled'}>${txt(reaction.message)}</textarea><span class="micro" id="photoMessageCount">${reaction.message.length}/500</span><button class="primary" ${available?'':'disabled'}>Enregistrer le message d’essai</button></form><p class="micro">${available?'Essai privé sur cet appareil : aucun like ni message transmis. Le texte disparaît au rechargement.':'Les likes et messages entre membres ne sont pas encore disponibles.'}</p><p id="photoReactionStatus" role="status"></p></section><button class="secondary wide" onclick="document.querySelector('#modal').close()">Revenir au salon</button>`);
 const viewer=$('#modal'),portrait=viewer.querySelector('.salon-photo-full');
 viewer.onclose=()=>{if(!viewer.open&&portrait.isConnected)dismissSalonPhoto()};
 if(!available)return;
 const dialog=$('#modal'),like=$('#photoLike'),form=$('#photoMessageForm'),input=$('#photoMessage'),status=$('#photoReactionStatus');
 const allowed=()=>dialog.open&&document.getElementById('photoMessageForm')===form&&accountReady&&salonState===owner&&MomentoSalon.isPremium(owner)&&!owner.blocked.includes(person.id);
 like.onclick=()=>{if(!allowed()){status.textContent='Cette action n’est plus disponible.';return}reaction.liked=!reaction.liked;records.set(person.id,reaction);like.setAttribute('aria-pressed',String(reaction.liked));like.textContent=reaction.liked?'♥ Photo aimée':'♡ J’aime cette photo';status.textContent=reaction.liked?'Like d’essai enregistré.':'Like d’essai retiré.'};
 input.oninput=()=>{$('#photoMessageCount').textContent=input.value.length+'/500'};
 form.onsubmit=event=>{event.preventDefault();if(!allowed()){status.textContent='Cette action n’est plus disponible.';return}const message=input.value.trim();if(!message||message.length>500){status.textContent='Écrivez entre 1 et 500 caractères.';return}reaction.message=message;records.set(person.id,reaction);status.textContent='Message d’essai enregistré, sans envoi.'};
}
window.addEventListener('pagehide',()=>{dismissSalonPhoto();salonPhotoDrafts=new WeakMap()});
