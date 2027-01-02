/* Shared salon rehearsal UI. All people are explicitly fictional; no group media. */
const tableGenderLabels={all:'Tous les genres',woman:'Femmes',man:'Hommes',nonbinary:'Personnes non binaires',other:'Autres genres'};
const tableInterests=['Tous','Musique','Voyages','Cinéma','Cuisine','Sport'];
function tableCompatible(gender='all',blocked=[],criteria={}){return MomentoSalon.people.slice(0,Object.hasOwn(criteria,'format')?(criteria.format?.capacity||20)-1:MomentoSalon.people.length).filter(p=>MomentoThemes.themeAllows(criteria.theme,criteria.themePreferences,p.id)&&(criteria.theme!=='nearby'||criteria.nearbyIds?.has(p.id))&&!blocked.includes(p.id)&&(!gender||gender==='all'||p.gender===gender)&&p.age>=(criteria.minAge??18)&&p.age<=(criteria.maxAge??100)&&(!criteria.interest||criteria.interest==='Tous'||p.theme===criteria.interest)&&(!criteria.intent||criteria.intent==='both'||p.intent==='both'||p.intent===criteria.intent))}
function tablePreferenceFields(prefix='table'){const change='tablePreferencesChanged()';return `<div class="table-wish-grid"><label for="${prefix}Gender">Qui souhaitez-vous rencontrer ?<select id="${prefix}Gender" onchange="tableFilter(this.value)" required><option value="" disabled selected>Choisir le genre recherché</option>${Object.entries(tableGenderLabels).map(([v,l])=>`<option value="${v}">${l}</option>`).join('')}</select></label><details class="wish-refine"><summary>Affiner mes envies</summary><div class="wish-options">${ageRangeFields(prefix+'MinAge',prefix+'MaxAge')}<label for="${prefix}Interest">Un centre d’intérêt<select id="${prefix}Interest" onchange="${change}">${tableInterests.map(v=>`<option>${v}</option>`).join('')}</select></label><label for="${prefix}Intent">Mon envie aujourd’hui<select id="${prefix}Intent" onchange="${change}"><option value="both">Amitié ou amour</option><option value="friendship">Faire des amis</option><option value="love">Une rencontre amoureuse</option></select></label></div></details></div>`}
function tableReadPreferences(prefix){return{gender:$('#'+prefix+'Gender').value,minAge:$('#'+prefix+'MinAge').valueAsNumber,maxAge:$('#'+prefix+'MaxAge').valueAsNumber,interest:$('#'+prefix+'Interest').value,intent:$('#'+prefix+'Intent').value}}
function tableAgeError({minAge,maxAge}){if(![minAge,maxAge].every(age=>Number.isInteger(age)&&age>=18&&age<=100))return 'Indiquez deux âges entiers entre 18 et 100 ans.';return minAge>maxAge?'L’âge minimum doit précéder l’âge maximum.':''}
function tablePreferencesValid(p){return Object.hasOwn(tableGenderLabels,p.gender)&&!tableAgeError(p)&&tableInterests.includes(p.interest)&&['both','friendship','love'].includes(p.intent)}

