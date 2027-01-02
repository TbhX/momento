import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
const root=new URL('../src/client/',import.meta.url);
async function experience(member=false,authSettings={},administrator=false,initialHash='',preferences={}){
 const html=await readFile(new URL('index.html',root),'utf8'),dom=new JSDOM(html,{url:'https://momento.example/'+initialHash,runScripts:'outside-only',pretendToBeVisual:true}),{window}=dom,calls=[];
 window.scrollTo=()=>{};window.HTMLMediaElement.prototype.play=()=>Promise.resolve();window.HTMLMediaElement.prototype.pause=()=>{};window.HTMLDialogElement.prototype.showModal=function(){this.open=true};window.HTMLDialogElement.prototype.close=function(){this.open=false;this.onclose?.()};const media=new Map();window.matchMedia=query=>{if(!media.has(query))media.set(query,{matches:query.includes('reduced-motion')?preferences.reduced!==false:preferences.mobile===true,listeners:new Set(),listener(){for(const fn of [...this.listeners])fn()},addEventListener(type,listener){this.listeners.add(listener)},removeEventListener(type,listener){this.listeners.delete(listener)}});return media.get(query)};window.HTMLElement.prototype.scrollIntoView=()=>{};
 window.fetch=async(path,options={})=>{calls.push(path);const intercepted=preferences.intercept?.(path,options);if(intercepted)return intercepted;if(path==='/confidentialite.html')return new Response(await readFile(new URL('confidentialite.html',root),'utf8'));if(path==='/api/auth/config')return Response.json({mode:'supabase',configured:true,providers:[],sms:false,email:false,emailSignup:false,emailMode:'basic',emailRecovery:false,recovery:false,...authSettings});if(path==='/api/me')return member?Response.json({accountRef:'qa-only',persistence:'supabase',profile:member==='incomplete'?null:{name:'<img src=x onerror=alert(1)>',age:29,city:'Paris',gender:preferences.gender||'unspecified'}}):Response.json({error:'authentication_required'},{status:401});if(path==='/api/service/community/lobby'&&JSON.parse(options.body).action==='list')return Response.json({tables:[]});if(path.startsWith('/api/service/community/page'))return Response.json({items:[],hasMore:false,next:null});if(path==='/api/service/hosted/joined')return Response.json({items:[],hasMore:false,next:null});if(path==='/api/service/hosted')return Response.json({premium:false,includedAvailable:false,credits:0,publishingEnabled:false,rooms:[]});if(path==='/api/service/community/overview')return Response.json({memberId:'00000000-0000-4000-8000-000000000001',themes:[],rooms:[],friends:[],requests:[],invitations:[],presence:null,admissionsEnabled:false});if(path.startsWith('/api/service/admin?'))return Response.json({role:'admin',counts:{members:1,rooms:7,openReports:0,suspended:0},reports:[],audit:[],hasMore:false});if(path==='/api/service/admin/test-access')return administrator?Response.json({simulationOnly:true,unlimitedCredits:true,realSessions:false,paymentsEnabled:false}):Response.json({error:'admin_required'},{status:403});if(path==='/api/service/status')return Response.json({admin:administrator,moderator:administrator,premium:false,dailyLimit:1,used:0,bookingLimit:1,readiness:{enabled:false}});throw Error('Unexpected API call '+path)};
 const files=['domain.js','notices.js','room-format.js','app.js','navigation.js','auth.js','public-seo.js','home-motion.js','proximity.js','themes.js','home.js','account.js','security.js','palette.js','media.js','shop-model.js','conversation-model.js','salon-model.js','salon.js','call-ui.js','shop.js','salon-photos.js','room-seats.js','community.js','hosted-rooms.js','live.js','admin.js','call-moments.js','call-reactions.js','call-setup.js','call-session-ui.js','call-demo.js','music-room.js','roundtable.js'];
 const scripts=await Promise.all(files.map(file=>readFile(new URL(file,root),'utf8')));
 window.ownAvatarMarkup=className=>'<span class="'+className+'">M</span>';window.refreshOwnAvatars=()=>{};window.setupInstall=()=>{};window.profileAppearanceMarkup=()=>'';window.eval(scripts.join("\n")+"\nwindow.openScheduledFixture=()=>{hostedInvitation={id:'scheduled',opensAt:new Date(Date.now()+600000).toISOString(),closesAt:new Date(Date.now()+4200000).toISOString(),capacity:20};tableDemoOpen('music','scheduled')};window.cleanState=()=>state;window.ready=()=>accountReady;window.setReady=(v)=>{accountReady=v};window.route=()=>page;window.navigation=MomentoNavigation;window.salonRehearsal=()=>salonState;window.callRehearsal=()=>callDemoFlow?.state;window.callWallet=()=>salonState?.shop;window.callPeerWallet=()=>callDemoFlow?.peerWallet;window.setCallCredit=(n)=>{salonState.shop.videoCredits=n};window.setCallPremium=(v)=>{salonState.premium=v};window.callVisits=()=>salonState?.visits;window.elapseCall=(seconds,pulse=true)=>{callDemoFlow.wallStart+=seconds*1000;if(pulse)callDemoPulse(callDemoFlow)};window.pauseCallClock=()=>clearInterval(callDemoFlow.clock);window.privateData=()=>({communityData,liveStatus,adminReports:adminReportCache.size});");
 const init=window.initAccount();preferences.inspectInitial?.(window.document);await init;return{dom,window,document:window.document,calls,media};
}
function openCallWithChoices(window){window.go('callDemo');window.callAudienceLocal();const gender=window.document.querySelector('#callChoiceGender');if(gender){gender.value='all';window.callSetupConfirm()}}
test('call wishes precede a person, devices and the countdown, and only compatible people follow',async()=>{
 const v=await experience(true),{window,document}=v;let devices=0;
 try{
  Object.defineProperty(window.navigator,'mediaDevices',{value:{getUserMedia:async()=>{devices++;throw Error('unexpected device request')}}});
  window.go('callDemo');window.callAudienceLocal();window.pauseCallClock();
  assert.equal(document.querySelector('.conversation-view').hidden,true);assert.equal(document.querySelector('#callDemoName').textContent,'Vos envies, d’abord.');assert.ok(!document.querySelector('#app').textContent.includes('Camille'));
  window.callDemoStart();window.callSessionPeerArrived();await window.callDemoEnableSelected();await window.callDemoToggleDevice('video');
  assert.equal(window.callRehearsal().phase,'preview');assert.equal(devices,0);assert.match(document.querySelector('#callChoiceError').textContent,/genre recherché/);
  document.querySelector('#callChoiceGender').value='man';document.querySelector('#callChoiceMin').value='31';document.querySelector('#callChoiceMax').value='31';document.querySelector('#callChoiceIntent').value='love';
  window.callDemoStart();window.callSessionPeerArrived();assert.equal(window.callRehearsal().phase,'date');assert.equal(document.querySelector('#callDemoName').textContent,'Alex');assert.equal(devices,0);assert.equal(document.querySelector('.conversation-view').hidden,false);
 }finally{v.dom.window.close()}
});
test('empty or invalid call criteria keep the neutral preparation visible without a fallback person',async()=>{
 const v=await experience(true),{window,document}=v;
 try{window.go('callDemo');window.callAudienceLocal();window.pauseCallClock();document.querySelector('#callChoiceGender').value='all';document.querySelector('#callChoiceMin').value='99';document.querySelector('#callChoiceMax').value='100';window.callDemoStart();window.callSessionPeerArrived();assert.match(document.querySelector('#callChoiceError').textContent,/Aucun profil fictif/);assert.equal(document.querySelector('.conversation-view').hidden,true);assert.equal(window.callRehearsal().phase,'preview');document.querySelector('#callChoiceMin').value='100';document.querySelector('#callChoiceMax').value='99';window.callDemoStart();window.callSessionPeerArrived();assert.match(document.querySelector('#callChoiceError').textContent,/tranche d’âge valide/)}finally{v.dom.window.close()}
});
test('the eight discovery themes reach public round tables and native paged filters without consuming an entry',async()=>{
 const v=await experience(true),{window,document,calls}=v;
 try{
  assert.equal(document.querySelectorAll('.home-envies [data-theme]').length,8);assert.equal(document.querySelector('.home-envies [onclick]'),null);document.querySelector('.home-envies [data-theme="travel"]').click();await new Promise(r=>setImmediate(r));
  const oldFetch=window.fetch;window.fetch=(path,options)=>path==='/api/service/community/overview'?Promise.resolve(Response.json({themes:window.MomentoThemes.catalog,admissionsEnabled:false})):oldFetch(path,options);
  await window.go('salon');document.querySelector('.directory-theme-picker [data-theme="travel"]').click();await new Promise(r=>setTimeout(r,20));
  assert.equal(document.querySelector('#communityFilters').elements.theme.value,'travel');assert.ok(calls.some(p=>p.includes('/community/page?')&&p.includes('theme=travel')));assert.equal(window.callVisits(),undefined);
  const form=document.querySelector('#communityFilters');
  assert.equal(form.querySelector('details').open,false);
  form.elements.city.value='Lyon';
  document.querySelector('[data-clear-search]').click();
  await new Promise(r=>setTimeout(r,25));
  assert.equal(form.elements.city.value,'');
  assert.equal(form.elements.theme.value,'');
  assert.equal(document.querySelector('[data-all-themes]').getAttribute('aria-pressed'),'true');
  assert.equal(document.querySelector('[data-clear-search]').hidden,true);
  assert.doesNotMatch(calls.filter(p=>p.includes('/community/page?')).at(-1),/theme=travel|city=Lyon/);
  await window.go('tablePreview');assert.equal(document.querySelector('[data-theme="travel"]').getAttribute('aria-pressed'),'true');assert.equal(document.querySelector('#themeSelectionTitle').textContent,'La prochaine escale');document.querySelector('.lounge-board [data-theme="music"]').click();assert.equal(document.querySelector('#themeSelectionTitle').textContent,'Sur la même fréquence');assert.equal(document.querySelectorAll('.table-seat').length,0);
 }finally{v.dom.window.close()}
});
test('every home theme opens its member table without demo profiles even with an empty catalogue',async()=>{
 const v=await experience(true),{window:w,document:d}=v;
 try{for(const theme of w.MomentoThemes.catalog){await w.go('home');await w.homeThemeOpen(theme.slug);
 if(theme.slug==='nearby'){
  assert.ok(d.querySelector('.zone-viewport'));assert.equal(d.querySelector('dialog[open]'),null);
 }else{assert.equal(d.querySelector('dialog[open] h2')?.textContent,theme.title);d.querySelector('[data-lounge-join]').click()}
 assert.equal(d.querySelector('.theme-lobby')?.dataset.roomTheme,theme.slug);assert.equal(d.querySelector('.roundtable-demo,.member-table'),null);
 assert.equal(d.querySelector('#callDemoPreflight'),null);assert.ok(d.querySelector('.theme-lobby .primary'));
 }}finally{v.dom.window.close()}
});
test('icon explanations work with focus and touch, dismiss on Escape and close on navigation',async()=>{
 const v=await experience(),{window,document}=v;
 try{const hint=document.querySelector('.theme-facts [data-tip]');hint.focus();assert.equal(document.querySelector('#momento-ui-tip').hidden,false);assert.ok(hint.getAttribute('aria-label'));document.dispatchEvent(new window.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));assert.equal(document.querySelector('#momento-ui-tip').hidden,true);hint.click();assert.equal(document.querySelector('#momento-ui-tip').hidden,false);hint.addEventListener('click',()=>window.go('concept'));hint.click();assert.equal(document.querySelector('#momento-ui-tip').hidden,true,'a detached click target cannot reopen a tooltip after navigation')}finally{v.dom.window.close()}
});
test('admin Premium rehearsal and purchases stay coherent across navigation without changing native rights',async()=>{
 const v=await experience(true,{},true),{window,document}=v;
 try{
  await window.go('admin');window.adminRunSimulation('free');const wallet=window.callWallet();window.MomentoShop.buy(wallet,'month',{id:'test-local-order',immediate:true});
  await window.go('friends');assert.match(document.querySelector('#shellPlanStatus').textContent,/Premium · essai/);assert.ok(document.querySelector('.salon-demo'));
  await window.go('shop');assert.match(document.querySelector('#shellPlanStatus').textContent,/Premium · essai/);assert.ok(window.MomentoSalon.isPremium({shop:window.callWallet()}));
  await window.go('home');assert.match(document.querySelector('#shellPlanStatus').textContent,/Premium · essai/);
  window.adminExitPreview();await new Promise(r=>setImmediate(r));assert.equal(document.querySelector('#shellPlanStatus').textContent,'Gratuit');assert.equal(document.querySelector('.salon-demo'),null);
 }finally{v.dom.window.close()}
});
test('revoked admin role drops the cross-page rehearsal and its Premium display',async()=>{
 const v=await experience(true,{},true),{window,document}=v;
 try{await window.go('admin');await window.adminUnlimitedSimulation(true);const old=window.fetch;window.fetch=(path,options)=>path==='/api/service/status'?Promise.resolve(Response.json({admin:false,moderator:false,premium:false,dailyLimit:1,used:0})):old(path,options);await window.go('salon');assert.equal(document.querySelector('.salon-demo'),null);assert.equal(document.querySelector('#shellPlanStatus').textContent,'Gratuit');assert.equal(window.MomentoShop.isRehearsalUnlimited(window.callWallet()),false)}finally{v.dom.window.close()}
});
test('an unlimited admin can buy simulated Premium and retain the subscription plan across pages',async()=>{
 const v=await experience(true,{},true),{window,document}=v;
 try{await window.go('admin');await window.adminUnlimitedSimulation(false,'shop');window.salonBuyReview('month');document.querySelector('#shopTerms').checked=true;document.querySelector('#shopImmediate').checked=true;window.salonConfirmPurchase();await window.go('friends');assert.match(document.querySelector('#shellPlanStatus').textContent,/Premium · essai/);assert.equal(window.MomentoShop.isRehearsalUnlimited(window.callWallet()),true);const subscription=window.callWallet().subscription;assert.ok(subscription);subscription.endsAt=Date.now()-1;await window.go('shop');assert.match(document.querySelector('#shellPlanStatus').textContent,/Gratuit · essai/)}finally{v.dom.window.close()}
});
test('public salon creation presents the concept and gates configuration behind signup',async()=>{
 const v=await experience(false,{email:true,emailSignup:true}),{window,document,calls}=v;
 try{await window.go('hostedPreview');assert.ok(document.querySelector('.hosted-public-teaser'));assert.equal(document.querySelector('#hostedForm'),null);assert.match(document.querySelector('#app').textContent,/20, 50 ou 100/);assert.equal(calls.some(p=>p.startsWith('/api/service')),false);window.hostedPublicJoin();assert.ok(document.querySelector('#authEmailForm'));assert.equal(calls.some(p=>p.startsWith('/api/service')),false)}finally{v.dom.window.close()}
});
test('signed-in salon drafts save once without sending a role or consuming an entry',async()=>{
 const v=await experience(true),{window,document}=v,requests=[];
 try{const oldFetch=window.fetch;let saved=null;window.fetch=async(path,options)=>{
   if(path==='/api/service/hosted')return Response.json({premium:false,credits:0,includedAvailable:false,publishingEnabled:false,rooms:saved?[saved]:[]});
   if(path==='/api/service/hosted/save'){const body=JSON.parse(options.body);requests.push(body);saved={...body.data,id:'00000000-0000-4000-8000-000000000003',status:'draft',women:0,men:0,waiting:0};return Response.json(saved)}return oldFetch(path,options);
  };
  await window.go('hosted');const f=document.querySelector('#hostedForm');f.elements.title.value='La prochaine chanson';f.elements.capacity.value='50';
  document.querySelector('#hostedOffers').click();
  assert.match(document.querySelector('#modal .table-price[data-selected]').textContent,/50 places/);
  document.querySelector('[data-offer-kind=premium]').click();
  assert.equal(document.querySelector('#modal [data-formula]'),null);
  document.querySelector('[data-room-close]').click();
  assert.equal(document.querySelector('#hostedForm'),f);assert.equal(requests.length,0);
  await window.hostedSave();
  assert.equal(requests.length,1);assert.equal(requests[0].data.capacity,50);assert.deepEqual(Object.keys(requests[0]).sort(),['data','requestId']);assert.equal(Object.hasOwn(requests[0].data,'owner'),false);assert.match(document.querySelector('#hostedFormStatus').textContent,/enregistré/);assert.equal(f.elements.title.disabled,false);assert.equal(f.elements.title.value,'La prochaine chanson');assert.match(document.querySelector('#hostedPreview').textContent,/25 femmes/);assert.equal(document.querySelector('.hosted-room-actions .primary').disabled,true);
 }finally{v.dom.window.close()}
});
test('viewing an event invitation never creates a reservation without an explicit choice',async()=>{
 const v=await experience(true),{window,document}=v,actions=[];
 try{const oldFetch=window.fetch;window.fetch=async(path,options)=>{
   if(path==='/api/service/hosted/registration'){const body=JSON.parse(options.body);actions.push(body.action);return Response.json({id:'00000000-0000-4000-8000-000000000004',title:'Une belle soirée',description:'',opensAt:new Date().toISOString(),capacity:20,minAge:18,maxAge:100,city:'Paris',color:'duo',women:0,men:0,waiting:body.action==='reserve'?1:0,registration:body.action==='reserve'?'waiting':null})}return oldFetch(path,options);
  };
  window.hostedOpenInvitation('00000000-0000-4000-8000-000000000004');await new Promise(r=>setImmediate(r));assert.deepEqual(actions,['inspect']);assert.match(document.querySelector('h1').textContent,/Une belle soirée/);await window.hostedReserve('reserve');assert.deepEqual(actions,['inspect','reserve']);assert.match(document.querySelector('#app [role="status"]').textContent,/liste d’attente/);
 }finally{v.dom.window.close()}
});
test('directory searches debounce requests and stale pages cannot replace a public view',async()=>{
 const v=await experience(true),{window,document}=v,pending=[];
 try{await window.go('salon');const oldFetch=window.fetch;window.fetch=(path,options)=>path.startsWith('/api/service/community/page')?new Promise(resolve=>pending.push({path,resolve})):oldFetch(path,options);
  const input=document.querySelector('#communityFilters input[name=city]');input.value='p';input.dispatchEvent(new window.Event('input',{bubbles:true}));input.value='paris';input.dispatchEvent(new window.Event('input',{bubbles:true}));
  await new Promise(r=>setTimeout(r,540));assert.equal(pending.length,1);assert.match(pending[0].path,/city=paris/);await window.go('plans');pending[0].resolve(Response.json({items:[],hasMore:false,next:null}));await new Promise(r=>setImmediate(r));assert.equal(document.body.dataset.page,'plans');assert.equal(document.querySelector('#communityContent'),null);
 }finally{v.dom.window.close()}
});
test('admin unlimited mode repeats paid rehearsal actions with no purchase and resets on persona change',async()=>{
 const v=await experience(true,{},true),{window,document,calls}=v;
 try{
  await window.go('admin');assert.match(document.querySelector('#app').textContent,/Admin illimité/);await window.adminUnlimitedSimulation(false);
  assert.ok(calls.includes('/api/service/admin/test-access'));assert.equal(window.MomentoShop.balance(window.callWallet(),'videoCredits'),Infinity);assert.equal(document.querySelector('.salon-admin-tools input').checked,false);
  window.adminSandboxSetPremium(true);assert.equal(document.querySelector('.salon-admin-tools input').checked,true);window.adminSandboxSetPremium(false);
  openCallWithChoices(window);window.pauseCallClock();window.callDemoStart();window.callSessionPeerArrived();window.callDemoLike();window.callDemoPeerLike(true);window.callDemoRequest('continue');document.querySelector('[data-moment-action="send"]').click();
  const token=window.callRehearsal().records['demo-0'].requests.continue.token;assert.equal(window.callWallet().orders.length,0);assert.equal(window.callRehearsal().phase,'date');
  window.callDemoExtensionAnswer('self',true,token);assert.equal(window.callRehearsal().phase,'date');window.callDemoExtensionAnswer('peer',true,token);assert.equal(window.callRehearsal().phase,'continued');assert.equal(window.callWallet().orders.length,0);assert.equal(window.callWallet().videoCredits,0);assert.equal(window.MomentoShop.balance(window.callWallet(),'videoCredits'),Infinity);
  await window.go('admin');window.adminRunSimulation('free');assert.equal(window.MomentoShop.isRehearsalUnlimited(window.callWallet()),false);
  await window.go('admin');await window.adminUnlimitedSimulation(true);assert.equal(window.MomentoShop.isRehearsalUnlimited(window.callWallet()),true);window.clearLocalBeforeLogout();assert.equal(window.MomentoShop.isRehearsalUnlimited(window.callWallet()),false);
 }finally{v.dom.window.close()}
});
test('ordinary accounts cannot launch unlimited testing by calling its browser handler',async()=>{
 const v=await experience(true),{window,calls}=v;
 try{await window.go('salon');await window.adminUnlimitedSimulation();assert.equal(calls.includes('/api/service/admin/test-access'),false);assert.equal(window.MomentoShop.isRehearsalUnlimited(window.callWallet()),false)}finally{v.dom.window.close()}
});
test('anonymous visitors discover the home page but cannot open member pages or call service APIs',async()=>{
 const v=await experience(),{document,window,calls}=v;assert.match(document.querySelector('h1').textContent,/De vraies conversations/);assert.equal(document.querySelector('[data-member-nav]').hidden,true);
 for(const route of ['friends','videos','shop','profile','bookings','callDemo']){window.go(route);assert.equal(document.querySelector('[data-member-nav]').hidden,true);assert.ok(document.querySelector('.onboarding-card'));assert.equal(document.querySelector('#authEmailForm'),null);window.go('home');}
 assert.equal(calls.some(p=>p.startsWith('/api/service')),false);v.dom.window.close();
});
test('the home signup action follows native signup availability independently of existing-member login',async()=>{
 for(const enabled of [true,false]){
  const v=await experience(false,{email:true,emailSignup:enabled}),{document,window}=v;
  assert.match(document.querySelector('[data-discovery-action=account]').textContent,enabled?/Créer mon compte/:/Se connecter/);
  assert.match(document.querySelector('.home-account-note').textContent,enabled?/compte gratuit/:/inscriptions momentanément fermées/);
  window.homeAccountAction();assert.equal(document.querySelector('#authEmailSubmit').textContent,enabled?'Créer mon compte':'Se connecter');window.go('audit');assert.match(document.body.textContent,enabled?/Les comptes sont ouverts/:/nouvelles inscriptions sont momentanément fermées/);v.dom.window.close();
 }
});
test('public information pages remain accessible and changing to home never exposes stored profile markup',async()=>{
 const v=await experience(),{window,document}=v;window.go('audit');assert.match(document.querySelector('h1').textContent,/Des étapes claires/);assert.match(document.body.textContent,/inscription.*e-mail/);window.go('dates');assert.match(document.querySelector('h1').textContent,/Un dîner à deux/);assert.match(document.querySelector('.home-soon').textContent,/Réservations fermées/);window.go('home');assert.equal(window.ready(),false);assert.equal(document.querySelector('[data-member-action]').hidden,true);v.dom.window.close();
});
test('signed-in navigation preserves the profile gate, escapes names and replaces closed service routes with honest preparation pages',async()=>{
 const v=await experience(true),{window,document,calls}=v;assert.equal(window.ready(),true);assert.match(document.querySelector('.welcome-card h1').textContent,/<img src=x/);assert.equal(document.querySelector('img[onerror]'),null);
 for(const route of ['bookings','matches','events']){window.go(route);await new Promise(r=>setImmediate(r));assert.ok(document.querySelector('.prepared-page'));assert.equal(calls.includes('/api/service/'+({bookings:'bookings',matches:'matches',events:'events',admin:'admin'})[route]),false);}
 window.go('admin');await new Promise(r=>setImmediate(r));assert.match(document.querySelector('h1').textContent,/Accès réservé/);assert.equal(calls.some(path=>path.startsWith('/api/service/admin?')),false);
 window.go('profile');assert.ok(document.querySelector('#profileForm'));assert.equal(document.querySelector('[data-member-nav]').hidden,false);assert.equal(document.querySelector('[data-page="profile"]').getAttribute('aria-current'),'page');assert.equal(window.location.hash,'#profil');window.go('home');assert.equal(document.querySelector('[data-member-nav]').hidden,false);assert.equal(document.querySelector('[data-member-action]').hidden,false);v.dom.window.close();
});

test('an Auth identity with no registered profile remains gated from all member services',async()=>{
 const v=await experience('incomplete'),{window,document,calls}=v;assert.equal(window.ready(),false);assert.ok(document.querySelector('#enrollForm'));assert.equal(document.querySelector('[data-member-nav]').hidden,true);window.go('shop');assert.ok(document.querySelector('#enrollForm'));assert.equal(calls.some(p=>p.startsWith('/api/service')),false);v.dom.window.close();
});

test('Supabase rooms and friends show persisted empty data, with a separate explicit simulation',async()=>{
 const v=await experience(true),{window,document,calls}=v;
 await window.go('salon');assert.ok(document.querySelector('#communityFilters'));assert.match(document.querySelector('#communityRooms').textContent,/Aucun salon réel/);assert.equal(document.querySelector('.salon-demo'),null);
 await window.go('friends');assert.match(document.querySelector('#communityContent').textContent,/Mes amis · 0/);assert.ok(calls.includes('/api/service/community/overview'));
 window.communityDemo('salon');assert.match(document.querySelector('.community-demo-note').textContent,/profils fictifs/);
 await window.go('friends');assert.match(document.querySelector('#communityContent').textContent,/Mes amis · 0/);assert.equal(document.querySelector('.community-demo-note'),null);v.dom.window.close();
});

test('activated administrators get protected moderation and separate free/Premium rehearsal paths',async()=>{
 const v=await experience(true,{},true),{window,document,calls}=v;
 window.go('admin');await new Promise(r=>setImmediate(r));assert.match(document.querySelector('h1').textContent,/Prendre soin/);
 assert.equal(document.querySelector('[data-admin-nav]').hidden,false);assert.ok(calls.some(path=>path.startsWith('/api/service/admin?')));
 const before=calls.length;window.adminRunSimulation('premium');assert.match(document.querySelector('.community-demo-note').textContent,/Démonstration/);
 assert.equal(calls.length,before);assert.match(document.body.textContent,/Retour à l’administration/);
 window.go('home');assert.equal(document.querySelector('[data-admin-nav]').hidden,false);v.dom.window.close();
});

test('administrator activation is public but has no password or code in storage or URL',async()=>{
 const v=await experience(false,{email:true,emailSignup:true,emailMode:'basic'},false,'#activer-admin'),{window,document,calls}=v;
 assert.ok(calls.includes('/api/auth/config'));assert.equal(calls.includes('/api/me'),false);assert.equal(window.location.hash,'#activer-admin');assert.ok(document.querySelector('#adminSetupForm'));
 assert.equal(document.querySelector('#adminSetupPassword').minLength,12);assert.equal(document.querySelector('#adminSetupToken').type,'password');
 assert.equal(calls.some(path=>path.includes('admin-setup')),false);assert.equal(document.querySelector('[data-member-nav]').hidden,true);window.openAccount('signin');assert.ok(document.querySelector('#authEmailForm'));v.dom.window.close();
});

