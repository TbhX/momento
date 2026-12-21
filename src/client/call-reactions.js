/* Momento gifts: illustrated local rehearsal only. No message, payment, credit or entitlement leaves the device. */
const MomentoReactions=(()=>{
 const catalogue=Object.freeze({
  hello:{name:'Bonjour',cents:0,tier:'free',duration:2300,detail:'Un petit salut animé',particle:'trail',art:'<path fill="url(#honey)" d="M19 48c-4-7-8-11-8-14 0-3 3-4 5-2l5 5-4-19c-.6-3 4-4 5-1l4 14-1-22c0-3 5-3 5 0l2 21 3-17c.5-3 5-2 5 1l-1 18 5-9c2-3 6-1 5 2l-5 18c-2 9-10 14-19 10Z"/><path d="M10 15l4 4M9 8l5 3M49 10l-2 5" fill="none" stroke="#e08caf"/>'},
  smile:{name:'Sourire',cents:0,tier:'free',duration:2400,detail:'Une bulle de bonne humeur',particle:'star',art:'<circle cx="32" cy="32" r="23" fill="url(#honey)"/><path d="M20 28q4-6 8 0m8 0q4-6 8 0M22 37q10 13 20 0" fill="none"/><circle cx="17" cy="35" r="4" fill="#ed9ebb" stroke="none"/><circle cx="47" cy="35" r="4" fill="#ed9ebb" stroke="none"/><path d="M17 18q7-7 15-7" fill="none" stroke="#fff9ee" stroke-width="2.5"/>'},
  thanks:{name:'Merci',cents:0,tier:'free',duration:2500,detail:'Un cœur tout doux',particle:'heart',art:'<path d="M32 52C7 37 7 21 17 20q10-2 15 8 5-10 15-8C57 21 57 37 32 52Z" fill="url(#blush)"/><path d="m31 7 1 7 1-7M15 11l4 4M49 11l-4 4" fill="none" stroke="#e8b86d"/><path d="M24 33q8 8 16 0" fill="none" stroke="#fff9f4"/>'},
  heart:{name:'Coup de cœur',cents:19,tier:'signature',duration:2800,detail:'Cœur nacré, pulsation et pluie de cœurs',particle:'heart',art:'<path d="M32 54C3 33 8 15 20 14q8 0 12 9 4-9 12-9c12 1 17 19-12 40Z" fill="url(#ruby)"/><path d="M32 46C14 32 15 23 22 22q6 0 10 8 5-8 10-8c8 1 8 10-10 24Z" fill="url(#blush)" stroke="none" opacity=".8"/><path d="M15 25q0-5 6-5" fill="none" stroke="#fff9f4" stroke-width="3"/><path fill="url(#honey)" stroke="none" d="m51 3 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z"/>'},
  spark:{name:'Étincelle',cents:29,tier:'signature',duration:2900,detail:'Éclat doré et lumière qui rayonne',particle:'star',art:'<path d="m32 4 7 20 21 8-21 7-7 21-7-21L4 32l21-8Z" fill="url(#honey)"/><path d="m32 11 3 17 17 4-17 3-3 17-3-17-17-3 17-4Z" fill="#fffbed" stroke="none"/><path d="m50 6 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z" fill="url(#ruby)"/><path d="m12 43 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" fill="url(#sky)"/>'},
  coffee:{name:'Un café ?',cents:39,tier:'signature',duration:3000,detail:'Tasse de porcelaine et volutes en cœur',particle:'steam',art:'<ellipse cx="30" cy="52" rx="26" ry="5" fill="url(#lilac)"/><path d="M10 25h36v15c0 12-36 12-36 0ZM46 28h5q12 0 9 10-2 7-14 7" fill="url(#blush)"/><ellipse cx="28" cy="25" rx="18" ry="5" fill="#9a634e"/><path d="M22 21q-7-6 0-12m10 11q-7-6 0-12" fill="none" stroke="#c89cf5" stroke-width="2.4"/><path d="M28 42c-11-6-8-15 0-8 8-7 11 2 0 8Z" fill="#fff9ee" stroke="none"/><path d="M14 30v8" stroke="#fff9f4" stroke-width="2.5"/>'},
  rose:{name:'Rose de velours',cents:49,tier:'signature',duration:3300,detail:'Rose qui fleurit et pétales flottants',particle:'petal',art:'<path d="M32 57V28M32 48q-15 0-16-13 12 0 16 13M32 41q14 0 17-11-13-1-17 11" fill="url(#jade)"/><path d="M32 36C12 31 9 14 22 11q6-2 10 5 7-11 17-5c13 11 2 22-17 25Z" fill="url(#ruby)"/><path d="M16 20q7-9 18 2 10-11 17-2-6 12-19 13-11-1-16-13Z" fill="url(#blush)"/><path d="M23 18q11-5 17 4-3 10-13 6-10-4-4-10Z" fill="url(#ruby)"/><path d="M26 19q8-1 9 5-7 4-9-5" fill="none" stroke="#ffc2ce"/>'},
  star:{name:'Tu brilles',cents:69,tier:'signature',duration:3400,detail:'Étoile scintillante et couronne de lumière',particle:'star',art:'<path d="m32 4 8 18 20 3-15 13 4 20-17-10-17 10 4-20L4 25l20-3Z" fill="url(#honey)"/><path d="m32 4 0 28 8-10 20 3-28 7 13 6 4 20-17-26v16l-17 10 17-26-13 6L4 25l28 7-8-10Z" fill="#fff4c4" opacity=".65" stroke="none"/><path d="M22 32q0-3 4-3m12 0q4 0 4 3m-15 6q5 5 10 0" fill="none"/><circle cx="18" cy="37" r="3" fill="#e69abc" stroke="none"/><circle cx="46" cy="37" r="3" fill="#e69abc" stroke="none"/>'},
  vinyl:{name:'Même fréquence',cents:89,tier:'signature',duration:3600,detail:'Disque irisé qui tourne et notes dansantes',particle:'note',art:'<circle cx="32" cy="32" r="26" fill="url(#night)"/><circle cx="32" cy="32" r="21" fill="none" stroke="#ac9fe0"/><circle cx="32" cy="32" r="17" fill="none" stroke="#a8c9f0" opacity=".7"/><path d="M13 25q1-8 9-11M42 50q8-4 10-12" stroke="#f3d9fc" stroke-width="2.4" fill="none"/><circle cx="32" cy="32" r="12" fill="url(#ruby)"/><circle cx="32" cy="32" r="3" fill="#fff7ec"/><path d="M46 9v12c-7-2-8 5-3 5 3 0 5-2 5-5V10l8 3V9Z" fill="url(#honey)"/>'},
  butterfly:{name:'Papillons de soie',cents:119,tier:'rare',duration:4100,detail:'Ailes irisées, envol et nuage de papillons',particle:'wing',art:'<path d="M32 31C7-10 0 24 16 36 2 48 22 63 32 36 42 63 62 48 48 36 64 24 57-10 32 31Z" fill="url(#lilac)"/><path d="M31 31C7 0 10 30 20 32l11 1Zm2 0C57 0 54 30 44 32l-11 1ZM30 36Q8 38 18 49q8 6 12-13Zm4 0q22 2 12 13-8 6-12-13Z" fill="url(#sky)" stroke="#d6b3f2"/><path d="M15 14l12 15M49 14 37 29M18 45l10-6m18 6-10-6" fill="none" stroke="#fff5fe"/><path d="M32 28v16M32 28l-7-11m7 11 7-11" fill="none"/><circle cx="11" cy="19" r="2" fill="#fff9f5" stroke="none"/><circle cx="53" cy="19" r="2" fill="#fff9f5" stroke="none"/>'},
  flame:{name:'Flamme secrète',cents:149,tier:'rare',duration:4200,detail:'Flamme rose et or, braises ascendantes',particle:'ember',art:'<path d="M32 58C0 49 9 30 22 22q-2 10 3 13C33 18 26 15 36 5c0 16 20 21 19 38-1 10-10 15-23 15Z" fill="url(#ruby)"/><path d="M32 54C12 48 19 35 33 23q-2 12 7 17c7 8 0 14-8 14Z" fill="url(#honey)"/><path d="M32 51q-10-4 0-15 10 11 0 15Z" fill="#fff7e2" stroke="none"/><path d="M48 9l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill="#ffe4a9" stroke="none"/>'},
  moon:{name:'Lune de satin',cents:199,tier:'rare',duration:4500,detail:'Lune nacrée en orbite, pluie céleste',particle:'moon',art:'<path d="M34 7C10 0 1 24 10 42c8 17 31 18 43-1C26 49 19 19 34 7Z" fill="url(#sky)"/><path d="M20 13C6 27 15 48 35 50" fill="none" stroke="#fff8f8" stroke-width="3"/><path d="m46 4 4 10 10 4-10 4-4 10-4-10-10-4 10-4Z" fill="url(#honey)"/><circle cx="22" cy="37" r="3" fill="#e8a4c6" stroke="none"/><path d="M13 22h5m-2.5-2.5v5M49 34h6m-3-3v6" stroke="#f6e1aa" stroke-width="1.7"/>'},
  bouquet:{name:'Bouquet éternel',cents:249,tier:'rare',duration:4700,detail:'Bouquet de roses et cascade de pétales',particle:'petal',art:'<path d="M12 27 31 60 53 27 32 37Z" fill="url(#lilac)"/><path d="M31 57 19 20m12 37 2-42m-2 42 17-35" stroke="#689f91" stroke-width="3"/><path d="M14 34q-6-6-5-13 11 0 15 12m18 2q2-12 14-14 1 12-14 14" fill="url(#jade)"/><path d="M18 30C2 25 4 10 14 10q5 0 8 6 6-8 13-1 6 12-17 15Z" fill="url(#ruby)"/><path d="M32 25C16 20 20 4 30 5q5 0 7 6 7-8 13 0 5 11-18 14Z" fill="url(#blush)"/><path d="M46 31C32 29 33 15 42 15q5 0 7 5 7-7 12 0 3 9-15 11Z" fill="url(#ruby)"/><path d="M29 47q-17-7-14 0 1 6 14 2 12 11 15 4 2-6-15-6Z" fill="url(#honey)"/><path d="M25 37 14 32l16 24" fill="none" stroke="#ffe0ec"/>'},
  diamond:{name:'Diamant du cœur',cents:349,tier:'exception',duration:5200,detail:'Diamant facetté, anneau lumineux et reflets prismatiques',particle:'diamond',art:'<path d="M5 22 18 7h28l13 15L32 58Z" fill="url(#sky)"/><path d="M5 22h54L32 58Z" fill="url(#lilac)"/><path d="m18 7 7 15L5 22Zm28 0-7 15h20ZM25 22l7-15 7 15Z" fill="#fff4ff"/><path d="M25 22h14L32 58Z" fill="url(#pearl)"/><path d="m5 22 20 0 7 36Zm54 0H39l-7 36Z" fill="url(#sky)" opacity=".55"/><path d="M32 58 18 7m14 51L46 7M5 22h54" fill="none" stroke="#f4f4ff" stroke-width="1.1"/><path d="m52 3 2 7 7 2-7 2-2 7-2-7-7-2 7-2Z" fill="url(#honey)" stroke="none"/>'},
  fireworks:{name:'Grand moment',cents:499,tier:'exception',duration:5500,detail:'Feu d’artifice pastel, halo et étoiles sur toute la vidéo',particle:'firework',art:'<circle cx="32" cy="32" r="27" fill="url(#night)" stroke="#bfa9f3"/><path d="M32 6v17m0 18v17M6 32h17m18 0h17M13 13l12 12m14 14 12 12M13 51l12-12m14-14 12-12" stroke="#fbe0ad" stroke-width="2.5" fill="none"/><path d="M32 12l4 13 13-6-6 13 13 4-13 4 6 13-13-6-4 13-4-13-13 6 6-13-13-4 13-4-6-13 13 6Z" fill="url(#ruby)" stroke="none"/><path d="M32 26l2 5 5 1-5 2-2 5-2-5-5-2 5-1Z" fill="#fff9df" stroke="none"/>'},
  galaxy:{name:'Univers Momento',cents:699,tier:'exception',duration:6000,detail:'Galaxie irisée, orbites et pluie de constellations',particle:'planet',art:'<ellipse cx="32" cy="32" rx="31" ry="12" transform="rotate(-28 32 32)" fill="none" stroke="#eac0f5" stroke-width="2"/><circle cx="32" cy="32" r="23" fill="url(#night)"/><path d="M12 24Q35 8 52 27M11 37q24-18 41-4M19 49q17-16 31-10" fill="none" stroke="#bfa6ef" stroke-width="4" opacity=".5"/><path d="M32 46C11 31 16 18 24 18q5 0 8 6 5-7 10-6c8 2 10 15-10 28Z" fill="url(#ruby)"/><ellipse cx="32" cy="32" rx="31" ry="12" transform="rotate(-28 32 32)" stroke="#fff1d2" fill="none" stroke-width="1.4" stroke-dasharray="82 80"/><path d="m53 3 2 6 6 2-6 2-2 6-2-6-6-2 6-2ZM9 45l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill="url(#honey)" stroke="none"/>'}
 });
 const tiers={free:'Offert',signature:'Signature',rare:'Rare',exception:'Exception'};
 const prices=new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR'});
 const price=cents=>cents?prices.format(cents/100):'Offert';
 const entries=Object.entries(catalogue);
 const paidIds=entries.filter(([,g])=>g.cents).map(([id])=>id);
 const counts={free:entries.filter(([,g])=>!g.cents).length,signature:entries.filter(([,g])=>g.cents).length};
 let artSequence=0;
 const gradients={
  honey:['#fff8d8','#ffcb87','#d68b48'],blush:['#fff1f7','#f2a9c7','#c970a0'],ruby:['#ffe0ec','#e873a3','#a53d74'],
  sky:['#f5faff','#a7d6f4','#7198cf'],lilac:['#fff0fa','#c8b3f1','#927cc9'],night:['#af92d5','#5f548c','#302747'],
  jade:['#e7f9ea','#a7d9bb','#589a83'],pearl:['#ffffff','#e4d7fa','#9bcde8']
 };
 function art(id){
  const prefix='gift'+(++artSequence)+'-';
  const defs=Object.entries(gradients).map(([name,[a,b,c]])=>'<linearGradient id="'+prefix+name+'" x1="0" y1="0" x2="1" y2="1"><stop stop-color="'+a+'"/><stop offset=".48" stop-color="'+b+'"/><stop offset="1" stop-color="'+c+'"/></linearGradient>').join('');
  return '<svg viewBox="0 0 64 64" aria-hidden="true" stroke="#69485f" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><defs>'+defs+'</defs>'+catalogue[id].art.replace(/url\(#([a-z]+)\)/g,(_,name)=>'url(#'+prefix+name+')')+'</svg>'
 }
 const particles={
  trail:'✦',star:'✧',heart:'♥',steam:'♡',petal:'❧',note:'♪',wing:'ʚɞ',ember:'✧',moon:'☾',diamond:'✦',firework:'✳',planet:'✧'
 };
 function mount(f){
  const stage=document.querySelector('#callDemoStage'),actions=document.querySelector('.conversation-view .call-moment-top-actions');
  if(!stage||!actions)return null;
  let quote=null,tab='free',turn='',effectTimer=0,lastSent=-Infinity;
  const toggle=document.createElement('button');toggle.type='button';toggle.className='call-reaction-toggle';toggle.hidden=true;toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-controls','callReactionTray');toggle.setAttribute('aria-label','Envoyer un cadeau');toggle.innerHTML=art('heart')+'<span>Cadeaux</span>';actions.prepend(toggle);
  const tray=document.createElement('section');tray.id='callReactionTray';tray.className='call-reaction-tray';tray.dataset.callReactions='';tray.hidden=true;tray.setAttribute('aria-label','Cadeaux Momento');
  const effect=document.createElement('aside');effect.className='call-reaction-effect';effect.hidden=true;effect.setAttribute('role','status');stage.append(tray,effect);
  const currentTurn=()=>f.state.personId+':'+f.state.round;
  const allowed=()=>callDemoAlive(f)&&!callDemoHidden()&&!f.waitingPeer&&['date','private','continued'].includes(f.state.phase)&&!document.querySelector('#modal')?.open&&!f.table?.callMinimized;
  function clearEffect(){clearTimeout(effectTimer);if(!effect.hidden||effect.firstChild){effect.hidden=true;effect.replaceChildren()}}
  function close(restore=true){if(tray.hidden)return;const focused=tray.contains(document.activeElement);if(quote)clearEffect();quote=null;tray.hidden=true;tray.replaceChildren();toggle.setAttribute('aria-expanded','false');if(focused&&restore&&!toggle.hidden)toggle.focus({preventScroll:true})}
  function grid(paid){return entries.filter(([,item])=>!!item.cents===paid).map(([id,item])=>'<button type="button" class="reaction-sticker" data-reaction="'+id+'" data-tier="'+item.tier+'" data-price="'+item.cents+'" aria-label="'+item.name+' · '+price(item.cents)+(item.cents?' par envoi':'')+'">'+art(id)+'<span>'+item.name+'</span><b>'+price(item.cents)+'</b>'+(item.cents?'<small>'+tiers[item.tier]+'</small>':'')+'</button>').join('')}
  function render(){
   const heading='<div class="reaction-tray-head"><div><strong>Le bar à cadeaux</strong><small>Les petites attentions Momento</small></div><button type="button" data-reaction-close aria-label="Fermer les cadeaux">×</button></div>';
   const item=quote&&catalogue[quote.id];
   tray.classList.toggle('gift-picker',!!item);
   if(item){
    tray.innerHTML='<div class="gift-browser">'+
     '<button type="button" data-reaction-back aria-label="Retour à la collection">‹ Tous</button>'+
     '<span aria-live="polite"><strong>'+item.name+'</strong><small>'+tiers[item.tier]+' · '+(paidIds.indexOf(quote.id)+1)+' / '+paidIds.length+'</small></span>'+
     '<button type="button" data-reaction-close aria-label="Fermer les cadeaux">×</button></div>'+
     '<div class="gift-controls"><button type="button" data-step="-1" aria-label="Cadeau précédent">‹</button>'+
     '<button type="button" data-reaction-preview aria-label="Rejouer gratuitement : '+item.detail+'">↻ Revoir</button>'+
     '<button type="button" class="primary" data-reaction-confirm>Simuler l’envoi · '+price(quote.cents)+'</button>'+
     '<button type="button" data-step="1" aria-label="Cadeau suivant">›</button></div>'+
     '<p class="reaction-feedback" role="status">Aperçu gratuit · aucun débit ni envoi réel</p>';
    tray.scrollTop=0;return
   }
   tray.innerHTML=heading+'<div class="reaction-tabs" aria-label="Collections"><button type="button" data-reaction-tab="free" aria-pressed="'+(tab==='free')+'">Offerts <small>'+counts.free+'</small></button><button type="button" data-reaction-tab="signature" aria-pressed="'+(tab==='signature')+'">✧ Cadeaux animés <small>'+counts.signature+'</small></button></div><div class="reaction-set-title"><b>'+(tab==='free'?'Pour briser la glace':'Du petit cœur au grand spectacle')+'</b><span>'+(tab==='free'?'Gratuit':'Prix par envoi · indicatifs')+'</span></div><div class="reaction-grid">'+grid(tab==='signature')+'</div><p class="reaction-local-note">Essai local · aucune transaction ni envoi réel.</p>';
  }
  function show(id,preview=false){
   if(!allowed()||turn!==currentTurn()||!Object.hasOwn(catalogue,id))return false;
   if(!preview&&performance.now()-lastSent<750){const feedback=tray.querySelector('.reaction-feedback');if(feedback)feedback.textContent='Patientez un instant avant le prochain cadeau.';return false}
   if(!preview)lastSent=performance.now();
   const item=catalogue[id],count=item.tier==='exception'?18:item.tier==='rare'?14:item.tier==='signature'?10:6;
   clearEffect();effect.dataset.gift=id;effect.dataset.tier=item.tier;effect.dataset.preview=String(preview);effect.style.setProperty('--gift-duration',(item.duration/1000)+'s');
   const decoration='<div class="gift-particles" aria-hidden="true">'+Array.from({length:count},()=>'<i>'+particles[item.particle]+'</i>').join('')+'</div>';
   effect.innerHTML='<div class="gift-scene"><div class="gift-halo" aria-hidden="true"></div>'+decoration+'<div class="gift-hero">'+art(id)+'</div><div class="gift-caption"><b>'+item.name+'</b><small>'+(preview?'Aperçu sans achat':item.cents?'Envoi d’essai · '+price(item.cents)+' simulés':'Réaction d’essai · offerte')+'</small></div></div>';
   effect.hidden=false;effectTimer=setTimeout(clearEffect,item.duration);
   if(!preview){quote=null;close()}
   return true
  }
  function choose(id,focus='[data-reaction-preview]'){
   if(!allowed()||turn!==currentTurn()||!Object.hasOwn(catalogue,id))return;
   const item=catalogue[id];if(item.cents){tab='signature';quote={id,turn,cents:item.cents};render();show(id,true);tray.querySelector(focus).focus({preventScroll:true});return}
   show(id)
  }
  function sync(){
   const next=currentTurn();const visible=allowed();toggle.hidden=!visible;
   if(turn!==next){turn=next;lastSent=-Infinity;close(false);clearEffect()}
   if(!visible){close(false);clearEffect()}
  }
  toggle.addEventListener('click',()=>{
   sync();if(!allowed()||!callDemoCheck(f)||!allowed())return;
   if(!tray.hidden){close();return}
   if(callMomentOwn())callMomentDismiss();
   turn=currentTurn();tray.hidden=false;toggle.setAttribute('aria-expanded','true');render();tray.querySelector('[data-reaction-close]').focus({preventScroll:true})
  });
  tray.addEventListener('click',event=>{
   const button=event.target.closest('button');if(!button||!tray.contains(button)||tray.hidden)return;
   if(button.hasAttribute('data-reaction-close')){close();return}
   const previous=turn;if(!allowed()||!callDemoCheck(f)||previous!==currentTurn()||!allowed()||tray.hidden){close();return}
   if(button.dataset.reactionTab==='free'||button.dataset.reactionTab==='signature'){tab=button.dataset.reactionTab;render();tray.querySelector('[data-reaction-tab="'+tab+'"]').focus({preventScroll:true});return}
   if(button.hasAttribute('data-reaction-back')&&quote){
    const id=quote.id;clearEffect();quote=null;render();
    const card=tray.querySelector('[data-reaction="'+id+'"]');card.focus({preventScroll:true});card.scrollIntoView?.({block:'center'});return
   }
   if(button.dataset.step&&quote){
    const step=button.dataset.step==='1'?1:-1;
    choose(paidIds[(paidIds.indexOf(quote.id)+step+paidIds.length)%paidIds.length],'[data-step="'+step+'"]');return
   }
   if((button.hasAttribute('data-reaction-confirm')||button.hasAttribute('data-reaction-preview'))&&quote?.turn===turn&&catalogue[quote.id]?.cents===quote.cents){show(quote.id,button.hasAttribute('data-reaction-preview'));return}
   if(button.dataset.reaction)choose(button.dataset.reaction)
  });
  tray.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close()}});
  function visibility(){if(callDemoHidden()){close(false);clearEffect()}}
  document.addEventListener('visibilitychange',visibility);
  return{sync,close,dispose(){close(false);clearEffect();document.removeEventListener('visibilitychange',visibility);toggle.remove();tray.remove();effect.remove()}}
 }
 return{mount}
})();