// Permanent thematic rehearsals have no opening or closing deadline.
function tableAlwaysOpen(event){return event?.opensAt===null&&event?.closesAt===null}
function tableOpensAt(event){return tableAlwaysOpen(event)?-Infinity:event.opensAt}
function tableClosesAt(event){return tableAlwaysOpen(event)?Infinity:event.closesAt}
function tableDemoOpen(theme=MomentoThemes.selected(),roomId=null,capacity=20){
 if(!accountReady){pendingMemberPage='table';openAccount('signin');return}
 theme=MomentoThemes.get(theme).slug;salonLoad();const rooms={music:'Sur la même fréquence',nearby:'Un bonjour à deux pas',culture:'Des histoires à partager',travel:'La prochaine escale',astrology:'Sous une bonne étoile',sport:'La bonne énergie',profession:'Au-delà des projets'};
 const now=Date.now();
 const hosted=roomId?(hostedInvitation?.id===roomId?hostedInvitation:hostedState?.rooms?.find(r=>r.id===roomId)):null;if(roomId&&!hosted){toast('Ouvrez d’abord l’invitation du salon.');return}
 const schedule=hosted?{opensAt:Date.parse(hosted.opensAt),closesAt:Date.parse(hosted.closesAt)}:{opensAt:null,closesAt:null};
 const key=roomId?'hosted:'+roomId:'permanent:'+theme+':'+MomentoSalon.dayParis(now);
 const event=MomentoSalon.tableEvent(salonState,key,now,schedule);if(!event){toast('Le créneau du salon est indisponible.');return}salonSave();
 const people=tableCompatible('all',salonState.blocked);if(!people.length){toast('Tous les profils fictifs sont bloqués. Réinitialisez la démonstration depuis le laboratoire.');return}
 callDemoOpen(people[0].id,{title:MomentoThemes.get(theme).title,theme,roomId,eventKey:key,event,format:hosted?.formatVersion===1?null:MomentoRoomFormat.get(hosted?.capacity||capacity),intent:'both',gender:'',minAge:18,maxAge:100,interest:'Tous',preferencesConfirmed:false,participants:people.map(p=>p.id),page:0,lastPerson:null,empty:false});
}
function tableOrbit(people,current,seen=[],pageIndex=0,preview=false){
 const pageCount=Math.max(1,Math.ceil(people.length/8)),index=Math.min(pageIndex,pageCount-1),slice=people.slice(index*8,index*8+8);
 const seat=(p)=>{if(!p)return '<div class="bistro-chair is-empty"><span aria-hidden="true">♡</span><small>Chaise libre</small></div>';const done=seen.includes(p.id)&&p.id!==current;return `<div class="bistro-place">${preview?'':salonPhotoMarkup(MomentoSalon.isPremium(salonState)?p.name:'Profil privé','/home-portrait-'+(Number(p.id.slice(5))%2+1)+'.jpg',MomentoSalon.isPremium(salonState),true,p.id)}<button class="table-seat bistro-chair ${p.id===current?'is-current':''} ${done?'is-seen':''}" aria-label="${txt(p.name)}${done?', déjà rencontré·e':''}" aria-pressed="${p.id===current}" ${done||preview||!current?'disabled':''} onclick="tableSelect('${p.id}')"><span class="bistro-avatar" aria-hidden="true" data-initial="${txt(p.name.slice(0,1))}"></span><b>${txt(p.name)}</b></button></div>`};
 return `<section class="bistro-room" aria-label="Décor de bar, placement illustratif"><div class="bistro-bar" aria-hidden="true"><span>momento</span><i>♡</i><small>LE BAR DES PREMIERS BONJOURS</small></div><div class="bistro-floor">${Array.from({length:4},(_,i)=>`<div class="bistro-pair">${seat(slice[i*2])}<div class="bistro-table" aria-hidden="true"><i class="bistro-candle"></i><span>${index*4+i+1}</span></div>${seat(slice[i*2+1])}</div>`).join('')}</div><p class="bistro-caption">${preview?'Une ambiance à découvrir, un bonjour à partager.':'Décor d’essai · places illustratives, sans attribution de binôme.'}</p></section>${preview?'':`<div class="table-seat-pages"><button class="text-button" ${index===0?'disabled':''} onclick="tablePage(-1)" aria-label="Places précédentes">←</button><span>Places ${people.length?index*8+1:0}–${Math.min(people.length,(index+1)*8)} sur ${people.length}</span><button class="text-button" ${index>=pageCount-1?'disabled':''} onclick="tablePage(1)" aria-label="Places suivantes">→</button></div>`}`;
}
// Local illustration only: the roster is not a native presence or seat reservation.
function tableSeatingPlan(capacity=20,blocked=[]){
 capacity=[20,50,100].includes(capacity)?capacity:20;
 const roster=MomentoSalon.people.slice(0,capacity-1).filter(p=>!blocked.includes(p.id));let next=0;
 return Array.from({length:capacity},(_,index)=>({index,table:Math.floor(index/2)+1,side:index%2?'B':'A',person:index%5<3?roster[next++]||null:null}));
}
function memberTableMarkup(){
 return `<section class="member-table" aria-label="Table ronde">
  <h2 tabindex="-1">Table ronde</h2>
  <p class="micro" id="memberCount"></p>
  <div class="tour-table" id="memberCircle">
   <button type="button" class="tour-coaster" data-member-gallery aria-controls="tablePhotos">Photos<small>✧ Premium</small></button>
   <div id="memberSeats"></div>
  </div>
  <button type="button" class="secondary" data-member-back hidden>Revenir à la table</button>
  <div id="tablePhotos" class="salon-photo-grid" hidden></div>
  <p id="circleStatus" role="status"></p>
  <button type="button" class="primary member-prepare" aria-controls="tableCallWindow">Préparer mon entrée →</button>
 </section>`;
}
function memberTableRender(t,plan){
 const premium=MomentoSalon.isPremium(salonState),preview=callDemoFlow.state.phase==='preview';
 const music=callDemoFlow.music;
 const prefs=t.themePreferences;
 const filtered=preview&&!!(prefs?.choices?.[0]?.length||prefs?.details?.signFilter||t.nearbyIds);
 // Project the whole filtered pool onto the circle. Only original vacancies can be chosen.
 if(filtered){
  const remaining=new Set(t.participants.filter(id=>!t.seen.has(id)));
  plan=plan.map(slot=>{
   if(!slot.person||remaining.delete(slot.person.id))return slot;
   return {...slot,person:null,excluded:true}
  });
  const extras=MomentoSalon.people.filter(p=>remaining.has(p.id));
  for(const slot of [...plan.filter(s=>s.excluded),...plan.filter(s=>!s.person&&!s.excluded&&s.index!==t.waitSeat)]){
   if(!extras.length)break;
   plan[slot.index]={...slot,person:extras.shift(),excluded:false};
  }
 }
 const pairs=filtered&&t.theme==='astrology'?plan.map(s=>s.person&&MomentoThemes.zodiacPair(prefs,s.person.id)):[];
 const counts=premium&&music?plan.map(s=>s.person?music.seatCount(s.person.id):0):[];
 const common=premium&&preview?plan.map(s=>s.person&&t.participants.includes(s.person.id)&&!t.seen.has(s.person.id)?MomentoThemes.affinityLabel(t.theme,t.themePreferences,s.person.id):''):[];
 const seats=$('#memberSeats'),signature=JSON.stringify([premium,preview,t.waitSeat,plan.map(s=>s.excluded?false:s.person?.id),counts,common,filtered,pairs]);
 if(seats.dataset.signature===signature)return;
 seats.dataset.signature=signature;
 const people=plan.filter(s=>s.person).map(s=>s.person);
 const mine=Number.isInteger(t.waitSeat),free=plan.filter(s=>!s.person&&!s.excluded).length-Number(mine);
 $('#memberCount').textContent=people.length+(filtered?' dans vos critères':' participants')+' · '+free+(free===1?' place libre':' places libres')+' · Démo';
 const gallery=$('#tablePhotos'),circle=$('#memberCircle');
 if(!premium){gallery.hidden=true;circle.hidden=false;$('[data-member-back]').hidden=true}
 gallery.innerHTML=people.map(p=>salonPhotoMarkup(premium?p.name:'Profil privé','/home-portrait-'+(Number(p.id.slice(5))%2+1)+'.jpg',premium,true,p.id)).join('');
 const photos=gallery.querySelectorAll('.salon-photo-button');
 let index=0,photoIndex=0;
 seats.replaceChildren();
 // Equal angular spacing per ring. Preserve the plan's seat order and empty slots.
 const rings=plan.length===100?[32,26,20,14,8]:plan.length===50?[22,17,11]:[13,7];
 circle.dataset.capacity=plan.length;
 const size=plan.length===100?8:plan.length===50?11:18;
 for(const [ring,count] of rings.entries()){
  const radius=50-size/2-ring*(size+0.6);
  for(let i=0;i<count;i++){
   const slot=plan[index++],p=slot.person,self=slot.index===t.waitSeat;
   const seat=document.createElement('button');
   seat.type='button';seat.className='tour-seat '+(p?'occupied':self?'tour-self':'vacant');
   seat.dataset.seat=slot.index;
   const angle=Math.PI*2*i/count;
   seat.style.left=(50+radius*Math.sin(angle))+'%';
   seat.style.top=(50-radius*Math.cos(angle))+'%';
   seat.style.width=seat.style.height=size+'%';
   const label='Place '+(slot.index+1);
   if(slot.excluded){
    seat.disabled=true;seat.className='tour-seat outside-filter';seat.setAttribute('aria-label',label+' · Hors critères');
   }else if(p){
    const photo=photos[photoIndex++];
    const portrait=document.createElement('img');portrait.alt='';portrait.src=photo.querySelector('img').getAttribute('src');
    portrait.onerror=()=>{portrait.onerror=null;portrait.src='/profile-locked.svg'};
    seat.append(portrait);
    const shared=counts[slot.index];
    const affinity=common[slot.index];
    const hint=shared?' · '+shared+' titre'+(shared>1?'s':'')+' en commun':affinity?' · '+affinity:'';
    const pair=pairs[slot.index];
    if(filtered){
     seat.classList.add('in-filter');
     if(pair){
      const score=document.createElement('span');score.className='duo-score';
      seat.dataset.tone=pair.score;score.textContent=pair.score+'%';seat.append(score);
     }
    }
    if(affinity&&!pair){
     const mark=document.createElement('span');mark.className='music-seat-count';mark.setAttribute('aria-hidden','true');
     mark.textContent='✦';seat.append(mark);seat.title=p.name+hint;
    }
    if(shared){
     const badge=document.createElement('span');
     badge.className='music-seat-count';badge.setAttribute('aria-hidden','true');
     badge.textContent='♪ '+shared;seat.append(badge);
     seat.title=p.name+hint;
    }
    seat.setAttribute('aria-label',label+' · '+(premium?p.name+hint:'Photo floutée · Premium'+(pair?' · '+pair.score+' % (jeu)':'')));
    seat.setAttribute('aria-haspopup','dialog');
    seat.addEventListener('click',()=>{
     if(!seat.isConnected||!photo.isConnected||callDemoFlow?.table!==t)return;
     if(premium&&MomentoSalon.isPremium(salonState))salonPhotoOpen(photo);
     else salonPhotoUpsell(label);
    });
   }else{
    seat.textContent=self?'✓':'+';
    seat.disabled=!preview;
    seat.setAttribute('aria-label',label+(self?' · Vous, libérer ma place':' · M’installer ici'));
    seat.addEventListener('click',()=>{
     const f=callDemoFlow;
     if(!seat.isConnected||f?.table!==t||f.state.phase!=='preview')return;
     if(self)tableReleaseSeat();
     else if(tableChooseSeat(slot.index)){t.callMinimized=true;tableCallWindowSync(f)}
     seats.querySelector('[data-seat="'+slot.index+'"]')?.focus({preventScroll:true});
    });
   }
   seats.append(seat);
  }
 }
 $('#circleStatus').textContent=preview?(mine?'✓ Vous · Place '+(t.waitSeat+1)+' · Touchez à nouveau pour la libérer.':'Touchez + pour vous installer.'):premium?'Touchez une personne pour voir sa carte.':'Photos floutées · réservées aux membres Premium.';
 $('[data-member-gallery]').disabled=!people.length;
}
function memberTableBind(root){
 const circle=root.querySelector('#memberCircle'),gallery=root.querySelector('#tablePhotos');
 const back=root.querySelector('[data-member-back]'),show=root.querySelector('[data-member-gallery]');
 function toggle(open){
  circle.hidden=open;gallery.hidden=!open;back.hidden=!open;
  (open?back:show).focus({preventScroll:true});
 }
 show.addEventListener('click',()=>MomentoSalon.isPremium(salonState)?toggle(true):salonPhotoUpsell());
 back.addEventListener('click',()=>toggle(false));
 root.querySelector('.member-prepare').addEventListener('click',()=>{
  const f=callDemoFlow;
  if(!root.isConnected||!f?.table||f.state.phase!=='preview'||f.table.waiting||f.waitingPeer)return;
  const panel=root.querySelector('.table-preparation-panel');
  if(panel.hidden)return;
  if(!gallery.hidden)toggle(false);
  f.table.callMinimized=false;
  tableCallWindowSync(f);
  panel.open=true;
  const step=root.querySelector('#callDemoPreflight').dataset.wishStep;
  panel.querySelector(step==='2'?'#callDemoMode':'#tableGender')?.focus({preventScroll:true});
  if(root.dataset.callFloating==='true')root.querySelector('.table-call-column').scrollTop=0;
  else panel.scrollIntoView?.({block:'start'});
 });
 for(const surface of [circle,gallery]){
  let start=null,dragged=false;
  surface.addEventListener('pointerdown',e=>{
   if(e.isPrimary===false||e.button>0)return;
   dragged=false;
   start={id:e.pointerId,x:e.clientX,y:e.clientY};
   if(e.isTrusted)(e.target.closest('button')||surface).setPointerCapture?.(e.pointerId);
  });
  const cancel=e=>{if(start?.id===e.pointerId)start=null};
  surface.addEventListener('pointercancel',cancel);
  surface.addEventListener('lostpointercapture',cancel);
  surface.addEventListener('pointerup',e=>{
   if(!start||start.id!==e.pointerId)return;
   const dx=e.clientX-start.x,dy=e.clientY-start.y;start=null;
   dragged=Math.hypot(dx,dy)>12;

  });
  surface.addEventListener('click',e=>{
   if(dragged&&e.detail){e.preventDefault();e.stopPropagation();dragged=false}
  },true);
  surface.addEventListener('dragstart',e=>e.preventDefault());
 }
}
function tableRoomMarkup(capacity){
 return `<section class="table-room-overview" aria-labelledby="tableRoomTitle"><header class="table-room-heading"><div><span class="home-eyebrow">LE BAR MOMENTO</span><h2 id="tableRoomTitle">Une place pour votre prochain bonjour.</h2></div><span class="badge">ESSAI LOCAL</span></header><div id="tableRoomCounts" class="table-room-counts"></div><div class="table-room-canvas"><div id="tableSeats" class="table-room-map" data-capacity="${capacity}"></div></div><div class="table-room-legend"><span><i class="is-free"></i>Libre</span><span><i class="is-occupied"></i>Profil fictif</span><span><i class="is-mine"></i>Votre choix</span><span>Chaque table accueille 2 personnes</span></div><p class="table-room-disclaimer">Placement d’essai · aucune réservation réelle. Présences réelles indisponibles.</p><section class="table-seat-inspector" aria-label="Choisir une table et une chaise"><div class="table-inspector-heading"><label for="tableInspectNumber">Explorer une table<select id="tableInspectNumber">${Array.from({length:capacity/2},(_,i)=>`<option value="${i+1}">Table ${String(i+1).padStart(2,'0')}</option>`).join('')}</select></label><p id="tableInspectSummary"></p></div><div id="tableInspectedSeats"></div><p id="tableSeatStatus" role="status" aria-live="polite"></p></section></section>`;
}
function tableRoomRender(f){
 const t=f.table,capacity=t.format?.capacity||20,plan=tableSeatingPlan(capacity,f.state.blocked);t.seatTable=Math.max(1,Math.min(capacity/2,t.seatTable||1));
 if(!plan.some(s=>s.index===t.waitSeat&&!s.person))t.waitSeat=null;
 memberTableRender(t,plan);
 const occupied=plan.filter(s=>s.person).length,mine=Number.isInteger(t.waitSeat),free=capacity-occupied-(mine?1:0),map=$('#tableSeats');
 $('#tableRoomCounts').innerHTML=`<span><b>${capacity}</b> places · ${capacity/2} tables</span><span><b>${occupied}</b> profils d’essai installés</span><span><b>${free}</b> chaises libres${mine?' · 1 choix local':''}</span>`;
 const signature=JSON.stringify([capacity,plan.map(s=>s.person?.id),t.waitSeat,t.seatTable]);
 if(map.dataset.plan!==signature){map.dataset.plan=signature;map.innerHTML=`<div class="table-map-bar" aria-hidden="true"><span>momento</span><small>LE COMPTOIR</small></div><p class="sr-only" id="tableMapKeys">Parcourez les chaises avec les flèches gauche et droite, Début et Fin. Entrée sélectionne une chaise libre. Le sélecteur de table ci-dessous propose les mêmes choix.</p><div class="table-map-floor" role="group" aria-label="Toutes les tables et toutes les chaises" aria-describedby="tableMapKeys">${Array.from({length:capacity/2},(_,i)=>`<div class="table-map-pair ${t.seatTable===i+1?'is-inspected':''}">${plan.slice(i*2,i*2+2).map(seat=>`<button type="button" class="table-map-seat ${seat.person?'is-occupied':seat.index===t.waitSeat?'is-mine':'is-free'}" data-room-seat="${seat.index}" data-seat-state="${seat.person?'occupied':seat.index===t.waitSeat?'mine':'free'}" tabindex="${seat.index===(t.seatTable-1)*2?'0':'-1'}" aria-label="Table ${seat.table}, chaise ${seat.side}, ${seat.person?'occupée par un profil fictif':seat.index===t.waitSeat?'votre choix local':'libre, choisir pour attendre'}" aria-pressed="${seat.index===t.waitSeat}"><span aria-hidden="true">${seat.person?'●':seat.index===t.waitSeat?'✓':'+'}</span></button>`).join('<span class="table-map-table" aria-hidden="true"><i></i><b>'+String(i+1).padStart(2,'0')+'</b></span>')}</div>`).join('')}</div>`;}
 const selected=plan.filter(s=>s.table===t.seatTable);$('#tableInspectNumber').value=String(t.seatTable);$('#tableInspectSummary').textContent=selected.filter(s=>!s.person&&s.index!==t.waitSeat).length+' chaise(s) libre(s) · placement fictif';
 const inspector=$('#tableInspectedSeats'),inspectorSignature=JSON.stringify([signature,MomentoSalon.isPremium(salonState),f.state.phase,t.participants,[...t.seen]]);if(inspector.dataset.signature!==inspectorSignature){inspector.dataset.signature=inspectorSignature;inspector.innerHTML=selected.map(seat=>{const self=seat.index===t.waitSeat,p=seat.person;return `<div class="table-inspected-seat ${p?'is-occupied':self?'is-mine':'is-free'}"><span class="table-chair-label">CHAISE ${seat.side}</span>${p?`${salonPhotoMarkup(MomentoSalon.isPremium(salonState)?p.name:'Profil privé','/home-portrait-'+(Number(p.id.slice(5))%2+1)+'.jpg',MomentoSalon.isPremium(salonState),true,p.id)}<span class="table-inspected-note">Profil fictif installé</span>${MomentoSalon.isPremium(salonState)&&f.state.phase!=='preview'&&t.participants.includes(p.id)&&!t.seen.has(p.id)?`<button type="button" class="text-button" data-room-peer="${p.id}">Voir ce prénom pendant l’essai</button>`:''}`:`<span class="table-empty-chair" aria-hidden="true">${self?'✓':'♡'}</span><b>${self?'Votre place d’attente':'Une chaise vous attend'}</b><button type="button" class="${self?'secondary':'primary'}" data-room-${self?'leave':'choose'}="${seat.index}" ${f.state.phase!=='preview'?'disabled':''}>${self?'Libérer mon choix':'M’installer ici'}</button>`}</div>`}).join('');}
 const chosen=mine?plan[t.waitSeat]:null;$('#tableSeatStatus').textContent=chosen?`Votre choix : table ${chosen.table}, chaise ${chosen.side}. ${f.state.phase==='preview'?'En attente du prochain tour dans cet essai. Ce choix seul ne consomme aucune entrée.':'Repère local conservé pendant votre échange.'}`:'Choisissez une chaise libre pour patienter, sans appel, chrono ni entrée consommée.';
 const root=map.closest('.roundtable-demo');root.dataset.roomPhase=f.state.phase;root.dispatchEvent(new CustomEvent('bistro-seating-update'));
}
function tableCallWindowSync(f){
 const root=document.querySelector('.roundtable-demo');if(!root||!f?.table)return;
 const floating=Number.isInteger(f.table.waitSeat)||f.waitingPeer||f.table.hasStarted;
 root.dataset.callFloating=String(!!floating);root.dataset.callMinimized=String(!!f.table.callMinimized);
 const panel=root.querySelector('.table-call-column'),restore=root.querySelector('[data-table-call-restore]');
 MomentoNotices.place();panel.hidden=!!floating&&!!f.table.callMinimized;if(panel.hidden)f.table.stopCheck?.();restore.hidden=!floating||!f.table.callMinimized;
 root.querySelector('.table-call-chrome').hidden=!floating;
 root.querySelector('.table-call-title').textContent=f.waitingPeer?'Votre prochain bonjour':f.table.hasStarted?'Votre tête-à-tête':'Votre place à deux';
 if(floating&&!f.waitingPeer&&!f.table.hasStarted)root.querySelector('.table-preparation-panel').open=true;
 if(f.waitingPeer)root.querySelector('.table-preparation-panel').hidden=true;
}
function tableCallWindowBind(root,column){
 column.id='tableCallWindow';column.setAttribute('role','region');column.setAttribute('aria-label','Votre espace tête-à-tête');
 const chrome=document.createElement('div');chrome.className='table-call-chrome';chrome.hidden=true;
 chrome.innerHTML='<span class="table-call-title">Votre place à deux</span><button type="button" data-table-call-minimize aria-label="Réduire le tête-à-tête et voir la salle" title="Voir la salle"><span aria-hidden="true">↙</span> Voir la salle</button>';
 const grip=chrome.querySelector('.table-call-title');grip.dataset.move='';grip.tabIndex=0;grip.title='Déplacer la fenêtre par glissement ou avec les flèches';grip.setAttribute('aria-label',grip.title);let drag=null;
 function place(x,y){const r=column.getBoundingClientRect();column.style.setProperty('--move-height',r.height+'px');column.dataset.moved='';column.style.setProperty('--move-x',Math.max(0,Math.min(innerWidth-r.width,x))+'px');column.style.setProperty('--move-y',Math.max(0,Math.min(innerHeight-r.height,y))+'px')}
 grip.addEventListener('pointerdown',e=>{if(innerWidth<=760||e.button!==0)return;const r=column.getBoundingClientRect();drag=[e.clientX-r.left,e.clientY-r.top];grip.setPointerCapture(e.pointerId)});
 grip.addEventListener('pointermove',e=>{if(drag)place(e.clientX-drag[0],e.clientY-drag[1])});grip.addEventListener('lostpointercapture',()=>{drag=null});
 grip.addEventListener('keydown',e=>{const step={ArrowLeft:[-24,0],ArrowRight:[24,0],ArrowUp:[0,-24],ArrowDown:[0,24]}[e.key];if(!step||innerWidth<=760)return;e.preventDefault();const r=column.getBoundingClientRect();place(r.left+step[0],r.top+step[1])});

 const leave=document.createElement('button');leave.type='button';leave.className='room-mobile-leave';leave.textContent='Quitter';leave.setAttribute('aria-label','Quitter le salon');leave.addEventListener('click',callDemoExit);chrome.append(leave);column.prepend(chrome);
 const restore=document.createElement('button');restore.type='button';restore.hidden=true;restore.className='table-call-restore';restore.dataset.tableCallRestore='';restore.setAttribute('aria-controls','tableCallWindow');restore.innerHTML='<span aria-hidden="true">↗</span> Mon tête-à-tête';root.querySelector('.room-mobile-nav').after(restore);
 chrome.querySelector('button').addEventListener('click',()=>{const f=callDemoFlow;if(!f?.table)return;f.table.callMinimized=true;tableCallWindowSync(f);const target=root.dataset.wishPreview==='true'?root.querySelector('.member-prepare'):restore;target.focus({preventScroll:true});target.scrollIntoView?.({block:'nearest'})});
 restore.addEventListener('click',()=>{const f=callDemoFlow;if(!f?.table)return;f.table.callMinimized=false;tableCallWindowSync(f);chrome.querySelector('button').focus({preventScroll:true})});
}
function tableChooseSeat(index){
 const f=callDemoFlow;if(!f?.table||f.state.phase!=='preview'||!Number.isInteger(index))return false;
 const seat=tableSeatingPlan(f.table.format?.capacity||20,f.state.blocked)[index];if(!seat||seat.person)return false;
 f.table.waitSeat=index;f.table.seatTable=seat.table;f.table.callMinimized=false;tableRoomRender(f);tableCallWindowSync(f);return true;
}
function tableInspectSeat(index){const f=callDemoFlow;if(!f?.table||!Number.isInteger(index))return;const seat=tableSeatingPlan(f.table.format?.capacity||20,f.state.blocked)[index];if(!seat)return;f.table.seatTable=seat.table;if(!seat.person&&f.state.phase==='preview')tableChooseSeat(index);else tableRoomRender(f)}
function tableReleaseSeat(){const f=callDemoFlow;if(!f?.table||f.state.phase!=='preview')return;f.table.waitSeat=null;tableRoomRender(f);tableCallWindowSync(f)}
function tableRoomBind(root){
 root.addEventListener('bistro-seat-pick',e=>tableInspectSeat(e.detail?.index));
 root.addEventListener('click',e=>{const seat=e.target.closest('[data-room-seat],[data-room-choose],[data-room-leave],[data-room-peer]');if(!seat)return;if(seat.hasAttribute('data-room-peer')){tableSelect(seat.dataset.roomPeer);return}if(seat.hasAttribute('data-room-leave')){const index=seat.dataset.roomLeave;tableReleaseSeat();root.querySelector('[data-room-choose="'+index+'"]')?.focus({preventScroll:true});return}const index=Number(seat.dataset.roomSeat??seat.dataset.roomChoose);tableInspectSeat(index);const replacement=root.querySelector('[data-room-seat="'+index+'"]');if(seat.hasAttribute('data-room-seat'))replacement?.focus({preventScroll:true});else root.querySelector('[data-room-leave]')?.focus({preventScroll:true})});
 root.addEventListener('change',e=>{if(e.target.id!=='tableInspectNumber')return;const f=callDemoFlow;if(!f?.table)return;f.table.seatTable=Number(e.target.value);tableRoomRender(f)});
 root.addEventListener('keydown',e=>{const seat=e.target.closest('[data-room-seat]');if(!seat)return;const seats=[...root.querySelectorAll('[data-room-seat]')],index=seats.indexOf(seat),next=({ArrowLeft:(index+seats.length-1)%seats.length,ArrowRight:(index+1)%seats.length,Home:0,End:seats.length-1})[e.key];if(next===undefined)return;e.preventDefault();seats.forEach(s=>s.tabIndex=-1);seats[next].tabIndex=0;seats[next].focus()});
}
// Reuse the call controls and permission guards without entering the room.
function tableDeviceCheck(f,device,preparation,view){
 const mode=$('#callDemoMode'),video=$('#callDemoLocalVideo');
 const inputs=view.querySelector('.call-inputs'),status=$('#callDemoDeviceStatus');
 const tools=document.createElement('div');
 tools.className='table-input-test';
 tools.innerHTML='<div><button type="button" class="secondary" data-check="audio">Tester le micro</button><button type="button" class="secondary" data-check="video">Tester la caméra</button></div><div class="table-input-result" hidden></div>';
 device.append(tools);
 const result=tools.lastElementChild;
 const anchors=[video,inputs,status].map(node=>{
  const mark=document.createComment('call');node.before(mark);return [mark,node];
 });
 const allowed=()=>callDemoAlive(f)&&f.state.phase==='preview'&&!f.waitingPeer&&!f.table.waiting&&
   preparation.open&&!preparation.hidden&&!preparation.closest('.table-call-column').hidden&&
   $('#callDemoPreflight').dataset.wishStep==='2'&&callDemoNow(f)<tableClosesAt(f.table.event);
 f.table.stopCheck=()=>{
  if(result.hidden)return;
  callDemoStopPreview(f);
  video.srcObject=null;video.hidden=false;
  for(const [mark,node] of anchors)mark.after(node);
  result.hidden=true;
  status.textContent='Micro et caméra éteints.';
 };
 function sync(){
  if(!preparation.isConnected||!callDemoAlive(f))return;
  if(!allowed())f.table.stopCheck();
  tools.hidden=!!f.table.waiting;
  for(const button of tools.querySelectorAll('[data-check]')){
   const kind=button.dataset.check;
   button.hidden=!MomentoMedia.modes[MomentoMedia.normalize(mode.value)][kind]||kind==='video'&&callAudioOnly();
   const action=f.pending[kind]?'Annuler':f.devices[kind]?'Couper':'Tester';
   const title=action+(kind==='audio'?' le micro':' la caméra');
   if(button.textContent!==title)button.textContent=title;
  }
  if(!result.hidden)video.hidden=!f.devices.video;
 }
 f.table.syncCheck=sync;
 mode.addEventListener('change',()=>{f.table.stopCheck();sync()});
 preparation.addEventListener('toggle',sync);
 tools.addEventListener('click',event=>{
  const kind=event.target.closest('[data-check]')?.dataset.check;
  if(!kind||!allowed()||!MomentoMedia.modes[mode.value]?.[kind]||kind==='video'&&callAudioOnly())return;
  if(result.hidden){result.hidden=false;result.append(video,inputs,status)}
  if(f.pending[kind]){
   callDemoReleaseDevice(f,kind);status.textContent='Test annulé.';callDemoRefresh(f);
  }else callDemoToggleDevice(kind);
 });
}
function roundtableMount(f){
 document.body.classList.add('roundtable-mode');page='table';setExperiencePage('table');
 const root=app.querySelector('.conversation-demo');root.classList.add('roundtable-demo');root.dataset.roomCapacity=String(f.table.format?.capacity||20);root.dataset.roomTheme=MomentoThemes.get(f.table.theme).slug;root.querySelector('h1').textContent=f.table.title;root.querySelector('.home-eyebrow').textContent='LE SALON · UNE TABLE, DES POSSIBILITÉS';root.querySelector('.conversation-intro').textContent='Préparez vos envies avant le premier tête-à-tête. Essai local avec des profils fictifs, sans appel distant.';
 const toolbar=document.createElement('div');toolbar.className='table-toolbar';toolbar.innerHTML='<span><i></i> Table de démonstration</span><span id="tableRound"></span><span id="tableCredit"></span><span id="tableClock">05:00</span>';root.querySelector('.conversation-intro').after(toolbar);const mobileNav=document.createElement('nav');mobileNav.className='room-mobile-nav';mobileNav.setAttribute('aria-label','Navigation du salon');const title=document.createElement('strong');title.textContent=f.table.title;const leave=document.createElement('button');leave.type='button';leave.textContent='Quitter le salon';leave.addEventListener('click',callDemoExit);mobileNav.append(title,leave);root.prepend(mobileNav);if(liveStatus?.admin){const reset=document.createElement('button');reset.type='button';reset.className='theme-icon-action';reset.textContent='↻';reset.title='Réinitialiser cette table d’essai';reset.setAttribute('aria-label',reset.title);reset.addEventListener('click',()=>adminResetRehearsal('table'));toolbar.append(reset)}
 const layout=document.createElement('div');layout.className='table-layout';root.append(layout);const room=document.createElement('div');room.className='table-room-column';room.innerHTML=memberTableMarkup()+'<details class="table-optional-room"><summary>Plan détaillé et accès clavier</summary>'+tableRoomMarkup(f.table.format?.capacity||20)+'</details>';layout.append(room);tableRoomBind(root);memberTableBind(root);
 MomentoThemes.mount(room,root.dataset.roomTheme);
 const browse=document.createElement('button');browse.type='button';browse.className='secondary member-browse';browse.textContent='Voir la table ronde';
 browse.addEventListener('click',()=>{const title=room.querySelector('.member-table h2');title.focus({preventScroll:true});title.scrollIntoView?.({block:'start'})});

 const column=document.createElement('div');column.className='table-call-column';const view=root.querySelector('.conversation-view'),preflight=$('#callDemoPreflight'),interaction=$('#callDemoInteraction');column.append(preflight,view,interaction);
 const aside=document.createElement('aside');aside.className='table-participants';aside.innerHTML=`<div class="table-participants-heading"><div><span class="home-eyebrow">AUTOUR DE VOUS</span><h2>Le bar Momento.</h2></div><span id="tableCompatibleCount" class="badge"></span></div><div id="tableProgress" role="status"></div><p class="table-privacy">Chaque tête-à-tête reste privé. Les autres places ne reçoivent ni votre son ni votre image.</p>`;
 room.append(aside);const preparation=document.createElement('details');preparation.className='table-preparation-panel';preparation.open=true;preparation.innerHTML='<summary><span>Préparer mon entrée</span><small>Envies, horaire & audio/vidéo</small></summary>';preparation.append(preflight);column.prepend(preparation,browse);layout.prepend(column);tableCallWindowBind(root,column);tableRecapBind(f,column);
 const swipe=interaction.querySelector('.conversation-swipe-bar');swipe.classList.add('table-quick-actions');swipe.hidden=true;view.querySelector('.call-controls').after(swipe);const extend=document.createElement('button');extend.id='tableExtend';extend.className='primary';extend.onclick=()=>callDemoRequest('continue');swipe.insertBefore(extend,swipe.querySelector('.text-button'));
 preflight.querySelector(':scope > div').classList.add('table-device-preparation');preflight.insertAdjacentHTML('afterbegin',`<div class="table-event-info"><h2>${tableAlwaysOpen(f.table.event)?'Ouvert 24 h/24':txt(when(f.table.event.opensAt))}</h2><p>${tableAlwaysOpen(f.table.event)?'Commencez à votre rythme.':'Fin à '+txt(new Date(f.table.event.closesAt).toLocaleTimeString('fr-FR',{timeZone:'Europe/Paris',hour:'2-digit',minute:'2-digit'}))+' · Paris.'}</p><b id="tableEventCountdown"></b>${liveStatus?.admin&&!tableAlwaysOpen(f.table.event)?'<button class="text-button" onclick="tableAdvanceStart()">Admin · avancer au départ dans cet essai</button>':''}</div><div class="table-preferences">${tablePreferenceFields()}<p id="tablePreferenceError" role="status"></p></div>`);preflight.querySelector('.table-device-preparation h2').textContent='Audio ou vidéo ?';preflight.querySelector('.table-device-preparation p').textContent='Test facultatif, sans utiliser votre entrée.';preflight.querySelector(':scope > .secondary').remove();
 mountAgeRange(preflight.querySelector('[data-age-range]'),tablePreferencesChanged);
 preflight.querySelector(':scope > .primary').textContent='Confirmer mon entrée →';
 selectedRoomBar({title:f.table.title||MomentoThemes.get(f.table.theme).title,opensAt:f.table.event.opensAt,closesAt:f.table.event.closesAt},()=>{if(!callDemoAlive(f))return;const panel=document.querySelector('.table-preparation-panel');if(f.waitingPeer||f.state.phase!=='preview')return;if(panel)panel.open=true;if(f.table.waiting){$('#tableEditPreferences').focus();return}f.table.showWishStart?.();const field=document.querySelector('#tableGender');field?.focus({preventScroll:true});field?.scrollIntoView?.({block:'center',inline:'nearest'})},{demo:true,continuous:tableAlwaysOpen(f.table.event),returnTo:()=>{if(f.table.roomId)hostedOpenInvitation(f.table.roomId);else if(typeof callSessionShouldReview==='function'&&callSessionShouldReview())callSessionReview('table');else tableDemoOpen(f.table.theme)},now:()=>callDemoNow(f),participants:()=>tableCompatible('all',f.state.blocked,{format:f.table.format}).length});
 $('#callDemoPreflight').insertAdjacentHTML('beforeend','<button class="text-button" id="tableEditPreferences" hidden>Modifier mes envies avant le départ</button>');$('#callDemoPreflight').insertAdjacentHTML('beforeend','<section class="table-entry-note entry-access-card" aria-label="Votre accès au salon"><div><span class="home-eyebrow">VOTRE ACCÈS · DÉMO</span><strong data-entry-title></strong><p data-entry-detail></p></div><div data-entry-options>'+salonEntryActions()+'</div><small>Aucun débit. Aucun accès réel consommé.</small></section>');
 const theme=MomentoThemes.get(f.table.theme);
 const summary=preparation.querySelector('summary');
 summary.classList.add('theme-'+theme.slug);
 summary.innerHTML=MomentoThemes.signatureHeading(theme.slug,'Préparer mon entrée',theme.label+(f.table.roomId?' · Avant le premier bonjour':' · Accessible 24 h/24'));
 const device=preflight.querySelector('.table-device-preparation'),mode=preflight.querySelector(':scope > label');if(mode)device.append(mode);const accessNote=$("#callAccessNote");if(accessNote)device.append(accessNote);
 tableDeviceCheck(f,device,preparation,view);
 const affinityPanel=MomentoThemes.mountPreferences(preflight.querySelector('.table-preferences'),f.table.theme,{value:f.table.themePreferences,onTrack:track=>{if(callDemoAlive(f))f.table.spotifyTrack=track},onSave:value=>{f.table.themePreferences=value;tablePreferencesChanged()},isActive:()=>callDemoFlow===f&&salonOwner===f.owner&&accountReady});
 if(f.table.theme==='music')affinityPanel.before(affinityPanel.querySelector('.vibe-spotify'));
 if(f.table.theme==='nearby')tableBindProximity(f,affinityPanel);
 if(f.table.theme!=='music')affinityPanel.open=true;
 const more=document.createElement('button');more.type='button';more.className='call-more';more.textContent='••• Plus';
 more.setAttribute('aria-expanded','false');
 const dock=document.createElement('div');dock.className='call-dock';
 const controls=view.querySelector('.call-controls');controls.before(dock);dock.append(controls,swipe,more);
 more.addEventListener('click',()=>{
  const open=view.classList.toggle('show-call-options');
  more.setAttribute('aria-expanded',String(open));more.textContent=open?'Réduire':'••• Plus';
  if(open)swipe.querySelector('.text-button').scrollIntoView?.({block:'nearest'});
  else view.closest('.table-call-column').scrollTop=0;
 });
 const spotify=document.createElement('section');spotify.className='table-call-spotify';spotify.setAttribute('aria-label','Votre morceau');spotify.hidden=true;view.querySelector('.call-stage').after(spotify);
 if(f.table.theme==='music')f.music=mountMusicRoom(f,preflight,spotify);
 const moment=document.createElement('details');moment.className='table-theme-moment';moment.hidden=true;view.append(moment);
 const footer=document.createElement('div');footer.className='table-preflight-footer';for(const el of [preflight.querySelector('.table-entry-note'),preflight.querySelector(':scope > .primary'),$('#tableEditPreferences')])if(el)footer.append(el);preflight.append(footer);
 const nav=document.createElement('div');nav.className='wish-step-nav';
 nav.innerHTML='<small data-step-label role="status"></small><button type="button" class="secondary" data-wish-next>Continuer →</button><button type="button" class="text-button" data-wish-back>← Mes envies</button>';
 preflight.append(nav);nav.before($('#tablePreferenceError'));
 if(!f.table.roomId){
  const members=document.createElement('button');
  members.type='button';members.className='secondary';members.textContent='Retour à la table des membres';
  members.onclick=()=>go('table');preparation.querySelector('summary').after(members);
 }
 const closed=document.createElement('section');closed.className='wish-ended';closed.hidden=true;closed.innerHTML='<h2>Ce salon est terminé</h2><p>Choisissez une autre table pour préparer votre rencontre.</p><button type="button" class="primary">Voir les salons</button>';preparation.before(closed);closed.querySelector('button').addEventListener('click',()=>go('salon'));
 function step(n,focus=false){
   if(n==='1')f.table.stopCheck();
   preflight.dataset.wishStep=n;nav.querySelector('[data-step-label]').textContent=n==='1'?'1 / 2 · Mes envies':'2 / 2 · Mon entrée';
   if(focus)preflight.querySelector(n==='1'?'#tableGender':'#callDemoMode').focus();
 }
 f.table.showWishStart=()=>step('1');step('1');
 nav.querySelector('[data-wish-next]').addEventListener('click',()=>{
   if(f.table.waiting||f.waitingPeer||f.state.phase!=='preview'||callDemoNow(f)>=tableClosesAt(f.table.event))return;
   const prefs=tableReadPreferences('table');
   if(!tablePreferencesValid(prefs)){const age=tableAgeError(prefs);$('#tablePreferenceError').textContent=age||'Choisissez qui vous souhaitez rencontrer.';if(age)preflight.querySelector('.wish-refine').open=true;preflight.querySelector(!age?'#tableGender':preflight.querySelector('#tableMinAge').validity.valid&&(!preflight.querySelector('#tableMaxAge').validity.valid||prefs.minAge>prefs.maxAge)?'#tableMaxAge':'#tableMinAge').focus();return}
   if(f.table.empty){if(f.table.theme==='nearby'){affinityPanel.open=true;affinityPanel.querySelector('[data-nearby-locate]').focus()}else $('#tablePreferenceError').textContent='Aucun prénom compatible. Essayez d’élargir vos envies.';return}
   step('2',true);
 });
 nav.querySelector('[data-wish-back]').addEventListener('click',()=>step('1',true));
 $('#tableEditPreferences').addEventListener('click',()=>{tableEditPreferences();step('1',true)});
 root.dataset.wishPreview='true';
}
function tableSyncEntryAccess(f){
 const entryNote=$('.table-entry-note'),entryConfirm=$('#callDemoPreflight .table-preflight-footer > .primary');
 if(!entryNote||!entryConfirm)return;
 const table=f.table,access=salonEntrySummary();
 entryNote.querySelector('[data-entry-title]').textContent=access.title;entryNote.querySelector('[data-entry-detail]').textContent=access.detail;entryNote.querySelector('[data-entry-options]').hidden=access.included||table.waiting;
 const blockedAccess=!salonState.started&&access.remaining===0;
 entryConfirm.textContent=blockedAccess?'Aucun accès disponible':'Confirmer mon entrée →';
 entryConfirm.disabled=blockedAccess||table.waiting||table.empty||!tablePreferencesValid(tableReadPreferences('table'))||callDemoNow(f)>=tableClosesAt(table.event);
 table.entrySyncMinute=Math.floor(Date.now()/60000);
}
function roundtableRefresh(f){
 if(!f.table||!$('#tableSeats'))return;const table=f.table;for(const id of f.state.seen||[])table.seen.add(id);
 const people=tableCompatible(table.gender,f.state.blocked,table);table.participants=people.map(p=>p.id);if(table.lastPerson!==f.state.personId){table.lastPerson=f.state.personId;table.page=Math.max(0,Math.floor(people.findIndex(p=>p.id===f.state.personId)/8))}
 const premium=MomentoSalon.isPremium(salonState),unlimited=MomentoShop.isRehearsalUnlimited(salonState.shop),record=MomentoConversation.record(f.state);
 table.event=salonState.tableEvents[table.eventKey];for(const id of table.event.met)table.seen.add(id);tableRoomRender(f);$('#tableCompatibleCount').textContent=(Object.hasOwn(tableGenderLabels,table.gender)?people.length+' compatibles':'Envies à choisir');$('#tableCompatibleCount').title='Profils compatibles disponibles pour l’essai, pas des présences. Parmi '+Math.min((table.format?.capacity||20)-1,MomentoSalon.people.length)+' profils fictifs de cette table. Capacité totale : '+(table.format?.capacity||20)+' personnes, vous compris.';$('#tableGender').value=table.gender;for(const selector of ['#tableGender','#callDemoPreflight [data-age-range]','#tableMinAge','#tableMaxAge','#tableInterest','#tableIntent'])$(selector).disabled=f.state.phase!=='preview'||table.waiting===true;
 $('#tableRound').textContent=['private','continued'].includes(f.state.phase)?'En aparté':f.state.phase==='preview'?f.waitingPeer?'En attente à deux':table.waiting?'En attente du départ':'Mes envies · sans chrono':f.state.phase==='vote'?'Choix privé':'Rencontre '+f.state.round+'/'+f.state.roundLimit;
 $('#tableCredit').textContent=unlimited?'∞ Crédits admin':premium?'✧ Options Premium':MomentoShop.balance(salonState.shop,'videoCredits')+' crédit(s) privé(s)';
 const left=people.filter(p=>!table.seen.has(p.id)).length;
 const result=document.querySelector('[data-affinity-count]');
 if(result){
  const active=!!table.themePreferences?.choices?.[0]?.length||!!table.themePreferences?.details?.signFilter;
  result.hidden=!active;
  const message=left?left+' profil'+(left>1?'s':'')+' fictif'+(left>1?'s':'')+' à découvrir'+(premium?' · Repères sur la table':''):'Aucun profil restant. Essayez un autre choix.';
  if(result.textContent!==message)result.textContent=message;
 }
 table.drawRadar?.(people.filter(p=>!table.seen.has(p.id)));
 $('#tableProgress').innerHTML=`${left===0&&table.hasStarted?'<section class="table-complete"><span aria-hidden="true">✧</span><h3>Vous avez vu tous les participants</h3><p>Vous avez découvert les personnes correspondant à vos envies dans ce salon. Un autre salon vous réserve de nouveaux bonjours.</p><button class="primary wide" onclick="go(\'salon\')">Découvrir un autre salon ↗</button><small>Regarder les salons ne consomme aucune entrée.</small></section>':''}<b>${table.seen.size} rencontre(s) commencée(s)</b><p>${left} profil(s) compatible(s) restant(s). Les changements de place sont gratuits.</p>${f.state.phase==='ended'?`<button class="primary wide" ${!left||callDemoNow(f)>=tableClosesAt(table.event)?'disabled':''} onclick="tableRestart()">${left?'Continuer avec les prénoms restants':'Tous les prénoms ont été rencontrés'} ↗</button>`:''}`;
 $('.table-quick-actions').hidden=f.state.phase==='preview';const extend=$('#tableExtend');extend.textContent='◷ Prolonger +3 min';extend.disabled=!MomentoConversation.matched(f.state)||!['date','vote','continued'].includes(f.state.phase);extend.title=MomentoConversation.matched(f.state)?'Le demandeur paie uniquement après acceptation.':'Un match réciproque est nécessaire.';
 tableSyncThemeMoment(f);
 const preparing=f.state.phase==='preview'||!table.hasStarted;document.querySelector('.roundtable-demo').dataset.wishPreview=String(f.state.phase==='preview'&&!f.waitingPeer&&!table.waiting);$('.conversation-view').hidden=preparing;$('.table-preparation-panel').hidden=!preparing;
 if(preparing){$('#callDemoName').textContent='Le premier bonjour se prépare.';$('#callDemoAvatar').textContent='✧';$('#callDemoPeerLabel').textContent='Aucune personne proposée';$('#callDemoPersonCopy').textContent='Confirmez vos envies pour commencer.'}else{$('#callDemoPersonCopy').textContent='Faites connaissance, par la voix et le regard.'}
 if(table.empty){$('#callDemoName').textContent='Aucun profil compatible';$('#callDemoPersonCopy').textContent='Choisissez un autre genre pour cette démonstration.'}
 tableSyncEntryAccess(f);$('#tableEditPreferences').hidden=!table.waiting;
 const preflight=$('#callDemoPreflight');preflight.querySelector('[data-wish-back]').hidden=!!table.waiting;
 $('#callDemoMode').disabled=!!table.waiting;
 if(table.waiting){preflight.dataset.wishStep='2';preflight.querySelector('[data-step-label]').textContent='Entrée confirmée · En attente du départ'}
 tableWaitingClock(f);tableCallWindowSync(f);table.syncCheck();tableRecapSync(f);
}
function tablePreferencesChanged(){const f=callDemoFlow;if(!f?.table||f.table.waiting||f.state.phase!=='preview')return;const prefs=tableReadPreferences('table');Object.assign(f.table,prefs,{preferencesConfirmed:false,page:0,lastPerson:null,restartPool:null});const people=tableCompatible(prefs.gender,f.state.blocked,{...f.table,...prefs}).filter(p=>!f.table.event.met.includes(p.id));f.table.empty=!people.length;MomentoConversation.configureParticipants(f.state,people.map(p=>p.id),f.table.format?.rounds||10);$('#tablePreferenceError').textContent=tableAgeError(prefs)||(!tablePreferencesValid(prefs)||people.length?'':'Aucun prénom ne correspond. Élargissez vos envies pour cet essai.');callDemoRefresh(f)}
function tableFilter(gender){if(!Object.hasOwn(tableGenderLabels,gender))return;const f=callDemoFlow;if(!f?.table||f.table.waiting||f.state.phase!=='preview')return;$('#tableGender').value=gender;tablePreferencesChanged()}
function tableConfirmPreferences(f){if(!f?.table||f.state.phase!=='preview')return false;if(callDemoNow(f)>=tableClosesAt(f.table.event)){$('#tablePreferenceError').textContent='Cet événement est terminé.';return false}if(callDemoNow(f)+MomentoConversation.roundDuration(f.state)+MomentoConversation.DECISION>tableClosesAt(f.table.event)){$('#tablePreferenceError').textContent='Le créneau ne permet plus un nouveau tête-à-tête complet. Retrouvez vos liens pour poursuivre à deux.';return false}const prefs=tableReadPreferences('table');if(!tablePreferencesValid(prefs)){$('#tablePreferenceError').textContent='Choisissez le genre recherché et une tranche d’âge entre 18 et 100 ans.';return false}let people=tableCompatible(prefs.gender,f.state.blocked,{...f.table,...prefs});people=people.filter(p=>!f.table.event.met.includes(p.id));if(!people.length){$('#tablePreferenceError').textContent='Aucun prénom ne correspond. Élargissez vos envies avant de commencer.';return false}if(f.table.theme==='random')people=MomentoThemes.shuffle(people);if(f.music?.hasPicks()){people=f.music.rank(people);f.state.personId=people[0].id}Object.assign(f.table,prefs,{preferencesConfirmed:true,empty:false});MomentoConversation.configureParticipants(f.state,people.map(p=>p.id),f.table.format?.rounds||10);return true}
function tablePage(delta){const f=callDemoFlow;if(!f?.table||![-1,1].includes(delta))return;const n=Math.ceil(tableCompatible(f.table.gender,f.state.blocked,f.table).length/8);f.table.page=Math.max(0,Math.min(n-1,f.table.page+delta));roundtableRefresh(f)}
function tableSelect(id){const f=callDemoFlow;if(!f?.table||callSwipeWait(f)>0||f.table.empty||!f.table.participants.includes(id)||f.state.blocked.includes(id)||id===f.state.personId||f.table.seen.has(id))return;
 if(f.state.phase==='preview')return;
 if(!callDemoCheck(f)||f.state.phase==='ended')return;
 if(['private','continued'].includes(f.state.phase)){modal(`<div data-call-dialog><h2>Reprendre le tour de table ?</h2><p>Votre aparté s’arrêtera. L’accès utilisé ne sera pas restitué.</p><button class="primary" onclick="tableConfirmSelect('${id}')">Confirmer le changement de place</button></div>`);return}tableConfirmSelect(id);
}
function tableConfirmSelect(id){const f=callDemoFlow;if(!f?.table||f.state.phase==='preview'||!callDemoCheck(f)||callSwipeWait(f)>0)return;const changed=MomentoConversation.next(f.state,callDemoNow(f),id);$('#modal').close();callDemoSave(f);callDemoRefresh(f);if(changed){callSessionTransition(f);$('#callDemoStage').focus({preventScroll:true})}}
function tableRestart(){const f=callDemoFlow;if(!f?.table||f.state.phase!=='ended'||callDemoNow(f)>=tableClosesAt(f.table.event))return;const all=tableCompatible(f.table.gender,f.state.blocked,f.table),remaining=all.filter(p=>!f.table.event.met.includes(p.id));if(!remaining.length){toast('Vous avez rencontré tous les prénoms compatibles de cet événement. Retrouvez vos liens pour poursuivre à deux.');return}const state=MomentoConversation.clean(f.state);state.roundMs=f.table.format?.roundSeconds*1000||MomentoConversation.ROUND;MomentoConversation.configureParticipants(state,remaining.map(p=>p.id),f.table.format?.rounds||10);state.windowEndsAt=f.table.event.closesAt;callSessionCancelWait(f);f.table.hasStarted=false;f.state=state;f.table.preferencesConfirmed=false;f.table.waiting=false;f.table.empty=false;callDemoSave(f);callDemoRefresh(f)}
function tableEditPreferences(){const f=callDemoFlow;if(!f?.table||f.state.phase!=='preview')return;callSessionCancelWait(f);f.table.waiting=false;f.table.preferencesConfirmed=false;callDemoRefresh(f)}
function tableWaitingClock(f){const el=$('#tableEventCountdown');if(!el||!f.table)return;const now=callDemoNow(f),seconds=Math.max(0,Math.ceil((tableOpensAt(f.table.event)-now)/1000));const expired=f.state.phase==='preview'&&now>=tableClosesAt(f.table.event),root=el.closest('.roundtable-demo');if(expired)f.table.stopCheck?.();root.dataset.wishExpired=String(expired);root.querySelector('.wish-ended').hidden=!expired;el.textContent=now>=tableClosesAt(f.table.event)?'Cet événement est terminé.':seconds>=3600?'Départ dans '+Math.floor(seconds/3600)+' h '+Math.floor(seconds%3600/60)+' min':seconds?'Départ dans '+Math.floor(seconds/60)+' min '+String(seconds%60).padStart(2,'0')+' s':f.table.waiting?'Le salon commence…':'Le salon est ouvert. Confirmez pour entrer.'}
function tableAdvanceStart(){const f=callDemoFlow;if(!f?.table||!liveStatus?.admin||callDemoNow(f)>=tableOpensAt(f.table.event))return;f.wallStart+=f.table.event.opensAt-callDemoNow(f)+1;callDemoPulse(f);tableWaitingClock(f)}
function tableSynchronizeEvent(f){if(!f?.table)return;if(f.state.phase==='preview'&&!f.waitingPeer&&f.table.entrySyncMinute!==Math.floor(Date.now()/60000))tableSyncEntryAccess(f);tableRecapSync(f);tableWaitingClock(f);const now=callDemoNow(f);if(f.state.phase==='preview'&&f.table.waiting&&now>=tableOpensAt(f.table.event)&&now<tableClosesAt(f.table.event)){f.table.waiting=false;callDemoStart();return}if(now>=tableClosesAt(f.table.event)&&['date','vote'].includes(f.state.phase)){MomentoConversation.finish(f.state);for(const kind of ['audio','video'])callDemoReleaseDevice(f,kind);callDemoSave(f);callDemoRefresh(f)}else if(now>=tableClosesAt(f.table.event)&&f.state.phase==='preview'){if(f.waitingPeer){callSessionCancelWait(f);callDemoRefresh(f)}$('#callDemoPreflight .table-preflight-footer > .primary').disabled=true;$('#tablePreferenceError').textContent='Cet événement est terminé. Aucun profil n’a été proposé et aucune entrée consommée.';f.table.waiting=false}}