const communitySnapshot=()=>({memberId:'00000000-0000-4000-8000-000000000001',themes:[],rooms:[],friends:[],requests:[],invitations:[],presence:null,admissionsEnabled:false});
const memberStatus=()=>({admin:false,moderator:false,premium:false,dailyLimit:1,used:0,bookingLimit:1,readiness:{enabled:false}});
test('public concept, plans and privacy deep links stay inside the frame without opening member services',async()=>{
 for(const [hash,heading] of [['#concept',/Un salon, deux voix/],['#formules',/Gratuit ou Premium/],['#confidentialite',/Confidentialité/]]){
  const v=await experience(false,{email:true,emailSignup:true},false,hash);assert.match(v.document.querySelector('h1').textContent,heading);assert.equal(v.window.experiencePageFromURL(),({concept:'concept',formules:'plans',confidentialite:'privacy','apercu-table-ronde':'tablePreview','creer-un-salon':'hostedPreview'})[hash.slice(1)]);assert.equal(v.calls.some(p=>p.startsWith('/api/service')),false);assert.ok(v.document.querySelector('#appSidebar'));v.dom.window.close();
 }
});
test('rapid member navigation shares pending reads, keeps the old view while loading and renders only the last destination',async()=>{
 const v=await experience(true),{window,document}=v;const reads=[];window.fetch=(path,options)=>path.startsWith('/api/service/community/page')?Promise.resolve(Response.json({items:[],hasMore:false,next:null})):new Promise(resolve=>reads.push({path,options,resolve}));
 const first=window.go('salon'),second=window.go('friends');assert.deepEqual(reads.map(r=>r.path),['/api/service/status','/api/service/community/overview']);assert.match(document.querySelector('h1').textContent,/Bonjour/);assert.equal(document.querySelector('#app').getAttribute('aria-busy'),'true');assert.equal(document.querySelector('#app').inert,true);assert.notEqual(document.querySelector('[data-shell-home]').getAttribute('aria-disabled'),'true');
 reads[0].resolve(Response.json(memberStatus()));reads[1].resolve(Response.json(communitySnapshot()));await Promise.all([first,second]);assert.equal(document.body.dataset.page,'friends');assert.match(document.querySelector('#communityContent').textContent,/Mes amis · 0/);assert.ok(document.querySelector('#communityFilters'));assert.equal(document.querySelector('#app').getAttribute('aria-busy'),null);assert.equal(document.querySelector('#app').inert,false);v.dom.window.close();
});
test('a late private response cannot replace a later public page or keep the frame busy',async()=>{
 const v=await experience(true),{window,document}=v;const reads=[];window.fetch=(path)=>new Promise(resolve=>reads.push({path,resolve}));const pending=window.go('friends');window.go('concept');assert.equal(document.body.dataset.page,'concept');assert.equal(document.querySelector('#app').inert,false);reads[0].resolve(Response.json(memberStatus()));reads[1].resolve(Response.json(communitySnapshot()));await pending;assert.match(document.querySelector('h1').textContent,/Un salon, deux voix/);assert.equal(document.querySelector('#communityContent'),null);assert.equal(document.querySelector('#navigationProgress').hidden,true);v.dom.window.close();
});
test('community errors render a usable retry state and release the busy frame',async()=>{
 const v=await experience(true),{window,document}=v;window.fetch=async path=>path.endsWith('/status')?Response.json(memberStatus()):Response.json({error:'community_unavailable'},{status:503});await window.go('friends');assert.match(document.querySelector('[role="alert"]').textContent,/momentanément indisponibles/);assert.ok(document.querySelector('#app button.primary'));assert.equal(document.querySelector('#app').inert,false);v.dom.window.close();
});
test('reads are fresh after completion, mutations and account reset; aborted old reads cannot enter another account',async()=>{
 const v=await experience(true),{window}=v;let requests=0;window.fetch=async()=>{requests++;return Response.json({requests})};await window.api('/community');await window.api('/community');assert.equal(requests,2);
 let resolveRead,signal;window.fetch=(path,options)=>options.method==='POST'?Promise.resolve(Response.json({ok:true})):new Promise(resolve=>{resolveRead=resolve;signal=options.signal});const stale=window.api('/community');const rejection=assert.rejects(stale,{name:'AbortError'});await window.api('/community/friends/action',{action:'cancel'});assert.equal(signal.aborted,true);resolveRead(Response.json({private:true}));await rejection;
 const afterMutation=window.api('/community');const resetRejection=assert.rejects(afterMutation,{name:'AbortError'});window.clearLocalBeforeLogout();assert.equal(signal.aborted,true);resolveRead(Response.json({private:true}));await resetRejection;const privateData=window.privateData();assert.equal(privateData.communityData,null);assert.equal(privateData.liveStatus,null);assert.equal(privateData.adminReports,0);v.dom.window.close();
});
test('the mobile drawer traps focus, closes on Escape and closes when navigating',async()=>{
 const v=await experience(false,{},false,'',{mobile:true}),{window,document}=v,toggle=document.querySelector('#sidebarToggle'),sidebar=document.querySelector('#appSidebar'),workspace=document.querySelector('#appWorkspace');toggle.focus();window.navigation.toggleMenu();assert.equal(toggle.getAttribute('aria-expanded'),'true');assert.equal(sidebar.getAttribute('role'),'dialog');assert.equal(workspace.inert,true);assert.equal(document.activeElement,document.querySelector('.sidebar-close'));
 const last=sidebar.querySelector('.sidebar-utility a');last.focus();document.dispatchEvent(new window.KeyboardEvent('keydown',{key:'Tab',bubbles:true}));assert.equal(document.activeElement,sidebar.querySelector('a'));document.dispatchEvent(new window.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));assert.equal(workspace.inert,false);assert.equal(sidebar.inert,true);assert.equal(document.activeElement,toggle);window.navigation.toggleMenu();window.go('plans');assert.equal(toggle.getAttribute('aria-expanded'),'false');assert.equal(workspace.inert,false);assert.equal(document.querySelector('#shellPageLabel').textContent,'Les formules');v.dom.window.close();
});
test('route animation is immediate, cancellable and disabled when reduced motion changes',async()=>{
 const v=await experience(false,{},false,'',{reduced:false}),{window,document,media}=v,animations=[];document.querySelector('#app').animate=(frames,options)=>{const animation={frames,options,cancelled:false,finished:new Promise(()=>{}),cancel(){this.cancelled=true}};animations.push(animation);return animation};window.go('concept');assert.match(document.querySelector('h1').textContent,/Un salon, deux voix/);assert.equal(animations.length,1);assert.equal(animations[0].options.duration,160);window.go('plans');assert.equal(animations[0].cancelled,true);assert.equal(animations.length,2);const query=media.get('(prefers-reduced-motion: reduce)');query.matches=true;query.listener();assert.equal(animations[1].cancelled,true);window.go('home');assert.equal(animations.length,2);v.dom.window.close();
});
test('browser back restores the internal panel position without scrolling the document',async()=>{
 const v=await experience(),{window,document}=v;window.go('concept');document.querySelector('#app').scrollTop=170;window.go('plans');assert.equal(document.querySelector('#app').scrollTop,0);const popped=new Promise(resolve=>window.addEventListener('popstate',resolve,{once:true}));window.history.back();await popped;assert.equal(window.location.pathname,'/concept/');assert.equal(document.querySelector('#app').scrollTop,170);v.dom.window.close();
});
test('privacy is rendered in the main panel with in-app anchors and return links',async()=>{
 const v=await experience(false,{},false,'#confidentialite'),{window,document}=v;assert.ok(document.querySelector('.privacy-panel .legal-copy'));assert.equal(document.querySelector('.privacy-panel iframe'),null);const anchor=document.querySelector('.privacy-panel .legal-nav a');anchor.click();assert.equal(window.location.hash,'#confidentialite');document.querySelector('.privacy-panel a[href="/"]').click();assert.equal(document.body.dataset.page,'home');assert.match(document.querySelector('h1').textContent,/De vraies conversations/);v.dom.window.close();
});
test('the initial home does not flash a false closed-signup message while Auth settings load',async()=>{
 let firstLabel,firstCopy;const v=await experience(false,{email:true,emailSignup:true},false,'',{inspectInitial(document){firstLabel=document.querySelector('.home-actions .primary').textContent;firstCopy=document.querySelector('.home-account-note').textContent}});assert.match(firstLabel,/Essayer un tour sans compte/);assert.doesNotMatch(firstCopy,/fermées/);assert.match(v.document.querySelector('.home-actions .primary').textContent,/Essayer un tour sans compte/);v.dom.window.close();
});
test('privacy links from the account form keep the application frame and use the public route',async()=>{
 const v=await experience(false,{email:true,emailSignup:true}),{window,document}=v;window.openAccount('signin');document.querySelector('#app a[href="/confidentialite.html"]').click();assert.equal(window.location.hash,'#confidentialite');await window.go('privacy');assert.ok(document.querySelector('.privacy-panel .legal-copy'));assert.equal(document.querySelector('#authEmailForm'),null);v.dom.window.close();
});
test('account initialization applies the declared profile palette and logout restores mixed visitor colors',async()=>{
 for(const [gender,palette] of [['woman','rose'],['man','blue'],['nonbinary','duo'],['unspecified','duo']]){const v=await experience(true,{},false,'',{gender});assert.equal(v.document.body.dataset.palette,palette);v.window.clearLocalBeforeLogout();assert.equal(v.document.body.dataset.palette,'duo');v.dom.window.close()}const guest=await experience(false);assert.equal(guest.document.body.dataset.palette,'duo');guest.dom.window.close();
});

test('the guided call opens with devices off, no entry consumed and a private like waiting for the second yes',async()=>{
 const v=await experience(true),{window,document,calls}=v;let permissions=0;Object.defineProperty(window.navigator,'mediaDevices',{value:{getUserMedia:async()=>{permissions++;throw Error('not expected')}}});const before=calls.length;openCallWithChoices(window);assert.equal(window.location.hash,'#tete-a-tete');assert.equal(window.callRehearsal().phase,'preview');assert.equal(permissions,0);assert.equal(window.callVisits(),0);assert.equal(calls.length,before);window.callDemoStart();window.callSessionPeerArrived();window.callDemoLike();assert.equal(window.callRehearsal().records['demo-0'].mine,true);assert.match(document.querySelector('#callDemoMatch').textContent,/reste privé/);assert.equal(document.querySelector('#callDemoNextActions button').disabled,true);window.callDemoPeerLike(true);assert.match(document.querySelector('#callDemoMatch').textContent,/C’est un match/);assert.equal(document.querySelector('#callDemoNextActions button').disabled,false);assert.equal(window.callWallet().videoCredits,0);assert.equal(permissions,0);v.dom.window.close();
});
test('a declined simulated friend request consumes nothing; accepted link and extension share one pass',async()=>{
 const v=await experience(true),{window,document}=v;openCallWithChoices(window);window.callDemoStart();window.callSessionPeerArrived();window.callDemoLike();window.callDemoPeerLike(true);window.setCallCredit(1);window.callDemoRequest('friend');let token=window.callRehearsal().records['demo-0'].requests.friend.token;window.callDemoReply('friend',token,false);assert.match(document.querySelector('#modal').textContent,/Aucun accès consommé/);assert.equal(window.callWallet().videoCredits,1);window.callDemoCancelRequest('friend',token);window.callDemoRequest('friend');token=window.callRehearsal().records['demo-0'].requests.friend.token;window.callDemoReply('friend',token,true);window.callDemoCommit('friend',token);assert.equal(window.callWallet().videoCredits,0);assert.equal(window.callRehearsal().records['demo-0'].friend,true);window.callDemoCommit('friend',token);assert.equal(window.callWallet().videoCredits,0);
 window.callDemoRequest('continue');assert.equal(window.callRehearsal().records['demo-0'].requests.continue,undefined);const end=window.callRehearsal().endsAt;window.callDemoSendExtension();assert.equal(window.callRehearsal().endsAt,end);window.callDemoSimulateExtensionAnswer(true);assert.equal(window.callRehearsal().phase,'continued');assert.ok(window.callRehearsal().endsAt<end);assert.equal(window.callWallet().videoCredits,0);assert.equal(window.callWallet().orders.length,0);v.dom.window.close();
});
test('camera on/off reacquires only that device and navigation stops a late permission grant',{timeout:10000},async()=>{
 const v=await experience(true),{window,document}=v;let calls=0,stops=0,finish;const makeStream=()=>{const track={kind:'video',enabled:true,readyState:'live',stop(){stops++;this.readyState='ended'}};return{getTracks:()=>[track],getVideoTracks:()=>[track],getAudioTracks:()=>[]}};Object.defineProperty(window.navigator,'mediaDevices',{value:{getUserMedia:async constraints=>{calls++;assert.equal(constraints.audio,false);if(calls===3)return new Promise(resolve=>finish=resolve);return makeStream()}}});openCallWithChoices(window);await window.callDemoToggleDevice('video');assert.equal(document.querySelector('#callDemoCam').getAttribute('aria-pressed'),'true');await window.callDemoToggleDevice('video');assert.equal(stops,1);assert.equal(document.querySelector('#callDemoCam').getAttribute('aria-pressed'),'false');await window.callDemoToggleDevice('video');assert.equal(calls,2);await window.callDemoToggleDevice('video');assert.equal(stops,2);const pending=window.callDemoToggleDevice('video');window.go('home');finish(makeStream());await pending;assert.equal(stops,3);assert.equal(window.callRehearsal(),undefined);assert.match(document.querySelector('h1').textContent,/Bonjour/);assert.equal(document.querySelector('.call-view'),null);v.dom.window.close();
});
test('swiping is free, ignores vertical gestures and cancels a stale paid opportunity',async()=>{
 const v=await experience(true),{window,document}=v;try{openCallWithChoices(window);window.callDemoStart();window.callSessionPeerArrived();window.callDemoLike();window.callDemoPeerLike(true);window.setCallCredit(1);window.callDemoRequest('continue');window.callDemoSendExtension();const oldToken=window.callRehearsal().records['demo-0'].requests.continue.token;const stage=document.querySelector('#callDemoStage');stage.dispatchEvent(new window.MouseEvent('pointerdown',{bubbles:true,clientX:200,clientY:200}));stage.dispatchEvent(new window.MouseEvent('pointerup',{bubbles:true,clientX:215,clientY:400}));assert.equal(window.callRehearsal().personId,'demo-0');stage.dispatchEvent(new window.KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));assert.equal(window.callRehearsal().personId,'demo-2');window.callDemoExtensionAnswer('peer',true,oldToken);assert.equal(window.callWallet().videoCredits,1);assert.equal(window.callVisits(),0);assert.equal(window.callRehearsal().records['demo-0'].requests.continue.status,'cancelled');}finally{v.dom.window.close()}
});
test('the public call illustration changes layout while its interactive rehearsal still requires a profile',async()=>{
 const v=await experience(),{window,document,calls}=v;window.go('concept');assert.ok(document.querySelector('.call-concept-sample'));const select=document.querySelector('.call-concept-sample select');select.value='stacked';window.callToggleLayout(select);assert.equal(document.querySelector('.call-concept-sample').dataset.layout,'stacked');openCallWithChoices(window);assert.ok(document.querySelector('.onboarding-card'));assert.equal(window.callRehearsal(),undefined);assert.equal(calls.some(path=>path.startsWith('/api/service')),false);v.dom.window.close();
});
test('blocking every fictitious person ends the rehearsal and reopening respects those choices',async()=>{
 const v=await experience(true),{window,document}=v;openCallWithChoices(window);window.callDemoStart();window.callSessionPeerArrived();for(let i=0;i<window.MomentoSalon.people.length;i++){window.callDemoBlock();if(i<window.MomentoSalon.people.length-1&&window.callRehearsal().phase==='ended'){window.callDemoCleanup();openCallWithChoices(window);window.callDemoStart()}}assert.equal(window.callRehearsal().phase,'ended');assert.equal(document.querySelector('.call-view'),null);assert.match(document.querySelector('h1').textContent,/fait le tour/);window.go('home');document.querySelector('[data-review-leave]')?.click();openCallWithChoices(window);assert.equal(document.querySelector('#callDemoPreflight'),null);assert.match(document.body.textContent,/profils de cet essai sont bloqués/);assert.equal(window.callVisits(),0);v.dom.window.close();
});
test('a quiet minute reminder becomes a compact non-modal card once per stage',async()=>{
 const v=await experience(true),{window,document}=v;openCallWithChoices(window);window.pauseCallClock();window.callDemoStart();window.callSessionPeerArrived();document.querySelector('#callDemoCam').focus();window.elapseCall(240);assert.equal(document.querySelector('#callDemoMomentBanner').hidden,false);assert.equal(document.querySelector('#modal').open,false);assert.match(document.querySelector('#callDemoMomentLabel').textContent,/une minute/);window.elapseCall(30);assert.ok(document.querySelector('#callMomentPanel'));assert.equal(document.querySelector('#modal').open,false);assert.equal(document.activeElement.id,'callDemoCam');assert.equal(document.querySelector('[data-moment-clock]').textContent,'0:30');assert.match(document.querySelector('#callDemoMomentLabel').textContent,/Fin de l’échange/);assert.ok(document.querySelector('[data-moment-action="like"]'));assert.equal(document.querySelector('[data-moment-action="friend"]').disabled,false);assert.equal(window.callWallet().orders.length,0);document.querySelector('[data-moment-action="dismiss"]').focus();window.callMomentDismiss();assert.equal(document.activeElement.id,'callDemoMomentButton');window.elapseCall(1);assert.equal(document.querySelector('#callMomentPanel'),null);window.callDemoMomentOpen();assert.ok(document.querySelector('#callMomentPanel'));window.callMomentDismiss();window.elapseCall(29.1);assert.equal(window.callRehearsal().phase,'vote');assert.match(document.querySelector('#callDemoMomentLabel').textContent,/choix privé/);assert.equal(document.querySelector('#callDemoClock').getAttribute('aria-label'),'Temps restant pour choisir');assert.equal(document.querySelector('#callMomentPanel'),null);window.callDemoMomentOpen();assert.ok(document.querySelector('#callMomentPanel'));assert.equal(document.querySelector('#callDemoCam').disabled,true);assert.equal(window.callWallet().videoCredits,0);v.dom.window.close();
});
test('the compact reminder preserves an open friend confirmation and closing cancels its request',async()=>{
 const v=await experience(true),{window,document}=v;openCallWithChoices(window);window.pauseCallClock();window.callDemoStart();window.callSessionPeerArrived();window.callDemoLike();window.callDemoPeerLike(true);window.setCallCredit(1);window.callDemoRequest('friend');const token=window.callRehearsal().records['demo-0'].requests.friend.token;window.elapseCall(270);assert.ok(document.querySelector('.conversation-request'));assert.equal(document.querySelector('[data-call-moment]'),null);assert.equal(window.callWallet().videoCredits,1);window.elapseCall(30);assert.equal(window.callRehearsal().phase,'vote');assert.ok(document.querySelector('.conversation-request'));document.querySelector('#modal').close();assert.equal(window.callRehearsal().records['demo-0'].requests.friend.status,'cancelled');window.callDemoPulse();assert.ok(document.querySelector('[data-call-moment]'));document.querySelector('[data-moment-action="friend"]').click();assert.ok(document.querySelector('.conversation-request'));assert.equal(document.querySelector('#callMomentPanel'),null);assert.ok(window.callRehearsal().records['demo-0'].requests.friend.token>token);assert.equal(window.callWallet().videoCredits,1);v.dom.window.close();
});
test('a late extension acceptance advances the round and cannot purchase for the old person',async()=>{
 const v=await experience(true),{window,document}=v;openCallWithChoices(window);window.pauseCallClock();window.callDemoStart();window.callSessionPeerArrived();window.callDemoLike();window.callDemoPeerLike(true);window.callDemoRequest('continue');window.callDemoSendExtension();const token=window.callRehearsal().records['demo-0'].requests.continue.token;window.elapseCall(331,false);window.callDemoExtensionAnswer('peer',true,token);assert.equal(window.callRehearsal().personId,'demo-1');assert.ok(['cancelled','expired'].includes(window.callRehearsal().records['demo-0'].requests.continue.status));assert.equal(window.callWallet().orders.length,0);assert.equal(window.callWallet().videoCredits,0);assert.equal(document.querySelector('#modal').open,false);assert.equal(window.callRehearsal().records['demo-1'].mine,null);v.dom.window.close();
});
test('the first call never offers a second date while connected and rotates without activating devices',async()=>{
 const v=await experience(true),{window,document}=v;let permissions=0;Object.defineProperty(window.navigator,'mediaDevices',{value:{getUserMedia:async()=>{permissions++;throw Error('must remain off')}}});openCallWithChoices(window);window.pauseCallClock();window.callDemoStart();window.callSessionPeerArrived();window.callDemoLike();window.callDemoPeerLike(true);window.setCallCredit(2);window.callDemoRequest('friend');let token=window.callRehearsal().records['demo-0'].requests.friend.token;window.callDemoReply('friend',token,true);window.callDemoCommit('friend',token);window.callDemoRequest('continue');window.callDemoSendExtension();window.callDemoSimulateExtensionAnswer(true);assert.equal(document.querySelector('[data-moment-action="date"]'),null);window.callDemoRequest('date');assert.equal(window.callRehearsal().records['demo-0'].requests.date,undefined);window.elapseCall(180.1);assert.equal(permissions,0);assert.equal(document.querySelector('#callDemoCam').getAttribute('aria-pressed'),'false');assert.equal(window.callRehearsal().phase,'date');assert.equal(window.callRehearsal().personId,'demo-1');assert.equal(window.callWallet().videoCredits,1);assert.equal(window.callVisits(),0);v.dom.window.close();
});
test('background tabs do not open a stale popup and returning renders only the current round',async()=>{
 const v=await experience(true),{window,document}=v;let visibility='hidden';Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>visibility});openCallWithChoices(window);window.pauseCallClock();window.callDemoStart();window.callSessionPeerArrived();window.elapseCall(270);assert.equal(document.querySelector('#callMomentPanel'),null);window.elapseCall(61);visibility='visible';document.dispatchEvent(new window.Event('visibilitychange'));assert.equal(window.callRehearsal().personId,'demo-1');assert.equal(document.querySelector('#callMomentPanel'),null);window.elapseCall(270);assert.ok(document.querySelector('#callMomentPanel'));assert.equal(document.querySelector('[data-call-moment]').dataset.cycle.startsWith('demo-1:'),true);v.dom.window.close();
});
test('the public compact panel illustrates conditional cost while its actions remain account gated',async()=>{
 const v=await experience(),{window,document,calls}=v;window.go('concept');window.callMomentSample();assert.equal(document.querySelector('#modal').open,false);assert.match(document.querySelector('[data-call-moment]').textContent,/ILLUSTRATION/);assert.match(document.querySelector('[data-moment-action="continue"]').textContent,/1,90/);assert.match(document.querySelector('.call-moment-consent').textContent,/demandeur paie, après acceptation/);document.querySelector('[data-moment-action="continue"]').click();assert.ok(document.querySelector('.onboarding-card'));assert.equal(document.querySelector('#callMomentPanel'),null);assert.equal(window.callRehearsal(),undefined);assert.equal(calls.some(p=>p.startsWith('/api/service')),false);v.dom.window.close();
});
test('countdown ticks preserve focus and Escape dismisses the panel while preserving the call layout',async()=>{
 const v=await experience(true),{window,document}=v;openCallWithChoices(window);window.pauseCallClock();window.callDemoStart();window.callSessionPeerArrived();window.elapseCall(270);const button=document.querySelector('[data-moment-action="like"]');button.focus();window.elapseCall(1);assert.equal(document.activeElement,button);assert.equal(document.querySelector('[data-moment-clock]').textContent,'0:29');button.click();assert.equal(document.activeElement.dataset.momentAction,'like');assert.equal(document.activeElement.getAttribute('aria-pressed'),'true');document.querySelector('.call-view').classList.add('call-expanded');document.body.classList.add('call-overlay-open');document.dispatchEvent(new window.KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));assert.equal(document.querySelector('#callMomentPanel'),null);assert.equal(document.querySelector('.call-view').classList.contains('call-expanded'),true);window.go('home');document.querySelector('[data-review-leave]').click();assert.equal(document.body.classList.contains('call-overlay-open'),false);v.dom.window.close();
});
test('Premium reminders still wait for a mutual match and show included costs without spending',async()=>{
 const v=await experience(true),{window,document}=v;openCallWithChoices(window);window.pauseCallClock();window.setCallPremium(true);window.callDemoStart();window.callSessionPeerArrived();window.elapseCall(270);assert.equal(document.querySelector('[data-moment-action="continue"]'),null);window.callDemoMomentLike();window.callMomentDismiss();window.callDemoPeerLike(true);window.callDemoMomentOpen();assert.match(document.querySelector('[data-moment-action="continue"]').textContent,/Inclus avec Premium/);assert.equal(window.callWallet().orders.length,0);assert.equal(window.callWallet().videoCredits,0);v.dom.window.close();
});
test('outgoing prolongation creates no purchase until the invitee accepts, then settles only once',async()=>{
 const v=await experience(true),{window,document}=v;openCallWithChoices(window);window.pauseCallClock();window.callDemoStart();window.callSessionPeerArrived();window.callDemoLike();window.callDemoPeerLike(true);window.callDemoRequest('continue');assert.match(document.querySelector('#callMomentPanel').textContent,/1,90\s€ si accepté/);assert.equal(window.callWallet().orders.length,0);document.querySelector('[data-moment-action="send"]').click();let token=window.callRehearsal().records['demo-0'].requests.continue.token;assert.equal(window.callWallet().orders.length,0);assert.equal(window.callWallet().videoCredits,0);window.callDemoExtensionAnswer('self',true,token);assert.equal(window.callRehearsal().phase,'date');assert.equal(window.callWallet().orders.length,0);window.callDemoSimulateExtensionAnswer(false);assert.equal(window.callRehearsal().records['demo-0'].requests.continue.status,'declined');assert.equal(window.callWallet().orders.length,0);window.callDemoExtensionCompose();document.querySelector('[data-moment-action="send"]').click();token=window.callRehearsal().records['demo-0'].requests.continue.token;window.callDemoExtensionAnswer('peer',true,token);assert.equal(window.callRehearsal().phase,'continued');assert.equal(window.callWallet().orders.length,1);assert.equal(window.callWallet().videoCredits,0);assert.equal(window.callPeerWallet().videoCredits,1);const end=window.callRehearsal().endsAt;window.callDemoExtensionAnswer('peer',true,token);assert.equal(window.callWallet().orders.length,1);assert.equal(window.callRehearsal().endsAt,end);assert.match(document.querySelector('#callMomentPanel').textContent,/1 accès utilisé après son accord/);v.dom.window.close();
});
test('accepting an incoming offer is free for the invited user and cannot use their balance',async()=>{
 const v=await experience(true),{window,document}=v;openCallWithChoices(window);window.pauseCallClock();window.callDemoStart();window.callSessionPeerArrived();window.callDemoLike();window.callDemoPeerLike(true);window.setCallCredit(2);window.callDemoIncomingExtension();assert.match(document.querySelector('#callMomentPanel').textContent,/Gratuit pour vous/);window.callPeerWallet().videoCredits=0;document.querySelector('[data-moment-action="accept"]').click();assert.equal(window.callWallet().videoCredits,2);assert.equal(window.callRehearsal().phase,'date');assert.match(document.querySelector('#callMomentError').textContent,/demandeur/);window.callPeerWallet().videoCredits=1;document.querySelector('[data-moment-action="accept"]').click();assert.equal(window.callRehearsal().phase,'continued');assert.equal(window.callPeerWallet().videoCredits,0);assert.equal(window.callWallet().videoCredits,2);assert.equal(window.callWallet().orders.length,0);assert.match(document.querySelector('#callMomentPanel').textContent,/Gratuit pour vous/);v.dom.window.close();
});
test('cancelling or allowing the response window to expire creates no purchase or extension',async()=>{
 for(const cancel of [true,false]){const v=await experience(true),{window,document}=v;openCallWithChoices(window);window.pauseCallClock();window.callDemoStart();window.callSessionPeerArrived();window.callDemoLike();window.callDemoPeerLike(true);window.callDemoExtensionCompose();window.callDemoSendExtension();const token=window.callRehearsal().records['demo-0'].requests.continue.token;if(cancel)document.querySelector('[data-moment-action="cancel"]').click();else window.elapseCall(30.1);window.callDemoExtensionAnswer('peer',true,token);assert.equal(window.callRehearsal().phase,'date');assert.equal(window.callWallet().orders.length,0);assert.equal(window.callWallet().videoCredits,0);assert.equal(window.callPeerWallet().videoCredits,1);assert.equal(window.callRehearsal().records['demo-0'].requests.continue.status,cancel?'cancelled':'expired');v.dom.window.close()}
});
test('hiding a pending invitation preserves its status while the call and device controls stay accessible',async()=>{
 const v=await experience(true),{window,document}=v;openCallWithChoices(window);window.pauseCallClock();window.callDemoStart();window.callSessionPeerArrived();window.callDemoLike();window.callDemoPeerLike(true);window.callDemoExtensionCompose();window.callDemoSendExtension();window.callMomentDismiss();assert.equal(window.callRehearsal().records['demo-0'].requests.continue.status,'pending');assert.equal(document.querySelector('#modal').open,false);assert.equal(document.querySelector('#app').inert,false);assert.equal(document.querySelector('#callDemoMic').disabled,false);window.elapseCall(1);assert.equal(document.querySelector('#callMomentPanel'),null);window.callDemoMomentOpen();assert.match(document.querySelector('#callMomentPanel').textContent,/Aucun accès utilisé/);const stage=document.querySelector('#callDemoStage'),panel=document.querySelector('#callMomentPanel');panel.dispatchEvent(new window.MouseEvent('pointerdown',{bubbles:true,clientX:200,clientY:200}));stage.dispatchEvent(new window.MouseEvent('pointerup',{bubbles:true,clientX:400,clientY:200}));assert.equal(window.callRehearsal().personId,'demo-0');assert.equal(window.callWallet().orders.length,0);v.dom.window.close();
});
test('the public invited-side example states that acceptance is free and still gates real actions',async()=>{
 const v=await experience(),{window,document,calls}=v;window.go('concept');window.callMomentSample();document.querySelector('[data-moment-action="sample-incoming"]').click();assert.match(document.querySelector('#callMomentPanel').textContent,/Gratuit pour vous/);assert.match(document.querySelector('#callMomentPanel').textContent,/demandeur prend en charge/);document.querySelector('[data-moment-action="accept"]').click();assert.ok(document.querySelector('.onboarding-card'));assert.equal(document.querySelector('#callMomentPanel'),null);assert.equal(calls.some(p=>p.startsWith('/api/service')),false);v.dom.window.close();
});
test('a prepaid access disappearing after sending cannot turn into an unapproved purchase',async()=>{
 const v=await experience(true),{window,document}=v;openCallWithChoices(window);window.pauseCallClock();window.callDemoStart();window.callSessionPeerArrived();window.callDemoLike();window.callDemoPeerLike(true);window.setCallCredit(1);window.callDemoExtensionCompose();window.callDemoSendExtension();window.setCallCredit(0);window.callDemoSimulateExtensionAnswer(true);assert.equal(window.callRehearsal().phase,'date');assert.equal(window.callWallet().orders.length,0);assert.equal(window.callWallet().videoCredits,0);assert.match(document.querySelector('#callMomentError').textContent,/demandeur/);v.dom.window.close();
});
test('a higher price between the quote and acceptance cannot create a purchase above the approved amount',async()=>{
 const v=await experience(true),{window,document}=v;openCallWithChoices(window);window.pauseCallClock();window.callDemoStart();window.callSessionPeerArrived();window.callDemoLike();window.callDemoPeerLike(true);window.callDemoExtensionCompose();assert.match(document.querySelector('[data-moment-action="send"]').textContent,/1,90/);window.callDemoSendExtension();window.MomentoShop.catalog.video.cents=290;window.callDemoSimulateExtensionAnswer(true);assert.equal(window.callRehearsal().phase,'date');assert.equal(window.callWallet().orders.length,0);assert.match(document.querySelector('#callMomentError').textContent,/tarif a changé/);v.dom.window.close();
});
test('public roundtable engages without exposing participants, filters or private actions',async()=>{
 const v=await experience(),{window,document,calls}=v;
 try{await window.go('tablePreview');assert.match(document.querySelector('h1').textContent,/À quelle table/);assert.equal(document.querySelectorAll('.table-seat').length,0);assert.equal(document.querySelector('#tablePublicGender'),null);assert.equal(document.querySelector('.table-public-actions'),null);assert.equal(document.querySelector('video'),null);assert.equal(calls.some(x=>x.startsWith('/api/service')),false);window.tablePublicJoin();assert.ok(document.querySelector('.onboarding-card'));assert.equal(calls.some(x=>x.startsWith('/api/service')),false);
 }finally{v.dom.window.close()}
});
test('roundtable reuses 1:1 controls, filtered turns, consent, countdown and consumed local entry',async()=>{
 const v=await experience(true),{window,document}=v;
 try{await openThemedTable(window);window.pauseCallClock();assert.equal(window.route(),'table');assert.equal(window.callVisits(),0);assert.equal(document.querySelector('#callDemoMic').getAttribute('aria-pressed'),'false');window.tableFilter('woman');window.elapseCall(900,false);const pool=window.tableCompatible('woman',[],{format:{capacity:20}}).map(p=>p.id);assert.equal(window.callRehearsal().participants.length,pool.length);
  // The interval is paused, but the monotonic clock still advances on slow runners.
  const instant=window.performance.now();
  window.performance.now=()=>instant;
  window.callDemoStart();window.callSessionPeerArrived();assert.equal(window.callVisits(),1);assert.equal(document.querySelector('#tableGender').disabled,true);window.callDemoLike();window.callDemoPeerLike(true);assert.equal(document.querySelector('#tableExtend').disabled,false);window.setCallCredit(1);window.callDemoRequest('continue');document.querySelector('[data-moment-action="send"]').click();assert.equal(window.callWallet().videoCredits,1);const state=window.callRehearsal(),q=state.records[state.personId].requests.continue;window.callDemoExtensionAnswer('peer',true,q.token);assert.equal(window.callWallet().videoCredits,0);assert.equal(state.phase,'continued');
  window.elapseCall(20);assert.equal(document.querySelector('#tableClock').textContent,'2:40');const target=pool.find(p=>p!==state.personId);window.tableSelect(target);assert.ok(document.querySelector('[data-call-dialog]'));window.tableConfirmSelect(target);assert.equal(state.personId,target);assert.equal(state.phase,'date');assert.equal(document.querySelector('#tableClock').textContent,'5:30');assert.equal(window.callVisits(),1);
  const before=state.personId;window.tableSelect('demo-1');assert.equal(state.personId,before);await window.go('home');document.querySelector('[data-review-leave]').click();assert.equal(document.body.classList.contains('roundtable-mode'),false);await openThemedTable(window);window.pauseCallClock();window.tableFilter('woman');window.elapseCall(900,false);window.callDemoStart();window.callSessionPeerArrived();assert.equal(window.callRehearsal().phase,'preview');assert.equal(window.callVisits(),1);
 }finally{v.dom.window.close()}
});
test('admin publishes a saved test salon despite closed real publication and gets sharing actions',async()=>{
 const v=await experience(true,{},true),{window,document}=v,requests=[];
 try{const oldFetch=window.fetch;let room={id:'00000000-0000-4000-8000-000000000003',title:'Notre salon de test',capacity:20,opensAt:new Date(Date.now()+86400000).toISOString(),status:'draft',women:0,men:0,waiting:0,shareCode:'00000000-0000-4000-8000-000000000004'};
  window.fetch=async(path,options)=>{if(path==='/api/service/hosted')return Response.json({adminTestPublishing:true,premium:false,credits:0,includedAvailable:false,publishingEnabled:false,rooms:[room]});if(path==='/api/service/hosted/publish-test'){requests.push(JSON.parse(options.body));room={...room,status:'published',isTest:true};return Response.json(room)}return oldFetch(path,options)};
  await window.go('hosted');const button=document.querySelector('.hosted-room-actions .primary');assert.equal(button.disabled,false);assert.match(button.textContent,/Publier pour tester/);window.hostedPublishTestReview(room.id);assert.match(document.querySelector('#modal').textContent,/Aucun crédit réel/);await window.hostedAction(room.id,'publish-test');assert.deepEqual(requests,[{room:room.id}]);assert.match(document.querySelector('#hostedMyRooms').textContent,/SALON DE TEST/);assert.match(document.querySelector('.hosted-room-actions .primary').textContent,/Partager/);
 }finally{v.dom.window.close()}
});

