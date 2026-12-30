let salonShopPending=null;
let salonStripeOrders=[],salonStripeBusy=false;
const shopMoney=cents=>(cents/100).toLocaleString('fr-FR',{style:'currency',currency:'EUR'});
const shopDate=at=>new Date(at).toLocaleString('fr-FR',{timeZone:'Europe/Paris',day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'});
function salonShop(){
 const s=salonState.shop,premium=MomentoSalon.isPremium(salonState),sub=s.subscription,active=MomentoShop.active(s);
 $('#salonContent').innerHTML=`<div class="shop-intro"><span class="salon-kicker">UN PEU PLUS DE LIBERTÉ</span><h2>À chaque envie, son accès.</h2><p>Une entrée gratuite chaque jour. Des extras à la carte, ou tous les salons avec Premium. Les mêmes tarifs pour tous les genres.</p><div class="shop-wallet"><span><b>${MomentoShop.isRehearsalUnlimited(s)?'∞':s.entryCredits}</b> entrée${s.entryCredits>1?'s':''} achetée${s.entryCredits>1?'s':''}</span><span><b>${MomentoShop.isRehearsalUnlimited(s)?'∞':s.videoCredits}</b> accès privé${s.videoCredits>1?'s':''}</span><span><b>${MomentoShop.isRehearsalUnlimited(s)?'∞':s.hostCredits}</b> crédit(s) de création fictifs</span><span>${premium?'✦ Premium actif dans l’essai':'♡ Formule gratuite'}</span></div><div class="notice">Boutique de démonstration. Prix proposés TTC, achats et remboursements fictifs. Aucun débit ni renouvellement bancaire.</div></div><section data-offer="extras"><h3 class="salon-section-title">Un extra, quand vous voulez.</h3><div class="shop-grid">${['entry','entries','video'].map(id=>{const p=MomentoShop.catalog[id];return`<article class="shop-card"><span class="shop-icon">${p.kind==='entry'?'↗':'▹'}</span><h3>${p.name}</h3><strong>${shopMoney(p.cents)}</strong><p>${id==='entry'?'Entrez une fois de plus dans le salon de votre choix.':id==='entries'?'Trois entrées supplémentaires, à utiliser au fil de vos envies.':'Après un match : un lien ami avec une prolongation de 3 minutes, ou un second rendez-vous audio/vidéo de 15 minutes.'}</p><small>${p.kind==='entry'?'Les accès inutilisés restent disponibles. Une sortie volontaire consomme l’entrée.':'La demande est gratuite. Un accès est utilisé seulement après les deux accords et votre confirmation. Le destinataire ne paie pas pour accepter.'}</small><button class="secondary wide" onclick="salonBuyReview('${id}')" ${premium?'disabled':''}>${premium?'Inclus avec Premium':'Tester cet achat'}</button></article>`}).join('')}</div></section><section data-offer="hosting"><h3 class="salon-section-title">Un salon à votre image.</h3><div class="shop-grid">${[20,50,100].map(n=>`<article class="shop-card"><span class="shop-icon">✧</span><h3>Créer un salon · ${n} places</h3><strong>${shopMoney(MomentoShop.catalog['host'+n].cents)}</strong><p>${n/2} femmes et ${n/2} hommes maximum. Confirmation par paires et liste d’attente.</p><small>Crédits fictifs uniquement. Aucun droit de publication réel.</small><button class="secondary wide" onclick="salonBuyReview('host${n}')">Simuler cet achat</button></article>`).join('')}</div><p>Premium prévoit une création de 20 places incluse tous les 30 jours. Cette démonstration n’active aucun salon réel.</p></section><section data-offer="plans"><h3 class="salon-section-title">Premium, selon votre rythme.</h3><p>Entrées et réentrées sans plafond selon les places disponibles. Audio ou vidéo, liens amis et échanges privés après accord réciproque.</p><div class="shop-grid shop-plans">${['week','month','year'].map(id=>{const p=MomentoShop.catalog[id];return`<article class="shop-card ${id==='year'?'featured':''}"><span class="salon-status">${id==='week'?'DÉCOUVERTE':id==='year'?'ÉCONOMISEZ 49 € / AN':'SANS ENGAGEMENT ANNUEL'}</span><h3>${p.name}</h3><strong>${shopMoney(p.cents)}<small>${id==='week'?' / 7 jours':id==='month'?' / mois':' / an'}</small></strong>${id==='year'?'<p>Soit 5,83 € / mois. Paiement annuel de 69,90 € en une fois.</p>':''}<p>${id==='week'?'Une seule découverte par compte. Aucun passage automatique à un abonnement.':'Renouvellement '+(id==='month'?'mensuel':'annuel')+' proposé. Résiliation gratuite à tout moment ; accès conservé jusqu’à l’échéance.'}</p><details><summary>Conditions et remboursements</summary><small>${id==='week'?'Semaine payante. Rétractation légale applicable ; aucun remboursement commercial automatique après service entièrement exécuté, sous réserve des consentements et droits applicables.':'Garantie commerciale : remboursement intégral demandé sous 15 jours après la souscription initiale, avec fin des accès Premium. Vos droits légaux restent applicables.'}</small></details><button class="${id==='year'?'primary':'secondary'} wide" onclick="salonBuyReview('${id}')" ${premium||id==='week'&&s.trialUsed?'disabled':''}>${premium?'Premium déjà actif':id==='week'&&s.trialUsed?'Découverte déjà utilisée':'Essayer cette formule'}</button></article>`}).join('')}</div></section><section class="shop-management"><h3>Mon abonnement d’essai</h3>${sub?`<p>${MomentoShop.catalog[sub.plan].name} · ${sub.refunded?'remboursement simulé effectué':active?'actif jusqu’au '+shopDate(sub.endsAt):'période terminée'}</p><p>${sub.plan==='week'?'La semaine s’arrête automatiquement. Choisissez ensuite une formule si vous souhaitez continuer.':sub.renew?'Renouvellement prévu dans le modèle commercial ; aucun prélèvement dans cet essai.':'Renouvellement annulé. Vous gardez l’accès jusqu’à la date payée.'}</p>${active&&sub.plan!=='week'&&sub.renew?'<button class="secondary" onclick="salonCancelReview()">Résilier sans frais</button>':''}${!sub.refunded?'<button class="text-button" onclick="salonWithdrawalReview()">Me rétracter / demander un remboursement</button>':''}`:`<p>${premium?'Vous utilisez le profil Premium de test de l’organisateur. Aucun contrat ni paiement n’y est associé.':'Aucune formule active. Vous gardez votre entrée gratuite quotidienne.'}</p>`}</section><details class="shop-terms"><summary>Comprendre mes accès et mes droits</summary><p>Une résiliation arrête le renouvellement et conserve l’accès jusqu’à l’échéance. Une rétractation remboursée met fin au contrat et à l’accès Premium. Ce sont deux actions différentes.</p><p>La garantie de 15 jours concerne la souscription initiale mensuelle ou annuelle. Elle ne supprime aucun droit légal. Pour la semaine, une exécution immédiate doit être demandée expressément ; un remboursement peut dépendre de la prestation déjà fournie et de son exécution complète.</p><p>Les demandes vidéo restent libres d’être refusées. Trois invitations actives au maximum pour chaque compte. Aucun achat ne garantit une réponse, un match ou une place dans un salon complet.</p><p>Les rendez-vous dans les bars, cafés et salons partenaires arriveront plus tard. Ils ne sont pas vendus ici.</p><a href="https://www.service-public.gouv.fr/particuliers/vosdroits/F10485" target="_blank" rel="noopener">Consulter les règles de rétractation</a></details>${liveStatus?.admin?'<section class="shop-management"><h3>Stripe · laboratoire de la boutique</h3><p>Réservé à l’organisateur. Utilisez uniquement des cartes de test. Les paiements confirmés ajoutent des droits à ce profil d’essai, sans activer les rencontres réelles.</p><button class="secondary" onclick="salonStripeSync()">Vérifier mes achats Stripe test</button><button class="text-button" onclick="go(\'admin\')">Gérer aussi l’ancien abonnement test</button><p id="shopStripeStatus" role="status">La synchronisation par webhook reste obligatoire avant une vente réelle.</p></section>':''}<h3 class="salon-section-title">Historique fictif</h3><div class="shop-history">${s.orders.length?s.orders.slice().reverse().map(o=>`<div><span><b>${MomentoShop.catalog[o.sku].name}</b><small>${shopDate(o.at)}</small></span><span>${shopMoney(o.cents)}${o.refundedCents?' · remboursement '+shopMoney(o.refundedCents):''}</span></div>`).join(''):'Aucun achat simulé.'}</div>`;
 if(typeof sectionPicker!=='function')return;
 const root=$('#salonContent');
 const [extras,hosting,plans]=['extras','hosting','plans'].map(key=>root.querySelector('[data-offer="'+key+'"]'));
 if(plans&&extras&&hosting){
  sectionPicker(extras,'Boutique',[
   ['Premium',[plans]],
   ['Extras',[extras]],
   ['Organiser',[hosting]]
  ]);
 }
}
// The member dialog never settles Stripe orders or changes server entitlements.
function salonInlineHistory({dialog,wallet,current,show,back}){
 const size=5;
 let offset=0;
 function bind(selector,action){
  const button=dialog.querySelector(selector);
  if(button)button.onclick=()=>{
   if(button.isConnected&&current()&&!button.disabled)action();
  };
 }
 function historyView(message=''){
  const sub=wallet.subscription;
  const order=wallet.orders.find(o=>o.id===sub?.orderId);
  const local=order&&order.source!=='stripe-test';
  const active=MomentoShop.active(wallet);
  const rows=wallet.orders.slice().reverse().slice(offset,offset+size);
  const summary=sub?`<section class="shop-current">
   <strong>${MomentoShop.catalog[sub.plan].name}</strong>
   <p>${sub.refunded?'Remboursé':!active?'Accès terminé':(sub.renew?'Renouvellement prévu le ':'Accès jusqu’au ')+shopDate(sub.endsAt)}</p>
   ${local&&active&&sub.renew?'<button class="secondary wide" data-stop-renew>Arrêter le renouvellement</button>':''}
   ${local&&!sub.refunded?'<button class="text-button wide" data-review-refund>Demander une rétractation</button>':''}
   ${order?.source==='stripe-test'?'<small>Gestion réservée au laboratoire Stripe de test.</small>':''}
  </section>`:'';
  show(`<h2>Mes achats d’essai</h2>
   <p class="micro">Aucun débit bancaire · Simulation</p>
   <p role="status">${message}</p>${summary}
   <div class="room-offers">${rows.map(o=>`<div class="table-price">
    <span>${MomentoShop.catalog[o.sku].name}<small>${shopDate(o.at)}</small>
    ${o.refundedCents?'<small>Remboursé : '+shopMoney(o.refundedCents)+'</small>':''}</span>
    <strong>${shopMoney(o.cents)}</strong></div>`).join('')||'Aucun achat simulé.'}</div>
   <div class="offer-choices">
    ${offset?'<button data-newer>Plus récents</button>':''}
    ${offset+size<wallet.orders.length?'<button data-older>Plus anciens</button>':''}
   </div>
   ${liveStatus?.admin&&accountPersistence!=='supabase'?'<button class="text-button wide" data-lab>Ouvrir le laboratoire Stripe</button>':''}
   <button class="secondary wide" data-shop-back>Retour aux offres</button>`);
  bind('[data-shop-back]',back);
  bind('[data-lab]',()=>{dialog.close();go('shop')});
  bind('[data-older]',()=>{offset+=size;historyView()});
  bind('[data-newer]',()=>{offset-=size;historyView()});
  bind('[data-stop-renew]',()=>review(sub,false));
  bind('[data-review-refund]',()=>review(sub,true));
 }
 function review(sub,refund){
  const quote=refund?MomentoShop.withdrawal(wallet):null;
  const allowed=!refund||quote.automatic;
  show(`<h2>${refund?'Rétractation d’essai':'Arrêter le renouvellement ?'}</h2>
   <p>${!refund?'Votre accès reste actif jusqu’au '+shopDate(sub.endsAt)+'.':
   allowed?'Remboursement fictif de '+shopMoney(quote.cents)+(quote.proRata?' au prorata':'')+'. Votre accès Premium d’essai prendra fin immédiatement.':quote.message||quote.error}</p>
   <p class="micro">Aucune opération bancaire.</p>
   ${allowed?'<button class="primary wide" data-shop-approve>Confirmer la simulation</button>':''}
   <button class="secondary wide" data-history-back>Retour à mes achats</button>`);
  bind('[data-history-back]',()=>historyView());
  bind('[data-shop-approve]',()=>{
   if(sub!==wallet.subscription||sub.refunded)return historyView();
   if(refund){
    if(salonMedia||salonPreparation||callDemoFlow)return historyView('Terminez votre essai en cours avant la rétractation.');
    const now=Date.now();
    if(MomentoShop.withdrawal(wallet,now).cents!==quote.cents)return review(sub,true);
    if(!MomentoShop.withdraw(wallet,now).ok)return historyView();
   }else if(!sub.renew||!MomentoShop.cancel(wallet))return historyView();
   salonSave();syncPlanBadge();
   if(document.querySelector('#salonLobbyPreview'))salonLobby();
   historyView(refund?'Remboursement simulé enregistré.':'Renouvellement d’essai arrêté.');
  });
 }
 historyView();
}
function salonBuyReview(sku){
 const p=MomentoShop.catalog[sku];if(!p)return;salonShopPending={sku,id:crypto.randomUUID()};
 modal(salonReviewMarkup(sku));
}
function salonReviewMarkup(sku,inRoom=false){
 const p=MomentoShop.catalog[sku];
 return `<div class="salon-sheet"><span class="salon-kicker">RÉCAPITULATIF · ACHAT FICTIF</span><h2>${p.name}</h2><p class="shop-review-price">${shopMoney(p.cents)} ${sku==='month'?'/ mois':sku==='year'?'/ an':sku==='week'?'pour 7 jours':''}</p><p>${p.kind==='entry'?p.quantity+' entrée(s) supplémentaire(s), conservées tant qu’elles ne sont pas utilisées.':p.kind==='host'?p.quantity+' crédit(s) fictifs de création. Ils ne modifient pas les droits de votre compte.':p.kind==='video'?'Un accès privé de 15 minutes après accord réciproque. L’invitation est gratuite.':sku==='week'?'7 jours Premium, puis arrêt automatique. Aucun abonnement imposé ensuite.':'Tous les salons pendant '+(sku==='month'?'un mois':'un an')+'. Renouvellement '+(sku==='month'?'mensuel':'annuel')+' prévu ; résiliation gratuite avec maintien jusqu’à l’échéance.'}</p>${p.kind==='premium'?`<label class="check"><input id="shopImmediate" type="checkbox"> Je demande le démarrage immédiat du service.</label>${sku==='week'?'<label class="check"><input id="shopWithdrawalAck" type="checkbox"> Je reconnais que je peux perdre mon droit de rétractation une fois le service entièrement exécuté, dans les conditions légales.</label><p class="micro">Avant exécution complète, vos droits légaux restent applicables. La semaine ne bénéficie pas de la garantie commerciale de 15 jours.</p>':'<p>Garantie commerciale de remboursement intégral sous 15 jours après souscription initiale. Un remboursement met fin aux avantages Premium.</p>'}`:''}<label class="check"><input id="shopTerms" type="checkbox"> J’ai lu le prix, la durée et les conditions de cet achat fictif.</label><div class="notice">${inRoom?('Démo uniquement · Aucun débit.'+(typeof callDemoFlow!=='undefined'&&callDemoFlow&&callDemoFlow.state.phase!=='preview'?' Le chrono continue pendant votre choix.':'')):'Le bouton de simulation ajoute des droits locaux sans paiement. Le laboratoire Stripe, réservé à l’organisateur, utilise uniquement de l’argent de test.'}</div><p id="shopReviewStatus" role="alert"></p><button class="primary wide" id="shopConfirm" ${inRoom?'':'onclick="salonConfirmPurchase()"'}>Simuler l’achat · ${shopMoney(p.cents)}</button>${!inRoom&&liveStatus?.admin&&sku!=='week'&&p.kind!=='host'?'<button class="secondary wide" id="shopStripeConfirm" onclick="salonStripeCheckout()">Tester cet achat avec Stripe</button>':''}</div>`;
}
function salonConfirmPurchase(){
 const pending=salonShopPending;if(!pending)return;const status=$('#shopReviewStatus');if(!$('#shopTerms').checked){status.textContent='Lisez puis confirmez les conditions de cet achat.';return}
 const error=salonApplyPurchase(pending);
 if(error){status.textContent=error;return}
 salonShopPending=null;salonSave();$('#modal').close();salonOpen('shop');if(typeof syncPlanBadge==='function')syncPlanBadge();toast('Achat fictif ajouté. Aucun débit bancaire.');
}
function salonApplyPurchase(pending){
 const result=MomentoShop.buy(salonState.shop,pending.sku,{id:pending.id,immediate:$('#shopImmediate')?.checked===true,acknowledged:$('#shopWithdrawalAck')?.checked===true});if(result.error)return result.error;
 if(adminSandboxActive&&liveStatus?.admin&&MomentoShop.catalog[pending.sku]?.kind==='premium'){adminSandboxPremiumSource='subscription';salonState.adminPlanMode='subscription'}
}
function salonCancelReview(){const sub=salonState.shop.subscription;if(!sub)return;modal(`<h2>Arrêter le renouvellement ?</h2><p>Vous garderez Premium jusqu’au ${shopDate(sub.endsAt)}. Aucun frais de résiliation. Cette action ne rembourse pas la période payée.</p><button class="primary wide" onclick="salonCancelSubscription()">Confirmer la résiliation d’essai</button><button class="secondary wide" onclick="document.querySelector('#modal').close()">Conserver le renouvellement</button>`)}
function salonCancelSubscription(){const order=salonState.shop.orders.find(o=>o.id===salonState.shop.subscription?.orderId);if(order?.source==='stripe-test'){salonStripeManage('cancel',order.stripeId);return}MomentoShop.cancel(salonState.shop);salonSave();$('#modal').close();salonOpen('shop');if(typeof syncPlanBadge==='function')syncPlanBadge();toast('Renouvellement fictif annulé. Votre accès continue jusqu’à l’échéance.')}
function salonWithdrawalReview(){const result=MomentoShop.withdrawal(salonState.shop);modal(`<h2>Rétractation et remboursement.</h2>${result.automatic?`<p>Montant fictif : <b>${shopMoney(result.cents)}</b>${result.proRata?' au prorata du service restant':''}.</p><p>Le remboursement met fin immédiatement aux droits Premium de cette formule. Vos autres accès achetés restent disponibles.</p><button class="primary wide" onclick="salonWithdrawSubscription()">Simuler la rétractation et le remboursement</button>`:`<p>${result.error||result.message}</p><div class="notice">Ce parcours ne transmet aucune demande réelle. Le traitement des demandes et les confirmations sur support durable sont à connecter avant vente.</div>`}`)}
function salonWithdrawSubscription(){const order=salonState.shop.orders.find(o=>o.id===salonState.shop.subscription?.orderId);if(order?.source==='stripe-test'){salonStripeManage('withdraw',order.stripeId);return}const r=MomentoShop.withdraw(salonState.shop);if(!r.ok){salonWithdrawalReview();return}salonStopMedia();salonSave();$('#modal').close();salonOpen('shop');if(typeof syncPlanBadge==='function')syncPlanBadge();toast('Remboursement fictif enregistré. Premium est terminé.')}

async function salonStripeCheckout(){
 if(!liveStatus?.admin||salonStripeBusy||!salonShopPending||salonShopPending.sku==='week'||MomentoShop.catalog[salonShopPending.sku]?.kind==='host')return;const pending=salonShopPending,out=$('#shopReviewStatus');if(!$('#shopTerms').checked){out.textContent='Confirmez les conditions avant le test Stripe.';return}
 salonStripeBusy=true;const button=$('#shopStripeConfirm');button.disabled=true;out.textContent='Préparation du paiement Stripe de test…';
 try{const r=await api('/shop-test/checkout',{sku:pending.sku,orderId:pending.id,persona:salonPersona,terms:true,immediate:$('#shopImmediate')?.checked===true,acknowledged:$('#shopWithdrawalAck')?.checked===true});const u=new URL(r.url);if(r.mode!=='test'||u.protocol!=='https:'||u.hostname!=='checkout.stripe.com')throw Error('Lien Stripe de test invalide.');if(pending===salonShopPending&&button.isConnected&&button.closest('dialog')?.open&&accountReady)MomentoNavigation.external(u)}catch(e){out.textContent=e.message}finally{salonStripeBusy=false;button.disabled=false}
}
async function salonStripeSync(restorePersona=false){
 if(!liveStatus?.admin||salonStripeBusy)return;salonStripeBusy=true;const out=$('#shopStripeStatus');if(out)out.textContent='Vérification des paiements de test auprès de Stripe…';
 try{const data=await api('/shop-test/status');salonStripeOrders=data.orders;const requested=new URLSearchParams(location.search).get('shopOrder'),returned=data.orders.find(o=>o.id===requested);if(restorePersona&&returned&&returned.persona!==salonPersona)salonSwitchPersona(returned.persona);
  for(const r of data.orders.filter(o=>o.persona===salonPersona).reverse())MomentoShop.reconcile(salonState.shop,r);MomentoSalon.refreshDay(salonState);salonSave();salonShop();$('#shopStripeStatus').textContent=data.orders.length?'Paiements de test vérifiés côté serveur. Seuls les paiements confirmés accordent des droits d’essai.':'Aucun achat de test dans la nouvelle boutique.';
  if(requested){const u=new URL(location.href);u.searchParams.delete('shopOrder');u.searchParams.delete('cancelled');history.replaceState(null,'',u.pathname+u.search+u.hash)}
 }catch(e){const target=$('#shopStripeStatus');if(target)target.textContent=e.message;else toast(e.message)}finally{salonStripeBusy=false}
}
async function salonStripeManage(action,orderId){
 if(!liveStatus?.admin||salonStripeBusy)return;salonStripeBusy=true;
 try{const r=await api('/shop-test/'+action,{orderId});MomentoShop.reconcile(salonState.shop,r.order);salonSave();salonStopMedia();$('#modal').close();salonOpen('shop');if(typeof syncPlanBadge==='function')syncPlanBadge();toast(action==='cancel'?'Renouvellement Stripe test annulé. Accès conservé jusqu’à l’échéance.':'Remboursement Stripe test enregistré. Aucun mouvement d’argent réel.')}
 catch(e){toast(e.message)}finally{salonStripeBusy=false}
}

function salonInviteVideo(personId){
 if(salonState.relations[personId]!=='friends'){toast('Ajoutez ce profil en ami et attendez son acceptation.');return}const r=MomentoShop.invite(salonState.shop,personId);if(r.error){toast(r.error);return}salonSave();salonOpen('videos');
}
function salonVideos(){const s=salonState.shop;$('#salonContent').innerHTML=`<p class="salon-section-copy">Invitez un ami à poursuivre en audio et/ou vidéo. La demande est gratuite ; chacun reste libre d’accepter.</p><div class="notice">Parcours d’essai : acceptations et présence de l’autre personne sont simulées. Aucun appel réel entre membres.</div><div class="shop-video-list">${s.requests.length?s.requests.slice().reverse().map(r=>{const p=MomentoSalon.people.find(p=>p.id===r.personId);return`<article class="shop-card"><div class="salon-person-row"><span class="salon-mini" style="--profile-color:${p.color}">${p.name[0]}</span><div><h3>${txt(p.name)}</h3><p>${({pending:'Invitation en attente',accepted:'Invitation acceptée',declined:'Invitation refusée',cancelled:'Invitation annulée',done:'Conversation terminée'})[r.status]}</p></div></div>${r.status==='pending'?`<button class="secondary" onclick="salonVideoReply('${r.id}','accept')">Simuler son acceptation</button><button class="text-button" onclick="salonVideoReply('${r.id}','decline')">Simuler son refus</button>`:''}${r.status==='accepted'?`<p>${MomentoSalon.isPremium(salonState)?'Accès inclus avec Premium.':r.consumed?'Accès déjà consommé pour cette conversation.':MomentoShop.balance(s,'videoCredits')>0?'Un accès vidéo sera utilisé au démarrage.':'Ajoutez un accès vidéo à la boutique avant de démarrer.'}</p><button class="primary wide" onclick="salonVideoStartReview('${r.id}')">Tester le démarrage</button>`:''}${['pending','accepted'].includes(r.status)?`<button class="text-button" onclick="salonVideoReply('${r.id}','cancel')">Annuler l’invitation</button>`:''}</article>`}).join(''):'<div class="salon-empty"><span>▹</span><h2>Une conversation à poursuivre.</h2><p>Retrouvez vos amis pour envoyer une première invitation.</p><button class="primary" onclick="go(\'friends\')">Voir mes amis</button></div>'}</div><button class="text-button" onclick="quickShop('video')">Voir mes accès dans la boutique</button>`}
function salonVideoReply(id,action){MomentoShop.reply(salonState.shop,id,action);salonSave();salonOpen('videos')}
function salonVideoStartReview(id){modal(`<h2>Commencer le moment vidéo ?</h2><p>Durée prévue : 15 minutes, en audio et/ou vidéo. Dans cet essai, seul l’aperçu de vos appareils est réel ; l’autre participant est fictif.</p><label class="check"><input id="shopBothPresent" type="checkbox"> Simuler la présence et l’accord des deux participants.</label><p id="videoStartStatus" role="alert"></p><button class="primary wide" onclick="salonVideoStart('${id}')">Confirmer puis choisir mes appareils</button>`)}
function salonVideoStart(id){
 const r=salonState.shop.requests.find(r=>r.id===id);if(!r||r.status!=='accepted')return;if(!$('#shopBothPresent').checked){$('#videoStartStatus').textContent='Confirmez la présence simulée des deux personnes.';return}
 if(!r.consumed&&!MomentoSalon.isPremium(salonState)&&MomentoShop.balance(salonState.shop,'videoCredits')<1){quickShop('video',()=>salonVideoStartReview(id));return}
 // Device permission is obtained before the rehearsal credit can be consumed.
 salonPreparePrivateMedia(id);
}
function salonPreparePrivateMedia(id){salonPrepareMedia();salonPreparation.privateRequest=id;$('#salonMediaStart').textContent='Autoriser et commencer l’aperçu privé';$('#modal .notice').textContent='Cet aperçu privé ne consomme aucune entrée de salon. L’accès vidéo est inclus avec Premium, ou utilise un crédit acheté après acceptation.';$('#salonMediaStatus').textContent='Votre accès vidéo sera utilisé seulement après autorisation des appareils. Un refus ne consomme rien.'}
function salonPrivatePreview(id){document.body.classList.add('call-page');const r=salonState.shop.requests.find(r=>r.id===id),p=MomentoSalon.people.find(p=>p.id===r?.personId);if(!p)return;$('#salonContent').innerHTML=`<div class="notice"><b>Conversation privée · répétition locale</b><p>${txt(p.name)} est un profil fictif. Aucun son ni image ne sont transmis. Le format prévu est de 15 minutes ; cet aperçu local s’arrête après 2 minutes.</p></div>${privateCallMarkup(p,salonMedia.mode)}`;salonAttachPreview()}
function salonFinishPrivate(id){salonStopMedia();MomentoShop.reply(salonState.shop,id,'finish');salonSave();salonOpen('videos')}

let sandboxStripeLoader;
function loadSandboxStripe(){
 if(!sandboxStripeLoader)sandboxStripeLoader=new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  script.src='https://js.stripe.com/endive/stripe.js';
  script.onload=()=>resolve(window.Stripe);
  script.onerror=()=>{script.remove();sandboxStripeLoader=null;reject(Error('stripe_unavailable'))};
  document.head.append(script);
 });
 return sandboxStripeLoader;
}
function openSandboxCheckout(gen){
 if(!accountReady||!liveStatus?.admin||page!=='admin'||liveGeneration!==gen)return;
 const dialog=$('#modal');
 modal(`<section class="room-premium sandbox-checkout">
  <h2 id="sandbox-title">Tester Stripe</h2>
  <p>Carte de test uniquement. Aucun débit réel, aucun crédit ni abonnement Momento.</p>
  <label>Offre<select class="wide" data-sku>${Object.entries(MomentoShop.catalog).map(([sku,item])=>
   `<option value="${sku}">${item.name} · ${shopMoney(item.cents)}</option>`).join('')}</select></label>
  <button class="primary wide" data-start>Ouvrir le paiement de test</button>
  <p role="status"></p><div id="sandbox-stripe"></div>
  <button class="secondary wide" data-check hidden>Vérifier la confirmation</button>
  <button class="text-button wide" data-exit>Fermer</button></section>`);
 dialog.setAttribute('aria-labelledby','sandbox-title');
 const root=dialog.querySelector('.sandbox-checkout'),select=root.querySelector('select');
 const start=root.querySelector('[data-start]'),check=root.querySelector('[data-check]'),out=root.querySelector('[role=status]');
 let checkout=null,id=null,disposed=false;
 const active=()=>!disposed&&dialog.open&&root.isConnected&&gen===liveGeneration&&page==='admin'&&accountReady&&liveStatus?.admin;
 function dispose(){
  disposed=true;observer.disconnect();dialog.removeEventListener('close',dispose);
  checkout?.destroy();checkout=null;
 }
 const observer=new MutationObserver(()=>{if(!active())dispose()});
 observer.observe(dialog,{childList:true,attributes:true,attributeFilter:['open']});
 dialog.addEventListener('close',dispose);
 root.querySelector('[data-exit]').onclick=()=>dialog.close();
 check.onclick=async()=>{
  if(!active()||!id||check.disabled)return;
  check.disabled=true;out.textContent='Vérification auprès du serveur…';
  try{
   const status=await api('/admin/sandbox-checkout',{action:'status',id});
   if(!active())return;
   const confirmed=status.confirmed===true&&status.sku===select.value&&status.cents===MomentoShop.catalog[select.value].cents;
   out.textContent=confirmed?'Test confirmé par le serveur · '+shopMoney(status.cents)+' · Aucun débit réel.':'Confirmation Stripe en attente. Ne payez pas une seconde fois.';
   check.hidden=confirmed;
  }catch{if(active())out.textContent='Confirmation indisponible. Réessayez la vérification.'}
  finally{check.disabled=false}
 };
 start.onclick=async()=>{
  if(!active()||start.disabled)return;
  start.disabled=true;select.disabled=true;id??=crypto.randomUUID();
  out.textContent='Préparation du test…';
  try{
   const Stripe=await loadSandboxStripe();
   if(!active())return;
   const data=await api('/admin/sandbox-checkout',{action:'start',id,sku:select.value,consent:true});
   if(!active())return;
   if(!data.publicKey?.startsWith('pk_test_')||!data.clientSecret?.startsWith('cs_test_'))throw Error();
   const form=await Stripe(data.publicKey).createEmbeddedCheckoutPage({
    fetchClientSecret:async()=>data.clientSecret,
    onComplete:()=>{
     if(!active())return;
     checkout?.destroy();checkout=null;check.hidden=false;check.click();
    }
   });
   if(!active()){form.destroy();return}
   checkout=form;form.mount('#sandbox-stripe');start.hidden=true;out.textContent='';
  }catch{
   if(!active())return;
   checkout?.destroy();checkout=null;
   out.textContent='Impossible de charger Stripe. Vérifiez la configuration de test.';
   start.disabled=false;start.textContent='Réessayer cette commande';
  }
 };
}