function renderRoundtablePreview(){
 const t=MomentoThemes.get(MomentoThemes.selected());
 app.innerHTML=`<section class="roundtable-public table-public-teaser theme-discovery" data-room-theme="${t.slug}"><div class="table-public-heading"><span class="home-eyebrow">LE BAR MOMENTO · SPEED DATING</span><h1>À quelle table <em>vous installer ?</em></h1><p>${accountReady?'Choisissez un thème pour retrouver les membres en ligne.':'Démo disponible · rencontres réelles à venir'}</p>${publicTourActions()}<p>${accountReady?'Tables de 20, 50 ou 100 places':'Salons thématiques accessibles 24 h/24 · en démo'}</p></div><div class="lounge-board round-board">
 <button class="tour-coaster" type="button" data-open-theme aria-haspopup="dialog" aria-label="Découvrir le salon ${escapeHTML(t.label)}">${escapeHTML(t.label)}<small>Découvrir →</small></button>
 ${MomentoThemes.tiles('tablePreviewTheme',t.slug)}</div><dialog class="lounge-window" aria-labelledby="themeSelectionTitle"><form method="dialog" class="lounge-window-bar"><span>Bar Momento</span><button aria-label="Fermer la fiche du salon" autofocus>Fermer ×</button></form><section class="theme-selection theme-${t.slug}" aria-labelledby="themeSelectionTitle"><div class="theme-selection-symbol">${MomentoThemes.badge(t.slug)}</div><div><span class="home-eyebrow">${t.label}</span><h2 id="themeSelectionTitle">${t.title}</h2>${t.slug==='nearby'?'<p>Radar simulé · sans géolocalisation</p>':''}<p>${accountReady?'Table des membres · sans appel':'Démo 24 h/24 · Audio ou vidéo'}</p><p>${accountReady?'Ouvrez la table même seul et attendez les autres membres. Accès gratuit.':'Sans micro ni caméra. Aucun compte nécessaire.'}</p><div class="vibe-invitation"><strong>${MomentoThemes.ambiance(t.slug).name}</strong><q>${escapeHTML(tourConversation(t.slug)[0])}</q></div></div></section><footer class="theme-selection-actions">${accountReady?'<button type="button" class="primary" data-lounge-join>Lancer ou rejoindre une table ↗</button><button type="button" class="secondary" data-theme-favorite aria-pressed="false">♡ Favori</button>':'<button type="button" class="primary" data-public-tour>Essayer un tour →</button>'}</footer></dialog></section>`;
 bindPublicTour();MomentoThemes.bindTiles(app,tablePreviewTheme);
 const board=app.querySelector('.round-board');
 const tiles=board.querySelectorAll('[data-theme]');
 tiles.forEach((tile,i)=>tile.style.setProperty('--angle',i/tiles.length+'turn'));
 board.querySelector('[data-open-theme]').addEventListener('click',()=>{
  if(board.isConnected&&app.contains(board))tablePreviewTheme(t.slug);
 });
 app.querySelector('[data-lounge-join]')?.addEventListener('click',tablePublicJoin);
 const favorite=app.querySelector('[data-theme-favorite]');
 if(favorite){
  const favorites=visitThemes();
  function refresh(){
   const selected=favorites.has(t.slug);
   favorite.setAttribute('aria-pressed',String(selected));
   favorite.textContent=selected?'♥ Retirer des favoris':'♡ Favori pour cette visite';
  }
  refresh();
  favorite.addEventListener('click',()=>{
   if(!favorite.isConnected||!accountReady||visitThemes()!==favorites)return;
   if(favorites.has(t.slug))favorites.delete(t.slug);else favorites.add(t.slug);
   refresh();
  });
 }
 app.querySelectorAll('.lounge-board [data-theme]').forEach(button=>button.setAttribute('aria-haspopup','dialog'));
}
function tablePreviewTheme(slug){
 MomentoThemes.select(slug);
 if(slug==='nearby'){
  if(accountReady)return go('table');
  const panel=document.createElement('section');
  panel.className='theme-lobby';panel.dataset.roomTheme='nearby';
  app.replaceChildren(panel);
  const preview=lobbyAtlas(panel,()=>themedAccountAction('signin',slug));
  const back=document.createElement('button');back.className='text-button';back.textContent='Autres salons';
  back.onclick=()=>{preview.destroy();renderRoundtablePreview()};panel.append(back);
  return;
 }
 if(app.querySelector('[data-room-theme]')?.dataset.roomTheme!==slug)renderRoundtablePreview();
 const tile=app.querySelector('.theme-tile[aria-pressed="true"]'),dialog=app.querySelector('.lounge-window');
 if(!dialog||dialog.open)return;
 dialog.addEventListener('close',()=>{if(tile?.isConnected)tile.focus({preventScroll:true})},{once:true});
 dialog.showModal();
}
function tablePublicJoin(){app.querySelector('.lounge-window[open]')?.close();themedAccountAction('signup',MomentoThemes.selected())}