test('public table and salon-builder deep links remain public during anonymous account initialization',async()=>{
 for(const [hash,selector] of [['#apercu-table-ronde','.roundtable-public'],['#creer-un-salon','.hosted-public-teaser']]){const v=await experience(false,{},false,hash);try{assert.ok(v.document.querySelector(selector));assert.equal(v.document.querySelector('.onboarding-card'),null);assert.equal(v.calls.some(x=>x.startsWith('/api/service')),false);assert.equal(v.window.experiencePageFromURL(),({concept:'concept',formules:'plans',confidentialite:'privacy','apercu-table-ronde':'tablePreview','creer-un-salon':'hostedPreview'})[hash.slice(1)])}finally{v.dom.window.close()}}
});
const themedTime='2026-12-08T19:30:00Z';
function openThemedTable(w,at=themedTime){
 w.Date.now=()=>Date.parse(at);
 return w.tableDemoOpen();
}
async function scheduledTable(w){await w.tableDemoOpen();w.openScheduledFixture()}
test('preferences and event departure precede any proposed person, entry, timer or device',async()=>{
 const v=await experience(true),{window,document}=v;
 try{await scheduledTable(window);window.pauseCallClock();assert.equal(window.callRehearsal().phase,'preview');assert.equal(window.callVisits(),0);assert.equal(document.querySelector('.conversation-view').hidden,true);assert.equal(document.querySelector('#callDemoName').textContent,'Le premier bonjour se prépare.');assert.equal(document.querySelector('#tableInspectedSeats .salon-photo-card>b').textContent,'Profil privé');assert.doesNotMatch(document.querySelector('#tableSeats').textContent,/\bans\b|Paris|Designer/);assert.equal(document.querySelector('#tableInspectedSeats img').getAttribute('src'),'/profile-locked.svg');assert.equal(document.querySelector('#tableInspectedSeats [data-photo-src]'),null);
  window.callDemoStart();window.callSessionPeerArrived();assert.equal(window.callRehearsal().phase,'preview');assert.equal(window.callVisits(),0);assert.match(document.querySelector('#tablePreferenceError').textContent,/Choisissez/);
  window.tableFilter('woman');window.callDemoStart();window.callSessionPeerArrived();assert.equal(window.callRehearsal().phase,'preview');assert.equal(window.callVisits(),0);assert.equal(document.querySelector('#tableGender').disabled,true);assert.match(document.querySelector('#tableRound').textContent,/attente/);assert.match(document.querySelector('#tableEventCountdown').textContent,/Départ dans/);assert.notEqual(document.querySelector('.table-event-info h2').textContent,'02 · Votre façon d’échanger');
  window.tableFilter('man');assert.equal(document.querySelector('#tableGender').value,'woman');window.tableEditPreferences();document.querySelector('#tableMinAge').value='30';document.querySelector('#tableMaxAge').value='29';window.tablePreferencesChanged();window.callDemoStart();window.callSessionPeerArrived();assert.equal(window.callVisits(),0);
  const min=document.querySelector('#tableMinAge'),max=document.querySelector('#tableMaxAge'),confirm=document.querySelector('.table-preflight-footer .primary'),message=document.querySelector('#tablePreferenceError');
  assert.equal(confirm.disabled,true);assert.match(message.textContent,/minimum/);
  min.dispatchEvent(new window.Event('change',{bubbles:true}));assert.equal(min.value,'29');
  const rail=document.querySelector('[data-age-range] input[type=range]');
  assert.equal(document.querySelectorAll('[data-age-range] input[type=range]').length,1);
  document.querySelector('[data-bound="1"]').click();rail.value='40';rail.dispatchEvent(new window.Event('input'));rail.dispatchEvent(new window.Event('change'));
  assert.equal(document.querySelector('[data-age-label]').textContent,'29 – 40 ans');
  max.value='18';max.dispatchEvent(new window.Event('change',{bubbles:true}));assert.equal(max.value,'29');
  document.querySelector('[data-age-reset]').click();assert.equal(min.value,'18');assert.equal(max.value,'100');assert.equal(confirm.disabled,false);assert.equal(message.textContent,'');
  document.querySelector('#tableMinAge').value='18';document.querySelector('#tableMaxAge').value='100';document.querySelector('#tableIntent').value='friendship';window.tablePreferencesChanged();window.callDemoStart();window.callSessionPeerArrived();window.elapseCall(900);window.callSessionPeerArrived();assert.equal(window.callRehearsal().phase,'date');assert.equal(window.callVisits(),1);assert.equal(document.querySelector('.conversation-view').hidden,false);const person=window.MomentoSalon.people.find(p=>p.id===window.callRehearsal().personId);assert.equal(person.gender,'woman');assert.ok(['friendship','both'].includes(person.intent));assert.doesNotMatch(document.querySelector('#callDemoPersonCopy').textContent,/\bans\b|Paris|Designer/);assert.equal(document.querySelector('#callDemoMic').getAttribute('aria-pressed'),'false');
 }finally{v.dom.window.close()}
});
test('event history survives leaving, returning and changing preferences without replaying a person',async()=>{
 const v=await experience(true),{window,document}=v;
 try{await openThemedTable(window);window.pauseCallClock();window.tableFilter('all');window.elapseCall(900,false);window.callDemoStart();window.callSessionPeerArrived();const first=window.callRehearsal().personId;window.callDemoSwipe('pass');const second=window.callRehearsal().personId;await window.go('home');document.querySelector('[data-review-leave]')?.click();await openThemedTable(window);window.pauseCallClock();window.callWallet().entryCredits=1;window.tableFilter('all');window.elapseCall(900,false);window.callDemoStart();window.callSessionPeerArrived();assert.equal(window.callRehearsal().phase,'date');assert.ok(![first,second].includes(window.callRehearsal().personId));window.tableSelect(first);assert.notEqual(window.callRehearsal().personId,first);
  for(let n=0;n<20&&window.callRehearsal().phase!=='ended';n++)window.callDemoSwipe('pass');assert.equal(window.callRehearsal().phase,'ended');window.tableRestart();window.callDemoStart();window.callSessionPeerArrived();if(window.callRehearsal().phase==='date')assert.ok(![first,second].includes(window.callRehearsal().personId));
  window.elapseCall(7200);assert.equal(window.callRehearsal().windowEndsAt,null);assert.notEqual(document.querySelector('.wish-ended').hidden,false);
 }finally{v.dom.window.close()}
});
test('leaving the waiting room cancels the scheduled entry; a late return cannot start an ended event',async()=>{
 const v=await experience(true),{window,document}=v;
 try{await scheduledTable(window);window.pauseCallClock();window.tableFilter('all');window.callDemoStart();window.callSessionPeerArrived();assert.equal(window.callVisits(),0);await window.go('home');document.querySelector('[data-review-leave]')?.click();await scheduledTable(window);window.pauseCallClock();window.tableFilter('all');window.elapseCall(7200);window.callDemoStart();window.callSessionPeerArrived();assert.equal(window.callRehearsal().phase,'preview');assert.equal(window.callVisits(),0);assert.equal(document.querySelector('.conversation-view').hidden,true);assert.match(document.querySelector('#tablePreferenceError').textContent,/terminé/);
 }finally{v.dom.window.close()}
});

test('the real room preview renders only escaped names and no profile shopping before an exchange',async()=>{
 const v=await experience(true),{window,document}=v;try{const oldFetch=window.fetch,id='00000000-0000-4000-8000-000000000005';window.fetch=async(path,options)=>{if(path.startsWith('/api/service/community/page'))return Response.json({items:[{id,title:'Le salon',city:'Paris',theme_slug:'music',min_age:18,max_age:100,capacity:20,allowed_modes:['audio'],opens_at:new Date().toISOString(),round_seconds:300,present:1}],hasMore:false,next:null});if(path==='/api/service/rooms/'+id+'/preview')return Response.json({people:[{user_id:'other',display_name:'Prénom <test>',age:37,city:'Ville secrète',profession:'Profession secrète'}]});return oldFetch(path,options)};await window.go('salon');await window.communityPreview(id);const people=document.querySelector('.community-people');assert.match(people.textContent,/Prénom <test>/);assert.doesNotMatch(people.textContent,/Ville secrète|Profession secrète|37/);assert.equal(people.querySelector('img').getAttribute('src'),'/profile-locked.svg');assert.equal(people.querySelector('[data-photo-src]'),null)}finally{v.dom.window.close()}
});

test('public editorial pages have clean URLs, useful metadata and no release-status banners',async()=>{
 const v=await experience(false,{email:true,emailSignup:true}),{window,document,calls}=v;try{for(const [route,path] of [['home','/'],['concept','/concept/'],['plans','/formules/'],['tablePreview','/speed-dating/'],['hostedPreview','/creer-un-salon/']]){await window.go(route);assert.equal(window.location.pathname,path);assert.equal(window.location.hash,'');assert.equal(document.querySelector('meta[name="robots"]').content,'index,follow');assert.equal(document.querySelector('link[rel="canonical"]').href,'https://momento-7se.pages.dev'+path);assert.doesNotMatch(document.body.textContent,/EN PRÉPARATION|SE PRÉPARENT|arrivent après les tests|Aucun compte ChatGPT|prod-ready|En préparation · aperçu/);assert.equal(document.querySelector('.home-release'),null)}assert.equal(calls.some(p=>p.startsWith('/api/service')),false);window.openAccount('signin');assert.equal(document.querySelector('meta[name="robots"]').content,'noindex,follow')}finally{v.dom.window.close()}
});
test('free photo teasers never embed a clear image URL; Premium rehearsal can inspect illustrative portraits',async()=>{
 const v=await experience(true),{window,document}=v;try{await openThemedTable(window);window.pauseCallClock();let photos=document.querySelector('#tablePhotos');assert.ok(photos.querySelector('img[src="/profile-locked.svg"]'));assert.equal(photos.querySelector('[data-photo-src]'),null);assert.equal(photos.querySelector('img[src*="home-portrait"]'),null);window.salonPhotoUpsell();assert.match(document.querySelector('#modal').textContent,/Premium/);document.querySelector('#modal').close();window.setCallPremium(true);window.callDemoRefresh();photos=document.querySelector('#tablePhotos');assert.ok(photos.querySelector('img[src*="home-portrait"]'));const seatPhoto=document.querySelector('#tableInspectedSeats .salon-photo-button');assert.ok(seatPhoto.dataset.photoSrc);const before=window.callRehearsal().personId;window.salonPhotoOpen(seatPhoto);assert.equal(window.callRehearsal().personId,before);assert.match(document.querySelector('#modal').textContent,/Portrait illustratif/);assert.ok(document.querySelector('.salon-photo-full'))}finally{v.dom.window.close()}
});

test('finishing a compatible roster invites another salon without repeating or spending an entry',async()=>{
 const v=await experience(true),{window,document}=v;try{await openThemedTable(window);window.pauseCallClock();window.tableFilter('nonbinary');window.elapseCall(900,false);window.callDemoStart();window.callSessionPeerArrived();window.callDemoSwipe('pass');window.callDemoSwipe('pass');assert.equal(window.callRehearsal().phase,'ended');assert.match(document.querySelector('.table-complete h3').textContent,/Vous avez vu tous les participants/);assert.match(document.querySelector('.table-complete').textContent,/correspondant à vos envies/);const entries=window.callVisits();assert.match(document.querySelector('.table-complete button').getAttribute('onclick'),/go\('salon'\)/);await window.go('salon');document.querySelector('[data-review-leave]')?.click();await new Promise(r=>setImmediate(r));assert.equal(document.body.dataset.page,'salon');assert.equal(window.callVisits(),entries)}finally{v.dom.window.close()}
});
test('roundtable preparation groups wishes, devices and a full-width confirmation without starting devices',async()=>{
 const v=await experience(true),{window,document}=v;
 try{await openThemedTable(window);window.pauseCallClock();const p=document.querySelector('#callDemoPreflight');assert.ok(p.querySelector('.table-preferences #tableGender'));assert.ok(p.querySelector('.table-device-preparation #callDemoMode'));assert.ok(p.querySelector('.table-preflight-footer .primary'));assert.ok(p.querySelector('.table-preflight-footer .table-entry-note'));assert.equal(document.querySelector('.conversation-view').hidden,true);assert.equal(window.callVisits(),0);assert.equal(document.querySelector('#tableGender').value,'')}
 finally{v.dom.window.close()}
});
test('wishes advance without an entry, preserve choices on return and stop at expiry',async()=>{
 const v=await experience(true),{window,document}=v;
 try{await scheduledTable(window);window.pauseCallClock();const panel=document.querySelector('#callDemoPreflight'),next=panel.querySelector('[data-wish-next]');
 next.click();assert.equal(panel.dataset.wishStep,'1');assert.equal(document.activeElement.id,'tableGender');
 window.tableFilter('all');next.click();assert.equal(panel.dataset.wishStep,'2');assert.equal(document.activeElement.id,'callDemoMode');
 panel.querySelector('[data-wish-back]').click();assert.equal(panel.dataset.wishStep,'1');assert.equal(document.querySelector('#tableGender').value,'all');
 window.elapseCall(7200);assert.equal(document.querySelector('.wish-ended').hidden,false);assert.equal(window.callVisits(),0);
 }finally{v.dom.window.close()}
});
test('editing a confirmed preparation cancels the scheduled departure and restores editable wishes',async()=>{
 const v=await experience(true),{window:w,document:d}=v;
 try{await scheduledTable(w);w.pauseCallClock();w.tableFilter('all');d.querySelector('[data-wish-next]').click();
 w.callDemoStart();assert.equal(d.querySelector('#tableGender').disabled,true);
 assert.equal(d.querySelector('[data-wish-back]').hidden,true);assert.equal(d.querySelector('#callDemoMode').disabled,true);
 d.querySelector('#tableEditPreferences').click();assert.equal(d.querySelector('#tableGender').disabled,false);assert.equal(d.activeElement.id,'tableGender');
 w.elapseCall(900);assert.equal(d.querySelector('[data-call-wait]'),null);assert.equal(w.callVisits(),0);
 }finally{v.dom.window.close()}
});
test('own salon cards open safe private previews without publishing, reserving or charging',async()=>{
 const v=await experience(true),{window,document,calls}=v;
 const room={id:'00000000-0000-4000-8000-000000000001',title:'<img src=x onerror=bad()>',description:'Mon prochain salon',theme:'travel',capacity:50,status:'draft',opensAt:new Date(Date.now()+86400000).toISOString(),city:'Paris',minAge:25,maxAge:45,modes:['audio','video'],women:0,men:0,waiting:0,color:'duo'};
 const fetch=window.fetch;window.fetch=(path,options)=>path==='/api/service/hosted'?Promise.resolve(Response.json({premium:false,credits:0,rooms:[room]})):fetch(path,options);
 try{await window.go('hosted');const button=document.querySelector('.hosted-room-open');assert.ok(button);assert.match(button.getAttribute('aria-label'),/Voir le salon/);const before=calls.length;window.hostedView(room.id);assert.equal(document.querySelector('#modal').open,true);assert.match(document.querySelector('.hosted-room-preview').textContent,/Voyages/);assert.match(document.querySelector('.hosted-room-preview').textContent,/25 femmes et 25 hommes/);assert.equal(document.querySelector('.hosted-room-preview img'),null);assert.match(document.querySelector('.hosted-room-preview').textContent,/Brouillon privé/);assert.equal(calls.length,before);window.hostedView('missing');assert.equal(calls.length,before);document.querySelector('#modal').close();const form=document.querySelector('#hostedForm'),frame=document.querySelector('#app');frame.scrollTop=700;frame.getBoundingClientRect=()=>({top:100});form.getBoundingClientRect=()=>({top:-300});form.scrollIntoView=()=>{throw Error('Must not scroll outer ancestors')};window.hostedEdit(room.id);assert.equal(form.elements.title.value,room.title);assert.equal(frame.scrollTop,284);assert.equal(document.activeElement,form.elements.title);await window.go('home');assert.doesNotThrow(()=>window.hostedEdit(room.id))}finally{v.dom.window.close()}
});
test('salon sharing offers a thematic link preview and downloadable social formats without auto-sharing',async()=>{
 const v=await experience(true),{window,document}=v;let shared=0;
 const room={id:'00000000-0000-4000-8000-000000000001',title:'Voyages',theme:'travel',status:'published',opensAt:new Date(Date.now()+86400000).toISOString(),capacity:20,women:0,men:0,waiting:0,shareCode:'00000000-0000-4000-8000-000000000002'};
 const fetch=window.fetch;window.fetch=(path,options)=>path==='/api/service/hosted'?Promise.resolve(Response.json({rooms:[room]})):fetch(path,options);window.navigator.share=async()=>shared++;
 try{await window.go('hosted');window.hostedShare(room.id);assert.equal(shared,0);assert.match(document.querySelector('.hosted-share-image').src,/share-travel-link-v1.png$/);assert.equal(document.querySelectorAll('.hosted-share a[download]').length,2);assert.match(document.querySelector('#hostedShareLink').value,/\/salon\//);document.querySelector('[data-hosted-share="native"]').click();await new Promise(resolve=>setTimeout(resolve,0));assert.equal(shared,1)}finally{v.dom.window.close()}
});

test('the waiting video view consumes no entry or time before an explicit simulated peer arrival',async()=>{
 const v=await experience(true),{window,document,calls}=v;
 try{await openThemedTable(window);window.pauseCallClock();window.tableFilter('all');window.elapseCall(900,false);window.callDemoStart();assert.ok(document.querySelector('[data-call-wait]'));assert.match(document.querySelector('[data-call-wait] h2').textContent,/bonjour se prépare/);assert.match(document.querySelector('[data-call-wait] .wait-state').textContent,/En attente/);assert.equal(document.querySelector('[data-call-wait] img').getAttribute('src'),'/momento-logo.png');assert.match(document.querySelector('[data-local-peer-arrival]').textContent,/Simuler l’arrivée/);assert.equal(document.querySelector('.conversation-view').hidden,false);assert.equal(document.querySelector('#callDemoPreflight').hidden,true);assert.equal(document.querySelector('#callDemoClock').textContent,'En attente');assert.equal(window.callRehearsal().phase,'preview');assert.equal(window.callVisits(),0);const before=window.callRehearsal().endsAt;window.elapseCall(20);assert.equal(window.callRehearsal().endsAt,before);assert.equal(document.querySelector('#callDemoClock').textContent,'En attente');window.callSessionPeerArrived();assert.equal(document.querySelector('[data-call-wait]'),null);assert.equal(window.callRehearsal().phase,'date');assert.equal(window.callVisits(),1);assert.equal(document.querySelector('#callDemoClock').textContent,'5:30');assert.equal(calls.some(p=>p.includes('/rooms/enter')||p.includes('/checkout')),false)}finally{v.dom.window.close()}
});
test('cancelled waiting permits changing wishes and leaving never consumes an entry',async()=>{
 const v=await experience(true),{window,document}=v;
 try{openCallWithChoices(window);window.pauseCallClock();window.callDemoStart();assert.ok(document.querySelector('[data-call-wait]'));assert.match(document.querySelector('[data-local-peer-arrival]').textContent,/Simuler l’arrivée/);await window.go('home');assert.equal(document.querySelector('[data-call-wait]'),null);assert.equal(window.callRehearsal(),undefined);assert.equal(window.callVisits(),0)}finally{v.dom.window.close()}
});
test('a recap contains only current encountered people, own likes and mutual matches, never a private peer-only like',async()=>{
 const v=await experience(true),{window,document}=v;
 try{openCallWithChoices(window);window.pauseCallClock();window.callDemoStart();window.callSessionPeerArrived();const state=window.callRehearsal();window.callDemoPeerLike(true);window.callDemoSwipe('pass');window.callDemoLike();window.callDemoPeerLike(true);const records=JSON.stringify(state.records),wallet=JSON.stringify(window.callWallet());await window.go('home');const review=document.querySelector('[data-call-review]');assert.ok(review);assert.deepEqual([...review.querySelectorAll('dd')].map(n=>n.textContent),['2','1','1']);assert.equal(review.querySelectorAll('li').length,1);assert.match(review.querySelector('li').textContent,/Match réciproque/);assert.doesNotMatch(review.textContent,/vous a aimé|like reçu|Camille/);assert.equal(records,JSON.stringify(state.records));assert.equal(wallet,JSON.stringify(window.callWallet()));const person=state.personId;window.callDemoLike();window.callDemoSwipe('like');assert.equal(state.personId,person);assert.equal(records,JSON.stringify(state.records));review.querySelector('[data-review-stay]').click();assert.equal(document.querySelector('#modal').open,false);assert.equal(document.querySelector('[data-call-review]'),null);assert.equal(window.route(),'callDemo')}finally{v.dom.window.close()}
});
test('recap names are text, pending requests cancel only on exit and detached confirmation cannot leave a later flow',async()=>{
 const v=await experience(true),{window,document}=v;
 try{openCallWithChoices(window);window.pauseCallClock();window.callDemoStart();window.callSessionPeerArrived();window.callDemoLike();window.callDemoPeerLike(true);const state=window.callRehearsal(),person=window.MomentoSalon.people.find(p=>p.id===state.personId),name=person.name;person.name='<img src=x onerror=alert(1)>';
 try{window.MomentoConversation.request(state,'friend',Date.now());await window.go('salon');assert.equal(document.querySelector('[data-call-review] img'),null);assert.match(document.querySelector('.call-review-people').textContent,/<img/);const leave=document.querySelector('[data-review-leave]');leave.click();assert.equal(state.records[state.personId].requests.friend.status,'cancelled');await new Promise(r=>setImmediate(r));openCallWithChoices(window);const next=window.callRehearsal();leave.click();assert.equal(window.callRehearsal(),next);assert.equal(document.querySelector('[data-call-review]'),null)}finally{person.name=name}
 }finally{v.dom.window.close()}
});
test('the Momento swipe transition never delays state, consumes credits or survives cleanup',async()=>{
 const v=await experience(true,{},false,'',{reduced:false}),{window,document}=v;
 try{openCallWithChoices(window);window.pauseCallClock();window.callDemoStart();window.callSessionPeerArrived();const before=window.callRehearsal().personId,credits=JSON.stringify(window.callWallet());window.callDemoSwipe('pass');assert.notEqual(window.callRehearsal().personId,before);assert.equal(document.querySelector('.call-swipe-momento img').getAttribute('src'),'/momento-logo.png');assert.equal(JSON.stringify(window.callWallet()),credits);await new Promise(r=>setTimeout(r,540));assert.equal(document.querySelector('.call-swipe-momento'),null);window.callDemoSwipe('pass');assert.ok(document.querySelector('.call-swipe-momento'));window.callDemoCleanup();assert.equal(document.querySelector('.call-swipe-momento'),null)}finally{v.dom.window.close()}
});
test('reduced motion omits the logo overlay and hiding the tab clears a private recap',async()=>{
 const v=await experience(true),{window,document}=v;
 try{openCallWithChoices(window);window.pauseCallClock();window.callDemoStart();window.callSessionPeerArrived();window.callDemoSwipe('pass');assert.equal(document.querySelector('.call-swipe-momento'),null);await window.go('home');assert.ok(document.querySelector('[data-call-review]'));Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new window.Event('visibilitychange'));assert.equal(document.querySelector('[data-call-review]'),null);assert.equal(document.querySelector('#modal').open,false)}finally{v.dom.window.close()}
});


test('administrator can reset all fictional salons while retaining the selected plan and wallet',async()=>{
 const v=await experience(true,{},true),{window,document,calls}=v;
 // Purchase and reset must share a clock, even when the suite runs after closing.
 window.Date.now=()=>Date.parse(themedTime);
 try{await window.go('admin');await window.adminUnlimitedSimulation(false);window.salonBuyReview('month');document.querySelector('#shopTerms').checked=true;document.querySelector('#shopImmediate').checked=true;window.salonConfirmPurchase();const wallet=window.callWallet(),subscription=wallet.subscription,orders=JSON.stringify(wallet.orders);await openThemedTable(window);window.pauseCallClock();window.tableFilter('all');window.elapseCall(900,false);window.callDemoStart();window.callSessionPeerArrived();window.callDemoLike();const state=window.salonRehearsal();assert.equal(state.visits,1);window.adminResetRehearsal('all');assert.equal(window.callRehearsal().phase,'date');assert.equal(state.visits,1);document.querySelector('[data-reset-confirm]').click();await new Promise(r=>setTimeout(r,20));assert.equal(window.callRehearsal(),undefined);assert.equal(window.salonRehearsal().visits,0);assert.deepEqual(Object.keys(window.salonRehearsal().tableEvents),[]);assert.equal(window.callWallet(),wallet);assert.equal(wallet.subscription,subscription);assert.equal(JSON.stringify(wallet.orders),orders);assert.equal(window.MomentoShop.balance(wallet,'videoCredits'),Infinity);assert.match(document.querySelector('#shellPlanStatus').textContent,/Premium · essai/);assert.equal(document.querySelector('[data-admin-rehearsal-reset]'),null);assert.ok(calls.filter(p=>p==='/api/service/admin/test-access').length>=2);assert.equal(calls.some(p=>/\/rooms\/(enter|leave)|checkout/.test(p)),false)}finally{v.dom.window.close()}
});
test('resetting the current table clears its encounter history, releases devices and requires fresh wishes',async()=>{
 const v=await experience(true,{},true),{window,document}=v;let stopped=0;
 try{await window.go('admin');window.adminRunSimulation('free');await openThemedTable(window);window.pauseCallClock();window.tableFilter('all');window.elapseCall(900,false);window.callDemoStart();window.callSessionPeerArrived();const first=window.callRehearsal().personId;window.callDemoLike();const snapshot=window.salonRehearsal();snapshot.tableEvents['another-local-event']={opensAt:Date.now(),closesAt:Date.now()+3600000,met:['demo-18']};snapshot.conversation.records['demo-18']={mine:true,theirs:false,requests:{}};
 const track={kind:'video',enabled:true,readyState:'live',stop(){stopped++;this.readyState='ended'}};Object.defineProperty(window.navigator,'mediaDevices',{value:{getUserMedia:async()=>({getTracks:()=>[track],getVideoTracks:()=>[track],getAudioTracks:()=>[]})}});await window.callDemoToggleDevice('video');
 document.querySelector('[aria-label="Réinitialiser cette table d’essai"]').click();document.querySelector('[data-reset-confirm]').click();await new Promise(r=>setTimeout(r,20));assert.equal(stopped,1);assert.equal(window.callRehearsal().phase,'preview');assert.equal(window.callVisits(),0);assert.equal(document.querySelector('#tableGender').value,'');assert.equal(window.callRehearsal().records[first]?.mine,null);assert.equal(window.callRehearsal().records['demo-18'].mine,true);assert.deepEqual([...snapshot.tableEvents['another-local-event'].met],['demo-18']);assert.equal(document.querySelector('#callDemoMic').getAttribute('aria-pressed'),'false');window.pauseCallClock();window.tableFilter('all');window.elapseCall(900,false);window.callDemoStart();window.callSessionPeerArrived();assert.equal(window.callRehearsal().personId,first);assert.equal(window.callVisits(),1)}finally{v.dom.window.close()}
});
test('ordinary users have no reset button or callable reset action',async()=>{
 const v=await experience(true),{window,document,calls}=v;
 try{await openThemedTable(window);const snapshot=window.salonRehearsal();assert.equal(document.querySelector('[aria-label="Réinitialiser cette table d’essai"]'),null);window.adminResetRehearsal('all');window.salonConfirmReset();assert.equal(document.querySelector('[data-admin-rehearsal-reset]'),null);assert.equal(window.salonRehearsal(),snapshot);assert.equal(calls.includes('/api/service/admin/test-access'),false)}finally{v.dom.window.close()}
});
test('a denied fresh administrator permission cannot reset data, and cancellation makes no permission request',async()=>{
 const v=await experience(true,{},true),{window,document,calls}=v;
 try{await window.go('admin');window.adminRunSimulation('free');const snapshot=window.salonRehearsal();snapshot.visits=1;window.salonReset();const count=calls.length;document.querySelector('[data-reset-cancel]').click();assert.equal(calls.length,count);assert.equal(snapshot.visits,1);const fetch=window.fetch;window.fetch=(path,options)=>path==='/api/service/admin/test-access'?Promise.resolve(Response.json({error:'admin_required'},{status:403})):fetch(path,options);window.salonReset();document.querySelector('[data-reset-confirm]').click();await new Promise(r=>setTimeout(r,20));assert.equal(window.salonRehearsal(),snapshot);assert.equal(snapshot.visits,1);assert.ok(document.querySelector('[data-reset-status]').textContent);assert.equal(document.querySelector('[data-reset-confirm]').disabled,false)}finally{v.dom.window.close()}
});
test('a reset permission arriving after a persona change cannot erase the later rehearsal',async()=>{
 const v=await experience(true,{},true),{window,document}=v;let resolve;
 try{await window.go('admin');window.adminRunSimulation('free');const fetch=window.fetch;window.fetch=(path,options)=>path==='/api/service/admin/test-access'?new Promise(r=>resolve=r):fetch(path,options);window.salonReset();document.querySelector('[data-reset-confirm]').click();window.adminRunSimulation('premium');const later=window.salonRehearsal();later.visits=1;resolve(Response.json({simulationOnly:true,unlimitedCredits:true,realSessions:false,paymentsEnabled:false}));await new Promise(r=>setTimeout(r,20));assert.equal(window.salonRehearsal(),later);assert.equal(later.visits,1);assert.equal(later.premium,true)}finally{v.dom.window.close()}
});

test('member call search stays neutral and never falls back to fictitious people or devices',async()=>{
 const v=await experience(true),{window,document,calls}=v;let devices=0;
 try{Object.defineProperty(window.navigator,'mediaDevices',{value:{getUserMedia:async()=>{devices++;throw Error('unexpected')}}});window.go('callDemo');document.querySelector('#callChoiceGender').value='all';await window.callDemoStart();assert.match(document.querySelector('#callChoiceError').textContent,/pas encore ouverte/);assert.equal(window.callRehearsal().phase,'preview');assert.equal(document.querySelector('.conversation-view').hidden,true);assert.equal(devices,0);assert.ok(!document.querySelector('#app').textContent.includes('Camille'));assert.ok(calls.includes('/api/service/status'));window.callAudienceLocal();window.callSetupConfirm();assert.match(document.querySelector('.conversation-demo-badge').textContent,/FICTIFS/)}finally{v.dom.window.close()}
});
test('in-app notices escape text, stay bounded and disappear on hidden tabs',async()=>{
 const v=await experience(true),{window,document}=v;
 try{window.toast('<img src=x onerror=alert(1)>');assert.equal(document.querySelector('.momento-notice img'),null);assert.match(document.querySelector('.momento-notice').textContent,/<img/);for(let i=0;i<5;i++)window.toast('Message '+i);assert.equal(document.querySelectorAll('.momento-notice').length,3);document.querySelector('.momento-notice button').click();assert.equal(document.querySelectorAll('.momento-notice').length,2);Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new window.Event('visibilitychange'));assert.equal(document.querySelectorAll('.momento-notice').length,0);window.toast('Masqué');assert.equal(document.querySelectorAll('.momento-notice').length,0)}finally{v.dom.window.close()}
});
test('salon selector only offers titles returned by the current native directory page',async()=>{
 const v=await experience(true),{window,document}=v;
 try{const original=window.fetch;window.fetch=(path,options)=>path.startsWith('/api/service/community/page')?Promise.resolve(Response.json({items:[{id:'00000000-0000-4000-8000-000000000021',title:'<img src=x onerror=alert(1)>',capacity:20,theme:'music',city:'Paris',minAge:18,maxAge:100}],next:null,hasMore:false})):original(path,options);await window.go('salon');const select=document.querySelector('#communityFilters select[name=q]');assert.ok(select);assert.equal(document.querySelector('#communityFilters input[name=q]'),null);assert.equal(select.options.length,2);assert.equal(select.options[1].textContent,'<img src=x onerror=alert(1)>');assert.equal(select.querySelector('img'),null);select.value='Inventé';assert.equal(select.value,'')}finally{v.dom.window.close()}
});

