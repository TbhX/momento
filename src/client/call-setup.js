// One native thumb edits either endpoint. The original fields feed both forms.
function ageRangeFields(minId,maxId){
 return `<fieldset class="table-age-range age-range" data-age-range><legend>Tranche d’âge</legend>
 <div class="age-range-heading"><output for="${minId} ${maxId}" data-age-label>18 – 100 ans</output><button type="button" class="text-button" data-age-reset>Tout âge</button></div>
 <input hidden type="number" id="${minId}" min="18" max="100" value="18"><input hidden type="number" id="${maxId}" min="18" max="100" value="100">
 <div class="age-tabs"><button type="button" data-bound="0">Minimum</button><button type="button" data-bound="1">Maximum</button></div>
 <input type="range" min="18" max="100" step="1" value="18" aria-label="Âge minimum">
 </fieldset>`;
}
function mountAgeRange(root,changed){
 const bounds=[...root.querySelectorAll('input[type=number]')],tabs=[...root.querySelectorAll('[data-bound]')];
 const slider=root.querySelector('input[type=range]'),label=root.querySelector('[data-age-label]');
 let active=0;
 function paint(){
  const [lo,hi]=bounds.map(input=>input.valueAsNumber);
  label.textContent=lo===hi?lo+' ans':lo+' – '+hi+' ans';
  tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',String(i===active)));
  slider.setAttribute('aria-label',active?'Âge maximum':'Âge minimum');
  slider.value=bounds[active].value;
  slider.setAttribute('aria-valuetext',slider.value+' ans');
 }
 function update(i){
  if(bounds[0].valueAsNumber>bounds[1].valueAsNumber)bounds[i].value=bounds[1-i].value;
  paint();
 }
 tabs.forEach((tab,i)=>tab.addEventListener('click',()=>{active=i;paint()}));
 bounds.forEach((input,i)=>input.addEventListener('change',()=>{update(i);changed()}));
 slider.addEventListener('input',()=>{bounds[active].value=slider.value;update(active)});
 slider.addEventListener('change',changed);
 root.querySelector('[data-age-reset]').addEventListener('click',()=>{bounds[0].value='18';bounds[1].value='100';active=0;paint();changed()});
 paint();
}
/* Explicit wishes precede any proposed person in the local 1:1 rehearsal. */
function callSetupFields(){return `<div class="call-setup-fields"><label>Je souhaite rencontrer<select id="callChoiceGender" onchange="callSetupChanged()" required><option value="">Choisir le genre recherché</option>${Object.entries(tableGenderLabels).map(([v,l])=>`<option value="${v}">${l}</option>`).join('')}</select></label>${ageRangeFields('callChoiceMin','callChoiceMax')}<label>Mon envie<select id="callChoiceIntent" onchange="callSetupChanged()"><option value="both">Amitié ou amour</option><option value="friendship">Faire des amis</option><option value="love">Une rencontre amoureuse</option></select></label><label>Thème de conversation<select id="callChoiceTheme" onchange="callSetupChanged()"><option value="">Toutes les envies</option>${MomentoThemes.catalog.map(t=>`<option value="${t.slug}">${t.label}</option>`).join('')}</select></label><p id="callChoiceError" role="alert"></p></div>`}
function callSetupMount(f){
 const preflight=$('#callDemoPreflight');preflight.classList.add('call-setup');preflight.querySelector('h2').textContent='Qui aimeriez-vous rencontrer ?';preflight.querySelector('p').textContent='Vos envies d’abord. Une proposition après votre validation.';
 preflight.insertAdjacentHTML('afterbegin',`<div class="call-setup-symbol" aria-hidden="true">${MomentoThemes.icon('people')}</div>`);
 preflight.querySelector('label').insertAdjacentHTML('beforebegin',callSetupFields());
 mountAgeRange(preflight.querySelector('[data-age-range]'),callSetupChanged);
 preflight.querySelector('.primary').textContent='Rechercher parmi les membres';preflight.querySelector('p').textContent='Votre recherche portera sur les membres disponibles de tout Momento, selon vos envies. Aucun profil n’est proposé automatiquement.';const demo=document.createElement('button');demo.type='button';demo.className='text-button';demo.textContent='Essayer avec des profils fictifs';demo.addEventListener('click',callAudienceLocal);preflight.append(demo);document.querySelector('.conversation-demo-badge').textContent='MEMBRES MOMENTO';document.querySelector('.conversation-intro').textContent='Choisissez qui vous souhaitez rencontrer. Votre caméra et votre micro restent éteints.';
}
function callSetupChanged(){const f=callDemoFlow;if(!callDemoAlive(f)||f.table||f.state.phase!=='preview')return;f.choicesConfirmed=false;f.memberCriteria=null;for(const kind of ['audio','video'])callDemoReleaseDevice(f,kind);callDemoRefresh(f)}
function callSetupConfirm(f=callDemoFlow){
 if(!callDemoAlive(f)||f.table)return !!f?.table;if(f.state.phase!=='preview')return f.choicesConfirmed===true;
 if(f.choicesConfirmed)return true;
 const gender=$('#callChoiceGender')?.value,minAge=Number($('#callChoiceMin')?.value),maxAge=Number($('#callChoiceMax')?.value),intent=$('#callChoiceIntent')?.value,theme=$('#callChoiceTheme')?.value;
 const error=$('#callChoiceError');
 if(!Object.hasOwn(tableGenderLabels,gender)||!Number.isInteger(minAge)||!Number.isInteger(maxAge)||minAge<18||maxAge>100||minAge>maxAge||!['both','love','friendship'].includes(intent)){
  if(error)error.textContent='Choisissez le genre recherché et une tranche d’âge valide entre 18 et 100 ans.';return false;
 }
 if(f.audience==='members'){f.memberCriteria={gender,minAge,maxAge,intent,theme};return false}
 const pool=tableCompatible(gender,f.state.blocked,{minAge,maxAge,intent});
 if(!pool.length){if(error)error.textContent='Aucun profil fictif ne correspond. Modifiez vos envies pour cet essai.';return false}
 if(!MomentoConversation.configureParticipants(f.state,pool.map(p=>p.id)))return false;
 f.choices={gender,minAge,maxAge,intent,theme};f.choicesConfirmed=true;if(theme)MomentoThemes.select(theme);if(error)error.textContent='';callDemoRefresh(f);return true;
}

function callAudienceLocal(){const f=callDemoFlow;if(!callDemoAlive(f)||f.table||f.state.phase!=='preview')return;f.audience='demo';f.memberCriteria=null;document.querySelector('.conversation-demo-badge').textContent='DÉMONSTRATION · PROFILS FICTIFS';document.querySelector('.conversation-intro').textContent='Essai local : aucun autre membre n’est connecté. Vos appareils restent sous votre contrôle.';document.querySelector('#callDemoPreflight .primary').textContent='Valider et commencer l’essai';document.querySelector('#callDemoPreflight>div p').textContent='Choisissez vos envies pour les profils fictifs de cet essai.';callDemoRefresh(f)}
async function callMemberSearch(f){if(!callDemoAlive(f)||f.memberChecking)return;f.memberCriteria=null;callSetupConfirm(f);if(!f.memberCriteria)return;f.memberChecking=true;const error=document.querySelector('#callChoiceError');error.textContent='Vérification des rencontres disponibles…';try{await api('/status');if(callDemoAlive(f)&&f.audience==='members')error.textContent='La recherche entre membres n’est pas encore ouverte. Vous pouvez essayer le format avec des profils fictifs.'}catch(e){if(callDemoAlive(f))error.textContent=e.message}finally{f.memberChecking=false}}