// Invitation rehearsal, scoped to this room visit. Never sent to another account.
function tableRecapSync(f){
 const box=document.querySelector('#tableRecap');if(!box||!f?.table)return;
 const t=f.table,eligible=f.state.phase==='ended'&&t.hasStarted&&t.seen.size>0;
 const entering=eligible&&box.hidden;box.hidden=!eligible;if(!eligible)return;
 if(entering){for(const kind of ['audio','video'])callDemoReleaseDevice(f,kind);box.parentElement.scrollTop=0;}
 const open=callDemoNow(f)<tableClosesAt(t.event),people=MomentoSalon.people.filter(p=>t.seen.has(p.id)&&!f.state.blocked.includes(p.id));
 const recap=t.recap??={tab:'people',requests:new Map()};const items=people.filter(p=>recap.requests.has(p.id));
 const pending=open?items.filter(p=>recap.requests.get(p.id)==='pending').length:0;
 const key=JSON.stringify([open,recap.tab,people.map(p=>[p.id,recap.requests.get(p.id)])]);if(box.dataset.key===key)return;box.dataset.key=key;
 const focus=box.contains(document.activeElement)?document.activeElement.dataset.recap:null;
 const button=(action,label,id='')=>'<button type="button" class="secondary" data-recap="'+action+'" data-peer="'+id+'">'+label+'</button>';
 box.innerHTML='<span class="home-eyebrow">VOTRE SALON · ESSAI LOCAL</span><h2>On se reparle ?</h2><p>'+(open?'Vos tours sont terminés. Le salon est encore ouvert : vous choisissez avec qui reprendre une discussion.':'Ce salon est terminé. Les demandes sont closes.')+'</p><nav aria-label="Vues du récapitulatif">'+['people','requests'].map((tab,i)=>'<button type="button" data-recap="'+tab+'" aria-pressed="'+(tab===recap.tab)+'">'+(i?'Demandes reçues ('+pending+')':'Personnes rencontrées ('+people.length+')')+'</button>').join('')+'</nav><ul>'+(recap.tab==='people'?people:items).map(p=>{
  const status=recap.requests.get(p.id);return '<li><strong>'+txt(p.name)+'</strong> '+(status==='pending'?(open?(recap.tab==='requests'?button('accept','Accepter',p.id)+button('decline','Refuser',p.id):'Demande reçue'):'Demande expirée'):status==='accepted'?'Discussion reprise':status==='declined'?'Demande refusée':open?button('simulate','Simuler une demande reçue',p.id):'')+'</li>';
 }).join('')+'</ul>'+(recap.tab==='requests'&&!items.length?'<p>Aucune demande reçue.</p>':'');
 if(entering&&box.parentElement.contains(document.activeElement))box.querySelector('button[aria-pressed="true"]')?.focus({preventScroll:true});
 else if(focus)box.querySelector('button[aria-pressed="true"]')?.focus({preventScroll:true});
}
function tableRecapBind(f,column){
 const box=document.createElement('section');box.id='tableRecap';box.className='table-recap';box.hidden=true;column.querySelector('.table-call-chrome').after(box);
 box.addEventListener('click',e=>{
  const b=e.target.closest('[data-recap]');if(!b||!box.contains(b)||!callDemoAlive(f)||f.state.phase!=='ended'||!f.table.hasStarted)return;
  const t=f.table,r=t.recap;if(!r)return;const action=b.dataset.recap,id=b.dataset.peer;
  if(['people','requests'].includes(action)){r.tab=action;tableRecapSync(f);return}
  if(callDemoNow(f)>=tableClosesAt(t.event)||!t.seen.has(id)||f.state.blocked.includes(id)||!MomentoSalon.people.some(p=>p.id===id)){tableRecapSync(f);return}
  if(action==='simulate'&&!r.requests.has(id)){r.requests.set(id,'pending');r.tab='requests';toast('Demande fictive reçue pour reparler.')}
  else if(action==='decline'&&r.requests.get(id)==='pending'){r.requests.set(id,'declined');toast('Demande refusée.')}
  else if(action==='accept'&&r.requests.get(id)==='pending'){
   const now=callDemoNow(f),state=MomentoConversation.clean(f.state);if(now>=tableClosesAt(t.event))return;
   state.roundMs=f.state.roundMs;state.windowEndsAt=t.event.closesAt;
   if(!MomentoConversation.configureParticipants(state,[id],1)||!MomentoConversation.start(state,now))return;
   state.endsAt=Math.min(state.endsAt,tableClosesAt(t.event));state.decideUntil=Math.min(state.decideUntil,tableClosesAt(t.event));
   for(const kind of ['audio','video'])callDemoReleaseDevice(f,kind);
   r.requests.set(id,'accepted');f.state=state;f.extensionQuote=null;f.extensionView=null;f.moments=null;t.callMinimized=false;callMomentDetach();callDemoSave(f);callDemoRefresh(f);toast('Discussion reprise en essai. Micro et caméra éteints.');return;
  }
  tableRecapSync(f);
 });
}