test('photo likes and private drafts are per person, escaped and never send a request or encounter vote',async()=>{
 const v=await experience(true),{window,document,calls}=v;try{await openThemedTable(window);window.pauseCallClock();window.setCallPremium(true);window.callDemoRefresh();const photos=[...document.querySelectorAll('#tableInspectedSeats .salon-photo-button')],before=JSON.stringify(window.callRehearsal()),requestCount=calls.length;
 window.salonPhotoOpen(photos[0]);document.querySelector('#photoLike').click();assert.equal(document.querySelector('#photoLike').getAttribute('aria-pressed'),'true');const text='<img src=x onerror=alert(1)> Bonjour';document.querySelector('#photoMessage').value=text;document.querySelector('#photoMessageForm').dispatchEvent(new window.Event('submit',{cancelable:true}));assert.match(document.querySelector('#photoReactionStatus').textContent,/sans envoi/);document.querySelector('#modal').close();window.salonPhotoOpen(photos[0]);assert.equal(document.querySelector('#photoMessage').value,text);assert.equal(document.querySelector('#modal img[src=x]'),null);document.querySelector('#modal').close();window.salonPhotoOpen(photos[1]);assert.equal(document.querySelector('#photoMessage').value,'');assert.equal(document.querySelector('#photoLike').getAttribute('aria-pressed'),'false');window.setCallPremium(false);document.querySelector('#photoLike').click();assert.equal(document.querySelector('#photoLike').getAttribute('aria-pressed'),'false');assert.match(document.querySelector('#photoReactionStatus').textContent,/plus disponible/);assert.equal(calls.length,requestCount);assert.equal(JSON.stringify(window.callRehearsal()),before);
 }finally{v.dom.window.close()}
});

test('header wallet hides for visitors and separates native access from rehearsal credits',async()=>{
 const guest=await experience(false);try{guest.window.syncPlanBadge();assert.equal(guest.document.querySelector('#headerWallet').hidden,true)}finally{guest.dom.window.close()}
 const v=await experience(true),{window,document}=v;try{window.syncPlanBadge();assert.equal(document.querySelector('#headerWallet').hidden,false);assert.equal(document.querySelector('#headerWallet').dataset.rehearsal,'false');assert.equal(document.querySelector('#headerWallet b'),null);await openThemedTable(window);window.pauseCallClock();window.syncPlanBadge();assert.equal(document.querySelector('#headerWallet').dataset.rehearsal,'true');document.querySelector('#headerWallet').click();assert.match(document.querySelector('#modal').textContent,/Crédits fictifs/);assert.equal(document.querySelectorAll('.wallet-units>div').length,3);document.querySelector('#modal').close();window.setReady(false);window.syncPlanBadge();assert.equal(document.querySelector('#headerWallet').hidden,true)}finally{v.dom.window.close()}
});

test('table capacity bounds the synthetic roster before compatibility filters',async()=>{
 const v=await experience(true),{window}=v;try{for(const capacity of [20,50,100]){const all=window.tableCompatible('all',[],{format:{capacity}});assert.equal(all.length,capacity-1);const filtered=window.tableCompatible('woman',[],{format:{capacity},minAge:18,maxAge:65});assert.ok(filtered.every(p=>all.some(a=>a.id===p.id)&&p.gender==='woman'));}assert.equal(window.MomentoSalon.people.length,120);assert.ok(window.tableCompatible('all',[],{format:{capacity:100}}).some(p=>Number(p.id.slice(5))>18))}finally{v.dom.window.close()}
});

test('whole-room map includes every seat, separates occupancy from compatibility and never books by choosing',async()=>{
 const v=await experience(true),{window,document,calls}=v;try{
 await openThemedTable(window);window.pauseCallClock();assert.equal(document.querySelectorAll('[data-room-seat]').length,20);assert.equal(document.querySelectorAll('.table-map-table').length,10);assert.equal(document.querySelectorAll('[data-seat-state=occupied]').length,12);assert.equal(document.querySelectorAll('[data-seat-state=free]').length,8);assert.match(document.querySelector('#tableRoomCounts').textContent,/12 profils d’essai installés/);assert.match(document.querySelector('#tableCompatibleCount').textContent,/Envies à choisir/);
 const state=JSON.stringify(window.callRehearsal()),wallet=JSON.stringify(window.callWallet()),visits=window.callVisits(),requests=calls.length;
 assert.equal(window.tableChooseSeat(0),false);assert.equal(window.tableChooseSeat(-1),false);assert.equal(window.tableChooseSeat(20),false);assert.equal(window.tableChooseSeat('3'),false);
 assert.equal(window.tableChooseSeat(3),true);assert.equal(document.querySelector('[data-room-seat="3"]').getAttribute('aria-pressed'),'true');assert.match(document.querySelector('#tableSeatStatus').textContent,/table 2, chaise B/);assert.equal(document.querySelectorAll('[data-seat-state=free]').length,7);assert.equal(window.callVisits(),visits);assert.equal(JSON.stringify(window.callRehearsal()),state);assert.equal(JSON.stringify(window.callWallet()),wallet);assert.equal(calls.length,requests);
 const leave=document.querySelector('[data-room-leave]');leave.focus();window.callDemoRefresh();assert.equal(document.activeElement,leave);assert.equal(document.querySelector('[data-room-leave]'),leave);assert.equal(document.querySelector('[data-room-seat="3"]').getAttribute('aria-pressed'),'true');
 window.tableFilter('nonbinary');assert.equal(document.querySelectorAll('[data-seat-state=occupied]').length,12);assert.equal(document.querySelector('[data-room-seat="3"]').getAttribute('aria-pressed'),'true');assert.match(document.querySelector('#tableCompatibleCount').textContent,/2 compatibles/);
 window.tableChooseSeat(4);assert.equal(document.querySelectorAll('[data-seat-state=mine]').length,1);assert.equal(document.querySelector('[data-room-seat="3"]').dataset.seatState,'free');window.tableReleaseSeat();assert.equal(document.querySelectorAll('[data-seat-state=mine]').length,0);assert.equal(window.callVisits(),visits);assert.equal(JSON.stringify(window.callWallet()),wallet);
 }finally{v.dom.window.close()}
});
test('seat keyboard navigation and table selector expose full, partly occupied and free tables without a peer change',async()=>{
 const v=await experience(true),{window,document}=v;try{
 await openThemedTable(window);window.pauseCallClock();const before=window.callRehearsal().personId,first=document.querySelector('[data-room-seat="0"]');first.focus();first.dispatchEvent(new window.KeyboardEvent('keydown',{key:'End',bubbles:true}));assert.equal(document.activeElement.dataset.roomSeat,'19');document.activeElement.dispatchEvent(new window.KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));assert.equal(document.activeElement.dataset.roomSeat,'0');document.activeElement.dispatchEvent(new window.KeyboardEvent('keydown',{key:'ArrowLeft',bubbles:true}));assert.equal(document.activeElement.dataset.roomSeat,'19');document.activeElement.dispatchEvent(new window.KeyboardEvent('keydown',{key:'Home',bubbles:true}));assert.equal(document.activeElement,first);
 const select=document.querySelector('#tableInspectNumber');assert.equal(select.options.length,10);assert.equal(document.querySelectorAll('[data-room-choose]').length,0);select.value='5';select.dispatchEvent(new window.Event('change',{bubbles:true}));assert.equal(document.querySelectorAll('[data-room-choose]').length,2);assert.equal(window.callRehearsal().personId,before);assert.equal(window.callRehearsal().phase,'preview');document.querySelector('[data-room-choose]').click();assert.equal(document.querySelectorAll('[data-seat-state=mine]').length,1);assert.equal(document.activeElement.hasAttribute('data-room-leave'),true);assert.equal(window.callRehearsal().personId,before);
 document.querySelector('[data-room-leave]').click();assert.equal(document.querySelectorAll('[data-seat-state=mine]').length,0);
 await window.go('home');assert.equal(document.querySelector('#tableSeats'),null);await openThemedTable(window);window.pauseCallClock();assert.equal(document.querySelectorAll('[data-seat-state=mine]').length,0);assert.equal(window.callVisits(),0);
 }finally{v.dom.window.close()}
});
test('all capacity maps and seat plans use stable explicit indices, bounded unique occupants and free seats',async()=>{
 const v=await experience(true),{window,document}=v;try{
 for(const capacity of [20,50,100]){const plan=window.tableSeatingPlan(capacity),occupied=plan.filter(s=>s.person);assert.equal(plan.length,capacity);assert.equal(occupied.length,capacity*.6);assert.equal(new Set(occupied.map(s=>s.person.id)).size,occupied.length);assert.equal(plan.every((s,i)=>s.index===i&&s.table===Math.floor(i/2)+1&&s.side===(i%2?'B':'A')),true);assert.equal(plan.some(s=>!s.person),true);const blocked=occupied[0].person.id;assert.equal(window.tableSeatingPlan(capacity,[blocked]).some(s=>s.person?.id===blocked),false);const fragment=document.createElement('div');fragment.innerHTML=window.tableRoomMarkup(capacity);assert.equal(fragment.querySelectorAll('#tableInspectNumber option').length,capacity/2);assert.equal(fragment.querySelector('#tableSeats').dataset.capacity,String(capacity));}
 assert.equal(window.tableSeatingPlan(999).length,20);
 }finally{v.dom.window.close()}
});
test('seat preference cannot modify an active turn or bypass the original start consent',async()=>{
 const v=await experience(true),{window,document}=v;try{
 await openThemedTable(window);window.pauseCallClock();window.tableChooseSeat(3);window.elapseCall(900);assert.equal(window.callRehearsal().phase,'preview');assert.equal(window.callVisits(),0);assert.equal(document.querySelector('#callDemoMic').getAttribute('aria-pressed'),'false');assert.equal(document.querySelector('#callDemoCam').getAttribute('aria-pressed'),'false');window.tableFilter('all');window.callDemoStart();assert.equal(window.callRehearsal().phase,'preview');assert.equal(window.callVisits(),0);assert.equal(document.querySelector('[data-call-wait-arrive]'),null);window.callSessionPeerArrived();assert.equal(window.callRehearsal().phase,'date');const before=JSON.stringify(window.callRehearsal());assert.equal(window.tableChooseSeat(4),false);window.tableReleaseSeat();assert.equal(document.querySelector('[data-room-seat="3"]').dataset.seatState,'mine');assert.equal(JSON.stringify(window.callRehearsal()),before);
 }finally{v.dom.window.close()}
});

test('seat opens a non-modal central conversation window that can minimize without changing consent or devices',async()=>{
 const v=await experience(true),{window,document,calls}=v;try{
 await openThemedTable(window);window.pauseCallClock();const state=JSON.stringify(window.callRehearsal()),wallet=JSON.stringify(window.callWallet()),requests=calls.length;
 const root=document.querySelector('.roundtable-demo'),panel=document.querySelector('#tableCallWindow');assert.equal(root.dataset.callFloating,'false');
 window.tableChooseSeat(3);assert.equal(root.dataset.callFloating,'true');assert.equal(panel.hidden,false);assert.equal(document.querySelector('.table-preparation-panel').open,true);assert.equal(panel.getAttribute('aria-modal'),null);
 document.querySelector('[data-table-call-minimize]').click();assert.equal(panel.hidden,true);assert.equal(document.activeElement,document.querySelector('.member-prepare'));window.callDemoRefresh();assert.equal(panel.hidden,true);
 document.querySelector('.member-prepare').click();assert.equal(panel.hidden,false);assert.equal(document.activeElement,document.querySelector('#tableGender'));
 assert.equal(JSON.stringify(window.callRehearsal()),state);assert.equal(JSON.stringify(window.callWallet()),wallet);assert.equal(calls.length,requests);assert.equal(window.callVisits(),0);assert.equal(document.querySelector('#callDemoCam').getAttribute('aria-pressed'),'false');
 window.elapseCall(900);window.tableFilter('all');window.callDemoStart();assert.equal(document.querySelector('.table-preparation-panel').hidden,true);assert.ok(document.querySelector('[data-call-wait]'));document.querySelector('[data-table-call-minimize]').click();window.callSessionPeerArrived();assert.equal(window.callRehearsal().phase,'date');assert.equal(panel.hidden,true);document.querySelector('[data-table-call-restore]').click();assert.equal(panel.hidden,false);assert.equal(window.callRehearsal().phase,'date');
 await window.go('home');assert.ok(document.querySelector('[data-call-review]'));document.querySelector('[data-review-leave]').click();assert.equal(document.querySelector('#tableCallWindow'),null);assert.equal(document.querySelector('[data-table-call-restore]'),null);
 }finally{v.dom.window.close()}
});

test('admin rehearsal controls restore participant arrival and peer likes with fresh permission',async()=>{
 const v=await experience(true,{},true),{window,document,calls}=v;try{
 await openThemedTable(window);window.pauseCallClock();assert.ok(document.querySelector('[data-call-admin-tools]'));
 const click=async key=>{document.querySelector('[data-admin-call-action="'+key+'"]').click();await new Promise(r=>setTimeout(r,20))};
 await click('arrival');assert.equal(window.callRehearsal().phase,'preview');assert.equal(window.callVisits(),0);
 window.tableFilter('all');await click('start');window.callDemoStart();await click('arrival');assert.equal(window.callRehearsal().phase,'date');window.callDemoLike();await click('like');assert.equal(window.MomentoConversation.matched(window.callRehearsal()),true);assert.ok(calls.filter(p=>p==='/api/service/admin/test-access').length>=4);
 const before=JSON.stringify(window.callRehearsal()),fetch=window.fetch;window.fetch=(path,options)=>path==='/api/service/admin/test-access'?Promise.resolve(Response.json({error:'admin_required'},{status:403})):fetch(path,options);await click('unlike');assert.equal(JSON.stringify(window.callRehearsal()),before);assert.match(document.querySelector('[data-admin-call-status]').textContent,/refusé/);
 }finally{v.dom.window.close()}
 const ordinary=await experience(true);try{await openThemedTable(ordinary.window);assert.equal(ordinary.document.querySelector('[data-call-admin-tools]'),null)}finally{ordinary.dom.window.close()}
});

test('waiting presence survives refresh without remount and expires cleanly without an entry',async()=>{
 const v=await experience(true),{window,document}=v;try{
 await scheduledTable(window);window.pauseCallClock();window.tableFilter('all');window.elapseCall(900,false);window.callDemoStart();const wait=document.querySelector('[data-call-wait]');assert.ok(wait);window.callDemoRefresh();assert.equal(document.querySelector('[data-call-wait]'),wait);assert.equal(window.callVisits(),0);
 window.elapseCall(10000);assert.equal(document.querySelector('[data-call-wait]'),null);assert.equal(window.callVisits(),0);window.callSessionPeerArrived();assert.equal(window.callRehearsal().phase,'preview');assert.equal(window.callVisits(),0);assert.match(document.querySelector('#tablePreferenceError').textContent,/terminé/);
 }finally{v.dom.window.close()}
});

test('a delayed admin arrival cannot affect a departed rehearsal',async()=>{
 const v=await experience(true,{},true),{window,document}=v;try{
 await openThemedTable(window);window.pauseCallClock();window.tableFilter('all');window.elapseCall(900,false);window.callDemoStart();let resolve;const fetch=window.fetch;window.fetch=(path,options)=>path==='/api/service/admin/test-access'?new Promise(r=>resolve=r):fetch(path,options);
 document.querySelector('[data-admin-call-action="arrival"]').click();await window.go('home');document.querySelector('[data-review-leave]')?.click();await openThemedTable(window);window.pauseCallClock();const state=JSON.stringify(window.callRehearsal());resolve(Response.json({simulationOnly:true,unlimitedCredits:true,realSessions:false,paymentsEnabled:false}));await new Promise(r=>setTimeout(r,20));assert.equal(JSON.stringify(window.callRehearsal()),state);assert.equal(window.callVisits(),0);assert.equal(document.querySelector('[data-call-wait]'),null);
 }finally{v.dom.window.close()}
});

test('restarting a table requires a fresh participant arrival',async()=>{
 const v=await experience(true),{window,document}=v;try{
 await openThemedTable(window);window.pauseCallClock();window.tableFilter('all');window.elapseCall(900,false);window.callDemoStart();window.callSessionPeerArrived();assert.equal(window.callRehearsal().phase,'date');window.callRehearsal().phase='ended';window.tableRestart();assert.equal(window.callRehearsal().phase,'preview');window.callDemoStart();assert.equal(window.callRehearsal().phase,'preview');assert.ok(document.querySelector('[data-call-wait]'));window.callSessionPeerArrived();assert.equal(window.callRehearsal().phase,'date');
 }finally{v.dom.window.close()}
});

test('a confirmed renewal adds time immediately and automatic rotation waits for the updated deadline',async()=>{
 const v=await experience(true),{window,document}=v;try{
 openCallWithChoices(window);window.pauseCallClock();window.callDemoStart();window.callSessionPeerArrived();window.callDemoLike();window.callDemoPeerLike(true);window.setCallCredit(3);window.callDemoRequest('continue');window.callDemoSendExtension();window.callDemoSimulateExtensionAnswer(true);const state=window.callRehearsal(),first=state.personId,end=state.endsAt;
 window.callDemoRequest('continue');assert.match(document.querySelector('#callMomentPanel').textContent,/sans nouvelle demande/);window.callDemoSendExtension();assert.equal(state.endsAt,end+180000);assert.equal(state.records[first].requests.continue.status,'done');assert.equal(window.callWallet().videoCredits,1);window.callDemoSendExtension();assert.equal(window.callWallet().videoCredits,1);
 window.elapseCall(181);assert.equal(state.personId,first);window.elapseCall(180);assert.notEqual(state.personId,first);assert.equal(state.phase,'date');assert.equal(window.callWallet().videoCredits,1);
 }finally{v.dom.window.close()}
});

test('friend invitation is available without a match and remains pending until the simulated recipient answers',async()=>{
 const v=await experience(true),{window,document}=v;try{
 openCallWithChoices(window);window.pauseCallClock();window.callDemoStart();window.callSessionPeerArrived();window.setCallCredit(1);const friend=[...document.querySelectorAll('#callDemoNextActions button')].find(b=>b.textContent.includes('Ajouter en ami'));assert.equal(friend.disabled,false);assert.match(friend.getAttribute('onclick'),/callDemoRequest\('friend'\)/);window.callDemoRequest('friend');const state=window.callRehearsal(),record=state.records[state.personId],token=record.requests.friend.token;assert.equal(record.friend,false);assert.equal(window.callWallet().videoCredits,1);assert.equal(record.requests.friend.status,'pending');window.callDemoReply('friend',token,true);assert.equal(record.friend,false);window.callDemoCommit('friend',token);assert.equal(record.friend,true);assert.equal(window.callWallet().videoCredits,0);assert.equal(window.MomentoConversation.matched(state),false);
 }finally{v.dom.window.close()}
});

test('profile enrollment ignores duplicate submits and cannot navigate after its form was replaced',async()=>{
 const v=await experience('incomplete'),{window,document}=v;let finish,writes=0;
 window.fetch=(path,options)=>{assert.equal(path,'/api/me');assert.equal(options.method,'POST');writes++;return new Promise(resolve=>finish=resolve)};
 const form=document.querySelector('#enrollForm');form.elements.name.value='Fixture';form.elements.age.value='28';form.elements.city.value='Paris';form.elements.adultConfirmed.checked=form.elements.storageConsent.checked=true;
 const a=form.onsubmit({preventDefault(){},currentTarget:form});await form.onsubmit({preventDefault(){},currentTarget:form});assert.equal(writes,1);await window.go('home');const before=document.querySelector('#app').innerHTML;finish(Response.json({profile:{name:'Fixture',age:28,city:'Paris'}}));await a;assert.equal(document.querySelector('#app').innerHTML,before);assert.equal(window.ready(),false);v.dom.window.close();
});
test('account replies after logout cannot restore a profile or mutate a new authentication screen',async()=>{
 const v=await experience(true),{window}=v;let finish;window.fetch=()=>new Promise(resolve=>finish=resolve);
 const read=window.accountRequest();window.clearLocalBeforeLogout();finish(Response.json({profile:{name:'Old fixture'}}));await assert.rejects(read,{name:'AbortError'});assert.equal(window.ready(),false);v.dom.window.close();
});
test('profile editing serializes submissions and leaves the current page after a late save',async()=>{
 const v=await experience(true),{window,document}=v;await window.go('profile');let finish,writes=0;
 const read=window.fetch;
 window.fetch=(path,options)=>{if(path!=='/api/me')return read(path,options);writes++;return new Promise(resolve=>finish=resolve)};
 const form=document.querySelector('#profileForm');const a=form.onsubmit({preventDefault(){},currentTarget:form});await form.onsubmit({preventDefault(){},currentTarget:form});assert.equal(writes,1);await window.go('home');const before=document.querySelector('#app').innerHTML;finish(Response.json({profile:{name:'Saved fixture',age:29,city:'Paris'}}));await a;assert.equal(document.querySelector('#app').innerHTML,before);v.dom.window.close();
});
test('leaving the sign-in page clears a revealed password before the form detaches',async()=>{
 const v=await experience(false,{email:true,emailSignup:true}),{window,document}=v;window.go('signin');const input=document.querySelector('#authEmailPassword');input.value='Fixture secret';document.querySelector('#authShowPassword').click();window.go('home');assert.equal(input.value,'');assert.equal(input.type,'password');v.dom.window.close();
});

test('account bootstrap ending after logout cannot sign the visitor back in locally',async()=>{
 const v=await experience(true),{window,document}=v;let finish;window.fetch=async path=>path==='/api/auth/config'?Response.json({mode:'supabase',configured:true,providers:[],email:true,emailSignup:true}):new Promise(resolve=>finish=resolve);
 const initializing=window.initAccount();await new Promise(resolve=>setImmediate(resolve));window.clearLocalBeforeLogout();await window.go('home');const before=document.querySelector('#app').innerHTML;finish(Response.json({accountRef:'qa-only',persistence:'supabase',profile:{name:'Old fixture',age:29,city:'Paris'}}));await initializing;assert.equal(window.ready(),false);assert.equal(document.querySelector('#app').innerHTML,before);v.dom.window.close();
});

test('discovery navigation buttons work without HTML event handlers and keep account gates',async()=>{
 const v=await experience(false,{email:true,emailSignup:true}),{window,document}=v;
 try{
  const buttons=()=>[...document.querySelectorAll('#app [data-discovery-page],#app [data-discovery-action]')];
  assert.ok(buttons().length>=5);assert.ok(buttons().every(b=>!b.hasAttribute('onclick')));
  document.querySelector('.home-hero [data-discovery-page="concept"] span').click();
  assert.equal(window.route(),'concept');
  document.querySelector('.home-view-tabs [data-discovery-page="plans"]').click();
  assert.equal(window.route(),'plans');assert.ok(buttons().every(b=>!b.hasAttribute('onclick')));
  document.querySelector('[data-discovery-page="shop"]').click();
  assert.ok(document.querySelector('#authEmailForm'),'shop still requires a member account');
  await window.go('home');document.querySelector('[data-discovery-action="account"]').click();
  assert.equal(document.querySelector('#authEmailSubmit').textContent,'Créer mon compte');
 }finally{v.dom.window.close()}
});

test('discovery actions capture their destination and ignore detached, hidden and disabled buttons',async()=>{
 const v=await experience(),{window,document}=v;
 try{
  const concept=document.querySelector('.home-hero [data-discovery-page="concept"]');
  concept.dataset.discoveryPage='admin';concept.click();assert.equal(window.route(),'concept');
  await window.go('home');concept.click();assert.equal(window.route(),'home','old button is detached');
  const plans=document.querySelector('[data-discovery-page="plans"]');
  plans.hidden=true;plans.click();assert.equal(window.route(),'home');plans.hidden=false;
  plans.disabled=true;plans.dispatchEvent(new window.MouseEvent('click'));assert.equal(window.route(),'home');plans.disabled=false;
  const fake=document.createElement('button');fake.dataset.discoveryAction='constructor';document.querySelector('#app').append(fake);window.bindDiscoveryActions();fake.click();assert.equal(window.route(),'home');
  let hits=0;window.go=()=>hits++;window.bindDiscoveryActions();window.bindDiscoveryActions();plans.click();assert.equal(hits,1);
 }finally{v.dom.window.close()}
});

test('secondary discovery views and unavailable privacy document retain bound navigation',async()=>{
 const v=await experience(),{window,document}=v;
 try{
  await window.go('dates');document.querySelector('[data-discovery-page="audit"]').click();assert.equal(window.route(),'audit');
  document.querySelector('[data-discovery-page="home"]').click();assert.equal(window.route(),'home');
  window.renderPreparedPage('matches');document.querySelector('[data-discovery-page="home"]').click();assert.equal(window.route(),'home');
  const old=window.fetch;let attempts=0;
  window.fetch=(url,options)=>url==='/confidentialite.html'?(attempts++,Promise.reject(Error('offline'))):old(url,options);
  await window.go('privacy');await new Promise(r=>setImmediate(r));
  const retry=document.querySelector('[data-discovery-page="privacy"]');assert.ok(retry);assert.equal(retry.hasAttribute('onclick'),false);
  retry.click();await new Promise(r=>setImmediate(r));assert.equal(attempts,2);
 }finally{v.dom.window.close()}
});

test('privacy anchors scroll only the app and ignore hidden targets and obsolete panels',async()=>{
 const v=await experience(false,{},false,'#confidentialite'),{window,document}=v;
 try{
  const app=document.querySelector('#app'),panel=app.querySelector('.privacy-panel'),link=panel.querySelector('.legal-nav a'),target=panel.querySelector(link.getAttribute('href')),back=panel.querySelector('a[href="/"]');
  let ancestorScroll=0;window.HTMLElement.prototype.scrollIntoView=()=>ancestorScroll++;
  app.scrollTop=100;app.getBoundingClientRect=()=>({top:80});target.getBoundingClientRect=()=>({top:320});
  link.focus();link.click();assert.equal(app.scrollTop,324);assert.equal(document.activeElement,link);assert.equal(ancestorScroll,0);assert.equal(window.location.hash,'#confidentialite');
  target.hidden=true;link.click();assert.equal(app.scrollTop,324);target.hidden=false;
  link.setAttribute('href','#outside');link.click();assert.equal(app.scrollTop,548,'destination is captured at render time');
  await window.go('concept');app.scrollTop=75;link.click();back.click();assert.equal(app.scrollTop,75);assert.equal(document.body.dataset.page,'concept');
  app.append(panel);link.click();back.click();assert.equal(app.scrollTop,75);assert.equal(document.body.dataset.page,'concept');
 }finally{v.dom.window.close()}
});

test('share operations ignore late completion, stale controls and double clicks',async()=>{
 const v=await experience(true),{window,document}=v;
 const room={id:'00000000-0000-4000-8000-000000000001',title:'Voyages',theme:'travel',status:'published',opensAt:new Date(Date.now()+86400000).toISOString(),capacity:20,women:0,men:0,waiting:0,shareCode:'00000000-0000-4000-8000-000000000002'};
 const fetch=window.fetch;window.fetch=(path,options)=>path==='/api/service/hosted'?Promise.resolve(Response.json({rooms:[room]})):fetch(path,options);
 let pending,requests=0;const operation=()=>{requests++;return new Promise((resolve,reject)=>{pending={resolve,reject}})};
 window.navigator.share=operation;Object.defineProperty(window.navigator,'clipboard',{value:{writeText:operation}});
 const tick=()=>new Promise(resolve=>setTimeout(resolve,0));
 try{
  await window.go('hosted');
  for(const [action,outcome] of [['copy','resolve'],['copy','reject'],['native','reject']]){
   window.hostedShare(room.id);const old=document.querySelector('.hosted-share'),button=old.querySelector('[data-hosted-share="'+action+'"]'),before=requests;
   assert.equal(old.querySelector('[onclick]'),null);button.click();button.click();assert.equal(requests,before+1);
   const first=pending;window.hostedShare(room.id);const current=document.querySelector('.hosted-share');current.querySelector('[data-hosted-share="copy"]').click();assert.equal(requests,before+2);
   first[outcome](new Error('unavailable'));await tick();assert.equal(current.querySelector('[role=status]').textContent,'');assert.equal(current.querySelector('button').disabled,true);assert.notEqual(document.activeElement,current.querySelector('input'));
   button.disabled=false;button.click();assert.equal(requests,before+2);
   pending.resolve();await tick();assert.equal(current.querySelector('[role=status]').textContent,'Lien copié.');assert.equal(current.querySelector('button').disabled,false);
  }
  window.hostedShare(room.id);const button=document.querySelector('[data-hosted-share="copy"]'),before=requests;document.querySelector('#modal').close();button.click();assert.equal(requests,before);
  document.querySelector('#modal').showModal();button.click();assert.equal(requests,before);
  window.hostedShare(room.id);const stale=document.querySelector('[data-hosted-share="copy"]');window.setReady(false);stale.click();assert.equal(requests,before);
 }finally{v.dom.window.close()}
});

test('copy failure selects only its current link and native cancellation stays silent',async()=>{
 const v=await experience(true),{window,document}=v;
 const room={id:'00000000-0000-4000-8000-000000000001',title:'Voyages',theme:'travel',status:'published',opensAt:new Date(Date.now()+86400000).toISOString(),capacity:20,women:0,men:0,waiting:0,shareCode:'00000000-0000-4000-8000-000000000002'};
 const fetch=window.fetch;window.fetch=(path,options)=>path==='/api/service/hosted'?Promise.resolve(Response.json({rooms:[room]})):fetch(path,options);
 window.navigator.share=async()=>{throw new window.DOMException('Cancelled','AbortError')};Object.defineProperty(window.navigator,'clipboard',{value:{writeText:async()=>{throw Error('Denied')}}});
 try{await window.go('hosted');window.hostedShare(room.id);document.querySelector('[data-hosted-share="native"]').click();await new Promise(resolve=>setTimeout(resolve,0));assert.equal(document.querySelector('#hostedShareStatus').textContent,'');document.querySelector('[data-hosted-share="copy"]').click();await new Promise(resolve=>setTimeout(resolve,0));const input=document.querySelector('#hostedShareLink');assert.equal(document.activeElement,input);assert.equal(input.selectionEnd,input.value.length);assert.match(document.querySelector('#hostedShareStatus').textContent,/sélectionné/)}finally{v.dom.window.close()}
});


