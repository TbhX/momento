/* Momento's original sticker collection. Local rehearsal only: no message, payment or entitlement leaves the device. */
const MomentoReactions=(()=>{
 const rose='#eb9db9',blue='#a9c5ed',gold='#ffd79d',ink='#684760',cream='#fff5f5';
 const catalogue=Object.freeze({
  hello:{name:'Bonjour',art:'<path fill="'+gold+'" d="M19 48c-4-7-8-11-8-14 0-3 3-4 5-2l5 5-4-19c-.6-3 4-4 5-1l4 14-1-22c0-3 5-3 5 0l2 21 3-17c.5-3 5-2 5 1l-1 18 5-9c2-3 6-1 5 2l-5 18c-2 9-10 14-19 10Z"/><path d="M10 15l4 4M9 8l5 3M49 10l-2 5" fill="none" stroke="'+rose+'"/>'},
  smile:{name:'Sourire',art:'<circle cx="32" cy="32" r="23" fill="'+gold+'"/><path d="M20 28q4-6 8 0m8 0q4-6 8 0M22 37q10 13 20 0" fill="none"/><circle cx="17" cy="35" r="4" fill="'+rose+'" stroke="none"/><circle cx="47" cy="35" r="4" fill="'+rose+'" stroke="none"/>'},
  thanks:{name:'Merci',art:'<path d="M32 52C7 37 7 21 17 20q10-2 15 8 5-10 15-8C57 21 57 37 32 52Z" fill="'+rose+'"/><path d="m31 7 1 7 1-7M15 11l4 4M49 11l-4 4" fill="none" stroke="'+gold+'"/><path d="M24 33q8 8 16 0" fill="none" stroke="'+cream+'"/>'},
  heart:{name:'Coup de cœur',paid:true,art:'<path d="M32 53C3 33 8 15 20 14q8 0 12 9 4-9 12-9c12 1 17 19-12 39Z" fill="'+rose+'"/><path d="M15 25q0-5 6-5" fill="none" stroke="'+cream+'"/><path fill="'+gold+'" stroke="none" d="m51 3 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z"/>'},
  spark:{name:'Étincelle',paid:true,art:'<path d="m32 5 7 20 20 7-20 7-7 20-7-20-20-7 20-7Z" fill="'+gold+'"/><path d="m50 6 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z" fill="'+rose+'"/><path d="m12 43 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" fill="'+blue+'"/>'},
  rose:{name:'Une rose',paid:true,art:'<path d="M32 54V28M32 45q-15 0-16-13 12 0 16 13M32 39q14 0 17-11-13-1-17 11" fill="#addbc4"/><path d="M32 35c-18-5-23-21-9-24 4-1 7 2 9 5 4-9 13-9 18-2 8 11-2 18-18 21Z" fill="'+rose+'"/><path d="M22 16q17 0 10 14 12-2 15-11" fill="none"/>'},
  star:{name:'Tu brilles',paid:true,art:'<path d="m32 5 8 17 19 3-14 13 4 19-17-9-17 9 4-19L5 25l19-3Z" fill="'+gold+'"/><path d="M22 32q0-3 4-3m12 0q4 0 4 3m-15 6q5 5 10 0" fill="none"/><circle cx="18" cy="37" r="3" fill="'+rose+'" stroke="none"/><circle cx="46" cy="37" r="3" fill="'+rose+'" stroke="none"/>'},
  butterfly:{name:'Papillons',paid:true,art:'<path d="M32 31C7-10 0 24 16 36 2 48 22 63 32 36 42 63 62 48 48 36 64 24 57-10 32 31Z" fill="'+blue+'"/><path d="M14 22q4-12 13 8M50 22q-4-12-13 8M15 46q6 6 12-4M49 46q-6 6-12-4" fill="none" stroke="'+rose+'" stroke-width="4"/><path d="M32 29v15M32 29l-7-11m7 11 7-11" fill="none"/>'},
  vinyl:{name:'Même fréquence',paid:true,art:'<circle cx="32" cy="32" r="26" fill="#756285"/><circle cx="32" cy="32" r="20" fill="none" stroke="'+blue+'"/><circle cx="32" cy="32" r="12" fill="'+rose+'"/><circle cx="32" cy="32" r="3" fill="'+cream+'"/><path d="M13 25q1-8 9-11" stroke="'+cream+'" fill="none"/><path d="M46 10v12c-7-2-8 5-3 5 3 0 5-2 5-5V10l8 3v-4Z" fill="'+gold+'"/>'},
  moon:{name:'Sous les étoiles',paid:true,art:'<path d="M34 7C10 0 1 24 10 42c8 17 31 18 43-1C26 49 19 19 34 7Z" fill="'+blue+'"/><path d="m46 4 4 10 10 4-10 4-4 10-4-10-10-4 10-4Z" fill="'+gold+'"/><circle cx="22" cy="37" r="3" fill="'+rose+'" stroke="none"/>'},
  coffee:{name:'Un café ?',paid:true,art:'<path d="M10 25h36v15c0 12-36 12-36 0ZM46 28h5q12 0 9 10-2 7-14 7" fill="'+rose+'"/><path d="M7 52h45M22 21q-7-6 0-12m10 11q-7-6 0-12" fill="none" stroke="'+blue+'"/><path d="M28 42c-11-6-8-15 0-8 8-7 11 2 0 8Z" fill="'+cream+'" stroke="none"/>'},
  flame:{name:'Ça pétille',paid:true,art:'<path d="M32 58C0 49 9 30 22 22q-2 10 3 13C33 18 26 15 36 5c0 16 20 21 19 38-1 10-10 15-23 15Z" fill="'+rose+'"/><path d="M32 52C18 47 24 35 33 28q0 12 6 13c4 7-1 11-7 11Z" fill="'+gold+'"/>'}
 });
 function art(id){return '<svg viewBox="0 0 64 64" aria-hidden="true" stroke="'+ink+'" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+catalogue[id].art+'</svg>'}
 function mount(f){
  const stage=document.querySelector('#callDemoStage'),actions=document.querySelector('.conversation-view .call-moment-top-actions');
  if(!stage||!actions)return null;
  let unlocked=false,quote=null,tab='free',turn='',effectTimer=0,lastSent=-Infinity;
  const toggle=document.createElement('button');toggle.type='button';toggle.className='call-reaction-toggle';toggle.hidden=true;toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-controls','callReactionTray');toggle.setAttribute('aria-label','Envoyer un émoji');toggle.innerHTML=art('smile')+'<span>Émojis</span>';actions.prepend(toggle);
  const tray=document.createElement('section');tray.id='callReactionTray';tray.className='call-reaction-tray';tray.dataset.callReactions='';tray.hidden=true;tray.setAttribute('aria-label','Réactions Momento');
  const effect=document.createElement('aside');effect.className='call-reaction-effect';effect.hidden=true;effect.setAttribute('role','status');stage.append(tray,effect);
  const currentTurn=()=>f.state.personId+':'+f.state.round;
  const allowed=()=>callDemoAlive(f)&&!callDemoHidden()&&!f.waitingPeer&&['date','private','continued'].includes(f.state.phase)&&!document.querySelector('#modal')?.open&&!f.table?.callMinimized;
  function clearEffect(){clearTimeout(effectTimer);effect.hidden=true;effect.replaceChildren()}
  function close(restore=true){if(tray.hidden)return;const focused=tray.contains(document.activeElement);quote=null;tray.hidden=true;tray.replaceChildren();toggle.setAttribute('aria-expanded','false');if(focused&&restore&&!toggle.hidden)toggle.focus({preventScroll:true})}
  function grid(paid){return Object.entries(catalogue).filter(([,item])=>!!item.paid===paid).map(([id,item])=>'<button type="button" class="reaction-sticker" data-reaction="'+id+'" aria-label="'+item.name+(paid&&!unlocked?' · Signature verrouillé':'')+'">'+art(id)+'<span>'+item.name+'</span>'+(paid&&!unlocked?'<small aria-hidden="true">✦</small>':'')+'</button>').join('')}
  function render(){
   const heading='<div class="reaction-tray-head"><strong>Les petites attentions</strong><button type="button" data-reaction-close aria-label="Fermer les émojis">×</button></div>';
   tray.innerHTML=heading+(quote?'<div class="reaction-quote">'+art(quote.id)+'<strong>Collection Signature</strong><p>9 émojis exclusifs à envoyer pendant cet essai.</p><b>1,90 € <small>· tarif indicatif</small></b><p>Activation fictive, sans débit ni abonnement. La collection restera ouverte pour cette visite.</p><button type="button" class="primary" data-reaction-unlock>Activer en démo</button><button type="button" class="secondary" data-reaction-back>Retour</button></div>':'<div class="reaction-tabs" aria-label="Collections"><button type="button" data-reaction-tab="free" aria-pressed="'+(tab==='free')+'">Offerts <small>3</small></button><button type="button" data-reaction-tab="signature" aria-pressed="'+(tab==='signature')+'">✧ Signature <small>9</small></button></div><div class="reaction-set-title"><b>'+(tab==='free'?'Pour briser la glace':'Petites attentions exclusives')+'</b><span>'+(tab==='free'?'Gratuit':unlocked?'Activée en démo':'1,90 € le pack · indicatif')+'</span></div><div class="reaction-grid">'+grid(tab==='signature')+'</div><p class="reaction-local-note">Essai local · aucun envoi à un membre.</p>');
  }
  function send(id){
   if(!allowed()||turn!==currentTurn()||!Object.hasOwn(catalogue,id))return;
   if(catalogue[id].paid&&!unlocked){tab='signature';quote={id,turn};render();tray.querySelector('[data-reaction-unlock]').focus({preventScroll:true});return}
   if(performance.now()-lastSent<750)return;lastSent=performance.now();
   clearEffect();effect.innerHTML=art(id)+'<span>'+catalogue[id].name+' <small>· réaction d’essai</small></span>';effect.hidden=false;effectTimer=setTimeout(clearEffect,2600);close();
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
   if(button.hasAttribute('data-reaction-back')){quote=null;render();tray.querySelector('[data-reaction-close]').focus({preventScroll:true});return}
   if(button.hasAttribute('data-reaction-unlock')&&quote?.turn===turn&&!unlocked){unlocked=true;quote=null;render();tray.querySelector('[data-reaction=heart]').focus({preventScroll:true});return}
   if(button.dataset.reaction)send(button.dataset.reaction)
  });
  tray.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close()}});
  function visibility(){if(callDemoHidden()){close(false);clearEffect()}}
  document.addEventListener('visibilitychange',visibility);
  return{sync,close,dispose(){close(false);clearEffect();document.removeEventListener('visibilitychange',visibility);toggle.remove();tray.remove();effect.remove()}}
 }
 return{mount}
})();