// Explicit city-centre fixtures for the rehearsal, never inferred positions of members.
const tableDemoPlaces={Paris:[48.8566,2.3522],Lyon:[45.764,4.8357],Bordeaux:[44.8378,-.5792],Lille:[50.6292,3.0573],Nantes:[47.2184,-1.5536],Toulouse:[43.6047,1.4442],Marseille:[43.2965,5.3698],Rennes:[48.1173,-1.6778],Strasbourg:[48.5734,7.7521],Montpellier:[43.6108,3.8767]};
function tableBindProximity(f,panel){
 const radius=panel.querySelector('[data-detail=radiusKm]'),status=panel.querySelector('[data-nearby-status]');
 let ticket=0;
 const active=()=>panel.isConnected&&accountReady&&callDemoFlow===f&&salonOwner===f.owner&&f.state.phase==='preview'&&!f.table.waiting&&!f.waitingPeer&&callDemoNow(f)<tableClosesAt(f.table.event);
 function clear(message){if(!active())return;ticket++;clusters.clear();sample=false;confirm.hidden=true;delete f.table.nearbyIds;status.textContent=message;tablePreferencesChanged()}
 const forgetButton=panel.querySelector('[data-nearby-clear]');
 const map=document.createElement('div');map.className='local-atlas';
 map.innerHTML=`<div class="atlas-tabs"><button type="button" data-layer="radar" aria-pressed="true">Radar</button><button type="button" data-layer="map" aria-pressed="false">Carte</button></div>
 <div class="atlas-canvas" data-mode="radar">
  <div class="atlas-plane" aria-hidden="true"><i></i><i></i><i></i><div class="atlas-zones"></div></div>
  <span class="atlas-north">N ↑</span><span class="atlas-center">Centre</span>
  <span class="atlas-scale"></span>
  <div class="atlas-zoom"><button type="button" data-zoom="1" aria-label="Zoom avant">+</button><button type="button" data-zoom="-1" aria-label="Zoom arrière">−</button></div>
 </div>
 <output class="atlas-readout"></output>
 <small>Carte schématique · groupes fictifs de 3 personnes minimum. Aucun repère individuel.</small>
 <button type="button" class="secondary" data-try-city>Essayer depuis Paris</button>
 <button type="button" class="secondary" data-reveal hidden>Voir les zones proches · 0,99 € en essai</button>
 <div class="atlas-confirm" hidden><strong>Zones proches · 0,99 €</strong><small>Pour cette visite seulement. Simulation sans débit ni abonnement.</small>
 <button type="button" class="primary" data-unlock>Simuler l’accès · 0,99 €</button><button type="button" class="text-button" data-cancel>Annuler</button></div>`;
 status.after(map);
 const canvas=map.querySelector('.atlas-canvas'),plane=map.querySelector('.atlas-plane'),output=map.querySelector('output');
 const offer=map.querySelector('[data-reveal]'),confirm=map.querySelector('.atlas-confirm');
 let zoom=1,unlocked=false,clusters=new Map(),sample=false,eligible=[];
 function draw(people){
  eligible=people;
  const km=Number(radius.value),scale=[.5,1,1.5,2][zoom];
  plane.style.transform='translate(-50%,-50%) scale('+scale+')';
  map.querySelector('.atlas-scale').textContent=km+' km · ×'+scale;
  map.querySelector('[data-zoom="-1"]').disabled=zoom===0;
  map.querySelector('[data-zoom="1"]').disabled=zoom===3;
  const placed=!!f.table.nearbyIds;
  map.querySelector('.atlas-center').textContent=placed?sample?'Paris · essai':'Vous':'Centre';
  const tally=new Map();
  for(const p of people){
   const key=clusters.get(p.id);
   if(key)tally.set(key,(tally.get(key)||0)+1);
  }
  const groups=[...tally].filter(([,n])=>n>=3);
  const revealable=placed&&groups.length>0;
  if(!revealable||unlocked)confirm.hidden=true;
  offer.hidden=!revealable||unlocked||!confirm.hidden;
  const zones=map.querySelector('.atlas-zones');zones.replaceChildren();
  const descriptions=[];
  if(unlocked)for(const [key,n] of groups){
   const [x,y]=key.split(',').map(Number);
   const dot=document.createElement('b');
   dot.style.left=(50+x*42)+'%';dot.style.top=(50+y*42)+'%';dot.textContent=n;
   dot.style.transform='translate(-50%,-50%) scale('+(1/scale)+')';zones.append(dot);
   descriptions.push(n+' vers '+(y<0?'le nord':y>0?'le sud':x<0?'l’ouest':x>0?'l’est':'le centre')+(y&&x?(x<0?'‑ouest':'‑est'):''));
  }
  const count=people.length+(people.length>1?' profils fictifs':' profil fictif');
  const message=!placed?'Choisissez un centre pour commencer.':count+' dans le rayon · '+(!revealable?'Aucun groupe à afficher':unlocked?descriptions.join(' · '):'Zones masquées');
  if(output.textContent!==message)output.textContent=message;
 }
 f.table.drawRadar=people=>{if(active())draw(people)};
 map.addEventListener('click',e=>{
  const button=e.target.closest('button');if(!active()||!button||button.disabled)return;
  if(button.dataset.layer){
   canvas.dataset.mode=button.dataset.layer;
   map.querySelectorAll('[data-layer]').forEach(el=>el.setAttribute('aria-pressed',String(el===button)));
  }else if(button.dataset.zoom)zoom=Math.max(0,Math.min(3,zoom+Number(button.dataset.zoom)));
  else if(button.hasAttribute('data-try-city')){
   clear('');forgetButton.hidden=false;applyPosition({latitude:48.8566,longitude:2.3522,accuracy:0},true);return
  }else if(button===offer&&!offer.hidden){confirm.hidden=false;confirm.querySelector('[data-cancel]').focus()}
  else if(button.hasAttribute('data-cancel'))confirm.hidden=true;
  else if(button.hasAttribute('data-unlock')&&!confirm.hidden&&f.table.nearbyIds)unlocked=true;
  draw(eligible)
 });
 function applyPosition(coords,isSample){
  const km=Number(radius.value),ids=new Set();clusters.clear();sample=isSample;
  // Optional fictional city tour: districts are unrelated to any device or real member.
  const district=[[48.878,2.321],[48.817,2.445],[48.939,2.505],[48.853,2.351],[48.762,2.224]];
  for(const p of MomentoSalon.people.slice(0,(f.table.format?.capacity||20)-1)){
   if(f.state.blocked.includes(p.id))continue;
   const place=isSample?district[Number(p.id.slice(5))%district.length]:tableDemoPlaces[p.city];
   if(!place)continue;
   if(!MomentoProximity.within(coords,{latitude:place[0],longitude:place[1],accuracy:0},km))continue;
   ids.add(p.id);
   // Keep only a coarse directional sector of the fictional city centre.
   const dx=(place[1]-coords.longitude)*Math.cos(coords.latitude*Math.PI/180)*111;
   const dy=(coords.latitude-place[0])*111;
   const sector=v=>Math.abs(v)<km*.25?0:Math.sign(v)*.65;
   clusters.set(p.id,sector(dx)+','+sector(dy));
  }
  f.table.nearbyIds=ids;tablePreferencesChanged();
  status.textContent=(sample?'Paris fictif · ':'Rayon appliqué : ')+km+' km maximum. '+(f.table.empty?'Aucun profil fictif compatible dans ce rayon.':'Seuls les profils fictifs dans ce rayon sont proposés.');
 }
 draw([]);
 const forget=()=>{clear('Position oubliée.');forgetButton.hidden=true};
 panel.querySelector('[data-clear]').addEventListener('click',forget);
 forgetButton.addEventListener('click',forget);
 radius.addEventListener('change',()=>{const wasSample=sample;forgetButton.hidden=!wasSample;clear('Utilisez votre position pour appliquer ce rayon.');if(wasSample&&active())applyPosition({latitude:48.8566,longitude:2.3522,accuracy:0},true)});
 panel.querySelector('[data-nearby-locate]').addEventListener('click',()=>{
  if(!active())return;
  forgetButton.hidden=false;clear('Recherche de votre position…');const id=ticket,km=Number(radius.value),requestedAt=callDemoNow(f);
  const current=()=>active()&&id===ticket&&km===Number(radius.value)&&callDemoNow(f)-requestedAt<=12000;
  const failed=()=>{if(current()){forgetButton.hidden=true;status.textContent='Position indisponible. Réessayez ou choisissez un autre thème.'}};
  if(!navigator.geolocation){failed();return}
  try{navigator.geolocation.getCurrentPosition(({coords})=>{
   if(!current())return;
   applyPosition(coords,false);
  },failed,{maximumAge:0,timeout:12000,enableHighAccuracy:false})}catch{failed()}
 });
}

function tableSyncThemeMoment(f){
 const panel=document.querySelector('.table-theme-moment');if(!panel)return;
 const visible=f.table.hasStarted&&!f.waitingPeer&&['date','vote','continued','private'].includes(f.state.phase);
 const key=visible?f.state.personId+':'+f.state.round:'';
 const view=panel.closest('.conversation-view');
 view.classList.toggle('duo-active',visible);
 if(panel.dataset.turn!==key){
  view.classList.remove('show-call-options');
  const more=view.querySelector('.call-more');more.setAttribute('aria-expanded','false');more.textContent='••• Plus';
  if(visible)view.closest('.table-call-column').scrollTop=0;
 }
 if(panel.dataset.turn!==key)MomentoThemes.stopSpotifyPlayers();
 const spotify=document.querySelector('.table-call-spotify'),track=f.music?.selectedTrack(visible,key);
 if(spotify){
  const id=track?.file?'device':track?.id||'';
  if(spotify.dataset.track!==id||(track?.id&&panel.dataset.turn!==key)){
   spotify.dataset.track=id;spotify.replaceChildren();spotify.setAttribute('aria-label',track?.by?'Titre de '+track.by:'Votre morceau');
   if(track?.id)spotify.append(MomentoThemes.spotifyTrackCard(track,true));
  }
  spotify.hidden=!id;
 }
 f.music?.refresh(visible);
 if(panel.dataset.turn===key)return;
 panel.dataset.turn=key;panel.hidden=!visible;panel.open=false;panel.replaceChildren();
 const peer=view.querySelector('.call-peer');
 peer.querySelector('.duo-ribbon')?.remove();
 peer.removeAttribute('data-room-vibe');peer.removeAttribute('data-tone');
 if(!visible)return;
 const slug=f.table.theme,info=MomentoThemes.themeMoment(slug,f.table.themePreferences,f.state.personId);
 const connection=MomentoThemes.affinityLabel(slug,f.table.themePreferences,f.state.personId);
 const pair=slug==='astrology'&&MomentoThemes.zodiacPair(f.table.themePreferences,f.state.personId);
 const ribbon=document.createElement('div');ribbon.className='duo-ribbon theme-'+slug;
 peer.dataset.roomVibe=slug;
 if(pair)peer.dataset.tone=pair.score;
 ribbon.innerHTML=MomentoThemes.badge(slug);
 const caption=document.createElement('strong');
 caption.textContent=pair?pair.own+' × '+pair.peer+' · '+pair.score+' %':connection||MomentoThemes.get(slug).label;
 ribbon.append(caption);peer.append(ribbon);
 const title=document.createElement('summary');panel.className='table-theme-moment theme-'+slug;title.innerHTML=MomentoThemes.signatureHeading(slug,slug==='music'?'Notre pause musicale':'Une question à deux',connection||MomentoThemes.ambiance(slug).name);panel.append(title);
 const q=document.createElement('p');q.textContent=info.question;panel.append(q);
 const next=document.createElement('button');
 next.type='button';next.className='text-button';next.textContent='Autre question';
 const questions=[info.question,...MomentoThemes.ambiance(slug).questions.filter(item=>item!==info.question)];
 let index=0;
 q.setAttribute('aria-live','polite');
 next.onclick=()=>{index=(index+1)%questions.length;q.textContent=questions[index]};
 panel.append(next);
}