test('simple member navigation keeps essentials first and secondary routes accessible',async()=>{
 const v=await experience(true);try{const {document,window}=v,nav=document.querySelector('.sidebar-nav');
 assert.deepEqual([...nav.querySelectorAll('[data-page]')].filter(el=>!el.closest('details')&&!el.closest('[hidden]')).map(el=>el.dataset.page),['home','salon','friends']);
 assert.equal(nav.querySelector('.sidebar-more').open,false);
 await window.go('friends');assert.equal(document.querySelector('#shellPageLabel').textContent,'Rencontres');assert.match(document.querySelector('#communityContent').textContent,/Voir mes invitations/);
 await window.go('hosted');assert.equal(nav.querySelector('.sidebar-more').open,true);
 assert.equal(nav.querySelector('[data-discovery-nav]').hidden,true);
 assert.equal(nav.querySelector('[data-page="videos"],[data-page="profile"]'),null);
 assert.ok(document.querySelector('.header-actions [data-page="profile"]'));
 const original=window.fetch;for(const [status,label,role] of [[{premium:true,moderator:true},'Mes extras','Modération'],[{premium:false,admin:true},'Premium et extras','Administration'],[{premium:false},'Premium et extras',null]]){
 window.fetch=(path,opt)=>path==='/api/service/status'?Promise.resolve(Response.json(status)):original(path,opt);await window.go('salon');
 assert.equal(nav.querySelector('[data-plan-nav-label]').textContent,label);assert.equal(nav.querySelector('[data-admin-nav]').hidden,!role);if(role)assert.equal(nav.querySelector('[data-role-nav-label]').textContent,role);
 }
 }finally{v.dom.window.close()}
});
test('salon preparation is immediately available without selecting an illustrative seat',async()=>{
 const v=await experience(true);try{const {document,window}=v;openThemedTable(window);window.pauseCallClock();
 assert.equal(document.querySelector('.table-preparation-panel').open,true);
 assert.equal(document.querySelector('.table-optional-room').open,false);
 assert.equal(document.querySelector('.table-layout').firstElementChild.className,'table-call-column');
 assert.equal(document.querySelector('.call-display-options').open,false);
 window.elapseCall(900);window.tableFilter('all');window.callDemoStart();window.callSessionPeerArrived();
 assert.equal(window.callRehearsal().phase,'date');
 const person=window.callRehearsal().personId;window.callDemoLike();assert.equal(window.callRehearsal().personId,person);
 assert.equal(document.querySelector('.conversation-pass span').textContent,'Passer');
 assert.match(document.querySelector('.call-end').textContent,/Quitter le salon/);
 }finally{v.dom.window.close()}
});

test('a local rehearsal can simulate arrival without admin access and rejects stale arrival controls',async()=>{
 const v=await experience(true);try{const {document,window,calls}=v;openThemedTable(window);window.pauseCallClock();window.elapseCall(900);window.tableFilter('all');window.callDemoStart();
 const arrival=document.querySelector('[data-local-peer-arrival]');assert.ok(arrival);const before=calls.length;arrival.click();assert.equal(window.callRehearsal().phase,'date');assert.equal(calls.length,before);
 window.go('home');document.querySelector('[data-review-leave]')?.click();openThemedTable(window);window.pauseCallClock();arrival.click();assert.equal(window.callRehearsal().phase,'preview');assert.equal(document.querySelector('.conversation-view').hidden,true);
 }finally{v.dom.window.close()}
});

test('homepage explains the encounter flow without fake presence or device activation',async()=>{
 const v=await experience(false,{email:true,emailSignup:true});try{const {document,window,calls}=v;
 assert.equal(document.querySelectorAll('.home-entry-steps li').length,3);assert.equal(document.querySelector('.home-film img').getAttribute('src'),'/home-lounge.jpg');
 assert.match(document.querySelector('.home-entry-availability').textContent,/Démo disponible/);assert.match(document.querySelector('.home-entry-illustration').textContent,/aucun appel/);
 assert.equal(document.querySelector('.home-entry video').getAttribute('data-src'),'/home-lounge.mp4');assert.equal(calls.some(p=>p.includes('/rooms/enter')),false);
 document.querySelector('[data-discovery-action=account]').click();assert.equal(document.querySelector('#authEmailSubmit').textContent,'Créer mon compte');
 }finally{v.dom.window.close()}
});

test('free members reach functional fictional purchases directly without payment API',async()=>{
 const v=await experience(true);try{await v.window.go('shop');assert.ok(v.document.querySelector('#salonContent'));v.window.salonBuyReview('entry');v.document.querySelector('#shopTerms').checked=true;v.window.salonConfirmPurchase();assert.equal(v.window.callWallet().entryCredits,1);assert.equal(v.window.callWallet().orders.length,1);assert.equal(v.calls.some(p=>/checkout|shop-test/.test(p)),false);assert.match(v.document.querySelector('#app').textContent,/Aucun débit/)}finally{v.dom.window.close()}
});
test('chosen room bar persists on navigation, expires and clears at logout',async()=>{
 const v=await experience(true);try{let actions=0,now=Date.now();v.window.selectedRoomBar({title:'<b>Salon</b>',opensAt:now+60000,closesAt:now+120000},()=>actions++,{demo:true,now:()=>now,participants:()=>8});const button=v.document.querySelector('[data-room-join]');assert.match(v.document.querySelector('[data-room-countdown]').textContent,/1 min/);assert.match(v.document.querySelector('[data-demo-participants]').textContent,/8 profils fictifs/);assert.equal(v.document.querySelector('#selectedRoomBar strong').textContent,'<b>Salon</b>');button.click();assert.equal(actions,1);now+=120000;button.click();assert.equal(actions,1);assert.equal(button.disabled,true);v.window.go('home');assert.ok(v.document.querySelector('#selectedRoomBar'));button.click();assert.equal(actions,1);v.window.clearLocalBeforeLogout();assert.equal(v.document.querySelector('#selectedRoomBar'),null);v.window.setReady(true);v.window.selectedRoomBar({id:'00000000-0000-4000-8000-000000000002',title:'Réel',opensAt:Date.now()-1000,closesAt:Date.now()+100000},null);assert.equal(v.document.querySelector('[data-room-join]').disabled,true)}finally{v.dom.window.close()}
});
test('modern filters retain native radio selection and reset semantics',async()=>{
 const v=await experience(true);try{await v.window.go('salon');const f=v.document.querySelector('#communityFilters');assert.ok(f);const audio=f.querySelector('[name=mode][value=audio]');audio.checked=true;assert.equal(new v.window.FormData(f).get('mode'),'audio');f.reset();assert.equal(new v.window.FormData(f).get('mode'),'');assert.equal(f.querySelector('details').open,false)}finally{v.dom.window.close()}
});
test('home explains the room, private pair and next rotation without fabricated presence',async()=>{
 const v=await experience();try{const video=v.document.querySelector('.home-cinema video');assert.ok(video.loop&&video.hasAttribute('muted')&&video.hasAttribute('playsinline'));assert.equal(video.preload,'none');assert.match(v.document.querySelector('.home-entry-illustration').textContent,/aucun appel/)}finally{v.dom.window.close()}
});

test('my rooms foregrounds joined reservations and keeps creation separate',async()=>{
 const v=await experience(true);try{await v.window.go('hosted');await new Promise(r=>setTimeout(r,0));assert.equal(v.document.querySelector('#app>section h1').textContent,'Salons rejoints');assert.match(v.document.querySelector('[data-joined-list]').textContent,/Aucune réservation/);assert.equal(v.document.querySelector('#hostedCreatedSection').open,false);assert.ok(v.document.querySelector('#hostedForm'));assert.ok(v.calls.includes('/api/service/hosted/joined'))}finally{v.dom.window.close()}
});

test('selected room stays across public and member pages and returns without admission',async()=>{
 const v=await experience(true);try{let returns=0;v.window.selectedRoomBar({title:'Mon salon',opensAt:Date.now()+60000,closesAt:Date.now()+3600000},()=>returns++);const bar=v.document.querySelector('#selectedRoomBar');for(const page of ['home','concept','plans','profile']){await v.window.go(page);assert.equal(v.document.querySelector('#selectedRoomBar'),bar);bar.querySelector('button').click()}assert.equal(returns,4);v.window.clearLocalBeforeLogout();assert.equal(v.document.querySelector('#selectedRoomBar'),null);bar.querySelector('button').click();assert.equal(returns,4)}finally{v.dom.window.close()}
});

test('the pair can keep the same call for over fifteen minutes with separate explicit fictional purchases',async()=>{
 const v=await experience(true),{window:w,document:d}=v;try{
 openCallWithChoices(w);w.pauseCallClock();w.callDemoStart();w.callSessionPeerArrived();w.callDemoLike();w.callDemoPeerLike(true);w.setCallCredit(1);
 w.callDemoRequest('continue');w.callDemoSendExtension();w.callDemoSimulateExtensionAnswer(true);
 const person=w.callRehearsal().personId,originalEnd=w.callRehearsal().endsAt,orders=w.callWallet().orders.length;
 for(let i=0;i<6;i++){
  d.querySelector('[data-moment-action="continue"]').click();
  const confirm=d.querySelector('[data-moment-action="send"]');assert.match(confirm.textContent,/Simuler.*1,90/);assert.equal(w.callWallet().orders.length,orders+i);
  confirm.click();assert.equal(w.callRehearsal().personId,person);assert.equal(w.callRehearsal().endsAt,originalEnd+180000*(i+1));assert.equal(w.callWallet().orders.length,orders+i+1);
 }
 w.callMomentDismiss();w.elapseCall(21*60-29);assert.ok(d.querySelector('[data-moment-action="continue"]'));assert.equal(w.callRehearsal().phase,'continued');
 }finally{v.dom.window.close()}
});
test('room recap separates received requests, refusal and consensual return, and closes at the event deadline',async()=>{
 const v=await experience(true),{window:w,document:d}=v;try{
 await scheduledTable(w);w.pauseCallClock();w.tableFilter('all');w.elapseCall(900,false);w.callDemoStart();w.callSessionPeerArrived();
 const recap=d.querySelector('#tableRecap'),click=action=>recap.querySelector('[data-recap="'+action+'"]').click();
 assert.ok(recap.hidden);for(let i=0;i<20&&w.callRehearsal().phase!=='ended';i++)w.callDemoSwipe('pass');assert.equal(recap.hidden,false);
 const entries=w.callVisits(),balance=w.callWallet().videoCredits;click('requests');assert.match(recap.textContent,/Aucune demande/);click('people');click('simulate');click('decline');assert.match(recap.textContent,/refusée/);assert.equal(w.callRehearsal().phase,'ended');
 click('people');click('simulate');const person=recap.querySelector('[data-recap="accept"]').dataset.peer;click('accept');assert.ok(recap.hidden);assert.equal(w.callRehearsal().phase,'date');assert.equal(w.callRehearsal().personId,person);assert.equal(w.callVisits(),entries);assert.equal(w.callWallet().videoCredits,balance);assert.equal(d.querySelector('#callDemoCam').getAttribute('aria-pressed'),'false');
 w.callDemoSwipe('pass');assert.equal(recap.hidden,false);click('people');click('simulate');w.elapseCall(10000);assert.match(recap.textContent,/Demandes reçues \(0\)/);assert.equal(recap.querySelector('[data-recap="accept"]'),null);
 }finally{v.dom.window.close()}
});
test('declared man on free plan: audio only and a fresh 15-second swipe delay for each partner',async()=>{
 const v=await experience(true,{},false,'',{gender:'man'}),{window:w,document:d}=v;try{
 let clock=1000,devices=0;Object.defineProperty(w.performance,'now',{value:()=>clock});Object.defineProperty(w.navigator,'mediaDevices',{value:{getUserMedia:async()=>{devices++;throw Error('denied')}}});
 openCallWithChoices(w);w.pauseCallClock();w.callDemoStart();w.callSessionPeerArrived();const first=w.callRehearsal().personId;
 assert.equal(d.querySelector('#callDemoMode').value,'audio');assert.ok(d.querySelector('#callDemoCam').disabled);await w.callDemoToggleDevice('video');assert.equal(devices,0);await w.callDemoToggleDevice('audio');assert.equal(devices,1);
 clock+=14999;w.callDemoConfirmSwipe('pass');assert.equal(w.callRehearsal().personId,first);clock++;w.callDemoSwipe('pass');assert.notEqual(w.callRehearsal().personId,first);assert.ok(d.querySelector('.conversation-pass').disabled);
 w.setCallPremium(true);w.callDemoRefresh();assert.equal(d.querySelector('#callDemoCam').disabled,false);assert.equal(d.querySelector('.conversation-pass').disabled,false);
 }finally{v.dom.window.close()}
});
test('call notices distinguish private likes and invitations, and clear at the next duo',async()=>{
 const v=await experience(true),{window:w,document:d}=v;try{
  openCallWithChoices(w);w.pauseCallClock();w.callDemoStart();w.callSessionPeerArrived();
  w.callDemoLike();
  const notice=d.querySelector('.momento-notice[data-kind=like]');assert.ok(notice);assert.equal(notice.querySelector('strong').textContent,'Like privé');assert.ok(notice.querySelector('svg'));assert.match(notice.textContent,/choix reste privé/);
  w.callDemoPeerLike(true);assert.equal(d.querySelector('#callMomentPanel').dataset.kind,'like');assert.ok(d.querySelector('#callMomentPanel .moment-symbol svg'));
  w.callDemoExtensionCompose();w.callDemoSendExtension();assert.equal(d.querySelector('#callMomentPanel').dataset.kind,'request');assert.ok(d.querySelector('.momento-notice[data-kind=request]'));
  w.callDemoConfirmSwipe('pass');assert.equal(d.querySelectorAll('.momento-notice[data-call-notice=true]').length,0);
 }finally{w.close()}
});
test('gift catalogue has free gifts, unique prices and individual previews and confirmations without charges or votes',async()=>{
 const v=await experience(true,{},false,'',{mobile:true}),{window:w,document:d,calls}=v;try{
  await openThemedTable(w);w.pauseCallClock();w.tableFilter('all');const toggle=d.querySelector('.call-reaction-toggle'),tray=d.querySelector('#callReactionTray'),effect=d.querySelector('.call-reaction-effect');
  assert.equal(toggle.hidden,true);w.callDemoStart();w.callSessionPeerArrived();assert.equal(toggle.hidden,false);
  const state=w.callRehearsal(),wallet=w.callWallet(),orders=wallet.orders.length,requests=calls.length,credits=wallet.videoCredits,peer=state.personId,vote=state.records[state.personId].mine;
  let clock=1000;Object.defineProperty(w.performance,'now',{value:()=>clock});
  const click=selector=>tray.querySelector(selector).click();
  toggle.click();assert.equal(tray.hidden,false);assert.equal(tray.querySelectorAll('[data-reaction]').length,3);assert.equal(tray.querySelectorAll('svg').length,3);
  click('[data-reaction=hello]');assert.equal(tray.hidden,true);assert.equal(effect.hidden,false);assert.equal(effect.dataset.gift,'hello');assert.equal(effect.dataset.tier,'free');assert.equal(effect.querySelector('.gift-caption small').textContent,'Réaction d’essai · offerte');
  clock+=1000;toggle.click();click('[data-reaction-tab=signature]');
  const cards=[...tray.querySelectorAll('[data-reaction]')],prices=cards.map(card=>Number(card.dataset.price));assert.equal(cards.length,13);assert.equal(new Set(prices).size,13);assert.deepEqual(prices,[19,29,39,49,69,89,119,149,199,249,349,499,699]);assert.deepEqual([...new Set(cards.map(card=>card.dataset.tier))],['signature','rare','exception']);
  const gradientIds=[...d.querySelectorAll('.call-reaction-toggle svg [id], #callReactionTray svg [id], .call-reaction-effect svg [id]')].map(node=>node.id);assert.equal(new Set(gradientIds).size,gradientIds.length);
  click('[data-reaction=rose]');assert.match(tray.textContent,/0,49\s*€/);assert.match(tray.textContent,/aucun débit ni envoi réel/);assert.equal(effect.dataset.preview,'true');
  click('[data-reaction-back]');assert.equal(tray.querySelectorAll('[data-reaction]').length,13);assert.equal(effect.hidden,true);assert.equal(d.activeElement.dataset.reaction,'rose');
  click('[data-reaction=rose]');click('[data-reaction-preview]');assert.equal(effect.dataset.gift,'rose');assert.equal(effect.dataset.preview,'true');assert.equal(effect.querySelector('.gift-caption small').textContent,'Aperçu sans achat');
  clock+=1000;assert.equal(tray.hidden,false);const confirm=tray.querySelector('[data-reaction-confirm]');confirm.click();confirm.click();assert.equal(tray.hidden,true);assert.equal(effect.dataset.preview,'false');assert.match(effect.querySelector('.gift-caption small').textContent,/0,49\s*€ simulés/);
  clock+=1000;toggle.click();click('[data-reaction=rose]');assert.ok(tray.querySelector('[data-reaction-confirm]'));click('[data-reaction-back]');click('[data-reaction=galaxy]');click('[data-reaction-confirm]');assert.equal(effect.dataset.gift,'galaxy');assert.equal(effect.dataset.tier,'exception');assert.equal(effect.style.getPropertyValue('--gift-duration'),'6s');assert.equal(effect.querySelectorAll('.gift-particles i').length,18);assert.match(effect.querySelector('.gift-caption small').textContent,/6,99\s*€/);
  assert.equal(state.personId,peer);assert.equal(state.records[peer].mine,vote);assert.equal(wallet.orders.length,orders);assert.equal(wallet.videoCredits,credits);assert.equal(calls.length,requests);
  clock+=1000;toggle.click();assert.equal(tray.hidden,false);w.callDemoConfirmSwipe('pass');assert.notEqual(state.personId,peer);assert.equal(tray.hidden,true);assert.equal(effect.hidden,true);
  w.callDemoExit();d.querySelector('[data-review-leave]').click();await new Promise(r=>setTimeout(r,0));assert.equal(d.querySelector('#callReactionTray'),null);assert.equal(w.route(),'salon');
 }finally{w.close()}
});
test('gift browsing previews each price without sending and keeps navigation focus',async()=>{
 const v=await experience(true),{window:w,document:d}=v;try{
  openCallWithChoices(w);w.pauseCallClock();w.callDemoStart();w.callSessionPeerArrived();
  const tray=d.querySelector('#callReactionTray'),effect=d.querySelector('.call-reaction-effect');
  const click=selector=>tray.querySelector(selector).click();
  d.querySelector('.call-reaction-toggle').click();click('[data-reaction-tab=signature]');click('[data-reaction=heart]');
  const stale=tray.querySelector('[data-reaction-confirm]');
  click('[data-step="-1"]');stale.click();
  assert.equal(effect.dataset.gift,'galaxy');assert.equal(effect.dataset.preview,'true');assert.equal(d.activeElement.dataset.step,'-1');
  assert.match(tray.querySelector('[data-reaction-confirm]').textContent,/6,99\s*€/);
  click('[data-step="1"]');assert.equal(effect.dataset.gift,'heart');assert.equal(d.activeElement.dataset.step,'1');
  click('[data-reaction-confirm]');assert.equal(effect.dataset.preview,'false');assert.match(effect.textContent,/0,19\s*€/);
  d.querySelector('.call-reaction-toggle').click();click('[data-reaction=rose]');click('[data-reaction-close]');
  assert.equal(effect.hidden,true);assert.equal(tray.hidden,true);
 }finally{w.close()}
});
test('a stale gift confirmation cannot send to a later encounter and effects close on hidden tabs',async()=>{
 const v=await experience(true),{window:w,document:d}=v;try{
  openCallWithChoices(w);w.pauseCallClock();w.callDemoStart();w.callSessionPeerArrived();
  const toggle=d.querySelector('.call-reaction-toggle'),tray=d.querySelector('#callReactionTray');toggle.click();tray.querySelector('[data-reaction-tab=signature]').click();tray.querySelector('[data-reaction=heart]').click();
  const stale=tray.querySelector('[data-reaction-confirm]');w.callDemoConfirmSwipe('pass');w.callSessionPeerArrived();stale.click();assert.equal(d.querySelector('.call-reaction-effect').hidden,true);toggle.click();tray.querySelector('[data-reaction=heart]').click();assert.ok(tray.querySelector('[data-reaction-confirm]'));
  Object.defineProperty(d,'hidden',{value:true,configurable:true});d.dispatchEvent(new w.Event('visibilitychange'));assert.equal(tray.hidden,true);assert.equal(d.querySelector('.call-reaction-effect').hidden,true);
 }finally{w.close()}
});
test('camera Premium is explained next to the mode before joining, with offers in place',async()=>{
 const v=await experience(true,{},false,'',{gender:'man',mobile:true}),{window:w,document:d,calls}=v;
 try{
  const prompts=localDevicePrompts(w);
  await openThemedTable(w);w.pauseCallClock();w.tableFilter('all');d.querySelector('[data-wish-next]').click();
  const note=d.querySelector('.table-device-preparation #callAccessNote'),mode=d.querySelector('#callDemoMode'),wallet=w.callWallet(),requests=calls.length;
  assert.ok(note&&!note.hidden);assert.match(note.textContent,/Caméra réservée au Premium/);
  assert.equal(mode.value,'audio');assert.equal(mode.options[0].disabled,true);assert.match(mode.options[0].textContent,/Premium/);assert.equal(mode.options[2].disabled,true);
  assert.ok(d.querySelector('[data-check=video]').hidden);
  note.querySelector('[data-access-kind=premium]').click();
  assert.equal(d.querySelectorAll('#modal [data-formula]:enabled').length,3);assert.match(d.querySelector('#modal').textContent,/Caméra et micro/);
  d.querySelector('[data-room-close]').click();
  assert.equal(wallet.orders.length,0);assert.equal(w.callVisits(),0);assert.equal(prompts.length,0);assert.equal(calls.length,requests);assert.equal(w.route(),'table');
  w.callDemoStart();w.callSessionPeerArrived();
  const camera=d.querySelector('#callDemoCam');
  assert.ok(camera.disabled);assert.match(camera.textContent,/CaméraPremium requis/);
  w.setCallPremium(true);w.callDemoRefresh();
  assert.equal(note.hidden,true);assert.equal(camera.disabled,false);assert.equal(mode.options[0].textContent,'Vidéo + audio');assert.equal(mode.options[0].disabled,false);assert.equal(prompts.length,0);
 }finally{w.close()}
});
test('mobile room reserves separate rows for choices, notices and returning to the call',async()=>{
 const v=await experience(true,{},false,'',{mobile:true}),{window:w,document:d}=v;try{
 await openThemedTable(w);w.pauseCallClock();w.tableChooseSeat(3);w.toast('Message du salon');
 const notifications=d.querySelector('.momento-notices');assert.equal(notifications.previousElementSibling.className,'table-call-chrome');
 d.querySelector('[data-table-call-minimize]').click();assert.equal(notifications.previousElementSibling.className,'room-mobile-nav');d.querySelector('[data-table-call-restore]').click();assert.equal(notifications.previousElementSibling.className,'table-call-chrome');
 w.elapseCall(900);w.tableFilter('all');w.callDemoStart();w.callSessionPeerArrived();w.callDemoMomentOpen();assert.equal(d.querySelector('#callDemoStage').nextElementSibling.id,'callMomentPanel');d.querySelector('[data-moment-action="dismiss"]').click();assert.equal(d.querySelector('#callMomentPanel'),null);
 }finally{v.dom.window.close()}
});

test('match popup waits for both votes in either order and stays dismissed',async()=>{
 for(const peerFirst of [true,false]){
  const v=await experience(true),{window,document}=v;
  try{
   openCallWithChoices(window);window.pauseCallClock();window.callDemoStart();window.callSessionPeerArrived();
   const mine=()=>window.callDemoLike(),peer=()=>window.callDemoPeerLike(true);
   (peerFirst?peer:mine)();assert.equal(document.querySelector('#callMomentPanel'),null);
   (peerFirst?mine:peer)();const panel=document.querySelector('#callMomentPanel');
   assert.equal(panel.querySelector('h3').textContent,'C’est un match !');
   assert.match(panel.textContent,/3 minutes en privé/);assert.match(panel.textContent,/devenir amis/);
   assert.equal(window.callWallet().orders.length,0);
   panel.querySelector('[data-moment-action="dismiss"]').click();peer();window.elapseCall(1);
   assert.equal(document.querySelector('#callMomentPanel'),null);
  }finally{v.dom.window.close()}
 }
});

test('nearby rehearsal asks only on click, filters matching fixtures and ignores a forgotten request',async()=>{
 const v=await experience(true),{window:w,document:d}=v;let success,denied,requests=0;
 Object.defineProperty(w.navigator,'geolocation',{value:{getCurrentPosition(ok,fail){success=ok;denied=fail;requests++}}});
 try{
  await openThemedTable(w);w.tableDemoOpen('nearby');w.pauseCallClock();w.tableFilter('all');const count=()=>parseInt(d.querySelector('#tableCompatibleCount').textContent,10);
  assert.equal(requests,0);assert.equal(count(),0);
  const position={coords:{latitude:48.8566,longitude:2.3522,accuracy:50}};
  d.querySelector('[data-nearby-locate]').click();success(position);assert.ok(count()>0&&count()<19);
  const radarMessage=d.querySelector('[data-nearby-status]').textContent;d.querySelector('.theme-preferences input[data-group]').click();assert.equal(d.querySelector('[data-nearby-status]').textContent,radarMessage);
  const radius=d.querySelector('[data-detail=radiusKm]');radius.value='5';radius.dispatchEvent(new w.Event('change'));assert.equal(count(),0);
  d.querySelector('[data-nearby-locate]').click();denied();assert.equal(count(),0);assert.match(d.querySelector('[data-nearby-status]').textContent,/indisponible/);
  d.querySelector('[data-nearby-locate]').click();d.querySelector('[data-nearby-clear]').click();success(position);assert.equal(count(),0);
  d.querySelector('[data-nearby-locate]').click();success({coords:{latitude:-40,longitude:172,accuracy:50}});assert.equal(count(),0);
  d.querySelector('[data-nearby-locate]').click();w.elapseCall(10000);success(position);assert.equal(count(),0);
  assert.ok(!JSON.stringify(w.localStorage).includes('48.8566'));
 }finally{v.dom.window.close()}
});

test('returning to sign-in or registration keeps a server-confirmed profile out of enrollment',async()=>{
 for(const [hash,link] of [['#connexion','signin'],['#inscription','signup']]){
  const v=await experience(true,{},false,hash);
  try{
   assert.equal(v.window.ready(),true);
   assert.equal(v.document.querySelector('#enrollForm'),null);
   await v.window.openAccount(link);
   assert.equal(v.window.ready(),true);
   assert.equal(v.document.querySelector('#enrollName'),null);
   assert.equal(v.document.querySelector('#authEmailForm'),null);
  }finally{v.dom.window.close()}
 }
 const v=await experience('incomplete',{},false,'#connexion');
 try{assert.ok(v.document.querySelector('#enrollForm'));assert.equal(v.window.ready(),false)}finally{v.dom.window.close()}
});

test('late thematic arrival has twelve named sign illustrations and can position or expand the rehearsal',async()=>{
 const v=await experience(true),{window:w,document:d}=v;
 try{await openThemedTable(w,'2026-12-03T20:49:59Z');w.tableDemoOpen('astrology');w.pauseCallClock();
 const marks=[...d.querySelectorAll('.zodiac-art')];assert.equal(marks.length,12);assert.equal(new Set(marks.map(m=>m.querySelector('path').getAttribute('d'))).size,12);assert.equal(marks[0].parentNode.textContent,'Bélier');
 w.tableFilter('all');w.callDemoStart();w.callSessionPeerArrived();assert.equal(w.callRehearsal().phase,'date');
 const view=d.querySelector('.conversation-view'),corner=view.querySelector('[aria-label="Placer ma miniature"]');corner.value='bl';w.callPlacePreview(corner);assert.equal(view.dataset.corner,'bl');assert.equal(view.dataset.layout,'pip');
 await w.callExpand(view.querySelector('[data-call-expand]'));assert.ok(view.classList.contains('call-expanded'));w.callCleanupLayout();assert.ok(!view.classList.contains('call-expanded'));
 }finally{v.dom.window.close()}
});


test('a duo shows the peer favorite first, lets me switch and resets on the next turn',async()=>{
 const v=await experience(true),{window:w,document:d}=v;
 try{await openThemedTable(w);w.tableDemoOpen('music');w.pauseCallClock();
  assert.equal(d.querySelector('[data-detail=track]'),null);
  const fallback=w.fetch,id='1234567890123456789012';w.fetch=(path,opts)=>path==='/api/spotify/likes'?Promise.resolve(Response.json({items:[{id,name:'Mon titre',artists:'Mon artiste'}]})):fallback(path,opts);
  const picker=d.querySelector('.vibe-spotify');assert.ok(!picker.closest('.theme-preferences'));picker.open=true;
  assert.equal(d.querySelector('.table-preflight-footer .primary').disabled,true);
  const manual=picker.querySelector('[data-spotify-manual]');
  picker.querySelector('[data-song-link]').click();manual.value='https://open.spotify.com/track/'+id;
  picker.querySelector('[data-spotify-use]').click();
  assert.equal(picker.querySelector('.spotify-track-card a').href,'https://open.spotify.com/track/'+id);
  assert.equal(d.querySelector('.table-preflight-footer .primary').disabled,true);
  picker.open=true;picker.querySelector('[data-spotify-manual-card] > button').click();
  const load=async()=>{picker.querySelector('[data-spotify-load]').click();await new Promise(r=>setImmediate(r))};
  await load();picker.querySelector('[data-song-id]').click();
  assert.equal(picker.open,false);assert.equal(d.activeElement,picker.querySelector('summary'));
  picker.open=true;await load();assert.equal(picker.querySelector('[data-song-id][aria-pressed=true]').dataset.songId,id);
  picker.querySelector('[data-library-close]').click();
  const card=d.querySelector('.conversation-view .table-call-spotify');assert.equal(card.hidden,true);
  const tastes=d.querySelector('.theme-preferences');
  tastes.querySelector('input[value="Pop"]').click();tastes.querySelector('[data-clear]').click();
  tastes.querySelector('input[value="Jazz / Soul"]').click();
  w.tableFilter('all');w.callDemoStart();w.callSessionPeerArrived();
  assert.equal(card.hidden,false);assert.equal(d.querySelector('.table-theme-moment').open,false);assert.equal(d.querySelector('.table-theme-moment audio, .table-theme-moment .vibe-track'),null);assert.equal(card.querySelectorAll('a').length,1);const source=d.querySelector('.music-source'),switcher=source.querySelector('button');
  assert.ok(source.textContent.includes(d.querySelector('#callDemoName').textContent));
  assert.equal(switcher.textContent,'Mon titre');
  const peerFrame=card.querySelector('iframe');assert.ok(peerFrame);assert.ok(!peerFrame.src.endsWith(id));
  switcher.click();assert.equal(peerFrame.isConnected,false);
  assert.equal(card.querySelector('.song-title strong').textContent,'Mon titre');assert.equal(card.querySelector('.song-title small').textContent,'Mon artiste');
  assert.match(d.querySelector('.table-theme-moment p').textContent,/Jazz \/ Soul/);
  const link=card.querySelector('a');assert.equal(link.href,'https://open.spotify.com/track/'+id);
  const before=w.location.href,share=card.querySelector('.spotify-share');
  w.open=()=>{throw Error('unexpected popup')};
  assert.ok(card.querySelector('iframe'));
  const frame=card.querySelector('iframe');
  assert.equal(frame.src,'https://open.spotify.com/embed/track/'+id);
  assert.equal(frame.getAttribute('allow'),'encrypted-media');assert.equal(frame.getAttribute('referrerpolicy'),'no-referrer');
  assert.equal(w.location.href,before);assert.equal(w.callRehearsal().phase,'date');
  share.focus();w.elapseCall(2);assert.equal(d.activeElement,share);assert.equal(card.querySelector('iframe'),frame);
  w.callDemoConfirmSwipe('pass');assert.equal(frame.isConnected,false);
  w.callSessionPeerArrived();assert.equal(switcher.textContent,'Mon titre');
  assert.ok(!card.querySelector('iframe').src.endsWith(id));

 }finally{v.dom.window.close()}
});

test('thematic rehearsal is open around the clock, including midnight and clock changes',async()=>{
 for(const at of ['2026-03-29T00:30Z','2026-10-25T00:30Z','2026-12-08T16:59Z','2026-12-08T20:59Z','2026-12-08T23:15Z']){
  const v=await experience(true),w=v.window;
  try{
   await openThemedTable(w,at);w.pauseCallClock();
   assert.match(v.document.querySelector('.table-event-info h2').textContent,/24 h\/24/);
   assert.equal(w.callRehearsal().windowEndsAt,null);
   assert.equal(w.callVisits(),0);
   w.tableFilter('all');w.callDemoStart();w.callSessionPeerArrived();
   assert.equal(w.callVisits(),1);assert.equal(w.callRehearsal().phase,'date');
   w.elapseCall(61);assert.equal(w.callRehearsal().phase,'date');
  }finally{v.dom.window.close()}
 }
 const guest=await experience(false);
 try{await guest.window.go('tablePreview');assert.match(guest.document.querySelector('.table-public-heading').textContent,/24 h\/24/)}finally{guest.dom.window.close()}
});