let closeThemeLobby=null;
// Meeting hubs are public choices, never participant coordinates. IDs match private.radar_overlap.
// A city is only a browsing landmark. Creation never reads the map centre.
function mapCircles(box,hubs,range,format,enter,locate){
 const launch=box.querySelector('.zone-launch');
 const open=document.createElement('button');
 open.type='button';open.className='circle-open';open.textContent='Salons autour de moi';
 launch.append(open);
 const sheet=document.createElement('section');
 sheet.className='circle-sheet';sheet.hidden=true;
 sheet.innerHTML=`<div class="circle-head"><strong>Autour de moi</strong><button type="button" aria-label="Fermer les salons">Fermer</button></div>
 <p>Créez un salon à votre position ou rejoignez un autre salon, même à distance. Votre distance approximative sera visible sous votre prénom.</p>
 <div class="circle-options"><label>Portée<select><option value="5">5 km</option><option value="20">20 km</option><option value="100">100 km</option></select></label>
 <label>Places<select><option>20</option><option>50</option><option>100</option></select></label></div>
 <div class="circle-notice" aria-live="polite"></div><div class="circle-items"></div>
 <button type="button" class="secondary">Utiliser ma position</button><small>Position arrondie · France métropolitaine · 15 min offertes une fois par jour</small>`;
 box.append(sheet);
 const [close,search]=sheet.querySelectorAll('button'),[radius,seats]=sheet.querySelectorAll('select');
 const results=sheet.querySelector('.circle-items'),status=sheet.querySelector('.circle-notice');
 let token=0,point=null;
 const reset=()=>{
  token++;point=null;results.replaceChildren();status.textContent='';
  search.disabled=false;search.textContent='Utiliser ma position';
 };
 const hide=()=>{if(point)locate(null);reset();sheet.hidden=true;launch.hidden=false};
 close.onclick=()=>{hide();open.focus()};
 open.onclick=()=>{
  launch.hidden=true;sheet.hidden=false;radius.value=range.value;seats.value=format.value==='0'?'20':format.value;
  close.focus();
 };
 const current=n=>n===token&&box.isConnected&&!sheet.hidden&&!document.hidden;
 const button=(title,run)=>{
  const el=document.createElement('button');el.type='button';el.className='secondary';
  el.textContent=title;el.onclick=run;results.append(el);return el;
 };
 function show(data){
  results.replaceChildren();
  const overlapping=data.nearby.some(r=>r.overlap);
  status.textContent=overlapping?'Les rayons se croisent. Rejoignez un salon existant.':
   data.available?'Ce rayon est disponible.':'Salon gratuit déjà créé aujourd’hui. Nouvelle création gratuite à minuit (Paris).';
  // Keep the server order within each group. Never join on the member's behalf.
  const local=data.nearby.filter(r=>r.overlap);
  const remote=data.nearby.filter(r=>!r.overlap);
  const preferred=local.find(r=>r.seats<r.capacity&&r.capacity===Number(seats.value))||
   local.find(r=>r.seats<r.capacity);
  if(overlapping&&!preferred)status.textContent='Les salons de ce secteur sont complets. Essayez un autre rayon ou rejoignez à distance.';
  function roomButton(r){
   const text=(r.overlap?'Dans le secteur · ':'À distance · ')+hubs[r.hub-1].name+' · '+r.radius+' km · '+r.seats+'/'+r.capacity;
   const item=button(text+(r.seats>=r.capacity?' · Complet':' · Rejoindre'),()=>start(r));
   item.disabled=r.seats>=r.capacity;
   if(r===preferred){
    item.className='primary';
    if(r.seats===1)status.textContent='Une personne est déjà à table dans votre secteur.';
   }
  }
  if(preferred)roomButton(preferred);
  for(const r of local)if(r!==preferred)roomButton(r);
  if(!overlapping&&data.available)button('Créer ici · 15 min gratuites',()=>start()).className='primary';
  for(const r of remote)roomButton(r);
  button('Durées et tarifs · Boutique',()=>roomPremiumOffers($('#modal'),'nearby',true)).className='text-button';
  const note=document.createElement('small');note.textContent='Achats indisponibles pour le moment.';results.append(note);
 }
 function start(room){
  if(!point||document.hidden||sheet.hidden||!box.isConnected)return;
  if(Date.now()-point.at>60000){reset();status.textContent='Actualisez votre position avant de continuer.';return}
  const choice={circle:true,lat:point.lat,lon:point.lon,id:room?.id,capacity:room?.capacity||Number(seats.value),
    radius:room?.radius||Number(radius.value),hub:room?.hub,name:room?hubs[room.hub-1].name:'Mon salon'};
  hide();enter(choice);
 }
 async function scan(){
  const n=++token;
  results.replaceChildren();status.textContent='Recherche des salons…';search.disabled=true;
  try{
   const data=await api('/community/circles',{action:'list',visit:crypto.randomUUID(),lat:point.lat,lon:point.lon,radius:Number(radius.value),capacity:Number(seats.value)});
   if(current(n))show(data);
  }catch{if(current(n))status.textContent='Recherche indisponible. Réessayez.'}
  finally{if(current(n)){search.disabled=false;search.textContent='Actualiser ma position'}}
 }
 radius.onchange=seats.onchange=()=>{if(point)void scan()};
 search.onclick=()=>{
  if(point)locate(null);reset();const n=token;
  search.disabled=true;status.textContent='Localisation en cours…';
  function failed(){if(current(n)){reset();status.textContent='Position indisponible. Autorisez la localisation pour accéder aux salons de proximité.'}}
  if(!navigator.geolocation)return failed();
  try{navigator.geolocation.getCurrentPosition(({coords})=>{
   if(!current(n))return;
   const lat=Math.round(coords.latitude*100),lon=Math.round(coords.longitude*100);
   if(lat<4120||lat>5120||lon< -550||lon>980){reset();status.textContent='Zone non couverte pour le moment.';return}
   point={lat,lon,at:Date.now()};
   locate(lat,lon);void scan();
  },failed,{timeout:10000,maximumAge:0,enableHighAccuracy:false})}catch{failed()}
 };
 const visibility=()=>{if(document.hidden)hide()};
 document.addEventListener('visibilitychange',visibility);
 return {hide,destroy(){hide();document.removeEventListener('visibilitychange',visibility)}};
}
// Landmarks only: joining a table still requires a server-supported hub.
// Load by zoom (never by position), and index once in projected map cells.
const communeLayers=new Map();
function localMapLabels(pins,redraw){
 const layer=document.createElement('div');
 layer.className='zone-localities';layer.setAttribute('aria-hidden','true');
 pins.before(layer);
 const pool=[],ready=new Map(),requested=new Set();
 const measure=window.CanvasRenderingContext2D&&document.createElement('canvas').getContext('2d');
 if(measure)measure.font='600 12px system-ui';
 function load(level){
  if(requested.has(level))return;
  requested.add(level);
  if(!communeLayers.has(level)){
   const pending=fetch('/communes-'+level+'.json',{credentials:'omit',referrerPolicy:'no-referrer'})
    .then(response=>{if(!response.ok)throw Error();return response.json()})
    .then(rows=>{
     const index=new Map();
     rows.forEach(([min,lon,lat,name],rank)=>{
      const x=20+(lon+4.5)*17.9,y=18+(51.1-lat)*27;
      const key=Math.floor(x/4)*100+Math.floor(y/4);
      if(!index.has(key))index.set(key,[]);
      index.get(key).push({x,y,name,min,rank});
     });
     return index;
    });
   communeLayers.set(level,pending);
   pending.catch(()=>communeLayers.delete(level));
  }
  communeLayers.get(level).then(index=>{
   if(!layer.isConnected)return;
   ready.set(level,index);redraw();
  }).catch(()=>{});
 }
 return ({w,h,s,inset},x,y,z,used,controls)=>{
  const limit=Math.min(90,Math.ceil(w*h/6800));
  let shown=0;
  const left=x-w/(2*s),top=y-(h/2-inset)/s;
  for(const level of [2,11,32]){
   if(z<level){requested.delete(level);continue}
   load(level);
   const index=ready.get(level);
   if(!index)continue;
   const places=[];
   for(let i=Math.max(0,Math.floor(left/4));i<=Math.min(75,Math.floor((left+w/s)/4));i++){
    for(let j=Math.max(0,Math.floor(top/4));j<=Math.min(75,Math.floor((top+h/s)/4));j++){
     const cell=index.get(i*100+j);
     if(cell)for(const p of cell)if(p.min<=z)places.push(p);
    }
   }
   places.sort((a,b)=>a.rank-b.rank);
   for(const p of places){
    if(shown>=limit)break;
    const px=(p.x-left)*s,py=(p.y-top)*s;
    if(py<26||py>h-7||px<10||px>w-10)continue;
    p.half??=Math.ceil((measure?.measureText(p.name).width||p.name.length*7)/2)+6;
    if(px<p.half||px>w-p.half||used.some(q=>Math.abs(q.top-(py-10))<34&&Math.abs(q.left-px)<q.half+p.half+7))continue;
    if(controls.some(c=>px+p.half>c.left&&px-p.half<c.right&&py+5>c.top&&py-26<c.bottom))continue;
    used.push({left:px,top:py-10,half:p.half});
    if(!pool[shown])pool.push(layer.appendChild(document.createElement('span')));
    const node=pool[shown++];
    if(node.textContent!==p.name)node.textContent=p.name;
    node.hidden=false;
    node.style.transform='translate('+px.toFixed(1)+'px,'+py.toFixed(1)+'px) translate(-50%,-100%)';
   }
  }
  for(let i=shown;i<pool.length;i++)pool[i].hidden=true;
 };
}
function lobbyAtlas(panel,onJoin,onEdit){
 const hubs=[["Paris",48.8566,2.3522],["Versailles",48.8049,2.1204],["Nanterre",48.8924,2.2071],["Saint-Denis",48.9362,2.3574],["Créteil",48.7904,2.4556],["Meaux",48.96,2.88],["Lille",50.6292,3.0573],["Roubaix",50.69,3.17],["Amiens",49.89,2.3],["Rouen",49.44,1.1],["Caen",49.18,-0.37],["Brest",48.39,-4.49],["Rennes",48.1173,-1.6778],["Nantes",47.2184,-1.5536],["Angers",47.47,-0.55],["Tours",47.39,0.69],["Orléans",47.9,1.91],["Poitiers",46.58,0.34],["La Rochelle",46.16,-1.15],["Bordeaux",44.8378,-0.5792],["Bayonne",43.49,-1.47],["Toulouse",43.6047,1.4442],["Pau",43.3,-0.37],["Perpignan",42.7,2.9],["Montpellier",43.6108,3.8767],["Nîmes",43.84,4.36],["Marseille",43.2965,5.3698],["Aix-en-Provence",43.53,5.45],["Nice",43.71,7.26],["Toulon",43.12,5.93],["Grenoble",45.19,5.72],["Lyon",45.764,4.8357],["Saint-Étienne",45.44,4.39],["Clermont-Ferrand",45.78,3.09],["Limoges",45.83,1.26],["Dijon",47.32,5.04],["Besançon",47.24,6.03],["Strasbourg",48.5734,7.7521],["Nancy",48.69,6.18],["Metz",49.12,6.18],["Reims",49.26,4.03],["Ajaccio",41.92,8.74],["Bastia",42.7,9.45],["Annecy",45.9,6.13],["Vincennes",48.847,2.439],["Montrouge",48.817,2.32]].map(([name,lat,lon],i)=>({id:i+1,name,x:20+(lon+4.5)*17.9,y:18+(51.1-lat)*27}));
 const box=document.createElement('section');
 box.className='zone-atlas';
 box.innerHTML=`<div class="zone-viewport" tabindex="0" aria-label="Carte de France · flèches pour naviguer, plus et moins pour zoomer">
 <svg aria-hidden="true"><use href="/atlas-france.svg#terrain"/></svg><div class="zone-pins"></div></div>
 <div class="zone-tools"><select aria-label="Ville de rendez-vous"></select><select aria-label="Rayon du radar"><option value="5">5 km</option><option value="20" selected>20 km</option><option value="100">100 km</option></select></div>
 <div class="zone-controls"><button type="button" aria-label="Zoom avant">+</button><button type="button" aria-label="Zoom arrière">−</button><button type="button" aria-label="Recentrer sur la ville">◎</button><button type="button">France</button></div>
 <div class="zone-launch"><label>Table sans GPS<select aria-label="Places à la table"><option value="20">20 places</option><option value="50">50 places</option><option value="100">100 places</option><option value="0">Radar libre</option></select></label><button type="button" class="secondary" data-zone-start></button></div>`;
 panel.prepend(box);
 const [plus,minus,center,france,start]=box.querySelectorAll('button'),[city,range,format]=box.querySelectorAll('select');
 const view=box.firstElementChild,pins=view.querySelector('.zone-pins'),svg=view.querySelector('svg');
 for(const h of [...hubs].sort((a,b)=>a.name.localeCompare(b.name,'fr')))city.add(new Option(h.name,h.id));
 city.value='1';
 let x=150,y=150,z=1,live=false,drag,frame;
 const groups=new Map();
 const prominent=new Set([7,12,14,20,22,27,32,38,42]);
 const hub=()=>hubs[Number(city.value)-1],touches=new Map();
 const labels=localMapLabels(pins,draw);
 const metrics=()=>{
  const w=view.clientWidth||360,h=view.clientHeight||540;
  const inset=live?0:Math.min(65,h*.1);
  return {w,h,inset,s:Math.min(w,Math.max(h*.55,h-260))*z/300};
 };
 const ring=document.createElement('i');pins.append(ring);
 const markers=hubs.map(p=>{
  const heat=document.createElement('span');heat.className='zone-heat';heat.hidden=true;pins.append(heat);
  const node=document.createElement('button');node.type='button';node.title=p.name;node.heat=heat;
  node.className='zone-pin';node.setAttribute('aria-label',p.name);
  node.onclick=()=>{
   if(live){panel.querySelector('.zone-members').open=true;return}
   city.value=String(p.id);focusHub();
  };
  pins.append(node);return node;
 });
 function draw(){
  const h=hub(),r=Number(range.value),{w,h:height,s,inset}=metrics();
  const controls=[];
  if(z>=2){
   const origin=view.getBoundingClientRect();
   for(const node of panel.querySelectorAll('.zone-launch,.zone-controls,.zone-tools,.zone-members summary')){
    const rect=node.getBoundingClientRect();
    if(rect.width)controls.push({left:rect.left-origin.left,right:rect.right-origin.left,top:rect.top-origin.top,bottom:rect.bottom-origin.top});
   }
  }
  svg.setAttribute('viewBox',[x-w/(2*s),y-(height/2-inset)/s,w/s,height/s].join(' '));
  function place(node,p){
   const left=w/2+(p.x-x)*s,top=height/2-inset+(p.y-y)*s;
   node.style.left=left+'px';node.style.top=top+'px';
   return left>=0&&top>=0&&left<=w&&top<=height;
  }
  ring.style.width=(r*2*27*s/111)+'px';place(ring,h);
  // Give the chosen city and occupied hubs first claim on label space.
  const used=[];
  const priority=p=>p===h?3:groups.has(p.id)?2:prominent.has(p.id)?1:0;
  for(const p of [...hubs].sort((a,b)=>priority(b)-priority(a))){
   const node=markers[p.id-1],names=groups.get(p.id)||[];
   const visible=place(node,p)&&(!live||p===h||names.length);
   node.heat.hidden=!visible||!names.length;
   if(!node.heat.hidden){
    place(node.heat,p);
    node.heat.style.width=Math.min(250,110+names.length*24)+'px';
   }
   const left=parseFloat(node.style.left),top=parseFloat(node.style.top);
   const free=half=>!used.some(row=>Math.abs(row.top-top)<32&&Math.abs(row.left-left)<row.half+half+6);
   let label=names.length>1?p.name+' · '+names.length:names.length?p.name+' · '+names[0]:p.name;
   if(live&&p===h)label=p.name+' · '+r+' km';
   let half=Math.min(95,15+label.length*3.6);
   if(!priority(p)&&z<3||!free(half)||p!==h&&(left<half||left>w-half)){
    label=names.length?String(names.length):'';half=label?18:9;
   }
   node.hidden=!visible||!free(half);
   if(node.hidden){node.textContent='';continue}
   used.push({left,top,half});
   if(node.textContent!==label)node.textContent=label;
   node.classList.toggle('selected',p===h||!!names.length);
   node.classList.toggle('occupied',names.length>0);
   node.setAttribute('aria-label',panel.dataset.circle?label+' · Voir les participants':p.name+(names.length?' · '+names.length+' à portée':''));
  }
  labels({w,h:height,s,inset},x,y,z,used,controls);
  const caption=live?'Quitter':(accountReady?(Number(format.value)?'Rejoindre':'Radar libre'):'Se connecter')+' · '+h.name+' · '+r+' km';
  if(start.textContent!==caption)start.textContent=caption;
  if(live)start.setAttribute('aria-label',panel.dataset.circle?'Quitter le salon':'Quitter la table et modifier le radar');
  else start.removeAttribute('aria-label');
  plus.disabled=z>=256;minus.disabled=z<=1;
 }
 function cancelMotion(){
  if(frame!=null)cancelAnimationFrame(frame);
  frame=null;
 }
 function fly(cx,cy,scale){
  cancelMotion();
  const fromX=x,fromY=y,fromZ=z,startTime=performance.now();
  function move(t){
   // Move at low magnification, then approach the selected city.
   const progress=1-(1-t)**3;
   x=fromX+(cx-fromX)*progress;y=fromY+(cy-fromY)*progress;
   z=fromZ*(scale/fromZ)**progress;draw();
   frame=t<1?requestAnimationFrame(now=>move(Math.min(1,Math.max(0,(now-startTime)/380)))):null;
  }
  move(!view.clientWidth||typeof requestAnimationFrame!=='function'||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?1:0);
 }
 function focusHub(){fly(hub().x,hub().y,Number(range.value)===5?64:Number(range.value)===20?16:4)}
 const clamp=n=>Math.min(300,Math.max(0,n));
 function zoom(factor,a=0,b=0){
  cancelMotion();
  const {s:before,inset}=metrics();
  z=Math.max(1,Math.min(256,z*factor));
  const delta=1/before-1/metrics().s;
  x=clamp(x+a*delta);y=clamp(y+(b+inset)*delta);
  if(z===1){x=150;y=150}draw();
 }
 plus.onclick=()=>fly(x,y,Math.min(256,z*2));
 minus.onclick=()=>z<=2?fly(150,150,1):fly(x,y,z/2);
 france.onclick=()=>fly(150,150,1);
 center.onclick=city.onchange=range.onchange=focusHub;
 view.addEventListener('wheel',e=>{
  e.preventDefault();const rect=view.getBoundingClientRect();
  const pixels=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?rect.height:1);
  zoom(Math.exp(-Math.max(-.45,Math.min(.45,pixels*(e.ctrlKey?.009:.0025)))),e.clientX-rect.left-rect.width/2,e.clientY-rect.top-rect.height/2);
 },{passive:false});
 view.ondblclick=e=>{
  if(e.target.closest('button'))return;
  const rect=view.getBoundingClientRect(),{s,inset}=metrics();
  fly(clamp(x+(e.clientX-rect.left-rect.width/2)/s),clamp(y+(e.clientY-rect.top-rect.height/2+inset)/s),Math.min(256,z*2));
 };
 view.onkeydown=e=>{
  if(e.target!==view)return;
  if(['+','=','-'].includes(e.key))return zoom(e.key==='-'?.5:2);
  if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;
  e.preventDefault();cancelMotion();const step=60/metrics().s;
  x=clamp(x+step*((e.key==='ArrowRight')-(e.key==='ArrowLeft')));
  y=clamp(y+step*((e.key==='ArrowDown')-(e.key==='ArrowUp')));draw();
 };
 function gesture(){
  const [a,b=a]=touches.values(),rect=view.getBoundingClientRect();
  return {a:(a.clientX+b.clientX-rect.width)/2-rect.left,b:(a.clientY+b.clientY-rect.height)/2-rect.top,
   d:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)};
 }
 view.onpointerdown=e=>{
  if(e.target.closest('button')||touches.size>=2)return;
  cancelMotion();view.setPointerCapture(e.pointerId);touches.set(e.pointerId,e);drag=gesture();
 };
 view.onpointermove=e=>{
  if(!touches.has(e.pointerId))return;
  touches.set(e.pointerId,e);const next=gesture(),s=metrics().s;
  x=clamp(x+(drag.a-next.a)/s);y=clamp(y+(drag.b-next.b)/s);
  if(drag.d&&next.d)zoom(next.d/drag.d,next.a,next.b);else draw();
  drag=next;
 };
 view.onpointerup=view.onpointercancel=view.onlostpointercapture=e=>{
  touches.delete(e.pointerId);if(touches.size)drag=gesture();
 };
 format.onchange=draw;
 start.onclick=()=>live?onEdit():onJoin({capacity:Number(format.value),hub:hub().id,radius:Number(range.value),name:hub().name});
 const circles=accountReady?mapCircles(box,hubs,range,format,selection=>{
  if(selection.hub)city.value=String(selection.hub);
  range.value=String(selection.radius);format.value=String(selection.capacity);
  onJoin(selection);
 },(lat,lon)=>{
  ring.hidden=lat!==null;
  if(lat===null)fly(150,150,1);
  else fly(20+(lon/100+4.5)*17.9,18+(51.1-lat/100)*27,4);
 }):null;
 const resize=typeof ResizeObserver==='function'?new ResizeObserver(draw):null;
 if(accountReady)resize?.observe(view);draw();
 return {destroy:()=>{circles?.destroy();cancelMotion();resize?.disconnect()},set(mode,rows=[],circle=null){
  if(mode!=='choose')circles?.hide();
  if(circle?.hub){city.value=String(circle.hub);range.value=String(circle.radius)}
  ring.hidden=!!circle;
  if(circle?.hub&&!panel.hasAttribute('data-circle')){
   panel.dataset.circle='yes';fly(hub().x,hub().y,3);
  }
  if(!circle)delete panel.dataset.circle;
  panel.dataset.zoneMode=mode;
  const was=live;
  live=mode==='radar';groups.clear();
  for(const row of rows){
   if(!groups.has(row.hub))groups.set(row.hub,[]);
   groups.get(row.hub).push(row.name);
  }
  city.disabled=range.disabled=format.disabled=live;
  if(mode!=='choose'&&!was)panel.querySelector('.zone-more').open=false;
  if(mode==='choose'){
   const members=panel.querySelector('.zone-members');
   members.open=false;members.classList.remove('is-waiting');
   members.querySelector('summary').removeAttribute('aria-label');
   members.querySelector('summary').textContent='Participants';
  }
  if(live&&!was&&!circle)focusHub();else draw();
 }};
}
function renderThemeLobby(resume=null){
 if(!accountReady)return;
 leaveLiveRoom();stop();page='table';publicView='member';syncExperienceShell('member');setExperiencePage(page);
 const theme=MomentoThemes.get(MomentoThemes.selected()),owner=accountReference;
 const panel=document.createElement('section');
 panel.className='theme-lobby';panel.dataset.roomTheme=theme.slug;
 panel.innerHTML='<span class="home-eyebrow">TABLE DES MEMBRES</span><h1></h1><p>Vous pouvez lancer la table même seul. Si une table de ce format est disponible, vous la rejoindrez. Votre prénom sera visible à table et les membres Premium pourront voir votre photo. Aucun appel, aucune entrée consommée.</p><div role="status"></div><ul aria-label="Membres présents"></ul><button class="primary" type="button">Lancer la table</button><button class="text-button" type="button">Changer de thème</button>';
 panel.querySelector('h1').textContent=theme.label;
 app.replaceChildren(panel);
 const currentMember=()=>accountReady&&accountReference===owner&&panel.isConnected;
 const musicPrep=['music','nearby'].includes(theme.slug)?window.MomentoDuetMusic?.prepare(currentMember):null;
  const [join,exit]=panel.querySelectorAll('button'),status=panel.querySelector('[role=status]'),list=panel.querySelector('ul');
  let visit=crypto.randomUUID();
  let stopped=false,timer,started=false,previousCount=0,signature='',openPortrait=null;
  let atlas,zone;
  if(theme.slug==='nearby'){
   const radar=document.createElement('div');
   radar.className='lobby-radar';
   radar.innerHTML='<svg class="lobby-france" aria-hidden="true" viewBox="0 0 300 300"><path d="M142 19l17 -5 5 13 13 2 6 9 10 2 6 9 9 -5 2 12 19 8 12 -1 9 7 28 6 -10 18 -4 28 -12 -3 -12 12 4 5 -14 12 -2 14 12 -4 6 12 -5 9 10 12 -8 6 5 15 14 3 -18 15 -13 8 -25 -7 -12 2 -12 -7 -18 8 -2 21 -12 -3 -11 4 -29 -9 -12 1 -11 -7 -12 -1 -17 -11 9 -13 9 -43 4 -10 -3 -20 -10 -8 -2 -12 -14 -7 -4 -9 -27 -11 -3 -9 -9 -3 8 -4 -9 -5 2 -6 22 -5 10 7 6 -6 8 6 15 -2 -5 -24 12 1 4 12 20 3 10 -8 15 -5 12 -10Z M267 246l6 -5 2 -10 3 22 -7 23 -10 -9 1 -16Z"/></svg>';
   const map=radar.querySelector('.lobby-france');
   panel.before(map);
   atlas=lobbyAtlas(panel,selection=>{
    if(started||stopped||document.hidden||!currentMember())return;
    zone=selection;join.click();
   },()=>{
    if(!started||stopped||!zone||!currentMember())return;
    if(zone.circle){close();renderThemeLobby();return}
    const previous=zone;
    close();renderThemeLobby();
    const next=app.querySelector('.zone-atlas');
    if(!next)return;
    const [city,range,format]=next.querySelectorAll('select');
    city.value=String(previous.hub);range.value=String(previous.radius);format.value=String(previous.capacity);
    city.onchange();range.focus();
   });
   const scan=document.createElement('span');
   scan.setAttribute('aria-hidden','true');
   list.before(radar);radar.append(scan,list);
  }
  if(!atlas){
   panel.classList.add('theme-'+theme.slug,'themed-lounge');
   panel.querySelector('.home-eyebrow').textContent=MomentoThemes.ambiance(theme.slug).name;
   const intro=panel.querySelector('p');
   intro.textContent='Votre prénom sera visible à table, votre photo pour les membres Premium. Aucun appel ni débit à l’entrée.';
   intro.before(MomentoThemes.conversationCard(theme.slug));
   if(musicPrep)intro.after(musicPrep.panel);
  }
  let roster=null;
  const wall=MomentoThemes.visitWall(theme.slug,drawSeats);
  if(wall){
   status.before(wall.el);list.before(wall.filter);wall.init();
   if(theme.slug==='random'){
    const draw=document.createElement('button');draw.type='button';draw.className='secondary draw-room';
    draw.textContent='Tirer un thème au hasard';
    draw.onclick=()=>{
     if(started||!currentMember())return;
     const pool=MomentoThemes.catalog.filter(t=>t.slug!=='random');
     close();MomentoThemes.select(MomentoThemes.shuffle(pool)[0].slug);renderThemeLobby();
    };
    wall.el.before(draw);
   }
  }
  function drawSeats(local=true){
   if(!roster)return;
   const {self,names,data}=roster;
   const seats=[seatFor(self?self+' (vous)':'Vous',0,data)];
   names.forEach((name,i)=>{
    const seat=seatFor(name,i+1,data);
    if(!wall||wall.decorate(seat,data.picks?.[i]))seats.push(seat);
   });
   list.classList.toggle('lobby-pair',seats.length<3);
   list.replaceChildren(...seats);
   if(wall){
    const box=panel.querySelector('.zone-duet');
    box?.querySelector('.duet-affinity')?.remove();
    if(box&&names.length===1&&seats.length===2){
     const cue=document.createElement('div');cue.className='duet-affinity';
     for(const item of seats[1].querySelectorAll('.seat-picks,a'))cue.append(item.cloneNode(true));
     if(cue.childNodes.length)box.firstElementChild.after(cue);
    }
    if(local)refreshInvitation();
    wall.filter.hidden=false;
    wall.filter.lastChild.textContent=seats.length===1&&names.length?'Aucun résultat':(seats.length-1)+' / '+names.length;
   }
  }
  function refreshInvitation(){
   if(!diagnostic||!roster)return;
   const names=roster.names;
   // Only the full server roster can qualify for a duo. Filtering cannot make a group eligible.
   const excluded=wall&&names.length===1&&list.childElementCount===1;
   if(excluded&&panel.querySelector('.zone-duet:is(.inviting,.in-call):not([hidden])'))return;
   diagnostic.refresh(excluded?[]:names);
  }
  const notice=document.createElement('div');
  notice.className='lobby-arrival';notice.setAttribute('role','status');notice.hidden=true;
  status.after(notice);
  const waiting=document.createElement('div');
  waiting.className='lobby-wait';waiting.hidden=true;
  waiting.textContent='En attente des participants. Gardez cette page visible. Les autres membres doivent lancer la même table.';
  (panel.querySelector('.lobby-radar')||list).after(waiting);
  const check=document.createElement('section');
  check.className='zone-check';check.hidden=true;
  check.innerHTML=`
   <div class="zone-caption"><span>Speed dating · 1:1</span><span>Aperçu privé</span></div>
   <div class="zone-stage">
    <svg aria-hidden="true" viewBox="0 0 48 48"><path d="M7 21v6m8-13v20m9-27v34m9-26v18m8-12v6"/></svg>
    <video muted playsinline autoplay hidden></video>
   </div>
   <strong>Prêt à faire connaissance ?</strong>
   <meter aria-label="Niveau du micro" min="0" max="1" value="0" hidden></meter>
   <div class="zone-modes">
    <button class="secondary" type="button"><svg aria-hidden="true" viewBox="0 0 24 24"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v5m-4 0h8"/></svg><span>Tester le micro</span></button>
    <button class="secondary" type="button"><svg aria-hidden="true" viewBox="0 0 24 24"><rect x="2" y="5" width="14" height="14" rx="3"/><path d="m16 10 6-4v12l-6-4"/></svg><span>Tester la caméra</span></button>
   </div>
   <small>Test sans transmission · Appels publics fermés</small>
   <small role="status"></small>`;
  const [mic,cam]=check.querySelectorAll('button'),video=check.querySelector('video'),meter=check.querySelector('meter');
  function resetLabels(){
   mic.lastElementChild.textContent='Tester le micro';
   cam.lastElementChild.textContent=panel.dataset.memberPlan==='true'?'Tester la caméra':'Vidéo Premium';
   for(const button of [mic,cam])button.removeAttribute('data-testing');
  }
  let diagnostic;
  let stream,context,frame,attempt=0,testing;
  function stopCheck(){
   ++attempt;testing=null;
   if(frame)cancelAnimationFrame(frame);
   context?.close().catch(()=>{});context=null;
   stream?.getTracks().forEach(t=>t.stop());stream=null;
   video.srcObject=null;video.hidden=meter.hidden=true;
   meter.value=0;resetLabels();
   check.lastElementChild.textContent='';
  }
  async function testDevice(mode,button){
   const same=testing===mode;
   stopCheck();
   if(same||!currentMember()||!started||document.hidden||check.hidden||button.hidden)return;
   const ticket=attempt;testing=mode;button.dataset.testing=mode;button.lastElementChild.textContent='Arrêter';
   try{
    const media=await MomentoMedia.acquire(mode);
    if(ticket!==attempt||!currentMember()||document.hidden){MomentoMedia.stop(media);return}
    stream=media;
    for(const track of media.getTracks())track.onended=()=>{if(ticket===attempt)stopCheck()};
    if(mode==='video'){video.muted=true;video.srcObject=media;video.hidden=false;return}
    context=new AudioContext();
    const analyser=context.createAnalyser(),samples=new Float32Array(512);
    analyser.fftSize=samples.length;context.createMediaStreamSource(media).connect(analyser);
    await context.resume();
    function level(){
     if(ticket!==attempt)return;
     analyser.getFloatTimeDomainData(samples);meter.hidden=false;
     meter.value=Math.min(1,Math.sqrt(samples.reduce((sum,n)=>sum+n*n,0)/samples.length)*5);
     frame=requestAnimationFrame(level);
    }
    level();
   }catch(error){if(ticket===attempt){stopCheck();check.lastElementChild.textContent=MomentoMedia.error(error)}}
  }
  mic.onclick=()=>testDevice('audio',mic);cam.onclick=()=>{
   if(panel.dataset.memberPlan==='true')return testDevice('video',cam);
   if(currentMember()&&started&&!check.hidden&&!document.hidden){
    stopCheck();roomPremiumOffers($('#modal'),'premium',true);
   }
  };
  function hidePortrait(){
   if(openPortrait)document.querySelector('#modal [data-table-portrait]')?.closest('dialog')?.close();
   document.querySelector('#modal [data-table-portrait]')?.remove();
   openPortrait=null;
  }
  function seatFor(name,index,data){
   const seat=document.createElement('li');
   seat.textContent=name;
   if(index===0)return seat;
   const km=data.members?.[index-1]?.km;
   if(zone?.circle&&Number.isInteger(km)){
    const distance=document.createElement('small');distance.className='circle-distance';
    distance.textContent=km===0?'Moins de 5 km':'Environ '+km+' km';seat.append(distance);
   }
   if(typeof data.premium!=='boolean')return seat;
   const key=data.premium&&data.portraits?.[index-1];
   if(data.premium&&!(typeof key==='string'&&/^[a-f0-9-]{36}$/i.test(key))){
    const missing=document.createElement('small');missing.style.display='block';
    missing.textContent='Pas de photo disponible';seat.append(missing);return seat;
   }
   const photo=document.createElement('button');photo.type='button';photo.className='lobby-photo';
   photo.textContent=key?'Voir la photo':'Photo Premium';
   photo.setAttribute('aria-label',photo.textContent+' · '+name);
   photo.onclick=()=>{
    if(!currentMember()||!seat.isConnected||document.hidden)return;
    if(!key){roomPremiumOffers($('#modal'),'premium',true);return}
    openPortrait=key;
    modal('<div data-table-portrait><h2></h2><img class="salon-photo-full" alt=""><p hidden>Photo indisponible</p></div>');
    const view=document.querySelector('[data-table-portrait]'),image=view.querySelector('img');
    view.querySelector('h2').textContent=name;
    image.onerror=()=>{image.hidden=true;view.querySelector('p').hidden=false};
    image.alt='Photo de '+name;image.src='/api/profile-photo/table/'+key;
    view.closest('dialog').addEventListener('close',()=>{view.remove();if(openPortrait===key)openPortrait=null},{once:true});
   };
   seat.append(photo);return seat;
  }
  function updatePlan(premium){
   if(typeof premium!=='boolean'||panel.dataset.memberPlan===String(premium))return;
   if(panel.dataset.memberPlan!==undefined)closeTableOffer();
   panel.dataset.memberPlan=String(premium);
   syncPlanBadge();
  }
  function closeTableOffer(){
   document.querySelector('#modal[open] [data-table-offer]')?.closest('dialog')?.close();
  }
  function clearRoster(){
   diagnostic?.destroy();diagnostic=null;stopCheck();check.hidden=true;
   closeTableOffer();
   if(panel.dataset.memberPlan!==undefined){
    delete panel.dataset.memberPlan;
    syncPlanBadge();
   }
   roster=null;if(wall)wall.filter.hidden=true;
   panel.classList.remove('seated');
   hidePortrait();waiting.hidden=true;notice.hidden=true;list.replaceChildren();signature='';
  }
  const filters=document.createElement('section');
  filters.className='lobby-filters';
  filters.innerHTML='<label>Format<select><option value="20">20 places</option><option value="50">50 places</option><option value="100">100 places</option></select></label><label>Table<select><option value="0">Placement automatique</option></select></label><button type="button" class="secondary">Voir les tables disponibles</button>';
  status.before(filters);
  const [size,choice]=filters.querySelectorAll('select'),browse=filters.querySelector('button');
  const intro=panel.querySelector('p').textContent;
  const occupied=document.createElement('div');
  occupied.className='lobby-open-tables';
  filters.prepend(occupied);
  const formats=[20,50,100];
  if(formats.includes(resume))size.value=String(resume);
  if(resume)status.textContent='Votre présence a été interrompue en quittant la page. Relancez la table pour redevenir visible.';
  browse.before(join);
  function updateLaunch(){
   join.textContent=choice.value==='0'?'Lancer la table':'Rejoindre la table '+choice.value;
  }
  choice.onchange=updateLaunch;
  let cursor=0,sequence=0,discoveryTimer;
  const send=(action,number=Number(choice.value))=>zone?.circle?api('/community/circles',{
   action:action==='join'&&!zone.id?'create':action,visit,lat:zone.lat,lon:zone.lon,radius:zone.radius,capacity:zone.capacity,
   id:action==='leave'?null:zone.id??null
  }):zone?api('/community/lobby',{theme:theme.slug,action,visit,hub:zone.hub,radius:zone.radius,...(zone.capacity?{capacity:zone.capacity}:{})}):api('/community/lobby',{theme:theme.slug,action,visit,capacity:Number(size.value),number,...(wall&&['join','renew'].includes(action)?{picks:wall.picks()}:{})});
  async function discover(){
   if(stopped||started||document.hidden||!currentMember())return;
   clearTimeout(discoveryTimer);
   const ticket=++sequence;
   const batches=await Promise.allSettled(formats.map(capacity=>api('/community/lobby',{theme:theme.slug,action:'list',visit,capacity,number:0})));
   if(ticket!==sequence||started||stopped||!currentMember()||document.hidden)return;
   if(batches.every(b=>b.status==='fulfilled'))discoveryTimer=setTimeout(()=>{
    if(!occupied.contains(document.activeElement)&&ticket===sequence)void discover();
   },15000);
   occupied.replaceChildren();
   for(const [index,batch] of batches.entries()){
    if(batch.status!=='fulfilled'||!Array.isArray(batch.value?.tables))continue;
    const capacity=formats[index];
    const table=batch.value.tables.find(t=>Number.isInteger(t.number)&&t.number>0&&t.occupied>0&&t.occupied<capacity);
    if(!table)continue;
    const button=document.createElement('button');
    button.type='button';button.className='secondary';
    button.textContent='Rejoindre la table '+table.number+' · '+table.occupied+'/'+capacity+' places occupées';
    button.onclick=()=>{
     if(!button.isConnected||started||document.hidden||!currentMember())return;
     size.value=String(capacity);choice.length=1;
     choice.add(new Option('Table '+table.number,String(table.number),true,true));
     updateLaunch();join.click();
    };
    occupied.append(button);
   }
   if(occupied.childElementCount){
    const heading=document.createElement('strong');
    heading.textContent='Déjà à table · '+theme.label;
    occupied.prepend(heading);
   }
  }
  async function loadTables(reset=false){
   clearTimeout(discoveryTimer);occupied.replaceChildren();
   const current=++sequence;
   if(reset){cursor=0;choice.length=1;updateLaunch()}
   browse.disabled=true;status.textContent='Recherche des tables…';
   try{
    const {tables}=await send('list',cursor);
    if(stopped||started||current!==sequence)return;
    for(const {number,occupied} of tables.slice(0,12)){
     const option=new Option('Table '+number+' · '+occupied+'/'+size.value+(occupied>=Number(size.value)?' · complète':''),String(number));
     option.disabled=occupied>=Number(size.value);choice.add(option);cursor=number;
    }
    const more=tables.length>12;
    browse.textContent=more?'Voir les suivantes':'Actualiser les tables';
    if(!more)cursor=0;
    status.textContent=choice.length===1?'Aucune table ouverte. Lancez la première !':'Choisissez une table ou laissez Momento vous placer.';
   }catch{
    if(!started&&current===sequence)status.textContent='Liste indisponible. Réessayez ou choisissez le placement automatique.';
   }finally{if(current===sequence)browse.disabled=false}
  }
  size.onchange=()=>loadTables(true);
  browse.onclick=()=>loadTables(!cursor);
  function close(){
   if(stopped)return;
   stopped=true;musicPrep?.reset();atlas?.destroy();clearTimeout(timer);clearTimeout(discoveryTimer);clearRoster();
   document.removeEventListener('visibilitychange',visibility);
   window.removeEventListener('pagehide',visibility);
   closeThemeLobby=null;
   if(started)void send('leave').catch(()=>{});
   if(panel.previousElementSibling?.classList.contains('lobby-france'))panel.previousElementSibling.remove();
   panel.remove();
  }
  function visibility(event){
   if((document.hidden||event.type==='pagehide')&&started){
    close();
    if(accountReady&&accountReference===owner&&page==='table')renderThemeLobby(Number(size.value));
   }else if(!started&&event.type==='visibilitychange'){
    if(document.hidden){sequence++;occupied.replaceChildren();browse.disabled=false}
    else if(choice.value==='0')void discover();
   }
  }
  function resetLaunch(message){
   zone=null;atlas?.set('choose');waiting.textContent='En attente des participants. Gardez cette page visible.';
   clearRoster();list.classList.remove('lobby-pair');
   panel.querySelector('h1').textContent=theme.label;
   panel.querySelector('p').textContent=intro;
   visit=crypto.randomUUID();started=false;previousCount=0;
   filters.hidden=false;join.hidden=false;choice.length=1;cursor=0;browse.disabled=false;
   exit.textContent='Changer de thème';browse.textContent='Actualiser les tables';
   occupied.replaceChildren();updateLaunch();status.textContent=message;join.focus();
  }
  async function refresh(action){
   try{
    const data=await send(action);
    if(stopped||!currentMember()||document.hidden){
     if(action==='join'&&accountReady&&accountReference===owner)void send('leave').catch(()=>{});
     close();return;
    }
    if(zone?.circle&&data.nearby){
     resetLaunch(data.nearby.some(r=>r.overlap)?'Un salon couvre déjà cette zone. Actualisez les salons autour de vous.':'Création gratuite déjà utilisée.');
     return;
    }
    if(zone?.circle&&!data.active)return resetLaunch('Salon terminé ou indisponible.');
    if(zone?.circle){zone.id=data.id;zone.hub=data.hub;zone.capacity=data.capacity;zone.radius=data.radius;exit.textContent='Autres thèmes'}
    if(data.unavailable)return resetLaunch('Cette table est complète ou fermée. Lancez la table en placement automatique.');
    if(!data.active)return resetLaunch('Votre présence a expiré. Relancez la table pour reprendre l’attente.');
    if(zone){
     const rows=data.members.slice(0,100);
     atlas.set('radar',zone.circle?rows.map(row=>({...row,hub:zone.hub})):rows,zone.circle?zone:null);
     exit.textContent='Autres thèmes';
     data.names=rows.map(m=>m.name);
     data.portraits=rows.map(m=>m.portrait);
    }
    const names=data.names;
    updatePlan(data.premium);
    if(zone){
     if(testing==='video'&&data.premium!==true)stopCheck();
     check.hidden=!!zone.circle;if(!testing)resetLabels();
    }
    if(!zone||(!zone.circle&&zone.capacity)){
     if(!diagnostic&&window.MomentoDeviceCheck){
      diagnostic=window.MomentoDeviceCheck(panel,visit,stopCheck,currentMember);
     }

    }
    panel.querySelector('p').textContent='Pour vous retrouver : '+theme.label+' · '+data.capacity+' places · Table '+data.number+'.';
    if(theme.slug==='nearby')panel.querySelector('p').textContent='Table de '+data.capacity+' places · France · sans géolocalisation.';
    panel.classList.add('seated');
    panel.querySelector('h1').textContent=theme.label+' · Table '+data.number;
    if(atlas&&!zone)panel.querySelector('.zone-members').open=action==='join'||panel.querySelector('.zone-members').open;
    if(zone){
     panel.querySelector('h1').textContent=zone.name+' · '+zone.radius+' km';
     panel.querySelector('p').textContent=zone.circle?'Présence locale · Distances approximatives · Appels publics fermés.':'Zone choisie, sans GPS. Quittez la table pour changer de zone ou de rayon.';
     waiting.textContent='En attente de participants à portée des deux radars.';
    }
    const next=JSON.stringify([names,data.picks,data.premium,data.portraits,zone?.circle?data.members.map(m=>m.km):null]);
    if(signature!==next){
     if(openPortrait&&(!data.premium||!data.portraits?.includes(openPortrait)))hidePortrait();
     waiting.hidden=names.length>0;
     notice.hidden=!signature||names.length<=previousCount||!!zone;
     if(zone&&signature&&names.length>previousCount){
      const dock=panel.querySelector('.zone-members');
      if(!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)dock.animate?.([{boxShadow:'0 0 0 6px #eb87ad88'},{boxShadow:'0 0 0 18px #96bafa00'}],{duration:1200});
     }
     if(!notice.hidden)notice.textContent=names.length===1?names[0]+' vient de rejoindre votre table !':'De nouveaux membres sont arrivés !';
     status.textContent=names.length?(names.length+1)+' personnes visibles · '+data.capacity+' places':'Table ouverte · Vous êtes seul pour le moment';
     if(zone)status.textContent=data.members.length>100?'100 premiers membres à portée':names.length?names.length+(names.length===1?' autre membre à portée':' autres membres à portée'):'Radar actif · Vous êtes seul pour le moment';
     if(zone?.capacity&&!zone.circle){
      status.textContent='Table '+data.number+' · '+(names.length+1)+'/'+zone.capacity+(names.length?' · Membres présents':' · En attente');
     }
     const self=(accountProfile?.name||'').trim().split(/\s+/)[0];
     roster={self,names,data};drawSeats(false);
     previousCount=names.length;signature=next;
    }else notice.hidden=true;
    refreshInvitation();
    if(zone){
     const members=panel.querySelector('.zone-members'),summary=members.querySelector('summary');
     if(!summary.querySelector('strong')){
      summary.innerHTML='<strong></strong><small></small>';
      members.open=false;
     }
     const minutes=zone.circle?Math.ceil(data.remaining/60000):0;
     const title=names.length?'Participants':zone.circle?'En attente':'Préparer mon appel';
     members.classList.toggle('has-call',!zone.circle);
     const seats=zone.capacity?(names.length+1)+'/'+zone.capacity:'Radar libre';
     const detail=zone.circle?seats+' · '+minutes+' min restante'+(minutes>1?'s':''):
      zone.capacity?(names.length?'':'En attente · ')+'Table '+data.number+' · '+seats:names.length+' à portée · '+seats;
     members.classList.toggle('is-waiting',!names.length);
     if(status.textContent!==title+' · '+detail){
      summary.firstChild.textContent=title;
      summary.lastChild.textContent=detail;
      summary.setAttribute('aria-label',title+' · '+detail+' · Liste des participants');
      status.textContent=title+' · '+detail;
     }
     waiting.hidden=true;
    }
    timer=setTimeout(()=>refresh('renew'),zone?.circle?Math.min(data.remaining+100,names.length?8000:4000):names.length?8000:4000);
   }catch(error){
    if(!stopped&&currentMember()){
     if(![401,403,429].includes(error.status))void send('leave').catch(()=>{});
     const message=error.code==='room_full'?'Ce salon est complet.':error.code==='room_unavailable'?'Cette zone est indisponible.':error.code==='mfa_required'?'Confirmez votre connexion avant de relancer la table.':
      error.status===401?'Session expirée. Reconnectez-vous pour rejoindre la table.':
      error.status===429?'Trop de demandes. Réessayez dans '+error.retryAfter+' s.':
      error.status===403?'Accès refusé. Vérifiez votre profil et votre connexion.':
      'Connexion interrompue. Relancez la table pour réessayer.';
     resetLaunch(message);
    }
   }
  }
  join.onclick=()=>{
   if(stopped||started||document.hidden||!currentMember())return;
   if(wall)wall.el.open=false;
   clearTimeout(discoveryTimer);sequence++;started=true;atlas?.set(zone?'radar':'national',[],zone?.circle?zone:null);filters.hidden=true;join.hidden=true;exit.textContent='Quitter la table';exit.focus();
   status.textContent='Connexion…';void refresh('join');
  };
  if(atlas){
   const more=document.createElement('details'),members=document.createElement('details');
   more.className='zone-more';more.innerHTML='<summary>Options</summary><div><button type="button" class="secondary" data-theme-favorite></button><strong>Table nationale · sans rayon</strong></div>';
   const favorite=more.querySelector('button'),favorites=visitThemes();
   function fav(){
    favorite.textContent=favorites.has('nearby')?'Retirer des favoris':'Ajouter aux favoris';
    favorite.setAttribute('aria-pressed',String(favorites.has('nearby')));
   }
   fav();favorite.onclick=()=>{
    if(!currentMember()||visitThemes()!==favorites)return;
    if(favorites.has('nearby'))favorites.delete('nearby');else favorites.add('nearby');fav();
   };
   if(musicPrep)more.lastElementChild.append(musicPrep.panel);
   more.lastElementChild.append(filters,MomentoThemes.conversationCard(theme.slug));
   members.className='zone-members';members.innerHTML='<summary>Participants</summary><div></div>';
   members.lastElementChild.append(check,panel.querySelector('.lobby-radar'),waiting);
   panel.append(more,members);
   more.ontoggle=()=>{if(more.open)members.open=false};
   members.ontoggle=()=>{if(members.open)more.open=false;else stopCheck()};
   atlas.set('choose');
  }
  closeThemeLobby=close;
  exit.onclick=()=>{if(currentMember())go('tablePreview')};
  document.addEventListener('visibilitychange',visibility);
  window.addEventListener('pagehide',visibility);
  void discover();
}