test('a member-created scheduled room still refuses late entry and partial last rounds',async()=>{
 const v=await experience(true),w=v.window;
 try{
  await scheduledTable(w);w.pauseCallClock();w.elapseCall(4190,false);w.tableFilter('all');w.callDemoStart();w.callSessionPeerArrived();
  assert.equal(w.callVisits(),0);assert.match(v.document.querySelector('#tablePreferenceError').textContent,/complet/);
  w.elapseCall(11);assert.equal(v.document.querySelector('.wish-ended').hidden,false);
 }finally{v.dom.window.close()}
});

test('in-call deck reveals fictional photos on demand and relocks when Premium ends',async()=>{
 const v=await experience(true),{window:w,document:d}=v;try{
  await openThemedTable(w);w.pauseCallClock();w.tableFilter('all');w.callDemoStart();w.callSessionPeerArrived();
  const deck=d.querySelector('#encounterDeck'),peer=w.callRehearsal().personId;
  assert.equal(deck.hidden,false);assert.ok(deck.querySelector('.left'));assert.ok(deck.querySelector('button.left'));
  assert.ok([...deck.querySelectorAll('img')].every(i=>i.getAttribute('src')==='/profile-locked.svg'));
  deck.querySelector('button.left').click();
  assert.match(d.querySelector('#modal').textContent,/Découvrir Premium/);
  assert.equal(w.callRehearsal().personId,peer);d.querySelector('#modal').close();
  w.setCallPremium(true);w.callDemoRefresh();deck.querySelector('button.center').click();
  assert.match(deck.querySelector('.center img').src,/home-portrait-/);assert.equal(w.callRehearsal().personId,peer);
  w.setCallPremium(false);w.callDemoRefresh();assert.equal(deck.querySelector('.revealed'),null);assert.ok(deck.querySelector('button.left'));
  w.setCallPremium(true);w.callDemoRefresh();const card=deck.querySelector('.center');
  card.dispatchEvent(new w.MouseEvent('pointerdown',{bubbles:true,clientX:160,clientY:100}));
  card.dispatchEvent(new w.MouseEvent('pointerup',{bubbles:true,clientX:60,clientY:102}));
  assert.notEqual(w.callRehearsal().personId,peer);assert.equal(deck.querySelector('.revealed'),null);
 }finally{v.dom.window.close()}
});

test('a gesture stays with its starting partner and pointer; free side cards never vote',async()=>{
 const v=await experience(true),{window:w,document:d}=v;try{
  await openThemedTable(w);w.pauseCallClock();w.tableFilter('all');w.callDemoStart();w.callSessionPeerArrived();
  const stage=d.querySelector('#callDemoStage'),peer=()=>w.callRehearsal().personId;
  const send=(node,type,x,id)=>{const e=new w.MouseEvent(type,{bubbles:true,clientX:x,clientY:50});Object.defineProperty(e,'pointerId',{value:id});node.dispatchEvent(e)};
  const first=peer(),side=d.querySelector('#encounterDeck .left');
  send(side,'pointerdown',170,1);send(side,'pointerup',60,1);assert.equal(peer(),first);
  send(stage,'pointerdown',170,3);send(stage,'pointerup',60,4);assert.equal(peer(),first);
  w.callDemoSwipe('pass');const next=peer();assert.notEqual(next,first);
  send(stage,'pointerup',60,3);assert.equal(peer(),next);
  const center=d.querySelector('#encounterDeck .center');send(center,'pointerdown',170,5);send(center,'pointercancel',120,5);send(center,'pointerup',60,5);assert.equal(peer(),next);
  send(center,'pointerdown',170,6);send(center,'pointerup',60,6);assert.notEqual(peer(),next);
 }finally{v.dom.window.close()}
});

test('tour invitations follow the session across discovery pages and the final choice',async()=>{
 for(const member of [false,true]){
  const v=await experience(member,{email:true,emailSignup:true}),{window:w,document:d,calls}=v;
  try{
   for(const page of ['home','concept','tablePreview']){
    await w.go(page);
    if(member){
     assert.equal(d.querySelector('[data-public-tour],[data-public-pilot]'),null);
     assert.doesNotMatch(d.querySelector('#app').innerHTML,/sans compte|Essayer la démo/i);
    }else assert.match(d.querySelector('[data-public-tour]').textContent,/Essayer un tour sans compte/);
   }
   if(member){
    await w.go('home');
    d.querySelector('[data-discovery-action="account"]').click();
    for(let i=0;i<50&&!d.querySelector('#communityFilters');i++)await new Promise(resolve=>setTimeout(resolve,10));
    assert.ok(d.querySelector('#communityFilters'));
    assert.equal(w.route(),'salon');
    continue;
   }
   const before=calls.length;
   d.querySelector('[data-public-tour]').click();
   for(let i=0;i<3;i++)d.querySelector('[data-tour-pass]').click();
   assert.equal(d.querySelector('[data-tour-account]').textContent,'Créer mon compte');
   assert.equal(calls.length,before);
  }finally{v.dom.window.close()}
 }
});

test('visitor can open Salons, finish a timed public tour and check pilot status without an account',async()=>{
 const v=await experience(false,{},false,'#salons'),{window:w,document:d,calls}=v;try{
  assert.equal(w.location.pathname,'/speed-dating/');assert.equal(d.querySelector('#authEmailForm'),null);
  const apiCount=calls.length;
  assert.ok(d.querySelector('[data-public-tour]').compareDocumentPosition(d.querySelector('.lounge-board'))&w.Node.DOCUMENT_POSITION_FOLLOWING);
  let t=1000;w.Date.now=()=>t;d.querySelector('[data-public-tour]').click();
  assert.equal(d.querySelector('.public-tour-dialog [role=timer]').textContent,'0:20');
  t+=20000;await new Promise(r=>setTimeout(r,300));
  d.querySelector('[data-tour-like]').click();assert.match(d.querySelector('.public-tour-body').textContent,/Camille a aussi choisi/);
  d.querySelector('[data-tour-meet]').click();assert.match(d.querySelector('.public-tour-body').textContent,/Aucun choix n’a été envoyé/);
  d.querySelector('.public-tour-dialog').close();
  d.querySelector('[data-public-pilot]').click();assert.match(d.querySelector('.public-tour-body').textContent,/alertes par e-mail ne sont pas ouvertes/);assert.equal(d.querySelector('input[type=email]'),null);
  assert.equal(calls.length,apiCount);
 }finally{v.dom.window.close()}
});

test('a public theme survives the password return through the normal account and profile gates',async()=>{
 const v=await experience(false,{email:true,emailSignup:true}),{window:w,document:d}=v;try{
  await w.homeThemeOpen('travel');assert.equal(d.querySelector('[data-lounge-join]'),null);
  d.querySelector('.lounge-window [data-public-tour]').click();d.querySelector('[data-tour-end]').click();
  d.querySelector('[data-tour-pass]').click();assert.equal(d.querySelector('[data-tour-meet]'),null);
  d.querySelector('[data-tour-pass]').click();d.querySelector('[data-tour-pass]').click();
  d.querySelector('[data-tour-account]').click();assert.equal(w.accountSignInDestination(),'/?salon=travel#table-ronde');
  assert.ok(d.querySelector('#authEmailForm'));
 }finally{v.dom.window.close()}
 const member=await experience(true,{},false,'?salon=travel#table-ronde');try{
  assert.equal(member.document.querySelector('.theme-lobby')?.dataset.roomTheme,'travel');
  assert.equal(member.window.location.search,'');
 }finally{member.dom.window.close()}
 const visitor=await experience(false,{},false,'?salon=travel#table-ronde');try{
  assert.ok(visitor.document.querySelector('.roundtable-public'));
  assert.equal(visitor.document.querySelector('.roundtable-demo'),null);
 }finally{visitor.dom.window.close()}
});

test('the themed return waits for successful MFA and rereads the member session after retries',async()=>{
 let verified=false,reads=0,tries=0,statusReads=0;
 const factor='00000000-0000-4000-8000-000000000001';
 const v=await experience(true,{},false,'?salon=travel#table-ronde',{intercept(path){
  if(path==='/api/me'&&!verified){reads++;return Response.json({error:'mfa_required'},{status:403})}
  if(path==='/api/me')reads++;
  if(path==='/api/auth/mfa')return ++statusReads===1?Response.json({error:'unavailable'},{status:503}):Response.json({factors:[{id:factor,status:'verified'}]});
  if(path==='/api/auth/mfa/verify'){
   if(++tries===1)return Response.json({error:'invalid_code'},{status:401});
   verified=true;return Response.json({verified:true});
  }
 }}),{window:w,document:d}=v;
 const wait=()=>new Promise(r=>setImmediate(r));
 try{
  assert.equal(w.ready(),false);assert.equal(d.querySelector('.roundtable-demo'),null);assert.equal(reads,1);
  d.querySelector('#securityRetry').click();await wait();
  const form=d.querySelector('#securityVerify');
  form.elements.code.value='123456';form.requestSubmit();await wait();
  assert.equal(form.elements.code.value,'');assert.equal(reads,1);assert.equal(w.ready(),false);
  form.elements.code.value='654321';form.requestSubmit();await wait();
  assert.equal(reads,2);assert.equal(w.ready(),true);
  assert.equal(d.querySelector('.theme-lobby')?.dataset.roomTheme,'travel');assert.equal(w.location.search,'');
 }finally{v.dom.window.close()}
});

test('Music pilot uses fixed deadlines and ignores a late like or a missed choice',async()=>{
 const v=await experience(false,{},false,'#concept'),{window:w,document:d,calls}=v;
 try{
  let now=1000,tick;
  const count=calls.length,click=selector=>d.querySelector(selector).click();
  w.Date.now=()=>now;
  w.setInterval=fn=>{tick=fn;return 1};
  w.clearInterval=()=>{tick=null};
  click('[data-public-pilot]');
  click('[data-tour-pilot-start]');
  const timer=()=>d.querySelector('.public-tour-dialog [role=timer]').textContent;
  assert.equal(timer(),'3:00');
  now+=184000;tick();assert.equal(timer(),'0:11');
  now+=11000;click('[data-tour-like]');
  assert.match(d.querySelector('.public-tour-body').textContent,/Temps écoulé/);
  assert.equal(d.querySelector('[data-tour-meet]'),null);
  assert.equal(tick,null);
  click('[data-tour-replay]');now+=196000;tick();
  assert.equal(d.querySelector('[data-tour-like]'),null);
  click('[data-tour-replay]');click('[data-tour-end]');assert.equal(timer(),'0:15');
  now+=14999;click('[data-tour-like]');assert.ok(d.querySelector('[data-tour-meet]'));
  assert.equal(tick,null);
  click('[data-tour-meet]');click('[data-tour-replay]');click('[data-tour-pass]');
  assert.equal(tick,null);assert.equal(calls.length,count);
 }finally{w.close()}
});

test('guest audio preview responds on screen without accessing speech or devices',async()=>{
 const v=await experience(false),{window:w,document:d,calls}=v;
 try{
  let speechAccess=0,devices=0;
  Object.defineProperty(w.navigator,'mediaDevices',{value:{getUserMedia(){devices++}}});
  Object.defineProperty(w,'speechSynthesis',{get(){speechAccess++}});
  const before=calls.length;
  d.querySelector('[data-public-tour]').click();
  const audio=d.querySelector('[data-tour-audio]'),video=d.querySelector('.tour-call video');
  assert.equal(video.muted,true);const caption=d.querySelector('.tour-speech strong'),initial=caption.textContent;
  audio.click();assert.equal(video.hidden,true);
  d.querySelector('.tour-replies button').click();
  assert.notEqual(caption.textContent,initial);
  assert.equal(d.querySelector('[data-tour-like]'),null);
  d.querySelector('[data-tour-end]').click();audio.click();
  assert.equal(speechAccess,0);
  assert.ok(d.querySelector('[data-tour-like]'));assert.equal(devices,0);assert.equal(calls.length,before);
 }finally{v.dom.window.close()}
});
test('guest call stays playable without motion',async()=>{
 const v=await experience(false),{window:w,document:d}=v;
 try{
  w.matchMedia=()=>({matches:true});
  d.querySelector('[data-public-tour]').click();
  assert.equal(d.querySelector('.tour-call video').hasAttribute('src'),false);
  d.querySelector('[data-tour-audio]').click();
  assert.match(d.querySelector('.tour-call [role=status]').textContent,/Audio simulé/);
  d.querySelector('[data-tour-video]').click();
  assert.equal(d.querySelector('[data-tour-video]').getAttribute('aria-pressed'),'true');
  d.querySelector('[data-tour-pass]').click();assert.equal(d.querySelector('[data-tour-like]'),null);
  assert.equal(d.querySelector('#publicTourTitle').textContent,'Noé');
  assert.equal(d.querySelectorAll('.tour-replies button').length,2);
 }finally{v.dom.window.close()}
});

test('guest table pauses the clock, rotates three distinct peers and resets on replay',async()=>{
 const v=await experience(false),{window:w,document:d,calls}=v;
 try{
  let now=1000,tick;
  w.Date.now=()=>now;w.setInterval=fn=>{tick=fn;return 1};w.clearInterval=()=>{tick=null};
  const click=s=>d.querySelector(s).click(),before=calls.length;
  click('[data-public-tour]');now+=4000;tick();
  click('.tour-map-toggle');assert.equal(tick,null);
  assert.equal(d.querySelectorAll('.tour-table button:disabled').length,1);
  now+=31000;click('[data-tour-resume]');
  assert.equal(d.querySelector('.tour-top [role=timer]').textContent,'0:16');
  click('.tour-map-toggle');
  assert.equal(d.querySelector('[data-seat="0"]').disabled,true);
  click('[data-seat="2"]');assert.equal(d.querySelector('#publicTourTitle').textContent,'Inès');
  assert.match(d.querySelector('.tour-call video').poster,/home-portrait-1/);
  click('[data-tour-end]');click('[data-tour-like]');
  assert.match(d.querySelector('#publicTourTitle').textContent,/Inès/);
  assert.match(d.querySelector('.tour-face').src,/home-portrait-1/);
  click('[data-tour-meet]');assert.equal(d.querySelectorAll('.tour-table button[data-seat]:enabled').length,1);
  click('[data-seat="1"]');assert.equal(d.querySelector('#publicTourTitle').textContent,'Noé');
  click('[data-tour-pass]');assert.equal(d.querySelector('.tour-table'),null);
  click('[data-tour-replay]');assert.equal(d.querySelector('#publicTourTitle').textContent,'Camille');
  assert.equal(calls.length,before);
 }finally{w.close()}
});

test('guest photos invite signup without revealing future faces or losing the paused duo',async()=>{
 const v=await experience(false,{email:true,emailSignup:true}),{window:w,document:d}=v;
 try{
  const click=s=>d.querySelector(s).click();
  await w.homeThemeOpen('travel');click('.lounge-window [data-public-tour]');
  const timer=d.querySelector('.tour-top [role=timer]');
  click('.tour-map-toggle');
  assert.equal(d.querySelectorAll('.tour-table img[src="/profile-locked.svg"]').length,3);
  assert.equal(d.querySelectorAll('.tour-map-toggle img[src="/profile-locked.svg"]').length,3);
  click('[data-tour-photos]');assert.match(d.querySelector('[data-benefit-account]').textContent,/Créer mon compte gratuit/);
  const old=d.querySelector('[data-benefit-account]');
  click('[data-benefit-back]');old.click();click('[data-tour-resume]');
  assert.equal(timer,d.querySelector('.tour-top [role=timer]'));
  click('[data-tour-pass]');click('.tour-map-toggle');click('[data-tour-photos]');click('[data-benefit-account]');
  assert.ok(d.querySelector('#authEmailForm'));assert.equal(w.accountSignInDestination(),'/?salon=travel#table-ronde');
  assert.equal(w.location.hash,'#inscription');
 }finally{w.close()}
});
test('extension discovery follows a match, respects closed signup and returns without spending',async()=>{
 const v=await experience(false,{email:true,emailSignup:false}),{window:w,document:d,calls}=v;
 try{
  const click=s=>d.querySelector(s).click(),before=calls.length;
  click('[data-public-tour]');click('[data-tour-end]');assert.equal(d.querySelector('[data-tour-extend]'),null);
  click('[data-tour-like]');click('[data-tour-extend]');
  assert.equal(d.querySelector('[data-benefit-account]').textContent,'Se connecter');
  assert.match(d.querySelector('.tour-benefit').textContent,/deux accords/);
  d.querySelector('.public-tour-dialog').dispatchEvent(new w.Event('cancel',{cancelable:true}));
  assert.equal(d.activeElement,d.querySelector('[data-tour-extend]'));
  click('[data-tour-meet]');assert.equal(calls.length,before);
 }finally{w.close()}
});

test('Passer moves straight through three unique duos with fresh clocks and no automatic replay',async()=>{
 const v=await experience(false,{},false,"",{reduced:false}),{window:w,document:d,calls}=v;
 try{
  const click=s=>d.querySelector(s).click(),before=calls.length;
  click('[data-public-tour]');
  const stale=d.querySelector('[data-tour-pass]');
  const portraits=new Set();
  for(const name of ['Camille','Noé','Inès']){
   assert.equal(d.querySelector('#publicTourTitle').textContent,name);
   assert.equal(d.querySelector('.tour-top [role=timer]').textContent,'0:20');
   const video=d.querySelector('.tour-call video');
   portraits.add(video.poster);
   const clip={Camille:'/tour-hello.mp4','Noé':'/tour-noe.mp4'}[name];
   assert.equal(video.getAttribute('src'),clip??null);
   if(clip){
    assert.ok(video.poster.endsWith(clip.replace('.mp4','.jpg')));
    assert.ok(video.muted&&video.loop);
    video.currentTime=3;
    click('.tour-map-toggle');assert.ok(video.hidden);
    click('[data-tour-resume]');assert.equal(video.hidden,false);
    assert.equal(video.currentTime,3);
   }
   if(name==='Noé'){stale.click();click('[data-tour-end]')}
   click('[data-tour-pass]');
  }
  assert.equal(portraits.size,3);
  assert.equal(d.querySelector('#publicTourTitle').textContent,'Fin de la soirée');
  assert.ok(d.querySelector('[data-tour-account]'));
  assert.equal(d.querySelector('.tour-call'),null);
  assert.equal(calls.length,before);
 }finally{w.close()}
});

test('guest portrait swipes ignore short, vertical and cancelled drags; either direction passes privately',async()=>{
 const v=await experience(false),{window:w,document:d,calls}=v;
 try{
  const before=calls.length;
  d.querySelector('[data-public-tour]').click();
  function drag(x,y,end='pointerup'){
   const scene=d.querySelector('.tour-swipe');
   scene.setPointerCapture=()=>{};
   for(const [type,dx,dy] of [['pointerdown',0,0],['pointermove',x,y],[end,x,y]]){
    const event=new w.Event(type);
    Object.assign(event,{isPrimary:true,button:0,pointerId:1,clientX:dx,clientY:dy});
    scene.dispatchEvent(event);
   }
  }
  drag(24,0);drag(75,150);drag(110,0,'pointercancel');
  assert.equal(d.querySelector('#publicTourTitle').textContent,'Camille');
  drag(-140,10);
  assert.equal(d.querySelector('#publicTourTitle').textContent,'Noé');
  drag(140,12);
  assert.equal(d.querySelector('#publicTourTitle').textContent,'Inès');
  d.querySelector('.tour-map-toggle').click();
  d.querySelector('[data-tour-photos]').click();
  assert.match(d.querySelector('#tourBenefitTitle').textContent,/3 participants fictifs/);
  assert.equal(new Set([...d.querySelectorAll('.tour-gallery img')].map(img=>img.src)).size,3);
  assert.equal(calls.length,before);
 }finally{w.close()}
});

test('tour shop links show public plans before the member shop gate',async()=>{
 for(const photos of [true,false]){
  const v=await experience(false,{email:true,emailSignup:true}),{window:w,document:d}=v;
  try{
   const click=s=>d.querySelector(s).click();
   click('[data-public-tour]');
   if(photos){click('.tour-map-toggle');click('[data-tour-photos]')}
   else for(let i=0;i<3;i++)click('[data-tour-pass]');
   click('[data-tour-shop]');
   assert.equal(w.route(),'plans');
   assert.ok(d.querySelector('.plans-page'));
   assert.equal(d.querySelector('.public-tour-dialog'),null);
   click('[data-discovery-page="shop"]');
   assert.ok(d.querySelector('#authEmailForm'));
  }finally{w.close()}
 }
});

test('member circle shows every place at once without switching partners, spending or exposing locked portraits',async()=>{
 const v=await experience(true),{window:w,document:d,calls}=v;
 try{
  await openThemedTable(w);w.pauseCallClock();
  const circle=d.querySelector('#memberCircle'),gallery=d.querySelector('#tablePhotos');
  const before=JSON.stringify(w.callRehearsal()),requests=calls.length;
  assert.equal(circle.closest('details'),null);
  assert.equal(circle.querySelectorAll('.tour-self').length,0);
  assert.equal(circle.querySelectorAll('img[src="/profile-locked.svg"]').length,12);
  assert.equal(circle.querySelectorAll('.vacant').length,8);
  assert.equal(gallery.querySelector('[data-photo-src]'),null);
  assert.equal(d.querySelector('[data-member-step]'),null);
  assert.doesNotMatch(circle.outerHTML+gallery.outerHTML,/Camille|home-portrait/);
  circle.querySelector('.occupied').click();assert.match(d.querySelector('#modal').textContent,/Place 1 · Profil privé/);d.querySelector('#modal').close();
  circle.querySelector('.vacant').click();assert.ok(circle.querySelector('.tour-self'));
  const panel=d.querySelector('.table-call-column');
  assert.equal(panel.hidden,true);
  d.querySelector('.member-prepare').click();
  assert.equal(panel.hidden,false);
  assert.equal(d.activeElement,d.querySelector('#tableGender'));
  d.querySelector('[data-table-call-minimize]').click();
  circle.querySelector('.tour-self').click();assert.equal(circle.querySelectorAll('.vacant').length,8);
  d.querySelector('.member-prepare').click();
  assert.equal(d.activeElement,d.querySelector('#tableGender'));
  circle.querySelector('.tour-coaster').click();assert.match(d.querySelector('#modal').textContent,/Premium/);d.querySelector('#modal').close();
  w.setCallPremium(true);w.callDemoRefresh();
  const first=circle.querySelector('[data-seat]');
  first.focus();w.callDemoRefresh();assert.equal(d.activeElement,first);first.click();assert.match(d.querySelector('#modal').textContent,/Camille/);d.querySelector('#modal').close();
  circle.querySelector('.tour-coaster').click();assert.ok(circle.hidden&&!gallery.hidden);
  assert.deepEqual(Array.from(gallery.querySelectorAll('b'),n=>n.textContent),Array.from(w.tableSeatingPlan().filter(s=>s.person),s=>s.person.name));
  d.querySelector('[data-member-back]').click();assert.ok(!circle.hidden&&gallery.hidden);
  w.setCallPremium(false);w.callDemoRefresh();assert.equal(gallery.querySelector('[data-photo-src]'),null);
  assert.equal(JSON.stringify(w.callRehearsal()),before);assert.equal(w.callVisits(),0);assert.equal(calls.length,requests);
 }finally{w.close()}
});

test('pulling a side card inward selects that neighbour only, without liking the current partner',async()=>{
 const v=await experience(true),{window:w,document:d}=v;
 try{
  await openThemedTable(w);w.pauseCallClock();w.tableFilter('all');w.callDemoStart();w.callSessionPeerArrived();
  for(const [side,dx,index] of [['right',-50,1],['left',50,0]]){
   const state=w.callRehearsal(),previous=state.personId,expected=state.participants.filter(id=>!state.seen.includes(id)&&id!==previous)[index];
   const card=d.querySelector('#encounterDeck .'+side);
   card.dispatchEvent(new w.MouseEvent('pointerdown',{bubbles:true,clientX:100,clientY:100}));
   card.dispatchEvent(new w.MouseEvent('pointerup',{bubbles:true,clientX:100+dx,clientY:101}));
   assert.equal(w.callRehearsal().personId,expected);
   assert.notEqual(w.callRehearsal().records[previous].mine,true);
   assert.equal(d.querySelector('#modal').open,false);
   w.setCallPremium(true);w.callDemoRefresh();
  }
 }finally{w.close()}
});

test('dragging on the full table does not open Premium or change partners',async()=>{
 const v=await experience(true),{window:w,document:d}=v;
 try{
  await openThemedTable(w);w.pauseCallClock();
  const surface=d.querySelector('#memberCircle'),peer=w.callRehearsal().personId;
  const drag=(x,y)=>{
   surface.dispatchEvent(new w.MouseEvent('pointerdown',{clientX:100,clientY:100}));
   surface.dispatchEvent(new w.MouseEvent('pointerup',{clientX:x,clientY:y}));
   surface.querySelector('button').dispatchEvent(new w.MouseEvent('click',{bubbles:true,detail:1}));
  };
  drag(20,105);drag(160,205);drag(180,100);
  assert.equal(surface.querySelectorAll('.occupied').length,12);
  assert.equal(d.querySelector('#modal').open,false);assert.equal(w.callRehearsal().personId,peer);
 }finally{w.close()}
});

test('drag feedback distinguishes a neighbour from a like and cancels without a photo click',async()=>{
 const v=await experience(true),{window:w,document:d}=v;
 try{
  await openThemedTable(w);w.pauseCallClock();w.tableFilter('all');w.callDemoStart();w.callSessionPeerArrived();
  const deck=d.querySelector('#encounterDeck'),hint=deck.querySelector('small'),idle=hint.textContent;
  const before=JSON.stringify(w.callRehearsal());
  for(const [side,x,message] of [['left',150,'Changer de duo'],['right',150,'Vers le centre'],['center',180,'Aimer et passer'],['center',20,'Passer']]){
   const card=deck.querySelector('.'+side);
   const send=(type,clientX)=>card.dispatchEvent(new w.MouseEvent(type,{bubbles:true,clientX,clientY:100,detail:1}));
   send('pointerdown',100);send('pointermove',x);
   assert.ok(hint.textContent.includes(message));
   assert.equal(card.classList.contains('pull-ready'),side!=='right');
   send('pointermove',102);send('pointerup',102);send('click',102);
   assert.equal(hint.textContent,idle);assert.equal(d.querySelector('#modal').open,false);
   send('pointerdown',100);send('pointermove',x);send('pointercancel',x);send('pointerup',x);
   assert.equal(deck.querySelector('.pulling'),null);assert.equal(hint.textContent,idle);
  }
  assert.equal(JSON.stringify(w.callRehearsal()),before);
 }finally{w.close()}
});

function localDevicePrompts(w){
 const prompts=[];
 Object.defineProperty(w.navigator,'mediaDevices',{value:{getUserMedia:constraints=>new Promise(resolve=>{
  const kind=constraints.video?'video':'audio';
  const track={kind,readyState:'live',stop(){this.readyState='ended'}};
  prompts.push({track,grant:()=>resolve({getTracks:()=>[track],getVideoTracks:()=>kind==='video'?[track]:[],getAudioTracks:()=>kind==='audio'?[track]:[]})});
 })}});
 return prompts;
}
test('local camera and microphone stop on a swipe and a block, not a refresh',async()=>{
 const v=await experience(true),{window:w,document:d}=v;
 try{
  const prompts=localDevicePrompts(w);
  await openThemedTable(w);w.pauseCallClock();w.tableFilter('all');w.callDemoStart();w.callSessionPeerArrived();
  for(const change of [()=>w.callDemoSwipe('pass'),()=>w.callDemoBlock()]){
   const peer=w.callRehearsal().personId;
   for(const kind of ['audio','video']){
    const grant=w.callDemoToggleDevice(kind);prompts.at(-1).grant();await grant;
   }
   w.callDemoRefresh();assert.ok(d.querySelector('#callDemoLocalVideo').srcObject);
   assert.equal(d.querySelector('#callDemoMic').getAttribute('aria-pressed'),'true');
   change();assert.notEqual(w.callRehearsal().personId,peer);
   assert.ok(prompts.every(p=>p.track.readyState==='ended'));
   assert.equal(d.querySelector('#callDemoLocalVideo').srcObject,null);
   assert.equal(d.querySelector('#callDemoMic').getAttribute('aria-pressed'),'false');
  }
  assert.equal(prompts.length,4);
 }finally{w.close()}
});
test('old permission cannot start the next device or unlock a newer pending request',async()=>{
 const v=await experience(true),{window:w,document:d}=v;
 try{
  const prompts=localDevicePrompts(w);
  openCallWithChoices(w);w.pauseCallClock();w.callDemoStart();w.callSessionPeerArrived();
  const old=w.callDemoEnableSelected();assert.equal(prompts[0].track.kind,'audio');
  w.callDemoSwipe('pass');
  const fresh=w.callDemoToggleDevice('audio');assert.equal(prompts.length,2);
  prompts[0].grant();await old;
  assert.equal(prompts[0].track.readyState,'ended');assert.equal(prompts.length,2);
  assert.equal(d.querySelector('#callDemoMic').disabled,true);
  assert.match(d.querySelector('#callDemoDeviceStatus').textContent,/Autorisez/);
  prompts[1].grant();await fresh;
  assert.equal(d.querySelector('#callDemoMic').getAttribute('aria-pressed'),'true');
  w.callDemoSwipe('pass');assert.equal(prompts[1].track.readyState,'ended');
 }finally{w.close()}
});
test('permission after the whole round elapsed is discarded even before the next clock pulse',async()=>{
 const v=await experience(true),{window:w,document:d}=v;
 try{
  const prompts=localDevicePrompts(w);
  openCallWithChoices(w);w.pauseCallClock();w.callDemoStart();w.callSessionPeerArrived();
  const peer=w.callRehearsal().personId,grant=w.callDemoToggleDevice('video');
  w.elapseCall(400,false);prompts[0].grant();await grant;
  assert.notEqual(w.callRehearsal().personId,peer);
  assert.equal(prompts[0].track.readyState,'ended');
  assert.ok(!d.querySelector('#callDemoLocalVideo').srcObject);
  assert.equal(d.querySelector('#callDemoCam').disabled,false);
 }finally{w.close()}
});

function changeCallVisibility(w,hidden){
 const d=w.document;
 Object.defineProperty(d,'hidden',{configurable:true,value:hidden});
 Object.defineProperty(d,'visibilityState',{configurable:true,value:hidden?'hidden':'visible'});
 d.dispatchEvent(new w.Event('visibilitychange'));
}
test('backgrounding stops previews, conceals revealed cards and cancels an unfinished swipe',async()=>{
 const v=await experience(true),{window:w,document:d}=v;
 try{
  const prompts=localDevicePrompts(w);
  await openThemedTable(w);w.pauseCallClock();w.setCallPremium(true);w.tableFilter('all');w.callDemoStart();w.callSessionPeerArrived();
  for(const kind of ['audio','video']){
   const request=w.callDemoToggleDevice(kind);prompts.at(-1).grant();await request;
  }
  const stage=d.querySelector('#callDemoStage'),before=w.callRehearsal().personId;
  d.querySelector('#encounterDeck .left').click();assert.ok(d.querySelector('.encounter-card.revealed'));
  stage.dispatchEvent(new w.MouseEvent('pointerdown',{clientX:20}));
  changeCallVisibility(w,true);
  assert.ok(prompts.every(p=>p.track.readyState==='ended'));
  assert.equal(d.querySelector('#callDemoLocalVideo').srcObject,null);
  assert.equal(d.querySelector('.encounter-card.revealed'),null);
  await w.callDemoToggleDevice('audio');await w.callDemoEnableSelected();
  changeCallVisibility(w,false);
  stage.dispatchEvent(new w.MouseEvent('pointerup',{clientX:200}));
  assert.equal(w.callRehearsal().personId,before);
  assert.equal(prompts.length,2);
  assert.equal(d.querySelector('#callDemoMic').getAttribute('aria-pressed'),'false');
  const restart=w.callDemoToggleDevice('audio');prompts[2].grant();await restart;
  assert.equal(d.querySelector('#callDemoMic').getAttribute('aria-pressed'),'true');
  await w.callDemoToggleDevice('audio');
 }finally{w.close()}
});
test('a permission requested before hiding cannot start the camera after returning',async()=>{
 const v=await experience(true),{window:w,document:d}=v;
 try{
  const prompts=localDevicePrompts(w);
  openCallWithChoices(w);w.pauseCallClock();
  const old=w.callDemoEnableSelected();assert.equal(prompts[0].track.kind,'audio');
  changeCallVisibility(w,true);changeCallVisibility(w,false);
  prompts[0].grant();await old;
  assert.equal(prompts.length,1);assert.equal(prompts[0].track.readyState,'ended');
  assert.equal(d.querySelector('#callDemoMic').disabled,false);
  assert.match(d.querySelector('#callDemoDeviceStatus').textContent,/coupés/);
 }finally{w.close()}
});

test('a salon portrait closes on hide or navigation, without clearing another dialog',async()=>{
 const v=await experience(true),{window,document}=v;
 try{
  await openThemedTable(window);window.pauseCallClock();window.setCallPremium(true);window.callDemoRefresh();
  const button=document.querySelector('#tableInspectedSeats .salon-photo-button'),dialog=document.querySelector('#modal');
  window.salonPhotoOpen(button);assert.ok(dialog.querySelector('.salon-photo-full'));
  Object.defineProperty(document,'hidden',{value:true,configurable:true});
  document.dispatchEvent(new window.Event('visibilitychange'));
  assert.equal(dialog.open,false);assert.equal(dialog.childElementCount,0);
  window.salonPhotoOpen(button);assert.equal(dialog.open,false);
  window.modal('<h2>Autre écran</h2>');document.dispatchEvent(new window.Event('visibilitychange'));
  assert.equal(dialog.open,true);dialog.close();delete document.hidden;
  window.salonPhotoOpen(button);assert.ok(dialog.open);
  await window.go('home');assert.equal(dialog.querySelector('.salon-photo-full'),null);
  window.salonPhotoOpen(button);assert.equal(dialog.open,false);
 }finally{v.dom.window.close()}
});

test('member load failures keep technical details private and retry the same view once',async()=>{
 const v=await experience(true),{window,document}=v;
 try{
  let attempts=0;
  window.fetch=async()=>{attempts++;throw new Error('internal fixture details')};
  await window.go('friends');
  const retry=document.querySelector('#app button.primary');
  assert.match(document.querySelector('#app [role=alert]').textContent,/Vérifiez votre connexion/);
  assert.doesNotMatch(document.querySelector('#app').textContent,/internal fixture/);
  assert.ok(retry&&!retry.hasAttribute('onclick'));
  const destinations=[];window.go=p=>destinations.push(p);retry.click();retry.click();
  assert.deepEqual(destinations,['friends']);assert.ok(attempts);
 }finally{v.dom.window.close()}
});

test('the round board opens the selected theme from its centre without starting a call',async()=>{
 const v=await experience(false),{window:w,document:d,calls}=v;
 try{
  await w.go('tablePreview');
  const centre=()=>d.querySelector('.round-board [data-open-theme]');
  const initial=centre(),count=calls.length;
  const seats=[...d.querySelectorAll('.round-board [data-theme]')];
  assert.equal(new Set(seats.map(b=>b.style.getPropertyValue('--angle'))).size,8);
  seats.find(b=>b.dataset.theme==='travel').click();
  d.querySelector('.lounge-window').close();
  initial.click();assert.equal(d.querySelector('.lounge-window').open,false);
  assert.match(centre().textContent,/Voyages/);
  centre().click();
  assert.ok(d.querySelector('.lounge-window').open);
  assert.equal(d.querySelector('#themeSelectionTitle').textContent,'La prochaine escale');
  assert.equal(calls.length,count);
 }finally{v.dom.window.close()}
});

test('room Premium stays on the selected seat or live rehearsal turn and only simulates once after consent',async()=>{
 for(const duringCall of [false,true]){
  const v=await experience(true),{window:w,document:d,calls}=v;
  try{
   await openThemedTable(w);w.pauseCallClock();
   const click=s=>d.querySelector(s).click();
   if(duringCall){w.tableFilter('all');w.callDemoStart();w.callSessionPeerArrived()}
   else click('#memberSeats .vacant');
   const dialog=d.querySelector('#modal'),wallet=w.callWallet(),orders=wallet.orders.length;
   const before=w.callRehearsal(),peer=before.personId,end=before.endsAt,requests=calls.length;
   const open=()=>{
    click(duringCall?'#encounterDeck button.left':'#memberSeats .occupied');
    click('[data-room-offers]');
    assert.equal(dialog.querySelectorAll('[data-formula]').length,3);
    click('[data-formula=month]');
    assert.equal(dialog.querySelector('#shopStripeConfirm'),null);
   };
   open();click('[data-room-close]');
   assert.equal(wallet.orders.length,orders);
   open();click('#shopConfirm');
   assert.equal(wallet.orders.length,orders);
   click('#shopTerms');click('#shopConfirm');
   assert.equal(wallet.orders.length,orders);
   click('#shopImmediate');
   const confirm=dialog.querySelector('#shopConfirm');
   confirm.click();confirm.click();
   assert.equal(dialog.open,false);
   assert.equal(wallet.orders.length,orders+1);
   assert.equal(wallet.subscription.plan,'month');
   assert.equal(w.route(),'table');
   assert.equal(w.callRehearsal().personId,peer);
   assert.equal(w.callRehearsal().endsAt,end);
   assert.equal(calls.length,requests);
   if(duringCall){
    click('#encounterDeck button.center');
    assert.match(d.querySelector('#encounterDeck .center img').src,/home-portrait-/);
   }else{
    assert.ok(d.querySelector('#memberSeats .tour-self'));
    assert.ok(d.querySelector('#memberSeats img[src*="home-portrait"]'));
   }
  }finally{w.close()}
 }
});

test('rehearsal lobby shows the same twenty places and opens Premium in place without exposing free portraits',async()=>{
 const v=await experience(true),{window:w,document:d,calls}=v;
 try{
  w.communityDemo('salon');
  const lobby=d.querySelector('#salonLobbyPreview'),table=lobby.querySelector('.lobby-table'),n=calls.length;
  assert.equal(d.querySelectorAll('.community-demo-note').length,1);
  assert.equal(table.querySelectorAll('.lobby-seat').length,20);
  assert.equal(table.querySelectorAll('img[src="/profile-locked.svg"]').length,12);
  assert.equal(table.querySelector('[data-photo-src]'),null);
  assert.equal(d.querySelector('.salon-preview-roster'),null);
  assert.match(lobby.textContent,/24 H\/24/);
  table.querySelector('.is-locked').click();
  assert.match(d.querySelector('#modal').textContent,/Premium/);
  d.querySelector('[data-room-offers]').click();
  assert.equal(d.querySelectorAll('#modal [data-formula]:enabled').length,3);
  d.querySelector('[data-room-close]').click();
  assert.equal(d.querySelector('#salonLobbyPreview'),lobby);
  assert.equal(w.callVisits(),0);assert.equal(calls.length,n);
 }finally{v.dom.window.close()}
});

test('Spotify return restores the music picker without assuming library authorization',async()=>{
 for(const hint of ['return','cancelled']){
  const v=await experience(true,{},false,'?salon=music&spotify='+hint+'#table-ronde');
  try{
   const picker=v.document.querySelector('.vibe-spotify');
   assert.ok(picker?.open);assert.equal(picker.querySelector('dialog').open,false);
   assert.doesNotMatch(v.window.location.search,/spotify/);
   assert.match(picker.querySelector('[data-spotify-status]').textContent,hint==='return'?/titres aimés/:/annulée/);
  }finally{v.dom.window.close()}
 }
});

test('email sign-in resumes the requested theme without a home detour or early private content',async()=>{
 let signedIn=false,finish;
 const v=await experience(false,{email:true},false,'',{intercept(path){
  if(path==='/api/auth/email/signin'){signedIn=true;return Response.json({authenticated:true})}
  if(path==='/api/me'&&signedIn)return new Promise(resolve=>finish=resolve);
 }}),{window:w,document:d}=v;
 try{
  w.themedAccountAction('signin','travel');
  const shell=d.querySelector('#appWorkspace'),form=d.querySelector('#authEmailForm'),length=w.history.length;
  form.elements.email.value='member@example.test';form.elements.password.value='isolated fixture';
  form.requestSubmit();await new Promise(r=>setImmediate(r));
  assert.ok(d.querySelector('.route-pending'));assert.equal(form.elements.password.value,'');
  assert.equal(d.querySelector('.home-hero,.roundtable-demo'),null);assert.equal(w.ready(),false);
  finish(Response.json({accountRef:'local-qa',persistence:'supabase',profile:{name:'Alice',city:'Paris',age:30}}));
  await new Promise(r=>setImmediate(r));
  assert.equal(d.querySelector('#appWorkspace'),shell);assert.equal(w.history.length,length);
  assert.equal(w.location.hash,'#table-ronde');assert.equal(d.querySelector('.theme-lobby')?.dataset.roomTheme,'travel');
  assert.equal(v.calls.filter(path=>path==='/api/me').length,2);
 }finally{w.close()}
});

test('Spotify popup targets the existing picker and ignores a late return after navigation',async()=>{
 const v=await experience(true,{},false,'?salon=music#table-ronde'),{window:w,document:d}=v;w.tableDemoOpen('music');
 try{
  let channel,popup,likes=0;
  w.BroadcastChannel=class{
   constructor(name){this.name=name;channel=this}
   postMessage(data){this.reply=data}
   close(){this.closed=true}
  };
  w.open=()=>popup={document:{body:{}},opener:w,location:{replace(url){this.url=url}},close(){this.closed=true}};
  const original=w.fetch;
  w.fetch=async(path,options)=>{
   if(path==='/api/spotify/connect'){
    assert.equal(popup.opener,null);
    assert.equal(channel.name,'momento:spotify:'+options.headers['X-Momento-Spotify-Window']);
    return Response.json({url:'https://accounts.spotify.com/authorize?fake=1'});
   }
   if(path==='/api/spotify/likes'){likes++;return Response.json({items:[]})}
   return original(path,options);
  };
  const wait=()=>new Promise(r=>setImmediate(r));
  const picker=d.querySelector('.vibe-spotify'),start=picker.querySelector('.song-account [data-spotify-connect]');
  const url=w.location.href;picker.open=true;start.click();await wait();
  assert.equal(popup.location.url,'https://accounts.spotify.com/authorize?fake=1');
  channel.onmessage({data:'unexpected'});assert.equal(likes,0);
  channel.onmessage({data:'return'});await wait();
  assert.equal(channel.reply,'received');assert.ok(channel.closed);assert.equal(likes,1);
  assert.equal(d.querySelector('.vibe-spotify'),picker);assert.equal(w.location.href,url);
  picker.querySelector('[data-library-close]').click();
  start.click();await wait();channel.onmessage({data:'cancelled'});await wait();
  assert.match(picker.querySelector('[data-spotify-status]').textContent,/annulée/);
  start.click();await wait();w.go('home');await wait();
  assert.ok(channel.closed);channel.onmessage({data:'return'});await wait();
  assert.equal(likes,1);assert.equal(w.route(),'home');
 }finally{w.close()}
});

test('a blocked Spotify popup uses the normal redirect and no window identifier',async()=>{
 const v=await experience(true,{},false,'?salon=music#table-ronde'),{window:w,document:d}=v;w.tableDemoOpen('music');
 try{
  let external,headers;
  w.BroadcastChannel=class{close(){}};w.open=()=>null;
  w.navigation.external=url=>external=url;
  w.fetch=async(path,options)=>{headers=options.headers;return Response.json({url:'https://accounts.spotify.com/authorize?fixture=1'})};
  d.querySelector('.song-account [data-spotify-connect]').click();await new Promise(r=>setImmediate(r));
  assert.equal(external.origin,'https://accounts.spotify.com');assert.equal(headers['X-Momento-Spotify-Window'],undefined);
 }finally{w.close()}
});

test('Momento favorites prioritize shared titles before choosing audio and reserve names for Premium',async()=>{
 const v=await experience(true,{},false,'?salon=music#table-ronde'),{window:w,document:d}=v;w.tableDemoOpen('music');
 try{
  w.pauseCallClock();w.tableFilter('all');
  d.querySelector('[data-pick-favorites]').click();
  const options=d.querySelectorAll('.music-options input');
  assert.equal(options.length,20);
  for(const key of [1,4,8,13,17])options[key].click();
  d.querySelector('[data-prioritize]').click();d.querySelector('[data-reveal]').click();
  d.querySelector('.music-catalog .primary').click();
  const result=d.querySelector('[data-music-result]');
  assert.match(result.textContent,/5 titres en commun/);assert.doesNotMatch(result.textContent,/Alex/);
  assert.equal(d.querySelector('.music-seat-count'),null);
  assert.equal(v.calls.some(path=>path.startsWith('/api/spotify/')),false);
  result.querySelector('button').click();assert.ok(d.querySelector('#modal [data-formula]'));
  d.querySelector('#modal').close();
  w.setCallPremium(true);w.elapseCall(1);
  assert.match(result.querySelector('summary').textContent,/Alex · 5 titres en commun/);
  const alex='#memberSeats [aria-label*="Alex"]';
  assert.equal(d.querySelector(alex+' .music-seat-count').textContent,'♪ 5');
  w.setCallPremium(false);w.elapseCall(1);
  assert.equal(d.querySelector(alex),null);
  assert.equal(d.querySelector('.music-seat-count'),null);
  assert.doesNotMatch(result.textContent,/Alex/);
  w.setCallPremium(true);w.elapseCall(1);
  w.callDemoStart();w.callSessionPeerArrived();
  const state=w.callRehearsal();assert.equal(state.personId,'demo-1');
  assert.match(d.querySelector('.music-current').textContent,/5 titres en commun/);
  w.setCallPremium(false);w.elapseCall(1);
  assert.equal(d.querySelector('.music-current').textContent,'');
  w.setCallPremium(true);w.elapseCall(1);
  assert.match(d.querySelector('.music-current').textContent,/5 titres en commun/);
  w.callDemoConfirmSwipe('pass');assert.notEqual(state.personId,'demo-1');
  w.setCallPremium(false);w.callDemoRefresh();
  assert.equal(d.querySelector('.music-current').textContent,'');
  assert.equal(d.querySelector('.music-current').hidden,true);
 }finally{w.close()}
});

test('music consent is independent, a cancelled edit is ignored and clearing removes all affinities',async()=>{
 const v=await experience(true,{},false,'?salon=music#table-ronde'),{window:w,document:d}=v;w.tableDemoOpen('music');
 try{
  w.pauseCallClock();w.tableFilter('all');w.setCallPremium(true);w.elapseCall(1);
  const open=()=>d.querySelector('[data-pick-favorites]').click();
  const save=()=>d.querySelector('.music-catalog .primary').click();
  const result=d.querySelector('[data-music-result]');
  open();assert.equal(d.querySelector('[data-prioritize]').checked,false);
  assert.equal(d.querySelector('[data-reveal]').checked,false);
  d.querySelectorAll('.music-options input')[1].click();d.querySelector('[data-reveal]').click();
  d.querySelector('#modal').close();assert.equal(result.textContent,'');
  open();for(const key of [1,4,8,13,17])d.querySelectorAll('.music-options input')[key].click();
  d.querySelector('[data-prioritize]').click();save();
  assert.match(result.textContent,/affinités privées/);assert.equal(d.querySelector('.music-seat-count'),null);
  open();d.querySelector('[data-prioritize]').click();d.querySelector('[data-reveal]').click();save();
  assert.match(result.textContent,/Alex · 5 titres en commun/);
  open();d.querySelector('[data-clear-favorites]').click();save();
  assert.equal(result.textContent,'');assert.equal(d.querySelector('.music-seat-count'),null);
 }finally{w.close()}
});

test('a local music file is only attached during a duo and released after the exit review',async()=>{
 const v=await experience(true,{},false,'?salon=music#table-ronde'),{window:w,document:d}=v;w.tableDemoOpen('music');
 try{
  w.pauseCallClock();w.tableFilter('all');
  const input=d.querySelector('[data-song-file]'),urls=[],paused=[];
  const file=new w.File(['audio'],'<i>Son</i>.wav',{type:'audio/wav'});
  w.URL.createObjectURL=value=>{assert.equal(value,file);return 'blob:music'};
  w.URL.revokeObjectURL=value=>urls.push(value);
  w.HTMLMediaElement.prototype.pause=function(){paused.push(this)};
  w.HTMLMediaElement.prototype.load=()=>{};
  Object.defineProperty(input,'files',{value:[file]});
  input.dispatchEvent(new w.Event('change'));
  const player=d.querySelector('.table-call-spotify');
  assert.equal(player.querySelector('audio'),null);
  w.callDemoStart();w.callSessionPeerArrived();
  const audio=player.querySelector('audio');
  assert.equal(audio.src,'blob:music');assert.equal(audio.autoplay,false);
  assert.equal(player.querySelector('i'),null);
  w.callDemoConfirmSwipe('pass');assert.ok(paused.includes(audio));
  w.go('home');d.querySelector('[data-review-leave]').click();
  assert.equal(audio.hasAttribute('src'),false);
  assert.deepEqual(urls,['blob:music']);
 }finally{w.close()}
});

test('match offers a direct next guest and returns signup to the selected table',async()=>{
 const v=await experience(false,{email:true,emailSignup:true}),{window:w,document:d}=v;
 try{
  w.homeThemeOpen('travel');await new Promise(r=>setTimeout(r,30));
  const click=s=>d.querySelector(s).click();
  click('[data-public-tour]');click('[data-tour-end]');click('[data-tour-like]');
  assert.match(d.querySelector('[data-match-next]').textContent,/Noé/);
  click('[data-match-next]');assert.equal(d.querySelector('#publicTourTitle').textContent,'Noé');
  click('[data-tour-end]');click('[data-tour-like]');assert.match(d.querySelector('[data-match-next]').textContent,/Inès/);
  click('[data-match-account]');assert.equal(w.route(),'signup');
  assert.equal(w.accountSignInDestination(),'/?salon=travel#table-ronde');
 }finally{w.close()}
});

test('welcome resumes a confirmed room only, rechecks it, and drops calendar access on cancellation',async()=>{
 const room={id:'00000000-0000-4000-8000-000000000003',title:'<img src=x onerror=alert(1)>',registration:'confirmed',opensAt:'2099-06-02T18:00:00+02:00',closesAt:'2099-06-02T19:00:00+02:00',modes:['audio'],capacity:20,city:'Paris',description:'',minAge:18,maxAge:70,color:'duo'};
 const actions=[];
 const v=await experience(true,{},false,'',{intercept(path,options){
  if(path==='/api/service/hosted/joined')return Response.json({items:[{...room,title:'Attente',registration:'waiting'},room]});
  if(path==='/api/service/hosted/registration'){
   const body=JSON.parse(options.body);actions.push(body.action);
   return Response.json({...room,registration:body.action==='cancel'?'cancelled':'confirmed'});
  }
 }}),{document:d,window:w}=v;
 try{
  await new Promise(r=>setImmediate(r));
  assert.match(d.querySelector('[data-welcome-booking]').textContent,/img src/);
  assert.equal(d.querySelector('img[onerror]'),null);assert.deepEqual(actions,[]);
  d.querySelector('[data-resume-booking]').click();await new Promise(r=>setImmediate(r));
  assert.deepEqual(actions,['inspect']);assert.ok(d.querySelector('[data-calendar]'));
  assert.match(d.querySelector('.hosted-invite-card').textContent,/Audio/);
  const ics=w.hostedCalendar(room);
  assert.match(ics,/DTSTART:20990602T160000Z\r\nDTEND:20990602T170000Z/);
  assert.doesNotMatch(ics,/onerror|VALARM|https:|00000000-0000/);
  assert.equal(w.hostedCalendar({...room,registration:'waiting'}),null);
  assert.equal(w.hostedCalendar(room,Date.parse(room.closesAt)),null);
  await w.hostedReserve('cancel');assert.deepEqual(actions,['inspect','cancel']);
  assert.equal(d.querySelector('[data-calendar]'),null);
 }finally{w.close()}
});

test('a late booking read cannot replace another page or initiate an invitation',async()=>{
 let finish;
 const v=await experience(true,{},false,'',{intercept(path){
  if(path==='/api/service/hosted/joined')return new Promise(resolve=>finish=resolve);
 }}),{window:w,document:d}=v;
 try{
  await w.go('profile');finish(Response.json({items:[{title:'Stale',registration:'confirmed',closesAt:'2099-02-01'}]}));
  await new Promise(r=>setImmediate(r));
  assert.equal(d.querySelector('[data-resume-booking]'),null);assert.ok(d.querySelector('#profileForm'));
  assert.ok(!v.calls.includes('/api/service/hosted/registration'));
 }finally{w.close()}
});

test('activity is read on demand; theme favorites stay within the current session',async()=>{
 const v=await experience(true,{},false,'',{intercept(path){
  if(path.includes('direction=incoming'))return Response.json({items:[{outgoing:false,status:'pending',expires_at:'2099-01-01'},{outgoing:true},{outgoing:false,status:'accepted'}]});
 }}),{window:w,document:d}=v;
 try{
  assert.ok(!v.calls.some(x=>x.includes('direction=incoming')));
  d.querySelector('.welcome-activity').open=true;await new Promise(r=>setTimeout(r,25));
  assert.match(d.querySelector('[data-activity-list]').textContent,/Invitations à deux · 1/);
  await w.homeThemeOpen('travel');d.querySelector('[data-theme-favorite]').click();
  d.querySelector('dialog[open]').close();await w.go('home');
  assert.match(d.querySelector('.welcome-favorites').textContent,/Voyages/);
  d.querySelector('.welcome-favorites button').click();await new Promise(r=>setImmediate(r));
  assert.equal(d.querySelector('dialog[open] h2').textContent,'La prochaine escale');
  w.resetPrivateServiceState();await w.go('home');assert.equal(d.querySelector('.welcome-favorites button'),null);
 }finally{w.close()}
});

test('incomplete profile previews plain text and keeps its invitation without opening the room',async()=>{
 const v=await experience('incomplete',{},false,'?salon=00000000-0000-4000-8000-000000000003#salon-invite'),{window:w,document:d}=v;
 try{
  const input=d.querySelector('#enrollName');input.value='<img src=x>';input.dispatchEvent(new w.Event('input',{bubbles:true}));
  assert.match(d.querySelector('.member-preview').textContent,/img src/);assert.equal(d.querySelector('.member-preview img'),null);
  assert.equal(w.accountSignInDestination(),'/?salon=00000000-0000-4000-8000-000000000003#salon-invite');
  assert.ok(!v.calls.some(path=>path.startsWith('/api/service/')));
 }finally{w.close()}
});

test('calendar checks the server again before exporting a previously confirmed slot',async()=>{
 const v=await experience(true),{window:w,document:d}=v;
 const room={id:'00000000-0000-4000-8000-000000000003',title:'Visite',opensAt:'2099-01-02T18:00Z',closesAt:'2099-01-02T19:00Z',capacity:20,modes:['video'],city:'Paris',color:'duo'};
 let reads=0,downloads=0;
 try{
  const fallback=w.fetch;
  w.fetch=(path,options)=>{
   if(path!=='/api/service/hosted/registration')return fallback(path,options);
   assert.equal(JSON.parse(options.body).action,'inspect');
   return Response.json({...room,registration:++reads===1?'confirmed':'waiting'});
  };
  w.URL.createObjectURL=()=>{downloads++;return 'blob:test'};
  w.hostedOpenInvitation(room.id);await new Promise(r=>setImmediate(r));
  d.querySelector('[data-calendar]').click();await new Promise(r=>setImmediate(r));
  assert.equal(reads,2);assert.equal(downloads,0);assert.equal(d.querySelector('[data-calendar]'),null);
  assert.match(d.querySelector('.hosted-invitation-page').textContent,/liste d’attente/);
 }finally{w.close()}
});

test('input picker switches one track, meters locally and discards a late switch after a swipe',async()=>{
 const {window:w,document:d}=await experience(true);
 try{
  const prompts=localDevicePrompts(w),devices=w.navigator.mediaDevices,requests=[];
  const request=devices.getUserMedia;
  devices.getUserMedia=c=>{requests.push(c);return request(c)};
  devices.enumerateDevices=async()=>['audio','video'].flatMap(kind=>['a','b'].map(id=>({kind:kind+'input',deviceId:id,label:'<b>'+kind+id+'</b>'})));
  let closed=0,frame;
  w.AudioContext=class{
   createAnalyser(){return{getFloatTimeDomainData(a){a.fill(.1)}}}
   createMediaStreamSource(){return{connect(){},disconnect(){}}}
   close(){closed++;return Promise.resolve()}
  };
  await openThemedTable(w);w.pauseCallClock();w.tableFilter('all');w.callDemoStart();w.callSessionPeerArrived();
  w.requestAnimationFrame=cb=>{frame=cb;return 30};
  const picker=k=>d.querySelector('[data-input="'+k+'"]');
  for(const kind of ['video','audio']){
   const start=w.callDemoToggleDevice(kind);prompts.at(-1).track.getSettings=()=>({deviceId:'a'});
   prompts.at(-1).grant();await start;await new Promise(r=>setTimeout(r,0));
   assert.equal(picker(kind).options.length,2);assert.equal(picker(kind).querySelector('b'),null);
  }
  frame(100);assert.ok(d.querySelector('.call-signal meter').value>0);
  const switchToNext=kind=>{picker(kind).selectedIndex=1;picker(kind).dispatchEvent(new w.Event('change'))};
  switchToNext('video');
  assert.equal(requests[2].video.deviceId.exact,'b');assert.equal(requests[2].audio,false);
  assert.equal(prompts[0].track.readyState,'ended');assert.equal(prompts[1].track.readyState,'live');
  prompts[2].grant();await new Promise(r=>setTimeout(r,0));
  switchToNext('audio');assert.equal(requests[3].audio.deviceId.exact,'b');assert.equal(closed,1);
  assert.equal(d.querySelector('.call-signal meter').value,0);
  w.callDemoSwipe('pass');prompts[3].grant();await new Promise(r=>setTimeout(r,0));
  assert.ok(prompts.every(p=>p.track.readyState==='ended'));assert.ok(d.querySelector('.call-inputs').hidden);
  assert.equal(picker('audio').options.length,0);
 }finally{w.close()}
});

test('front camera fallback requests rear only and stays off on refusal',async()=>{
 const {window:w,document:d}=await experience(true);
 try{
  const prompts=localDevicePrompts(w);
  await openThemedTable(w);w.pauseCallClock();w.tableFilter('all');w.callDemoStart();w.callSessionPeerArrived();
  const start=w.callDemoToggleDevice('video');prompts[0].track.getSettings=()=>({facingMode:'user'});
  prompts[0].grant();await start;
  let constraints;
  w.navigator.mediaDevices.getUserMedia=async c=>{constraints=c;throw new w.DOMException('Denied','NotAllowedError')};
  const camera=d.querySelector('[data-input="video"]');
  assert.match(camera.options[1].textContent,/arrière/);camera.selectedIndex=1;
  camera.dispatchEvent(new w.Event('change'));await new Promise(r=>setTimeout(r,0));
  assert.equal(constraints.video.facingMode.exact,'environment');assert.equal(constraints.audio,false);
  assert.equal(prompts[0].track.readyState,'ended');assert.equal(d.querySelector('#callDemoCam').getAttribute('aria-pressed'),'false');
  assert.match(d.querySelector('#callDemoDeviceStatus').textContent,/refusé/);
 }finally{w.close()}
});

test('table check is optional, stops on mode change or back and ignores late grants',async()=>{
 const {window:w,document:d}=await experience(true);
 try{
  const prompts=localDevicePrompts(w);
  await openThemedTable(w);w.pauseCallClock();w.tableFilter('all');
  d.querySelector('[data-wish-next]').click();
  const mode=d.querySelector('#callDemoMode'),mic=d.querySelector('[data-check=audio]'),cam=d.querySelector('[data-check=video]');
  assert.equal(prompts.length,0);
  cam.click();assert.equal(prompts[0].track.kind,'video');
  prompts[0].grant();await new Promise(r=>setTimeout(r,0));
  assert.ok(d.querySelector('.table-input-result video').srcObject);
  mode.value='audio';mode.dispatchEvent(new w.Event('change'));
  assert.ok(cam.hidden);assert.equal(prompts[0].track.readyState,'ended');
  mic.click();assert.equal(prompts[1].track.kind,'audio');
  d.querySelector('[data-wish-back]').click();prompts[1].grant();await new Promise(r=>setTimeout(r,0));
  assert.equal(prompts[1].track.readyState,'ended');assert.equal(w.callVisits(),0);
  assert.ok(d.querySelector('.conversation-view .call-inputs').hidden);
 }finally{w.close()}
});

test('confirming a table stops active and pending checks before the first duo',async()=>{
 const {window:w,document:d}=await experience(true);
 try{
  const prompts=localDevicePrompts(w);
  await openThemedTable(w);w.pauseCallClock();w.tableFilter('all');
  d.querySelector('[data-wish-next]').click();
  d.querySelector('[data-check=audio]').click();prompts[0].grant();await new Promise(r=>setTimeout(r,0));
  d.querySelector('[data-check=video]').click();
  assert.equal(w.callVisits(),0);
  w.callDemoStart();w.callSessionPeerArrived();
  prompts[1].grant();await new Promise(r=>setTimeout(r,0));
  assert.equal(w.callRehearsal().phase,'date');assert.equal(prompts.length,2);
  assert.ok(prompts.every(p=>p.track.readyState==='ended'));
  assert.ok(d.querySelector('.call-self #callDemoLocalVideo'));
  assert.equal(d.querySelector('#callDemoMic').getAttribute('aria-pressed'),'false');
 }finally{w.close()}
});

test('free member sees the daily cost before joining and can add an entry in place without spending until the first exchange',async()=>{
 const v=await experience(true,{},false,'',{mobile:true}),{window:w,document:d,calls}=v;
 try{
  await openThemedTable(w);w.pauseCallClock();w.tableFilter('all');d.querySelector('[data-wish-next]').click();
  const pre=d.querySelector('#callDemoPreflight'),card=pre.querySelector('.entry-access-card'),confirm=pre.querySelector('.table-preflight-footer > .primary'),wallet=w.callWallet(),before=calls.length;
  assert.equal(pre.dataset.wishStep,'2');assert.match(card.textContent,/1 entrée gratuite disponible/);assert.match(card.textContent,/tous salons confondus/);assert.match(card.textContent,/0,99/);
  card.querySelector('[data-access-kind=entry]').click();assert.equal(d.querySelectorAll('#modal [data-formula]:enabled').length,2);
  d.querySelector('[data-room-close]').click();assert.equal(wallet.entryCredits,0);assert.equal(w.callVisits(),0);
  w.salonRehearsal().visits=1;w.callDemoRefresh();assert.equal(confirm.disabled,true);assert.match(card.textContent,/déjà utilisée/);
  w.callDemoStart();w.callSessionPeerArrived();assert.equal(w.callRehearsal().phase,'preview');assert.equal(d.querySelector('[data-call-wait]'),null);
  card.querySelector('[data-access-kind=entry]').click();d.querySelector('[data-formula=entry]').click();
  const payment=d.querySelector('#shopConfirm');payment.click();assert.equal(wallet.entryCredits,0);
  d.querySelector('#shopTerms').click();payment.click();payment.click();
  assert.equal(wallet.orders.length,1);assert.equal(wallet.entryCredits,1);assert.equal(w.callVisits(),1);assert.equal(w.route(),'table');assert.equal(pre.dataset.wishStep,'2');assert.equal(confirm.disabled,false);
  assert.match(card.textContent,/1 accès supplémentaire disponible/);
  w.callDemoStart();assert.equal(wallet.entryCredits,1);w.callSessionPeerArrived();assert.equal(wallet.entryCredits,0);assert.equal(w.callVisits(),2);assert.equal(w.callRehearsal().phase,'date');assert.equal(calls.length,before);
 }finally{w.close()}
});

test('premium access remains included and real catalogue offers do not enable simulated purchases',async()=>{
 const v=await experience(true),{window:w,document:d,calls}=v;
 try{
  await w.go('salon');const before=calls.length;
  const CTA=d.querySelector('.community-entry-info [data-access-kind=entry]');assert.ok(CTA);CTA.click();
  assert.equal(d.querySelectorAll('#modal [data-formula]:enabled').length,0);assert.match(d.querySelector('#modal').textContent,/achats réels ne sont pas encore ouverts/);
  d.querySelector('[data-access-premium]').click();assert.equal(d.querySelectorAll('#modal [data-formula]:enabled').length,0);d.querySelector('[data-room-close]').click();assert.equal(calls.length,before);
  await openThemedTable(w);w.pauseCallClock();w.tableFilter('all');d.querySelector('[data-wish-next]').click();
  w.setCallPremium(true);w.salonRehearsal().visits=1;w.callDemoRefresh();
  const card=d.querySelector('.entry-access-card');assert.match(card.textContent,/Premium · Entrée incluse/);assert.equal(card.querySelector('[data-entry-options]').hidden,true);assert.equal(d.querySelector('.table-preflight-footer > .primary').disabled,false);
  w.callDemoStart();w.callSessionPeerArrived();assert.equal(w.callRehearsal().phase,'date');assert.equal(w.callWallet().entryCredits,0);
 }finally{w.close()}
});

test('radar preview and zoom are local, require confirmation and suppress small groups',async()=>{
 const v=await experience(true),{window:w,document:d,calls}=v;
 try{
  await openThemedTable(w);w.tableDemoOpen('nearby');w.pauseCallClock();w.tableFilter('all');
  const el=sel=>d.querySelector(sel),click=sel=>el(sel).click();
  const wallet=w.callWallet(),orders=wallet.orders.length,requests=calls.length;
  click('[data-try-city]');assert.equal(el('[data-reveal]').hidden,false);
  click('[data-layer=map]');click('[data-zoom="1"]');assert.equal(el('.atlas-canvas').dataset.mode,'map');
  assert.match(el('.atlas-scale').textContent,/1.5/);
  click('[data-reveal]');click('[data-cancel]');assert.equal(el('.atlas-zones b'),null);
  click('[data-reveal]');click('[data-unlock]');assert.ok(d.querySelectorAll('.atlas-zones b').length>=2);
  assert.ok([...d.querySelectorAll('.atlas-zones b')].every(b=>Number(b.textContent)>=3));
  w.tableFilter('nonbinary');assert.equal(el('.atlas-zones b'),null);
  click('[data-nearby-clear]');assert.equal(el('.atlas-zones b'),null);assert.equal(el('[data-reveal]').hidden,true);
  assert.equal(wallet.orders.length,orders);assert.equal(calls.length,requests);
 }finally{w.close()}
});
test('destination search and shared activities restrict the rehearsal pool without granting portraits',async()=>{
 const v=await experience(true),{window:w,document:d}=v;
 try{
  await openThemedTable(w);
  for(const slug of ['travel','sport','culture','profession','random','astrology']){
   w.tableDemoOpen(slug);w.pauseCallClock();w.tableFilter('all');
   const panel=d.querySelector('.theme-preferences');
   if(slug==='travel'){
    assert.equal(panel.querySelectorAll('.passport-grid label').length,249);
    const search=panel.querySelector('input[type=search]');search.value='senegal';search.dispatchEvent(new w.Event('input',{bubbles:true}));
    assert.equal(panel.querySelector('.passport-grid label:not([hidden]) input').value,'Sénégal');
   }
   panel.querySelector('label:not([hidden]) input[data-group]').click();
   if(slug==='astrology'){
    assert.equal(panel.querySelectorAll('[data-score]').length,12);
    const filter=panel.querySelector('[data-detail=signFilter]');filter.selectedIndex=2;filter.dispatchEvent(new w.Event('change',{bubbles:true}));
   }
   const count=parseInt(d.querySelector('#tableCompatibleCount').textContent,10);
   assert.ok(count>0&&count<19,slug+' '+count);
   assert.equal(d.querySelector('#memberSeats .music-seat-count'),null);
   panel.querySelector('[data-clear]').click();
   assert.equal(parseInt(d.querySelector('#tableCompatibleCount').textContent,10),19);
  }
 }finally{w.close()}
});

test('Scorpion recolours the anonymous circle and filters both the gallery and the actual duo',async()=>{
 const {window:w,document:d}=await experience(true);
 try{
  await openThemedTable(w);w.tableDemoOpen('astrology');w.pauseCallClock();w.tableFilter('all');
  const q=sel=>d.querySelector(sel),scores=()=>[...d.querySelectorAll('#memberSeats [data-tone]')].map(b=>Number(b.dataset.tone));
  q('#memberSeats .vacant').click();
  const chosen=q('#memberSeats .tour-self').dataset.seat;
  q('.theme-preferences input[value="Scorpion"]').click();
  assert.ok(scores().includes(55)&&scores().includes(92));
  assert.equal(scores().length,19);
  q('.astro-best').click();
  assert.equal(q('#memberSeats .tour-self').dataset.seat,chosen);
  assert.ok(scores().length>0&&scores().length<19&&scores().every(n=>n>=80));
  assert.equal(scores().length,d.querySelectorAll('#tablePhotos img').length);
  assert.equal(q('#memberSeats img:not([src="/profile-locked.svg"])'),null);
  const remaining=scores().length;
  w.callDemoStart();w.callSessionPeerArrived();
  assert.equal(w.callRehearsal().participants.length,remaining);
  assert.match(q('.duo-ribbon').textContent,/Scorpion × .+ · (84|86|92) %/);
  assert.ok(Number(q('.call-peer').dataset.tone)>=80);
 }finally{w.close()}
});
test('central swipe follows the displayed neighbour in both directions and likes only on right',async()=>{
 const {window:w,document:d}=await experience(true);
 try{
  await openThemedTable(w);w.pauseCallClock();w.setCallPremium(true);w.tableFilter('all');w.callDemoStart();w.callSessionPeerArrived();
  for(const [side,x] of [['right',200],['left',10]]){
   const before=w.callRehearsal().personId,deck=d.querySelector('#encounterDeck');
   const name=deck.querySelector('.'+side+' span').textContent;
   const center=deck.querySelector('.center');
   for(const [type,clientX] of [['pointerdown',100],['pointermove',x],['pointerup',x]]){
    center.dispatchEvent(new w.MouseEvent(type,{bubbles:true,clientX,clientY:100}));
    if(type==='pointermove')assert.equal(deck.dataset.toward,side);
   }
   const state=w.callRehearsal();
   assert.equal(w.MomentoSalon.people.find(p=>p.id===state.personId).name,name);
   assert.equal(state.records[before].mine===true,side==='right');
  }
 }finally{w.close()}
});

test('stage drag previews the target, resets on cancellation and rotates without a stray like',async()=>{
 const {window:w,document:d}=await experience(true);
 try{
  await openThemedTable(w);w.pauseCallClock();w.setCallPremium(true);w.tableFilter('all');w.callDemoStart();w.callSessionPeerArrived();
  const deck=d.querySelector('#encounterDeck'),stage=d.querySelector('#callDemoStage');
  const fire=(type,x)=>stage.dispatchEvent(new w.MouseEvent(type,{bubbles:true,clientX:x,clientY:100}));
  const before=w.callRehearsal().personId,name=deck.querySelector('.left span').textContent;
  fire('pointerdown',100);fire('pointermove',190);
  assert.equal(deck.dataset.toward,'right');
  fire('pointercancel',190);fire('pointerup',190);
  assert.equal(deck.dataset.toward,undefined);
  assert.equal(w.callRehearsal().personId,before);
  fire('pointerdown',100);fire('pointermove',10);
  assert.equal(deck.dataset.toward,'left');
  fire('pointerup',10);
  const state=w.callRehearsal();
  assert.equal(w.MomentoSalon.people.find(p=>p.id===state.personId).name,name);
  assert.notEqual(state.records[before].mine,true);
 }finally{w.close()}
});

test('a neighbour disappearing mid-swipe never redirects a like, even after a deck refresh',async()=>{
 const {window:w,document:d}=await experience(true);
 try{
  await openThemedTable(w);w.pauseCallClock();w.tableFilter('all');w.callDemoStart();w.callSessionPeerArrived();
  const state=w.callRehearsal(),current=state.personId,round=state.round;
  const send=(node,type,x)=>node.dispatchEvent(new w.MouseEvent(type,{bubbles:true,clientX:x,clientY:100}));
  const next=()=>state.participants.filter(id=>id!==current&&!state.seen.includes(id)&&!state.blocked.includes(id));
  const stage=d.querySelector('#callDemoStage');
  for(const selector of ['#callDemoStage','#encounterDeck .center']){
   const node=d.querySelector(selector);
   send(node,'pointerdown',70);
   state.blocked.push(next()[1]);
   if(node===stage)w.callDemoRefresh();
   send(node,'pointerup',175);
   assert.equal(state.personId,current);
   assert.equal(state.round,round);
   assert.notEqual(state.records[current].mine,true);
  }
  const expected=next()[1];
  send(stage,'pointerdown',70);send(stage,'pointerup',175);
  assert.equal(state.personId,expected);
  assert.equal(state.records[current].mine,true);
 }finally{w.close()}
});

test('keyboard ignores a stale neighbour and key repeats, then accepts a fresh choice',async()=>{
 const {window:w,document:d}=await experience(true);
 try{
  await openThemedTable(w);w.pauseCallClock();w.tableFilter('all');w.callDemoStart();w.callSessionPeerArrived();
  const state=w.callRehearsal(),current=state.personId;
  const [left,right,other]=state.participants.filter(id=>id!==current&&!state.seen.includes(id));
  const press=repeat=>d.querySelector('#callDemoStage').dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowRight',repeat,bubbles:true}));
  state.blocked.push(left);
  press(false);press(true);
  assert.equal(state.personId,current);
  assert.notEqual(state.records[current].mine,true);
  press(false);
  assert.equal(state.personId,other);
  assert.notEqual(state.personId,right);
  press(true);assert.equal(state.personId,other);
 }finally{w.close()}
});

test('staying in a private extension invalidates its previous leave button',async()=>{
 const {window:w,document:d}=await experience(true);
 try{
  openCallWithChoices(w);w.pauseCallClock();w.callDemoStart();w.callSessionPeerArrived();
  const state=w.callRehearsal(),current=state.personId;
  w.callDemoLike();w.callDemoPeerLike(true);w.setCallCredit(1);
  w.callDemoRequest('continue');w.callDemoSendExtension();
  w.callDemoExtensionAnswer('peer',true,state.records[current].requests.continue.token);
  assert.equal(state.phase,'continued');
  w.callDemoSwipe('pass');
  const old=d.querySelector('[data-end-duo]');
  d.querySelector('[data-stay-duo]').click();
  assert.equal(d.querySelector('#modal').open,false);
  w.callDemoSwipe('pass');old.click();
  assert.equal(state.personId,current);assert.equal(state.phase,'continued');
  d.querySelector('[data-end-duo]').click();
  assert.notEqual(state.personId,current);
  assert.equal(w.callWallet().videoCredits,0);
  assert.equal(w.callWallet().orders.length,0);
 }finally{w.close()}
});

test('theme presence is opt-in and clears names on exit',async()=>{
 const v=await experience(true,{},false,'?salon=travel#table-ronde');
 try{
  const {window:w,document:d}=v,calls=[];
  w.api=async(path,body)=>{calls.push(body);return body.action==='list'?{tables:[{number:1,occupied:50},{number:2,occupied:4}]}:{active:true,names:['<Ali>'],number:2,capacity:50}};
  assert.equal(d.querySelector('.roundtable-demo,.member-table'),null);
  assert.equal(calls.length,0);
  const [size,choice]=d.querySelectorAll('.lobby-filters select');
  size.value='50';await size.onchange();
  assert.equal(choice.options[1].disabled,true);choice.value='2';choice.onchange();
  assert.equal(d.querySelector('.theme-lobby .primary').textContent,'Rejoindre la table 2');
  d.querySelector('.theme-lobby .primary').click();
  await new Promise(r=>setTimeout(r,10));
  assert.equal(calls[0].theme,'travel');
  assert.equal(d.querySelector('.theme-lobby li:last-child').textContent,'<Ali>');
  d.querySelector('.theme-lobby .text-button').click();
  assert.equal(d.querySelector('.theme-lobby li'),null);
  assert.deepEqual(calls.map(x=>x.action),['list','join','leave']);assert.equal(calls[1].capacity,50);assert.equal(calls[1].number,2);
  assert.equal(calls[0].visit,calls[1].visit);
 }finally{v.dom.window.close()}
});

test('QR for published invitation uses the exact link and ignores late loading',async()=>{
 const v=await experience(true);
 try{
  const {window:w,document:d}=v,fetch=w.fetch;
  const room={id:'00000000-0000-4000-8000-000000000001',title:'Voyages',theme:'travel',status:'published',opensAt:new Date(Date.now()+86400000).toISOString(),capacity:20,women:0,men:0,waiting:0,shareCode:'00000000-0000-4000-8000-000000000002'};
  w.fetch=(path,options)=>path==='/api/service/hosted'?Promise.resolve(Response.json({rooms:[room]})):fetch(path,options);
  await w.go('hosted');w.hostedShare(room.id);
  const mod=await import('../src/vendor/invitation-qr.mjs'),phone=d.querySelector('.invitation-phone');
  let resolve;
  w.loadInvitationQR=()=>new Promise(r=>{resolve=r});
  phone.open=true;await new Promise(r=>setTimeout(r,20));
  phone.open=false;resolve(mod);await new Promise(r=>setTimeout(r,20));
  assert.equal(phone.querySelector('svg'),null);
  assert.equal(d.querySelector('.hosted-share-image').hidden,false);
  w.loadInvitationQR=async()=>mod;
  phone.open=true;await new Promise(r=>setTimeout(r,20));
  const expected=d.createElement('div');expected.innerHTML=mod.invitationQR(w.location.origin+'/salon/'+room.shareCode);
  assert.equal(phone.querySelector('path').getAttribute('d'),expected.querySelector('path').getAttribute('d'));
  d.querySelector('#modal').close();
  await new Promise(r=>setTimeout(r,20));
  assert.equal(phone.isConnected,false);
 }finally{v.dom.window.close()}
});

test('two member screens share the same real roster across arrival and exit, never a demo',async()=>{
 const {createSupabaseFixture}=await import('./helpers/supabase-fixture.mjs');
 const {actor,rpc,A,B}=await import('./helpers/readiness-pair.mjs');
 const {supabaseCommunityAPI}=await import('../worker/supabase-community.mjs');
 const db=await createSupabaseFixture(),devices=[];
 try{
  for(const [id,name] of [[A,'Lou'],[B,'Ali']]){
   await db.query('insert into auth.users(id) values($1)',[id]);
   await db.query('insert into auth.sessions(id,user_id) values($1,$1)',[id]);
   await db.query("insert into public.profiles(id,display_name,age,city,terms_version,privacy_version) values($1,$2,28,'Paris','test','test')",[id,name]);
   const origin='https://momento.example';
   const v=await experience(true,{},false,'?salon=nearby#table-ronde',{intercept(path,options){
    if(path==='/api/me')return Response.json({accountRef:id,persistence:'supabase',profile:{name,age:28,city:'Paris',gender:'unspecified'}});
    if(path==='/api/service/community/lobby')return supabaseCommunityAPI(new Request(origin+path,{method:options.method,headers:{...options.headers,Origin:origin},body:options.body}),{},{origin,readJSON:r=>r.json(),context:{supabase:{rpc:async(fn,args)=>({data:await db.transaction(async tx=>{await actor(tx,id);return rpc(tx,fn,Object.values(args))})})}}});
   }});
   devices.push(v);
   const original=v.window.setTimeout;
   v.window.setTimeout=(fn,ms,...args)=>(ms===4000||ms===8000)?(v.renew=fn,0):original(fn,ms,...args);
   assert.equal(v.document.querySelector('.roundtable-demo,.member-table,.table-seat'),null);
   if(id===A){
    const format=v.document.querySelector('.lobby-filters select');
    format.value='50';await format.onchange();
    v.document.querySelector('.theme-lobby .primary').click();
   }else{
    for(let i=0;!v.document.querySelector('.lobby-open-tables button')&&i<100;i++)await new Promise(r=>setTimeout(r,10));
    const occupied=v.document.querySelector('.lobby-open-tables button');
    assert.match(occupied.textContent,/1\/50/);
    occupied.click();
   }
   for(let i=0;!v.renew&&i<100;i++)await new Promise(r=>setTimeout(r,10));
   assert.ok(v.renew,v.document.querySelector('.theme-lobby').textContent);
   if(id===A){
    assert.ok(v.document.querySelector('#app > .lobby-france + .theme-lobby .lobby-radar'));
    assert.equal(v.document.querySelector('.lobby-chat,[data-greeting]'),null);
    await v.renew();
    assert.match(v.document.querySelector('.theme-lobby [role=status]').textContent,/Table ouverte/);
    assert.deepEqual([...v.document.querySelectorAll('.theme-lobby li')].map(li=>li.textContent),['Lou (vous)']);
    assert.equal(v.document.querySelector('.lobby-wait').hidden,false);
   }
  }
  const radar=devices[0].document.querySelector('.lobby-radar>span');
  assert.equal(radar.getAttribute('aria-hidden'),'true');
  const [pc,phone]=devices,roster=v=>Array.from(v.document.querySelectorAll('.theme-lobby li'),x=>x.firstChild.textContent);
  assert.equal(pc.document.querySelector('.lobby-wait').hidden,false);
  assert.equal(phone.document.querySelector('.lobby-photo')?.textContent,'Photo Premium');
  assert.equal(phone.document.querySelector('img[src*="/api/profile-photo/table/"]'),null);
  assert.deepEqual(roster(phone),['Ali (vous)','Lou']);
  assert.equal(phone.document.querySelector('.lobby-message'),null);
  phone.document.querySelector('.lobby-photo').click();
  assert.ok(phone.document.querySelector('#modal[open] .table-price'));
  assert.equal(phone.document.querySelector('#modal [data-formula]'),null);
  phone.document.querySelector('[data-room-close]').click();
  phone.document.querySelector('#headerWallet').click();
  phone.document.querySelector('[data-room-close]').click();
  await phone.renew();
  assert.deepEqual(roster(phone),['Ali (vous)','Lou']);
  await pc.renew();
  assert.deepEqual(roster(pc),['Lou (vous)','Ali']);
  assert.equal(pc.document.querySelector('.lobby-radar>span'),radar);
  assert.match(pc.document.querySelector('.lobby-arrival').textContent,/Ali vient/);
  assert.equal(pc.document.querySelector('.lobby-wait').hidden,true);
  await db.query("insert into public.entitlements(user_id,environment,kind,ends_at) values($1,'test','premium',now()+interval '1 day')",[A]);
  await db.query("insert into public.profile_media(user_id,kind,object_path) values($1,'avatar',$2)",[B,B+'/avatar-'+A+'.jpg']);
  await pc.renew();
  assert.equal(pc.document.querySelector('#shellPlanStatus').textContent,'Premium');
  pc.document.querySelector('.lobby-photo').click();
  assert.ok(pc.document.querySelector('[data-table-portrait] img'));

  await phone.window.go('home');
  assert.equal(phone.document.querySelector('.lobby-france'),null);
  await pc.renew();
  assert.deepEqual(roster(pc),['Lou (vous)']);
  assert.equal(pc.document.querySelector('[data-table-portrait]'),null);
  assert.equal(pc.document.querySelector('.lobby-wait').hidden,false);
 }finally{for(const v of devices)v.dom.window.close();await db.close()}
});

test('empty member lobby starts solo and can restart after expiry without changing format',async()=>{
 const v=await experience(true,{},false,'?salon=travel#table-ronde');
 try{
  const {window:w,document:d}=v,calls=[];
  const original=w.setTimeout;
  let renew;
  w.setTimeout=(fn,ms,...args)=>(ms===4000||ms===8000)?(renew=fn,0):original(fn,ms,...args);
  w.api=async(path,body)=>{
   calls.push(body);
   if(body.action==='list')return {tables:[]};
   if(body.action==='renew')return {active:false};
   return {active:true,names:[],number:1,capacity:100};
  };
  const size=d.querySelector('.lobby-filters select'),launch=d.querySelector('.theme-lobby .primary');
  size.value='100';await size.onchange();
  assert.equal(launch.textContent,'Lancer la table');
  launch.click();launch.click();await new Promise(r=>setTimeout(r,10));
  assert.equal(d.querySelector('.lobby-wait').hidden,false);
  await renew();
  assert.equal(d.querySelector('.theme-lobby li'),null);
  assert.equal(launch.closest('[hidden]'),null);
  launch.click();await new Promise(r=>setTimeout(r,10));
  assert.deepEqual(calls.map(x=>x.action),['list','join','renew','join']);
  assert.notEqual(calls[1].visit,calls[3].visit);
  assert.ok(calls.every(x=>x.capacity===100&&x.number===0));
  assert.equal(d.querySelector('.lobby-wait').hidden,false);
 }finally{v.dom.window.close()}
});

test('member table only offers real participants and leaves explicitly',async()=>{
 const v=await experience(true,{},false,'?salon=travel#table-ronde');
 try{
  const {window:w,document:d}=v,actions=[];
  d.querySelector('.lobby-filters select').value='50';
  w.api=async(path,body)=>{actions.push(body.action);return {active:true,names:['Ali'],number:1,capacity:50,premium:false}};
  d.querySelector('.theme-lobby .primary').click();
  await new Promise(r=>setImmediate(r));
  assert.equal(d.querySelector('[data-try-demo],.roundtable-demo'),null);
  assert.deepEqual(actions,['join']);
  assert.match(d.querySelector('.theme-lobby ul').textContent,/Ali/);
  d.querySelector('.theme-lobby > button.text-button').click();
  assert.deepEqual(actions,['join','leave']);
 }finally{v.dom.window.close()}
});

test('radar joins by selected hub only and clears names on exit',async()=>{
 const v=await experience(true,{},false,'?salon=nearby#table-ronde');
 try{
  const {window:w,document:d}=v,actions=[];
  w.api=async(path,body)=>{actions.push(body);return {active:true,premium:false,members:[{hub:2,name:'Lou <b>'}]}};
  const view=d.querySelector('.zone-viewport'),svg=view.querySelector('svg'),original=svg.getAttribute('viewBox');
  view.dispatchEvent(new w.WheelEvent('wheel',{deltaY:-1}));
  assert.notEqual(svg.getAttribute('viewBox'),original);
  assert.equal(actions.length,0);
  d.querySelector('.zone-pin[title="Paris"]').click();
  d.querySelector('.zone-launch select').value='50';
  d.querySelector('[data-zone-start]').click();
  await new Promise(r=>setImmediate(r));
  assert.equal(actions[0].capacity,50);
  assert.equal(actions[0].hub,1);
  assert.equal(actions[0].radius,20);
  assert.ok(d.querySelector('.zone-atlas select').disabled);
  assert.match(d.querySelector('.zone-members ul').textContent,/Lou <b>/);
  assert.equal(d.querySelector('.zone-members ul b'),null);
  assert.equal(d.querySelector('.zone-heat:not([hidden])')?.hidden,false);
  assert.equal(d.querySelector('.zone-pins b'),null);
  d.querySelector('.theme-lobby > button.text-button').click();
  assert.equal(actions.at(-1).action,'leave');
  assert.equal(d.querySelector('.zone-pins'),null);
 }finally{v.dom.window.close()}
});

test('nearby circles use consented device position, suppress overlapping creation and ignore late location',async()=>{
 const v=await experience(true,{},false,'?salon=nearby#table-ronde');
 try{
  const {window:w,document:d}=v,requests=[];
  let grant;
  Object.defineProperty(w.navigator,'geolocation',{value:{getCurrentPosition(ok){grant=ok}}});
  w.api=async(path,body)=>{
   assert.equal(path,'/community/circles');requests.push(body);
   return {available:true,credits:0,nearby:[{id:8,hub:1,radius:20,capacity:20,seats:3,overlap:false},{id:7,hub:32,radius:20,capacity:50,seats:1,overlap:true}]};
  };
  d.querySelector('.zone-tools select').value='32';
  const open=d.querySelector('.circle-open'),sheet=d.querySelector('.circle-sheet');
  open.click();
  const locate=sheet.querySelector(':scope > button');
  assert.equal(grant,undefined);
  locate.click();sheet.querySelector('.circle-head button').click();
  const gps={coords:{latitude:48.8566,longitude:2.3522}};
  grant(gps);
  assert.equal(requests.length,0);
  open.click();locate.click();grant(gps);
  await new Promise(r=>setImmediate(r));
  assert.deepEqual([requests[0].action,requests[0].lat,requests[0].lon],['list',4886,235]);
  assert.match(sheet.querySelector('.circle-items button:first-child.primary').textContent,/Lyon.*Rejoindre/);
  assert.match(sheet.querySelector('.circle-notice').textContent,/Une personne/);
  assert.equal(requests.length,1);
  assert.doesNotMatch(sheet.textContent,/Créer ici/);
  assert.match(sheet.textContent,/Boutique/);
 }finally{v.dom.window.close()}
});

test('member shop keeps the page and confirms only once after changing categories',async()=>{
 const v=await experience(true),{window:w,document:d}=v;
 const click=q=>d.querySelector(q).click();
 try{
  await w.go('plans');
  const root=d.querySelector('#app').firstElementChild,url=w.location.href;
  click('[data-discovery-page=shop]');
  click('[data-offer-kind=video]');click('[data-formula=video]');
  const stale=d.querySelector('#shopConfirm');
  click('[data-room-change]');click('[data-offer-kind=host]');click('[data-formula=host50]');
  click('#shopTerms');stale.click();assert.equal(w.callWallet().orders.length,0);
  const confirm=d.querySelector('#shopConfirm');confirm.click();confirm.click();
  assert.equal(w.callWallet().hostCredits,2);assert.equal(w.callWallet().orders.length,1);
  assert.equal(d.querySelector('#modal').open,false);
  assert.equal(d.querySelector('#app').firstElementChild,root);assert.equal(w.location.href,url);
  assert.equal(v.calls.some(p=>/checkout|shop-test/.test(p)),false);
 }finally{v.dom.window.close()}
});

test('member manages local renewal and refund in place without stale actions or payment requests',async()=>{
 const v=await experience(true),{window:w,document:d}=v;
 const click=q=>d.querySelector(q).click();
 try{
  await w.go('plans');
  const root=d.querySelector('#app').firstElementChild,url=w.location.href;
  click('[data-discovery-page=shop]');click('[data-formula=month]');
  click('#shopImmediate');click('#shopTerms');click('#shopConfirm');
  const wallet=w.callWallet();
  click('[data-discovery-page=shop]');click('[data-shop-history]');
  click('[data-stop-renew]');click('[data-shop-approve]');
  assert.equal(wallet.subscription.renew,false);assert.equal(w.MomentoShop.active(wallet),true);
  click('[data-review-refund]');
  const stale=d.querySelector('[data-shop-approve]');
  click('[data-history-back]');stale.click();assert.equal(wallet.subscription.refunded,false);
  click('[data-review-refund]');click('[data-shop-approve]');
  assert.equal(wallet.orders[0].refundedCents,990);assert.equal(w.MomentoShop.active(wallet),false);
  assert.equal(d.querySelector('[data-review-refund]'),null);
  for(let i=0;i<5;i++)w.MomentoShop.buy(wallet,'entry',{id:'demo-extra-'+i});
  click('[data-shop-back]');click('[data-shop-history]');
  assert.equal(d.querySelectorAll('#modal .table-price').length,5);
  click('[data-older]');assert.match(d.querySelector('#modal .table-price').textContent,/Remboursé/);
  click('[data-newer]');assert.equal(d.querySelector('[data-newer]'),null);
  click('[data-shop-back]');click('[data-room-close]');
  assert.equal(d.querySelector('#app').firstElementChild,root);assert.equal(w.location.href,url);
  assert.equal(v.calls.some(p=>/checkout|shop-test/.test(p)),false);
 }finally{v.dom.window.close()}
});

test('Stripe sandbox stays in admin and waits for signed server confirmation',async()=>{
 let confirmed=false,starts=0,complete,destroyed=0;
 const v=await experience(true,{},true,'',{intercept:(path,opts)=>{
  if(path.startsWith('/api/service/admin?'))return Response.json({role:'admin',counts:{},reports:[],audit:[],sandboxCheckout:true});
  if(path==='/api/service/admin/sandbox-checkout'){
   if(JSON.parse(opts.body).action==='start'){starts++;return Response.json({publicKey:'pk_test_fake',clientSecret:'cs_test_fake'})}
   return Response.json({confirmed,cents:99,sku:'entry'});
  }
 }});
 const {window:w,document:d}=v,tick=()=>new Promise(r=>setImmediate(r));
 try{
  await w.go('admin');const url=w.location.href;
  w.Stripe=()=>({createEmbeddedCheckoutPage:async opts=>{
   complete=opts.onComplete;return {mount:()=>{},destroy:()=>destroyed++};
  }});
  d.querySelector('.admin-card .admin-actions button:last-child').click();
  const start=d.querySelector('.sandbox-checkout [data-start]');
  start.click();start.click();d.querySelector('script[src^="https://js.stripe.com"]').onload();await tick();
  complete();await tick();assert.match(d.querySelector('.sandbox-checkout').textContent,/en attente/);
  confirmed=true;d.querySelector('.sandbox-checkout [data-check]').click();await tick();
  assert.match(d.querySelector('.sandbox-checkout').textContent,/Test confirmé/);
  assert.equal(destroyed,1);assert.equal(starts,1);assert.equal(w.location.href,url);
 }finally{v.dom.window.close()}
});

test('visit walls filter actual seats and keep the original portrait and visit',async()=>{
 for(const [theme,k,peer] of [['culture','c2','c2'],['travel','nJP','vJP'],['sport','s0','s0'],['astrology','a7','a11'],['profession','j0','j0']]){
  const v=await experience(true,{},false,'?salon='+theme+'#table-ronde');
  try{
   const {document:d,window:w}=v;
   const picks=[],key='00000000-0000-4000-8000-000000000022';
   w.api=async(path,body)=>{if(body.action==='join')picks.push(...body.picks);return {active:true,names:['Ali','Lou'],number:1,capacity:20,picks:[[],[peer]],premium:true,portraits:[null,key]}};
   const items=d.querySelectorAll('.wall-grid button');
   if(theme==='travel')assert.equal(items.length,249);
   items[theme==='travel'?7:Number(k.slice(1))].click();
   d.querySelector('.theme-lobby .primary').click();await new Promise(r=>setImmediate(r));
   assert.deepEqual(picks,[k]);
   const f=d.querySelector('.wall-filter select');f.value=theme==='travel'?'guide':'match';f.onchange();
   const seats=d.querySelectorAll('.theme-lobby li');assert.equal(seats.length,2);
   assert.match(seats[1].textContent,/Lou/);assert.match(seats[1].textContent,/Voir la photo/);
   f.value='all';f.onchange();assert.equal(d.querySelectorAll('.theme-lobby li').length,3);
  }finally{v.dom.window.close()}
 }
});
