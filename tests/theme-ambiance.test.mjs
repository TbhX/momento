import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
import {createRequire} from 'node:module';
const themes=createRequire(import.meta.url)('../src/client/themes.js');
test('eight distinct ambiances and safe optional links, random keeps the supplied eligible pool',()=>{
 assert.equal(themes.catalog.length,8);assert.equal(new Set(themes.catalog.map(t=>themes.ambiance(t.slug).name)).size,8);
 for(const t of themes.catalog){const a=themes.ambiance(t.slug);assert.ok(a.questions.length>=3);if(a.link){const u=new URL(a.link[1]);assert.equal(u.protocol,'https:');assert.equal(u.search,'')}}
 const pool=['eligible-a','eligible-b','eligible-c'];const result=themes.shuffle(pool,()=>0);assert.deepEqual(pool,['eligible-a','eligible-b','eligible-c']);assert.deepEqual(result.sort(),pool);assert.equal(themes.get('random').interest,'Tous');
});
test('conversation prompts work without WebGL, requests, persistence or automatic sharing',async()=>{
 const dom=new JSDOM('<main></main>',{runScripts:'outside-only'});const w=dom.window;w.fetch=()=>{throw Error('No external request allowed')};w.eval(await readFile('src/client/themes.js','utf8'));
 for(const t of w.MomentoThemes.catalog){const host=w.document.querySelector('main');host.replaceChildren();const panel=w.MomentoThemes.mount(host,t.slug);assert.equal(panel.open,false);const q=panel.querySelector('blockquote').textContent;panel.querySelector('button').click();assert.notEqual(panel.querySelector('blockquote').textContent,q);assert.equal(host.dataset.roomTheme,t.slug);for(const a of panel.querySelectorAll('a')){assert.equal(a.target,'_blank');assert.equal(a.rel,'noopener noreferrer')}assert.equal(panel.querySelector('[onclick]'),null)}dom.window.close();
});
test('theme tiles use bound listeners without executable HTML and ignore detached controls',async()=>{
 const dom=new JSDOM('<main></main>',{runScripts:'outside-only'}),w=dom.window;
 w.eval(await readFile('src/client/themes.js','utf8'));
 const host=w.document.querySelector('main');host.innerHTML=w.MomentoThemes.tiles('legacyGlobal','travel');
 assert.equal(host.querySelector('[onclick]'),null);assert.equal(host.querySelector('[data-theme-action]'),null);
 const picked=[];w.MomentoThemes.bindTiles(host,slug=>picked.push(slug));
 const travel=host.querySelector('[data-theme=travel]');travel.click();assert.deepEqual(picked,['travel']);
 w.MomentoThemes.bindTiles(host,slug=>picked.push('duplicate-'+slug));travel.click();assert.deepEqual(picked,['travel','travel']);
 travel.remove();travel.click();assert.deepEqual(picked,['travel','travel']);
 dom.window.close();
});
test('random room confirmation shuffles only compatible, unblocked and unseen profiles',async()=>{
 const dom=new JSDOM('<p id="tablePreferenceError"></p>',{runScripts:'outside-only'}),w=dom.window;
 w.eval(await readFile('src/client/themes.js','utf8'));w.eval(await readFile('src/client/roundtable.js','utf8'));
 w.$=s=>w.document.querySelector(s);w.callDemoNow=()=>1000;w.tableReadPreferences=()=>({gender:'woman',minAge:25,maxAge:35,interest:'Tous',intent:'love'});
 w.MomentoSalon={people:['a','b','blocked','met','young','man','friend'].map(id=>({id,gender:id==='man'?'man':'woman',age:id==='young'?20:30,intent:id==='friend'?'friendship':'love'}))};
 let ids;w.MomentoConversation={roundDuration:()=>100,DECISION:30,configureParticipants:(state,list)=>{ids=Array.from(list)}};
 const f={state:{phase:'preview',blocked:['blocked']},table:{theme:'random',format:{capacity:20,rounds:10},event:{closesAt:10000,met:['met']}}};
 assert.equal(w.tableConfirmPreferences(f),true);assert.deepEqual(ids.sort(),['a','b']);assert.equal(f.table.preferencesConfirmed,true);dom.window.close();
});
async function preferencesView(){
 const dom=new JSDOM('<main></main>',{runScripts:'outside-only'}),w=dom.window;
 w.eval(await readFile('src/client/themes.js','utf8'));
 w.fetch=()=>{throw Error('Unexpected request')};
 const host=w.document.querySelector('main');
 const mount=(slug,opts={})=>{host.replaceChildren();return w.MomentoThemes.mountPreferences(host,slug,opts)};
 return {w,mount};
}

test('all eight rooms apply choices on click for this visit, limit each group and clear without a second form',async()=>{
 const {w,mount}=await preferencesView();
 try{
  for(const {slug} of themes.catalog){
   let saved,writes=0;
   const panel=mount(slug,{onSave:v=>{saved=v;writes++}});
   assert.equal(panel.open,false);assert.equal(panel.querySelector('textarea,[data-save]'),null);
   const reset=panel.querySelector('[data-clear]');assert.ok(reset.hidden);
   for(const set of panel.querySelectorAll('fieldset')){
    const boxes=set.querySelectorAll('input');
    for(const box of [...boxes].slice(0,4))box.click();
    const picked=[...set.querySelectorAll('input:checked')].map(el=>el.value);
    assert.equal(picked.length,slug==='astrology'?1:3);
    assert.deepEqual(Array.from(saved.choices[boxes[0].dataset.group]),picked);
   }
   assert.ok(panel.querySelector('summary small').textContent.includes(saved.choices[0][0]));
   assert.ok(!reset.hidden);reset.click();assert.equal(saved.choices.flat().length,0);assert.ok(reset.hidden);
   const before=writes;panel.remove();panel.querySelector('input[data-group]').click();assert.equal(writes,before);
  }
  const clean=themes.cleanPreferences('music',{choices:[['Rap / R&B','Rap / R&B','unknown'],['Concert']]});
  assert.deepEqual(clean.choices,[['Rap / R&B'],['Concert']]);
 }finally{w.close()}
});

test('theme details cannot write after account or flow replacement',async()=>{
 const {w,mount}=await preferencesView();
 try{
  let active=true,writes=0;
  const panel=mount('travel',{onSave:()=>writes++,isActive:()=>active});
  panel.querySelector('input[data-group]').click();active=false;
  panel.querySelector('input[data-group]').click();panel.querySelector('[data-clear]').click();
  assert.equal(writes,1);
 }finally{w.close()}
});

test('missing or malformed theme preferences keep every form usable',async()=>{
 const {w,mount}=await preferencesView();
 try{
  for(const {slug} of themes.catalog){
   for(const raw of [null,undefined,false,42,'invalid',[]]){
    const clean=themes.cleanPreferences(slug,raw);assert.equal(clean.choices.flat().length,0);assert.equal(typeof clean.details,'object');
   }
   let saved;const panel=mount(slug,{value:null,onSave:v=>saved=v});
   panel.querySelector('input[data-group]').click();assert.equal(saved.choices[0].length,1);
   panel.querySelector('[data-clear]').click();assert.equal(saved.choices.flat().length,0);
  }
 }finally{w.close()}
});

test('extra destinations and sports stay visible when collapsed, and removing a sign clears its dependent filter',async()=>{
 const {w,mount}=await preferencesView();
 try{
  for(const slug of ['travel','sport']){
   const panel=mount(slug),more=panel.querySelector('[data-more]'),last=panel.querySelectorAll('input[data-group]')[15];
   assert.ok(last.parentElement.hidden);more.click();assert.equal(last.parentElement.hidden,false);
   last.click();more.click();assert.equal(last.parentElement.hidden,false);assert.equal(more.getAttribute('aria-expanded'),'false');
  }
  let saved;const p=mount('astrology',{onSave:v=>saved=v});
  const sign=p.querySelector('input[data-group]'),filter=p.querySelector('[data-detail=signFilter]');
  assert.ok(filter.options[1].disabled);sign.click();assert.ok(!filter.options[1].disabled);
  filter.selectedIndex=1;filter.dispatchEvent(new w.Event('change',{bubbles:true}));
  assert.equal(saved.details.signFilter,'Affinités par élément');
  sign.click();assert.equal(filter.value,'');assert.equal(saved.details.signFilter,undefined);
 }finally{w.close()}
});

test('opened theme panels reveal their contents within the app without moving focus',async()=>{
 const dom=new JSDOM('<main id="app"></main>',{runScripts:'outside-only'}),w=dom.window;w.eval(await readFile('src/client/themes.js','utf8'));const host=w.document.querySelector('main');host.getBoundingClientRect=()=>({top:100,bottom:600,height:500});
 for(const mount of [()=>w.MomentoThemes.mount(host,'music'),()=>w.MomentoThemes.mountPreferences(host,'music')]){const panel=mount();panel.getBoundingClientRect=()=>({top:450,bottom:750,height:300});host.scrollTop=0;panel.open=true;panel.dispatchEvent(new w.Event('toggle'));assert.equal(host.scrollTop,166);panel.getBoundingClientRect=()=>({top:150,bottom:450,height:300});panel.dispatchEvent(new w.Event('toggle'));assert.equal(host.scrollTop,166);panel.getBoundingClientRect=()=>({top:450,bottom:1250,height:800});panel.dispatchEvent(new w.Event('toggle'));assert.equal(host.scrollTop,500);panel.open=false;panel.dispatchEvent(new w.Event('toggle'));assert.equal(host.scrollTop,500);panel.remove();panel.open=true;panel.dispatchEvent(new w.Event('toggle'));assert.equal(host.scrollTop,500)}dom.window.close();
});

test('one Spotify field handles playlist links without replacing the song or copying implicitly',async()=>{
 const {w,mount}=await preferencesView();
 try{
  let track,copies=0,resolve;
  Object.defineProperty(w.navigator,'clipboard',{value:{writeText:()=>{copies++;return new Promise(r=>resolve=r)}}});
  const p=mount('music',{onTrack:t=>track=t});
  const paste=url=>{p.querySelector('[data-spotify-manual]').value=url;p.querySelector('[data-spotify-use]').click()};
  const id='1234567890123456789012',url='https://open.spotify.com/playlist/'+id;
  paste('https://open.spotify.com/track/'+id);
  for(const bad of ['javascript:alert(1)','https://open.spotify.com.evil.test/playlist/'+id,'https://name@open.spotify.com/playlist/'+id]){
   paste(bad);assert.ok(p.querySelector('[data-spotify-actions]').hidden);
  }
  paste(url+'?si=tracking');assert.equal(copies,0);assert.equal(p.querySelector('[data-spotify-open]').href,url);
  p.querySelector('[data-spotify-copy]').click();assert.equal(copies,1);
  p.querySelector('[data-playlist-remove]').click();resolve();await new Promise(r=>setImmediate(r));
  assert.equal(p.querySelector('[data-spotify-status]').textContent,'');assert.equal(p.querySelector('[data-spotify-actions]').hidden,true);
  p.querySelector('input[data-group]').click();p.querySelector('[data-clear]').click();assert.equal(track.id,id);
 }finally{w.close()}
});

test('local fields apply immediately, respect length and render the summary as plain text',async()=>{
 const {w,mount}=await preferencesView();
 try{
  for(const [slug,key,value] of [['nearby','radiusKm','100'],['travel','otherCountries','Pérou'],['sport','otherSports','Escrime'],['profession','job','Artisan']]){
   let saved;const p=mount(slug,{onSave:v=>saved=v});
   const field=p.querySelector('[data-detail='+key+']');field.value=value;
   field.dispatchEvent(new w.Event(field.tagName==='SELECT'?'change':'input',{bubbles:true}));
   assert.equal(String(saved.details[key]),value);
   if(field.type==='text'){
    field.value='<img src=x>'+'x'.repeat(200);field.dispatchEvent(new w.Event('input',{bubbles:true}));
    assert.equal(saved.details[key].length,field.maxLength);assert.equal(p.querySelector('img'),null);
   }
  }
  assert.equal(themes.cleanPreferences('nearby',{details:{radiusKm:50}}).details.radiusKm,20);
 }finally{w.close()}
});

test('Spotify import is explicit, shares only the single chosen song, and ignores late responses after leaving',async()=>{
 const dom=new JSDOM('<main></main>',{runScripts:'outside-only'}),w=dom.window;w.eval(await readFile('src/client/themes.js','utf8'));let calls=0,resolve,copied='';w.fetch=()=>{calls++;return new Promise(r=>resolve=r)};Object.defineProperty(w.navigator,'clipboard',{value:{writeText:async text=>{copied=text}}});const panel=w.MomentoThemes.mountPreferences(w.document.querySelector('main'),'music');assert.equal(calls,0);
 const settle=()=>new Promise(r=>setTimeout(r,0));const data={items:Array.from({length:4},(_,i)=>({id:String(i).padStart(22,'0'),name:'Song '+i,artists:'Artist',url:'https://open.spotify.com/track/'+i}))};
 const picker=panel.querySelector('.vibe-spotify'),load=picker.querySelector('[data-spotify-load]'),dialog=picker.querySelector('dialog');
 for(let i=0;i<4;i++){
  load.click();resolve({ok:true,json:async()=>data});await settle();
  const rows=picker.querySelectorAll('[data-song-id]');
  assert.equal(rows.length,4);assert.ok(dialog.open);
  if(i)assert.deepEqual([...picker.querySelectorAll('[data-song-id][aria-pressed=true]')],[rows[i-1]]);
  rows[i].click();assert.equal(picker.open,false);assert.equal(dialog.open,false);
  assert.equal(picker.querySelector('[data-song-id]'),null);
 }
 assert.equal(copied,'');assert.equal(panel.querySelectorAll('.spotify-track-card a').length,1);const url='https://open.spotify.com/track/'+String(3).padStart(22,'0');assert.equal(panel.querySelector('.spotify-track-card a').href,url);panel.querySelector('.spotify-track-card .spotify-share').click();await settle();assert.equal(copied,url);
 load.click();const late=resolve;dialog.dispatchEvent(new w.Event('cancel',{cancelable:true}));
 assert.equal(dialog.open,false);assert.equal(load.disabled,false);
 load.click();late({ok:true,json:async()=>data});await settle();
 assert.equal(panel.querySelector('[data-song-id]'),null);assert.equal(panel.querySelector('.spotify-track-card a').href,url);
 panel.remove();resolve({ok:true,json:async()=>data});await settle();assert.equal(panel.querySelector('[data-song-id]'),null);dom.window.close();
});

test('Spotify search filters accents, keeps links canonical and clears the library on disconnect',async()=>{
 const dom=new JSDOM('<main></main>',{runScripts:'outside-only'}),w=dom.window;
 try{
  w.eval(await readFile('src/client/themes.js','utf8'));
  const items=Array.from({length:22},(_,i)=>({id:String(i).padStart(22,'0'),name:'Titre '+i,artists:'Groupe'}));
  Object.assign(items[0],{name:'<em>Été</em>',artists:'Tété',url:'https://example.org/'});
  items[1]=items[0];items[2].id='invalid';
  w.fetch=async()=>Response.json({items});
  let track;
  const panel=w.MomentoThemes.mountPreferences(w.document.querySelector('main'),'music',{onTrack:t=>track=t});
  const get=selector=>panel.querySelector(selector);
  get('[data-spotify-load]').click();await new Promise(r=>setImmediate(r));
  const search=get('input[type=search]'),filter=q=>{search.value=q;search.dispatchEvent(new w.Event('input'));return panel.querySelectorAll('[data-song-id]:not([hidden])')};
  assert.equal(filter('').length,18);assert.equal(filter('absent').length,0);
  assert.equal(filter('ete').length,1);const hits=filter('TETE');assert.equal(hits.length,1);hits[0].click();
  assert.equal(get('.spotify-track-card em'),null);assert.equal(get('.spotify-track-card a').href,'https://open.spotify.com/track/'+items[0].id);
  get('[data-spotify-disconnect]').click();assert.equal(track,null);assert.equal(get('[data-song-id]'),null);assert.equal(get('.spotify-track-card'),null);
 }finally{w.close()}
});

test('Spotify link mode works without library access and rejects unrelated domains',async()=>{
 const dom=new JSDOM('<main></main>',{runScripts:'outside-only'}),w=dom.window;
 try{
  w.eval(await readFile('src/client/themes.js','utf8'));let track;
  const panel=w.MomentoThemes.mountPreferences(w.document.querySelector('main'),'music',{onTrack:t=>track=t});
  const get=selector=>panel.querySelector(selector),id='1234567890123456789012';
  get('[data-song-link]').click();assert.equal(get('[data-song-entry]').hidden,false);
  const paste=url=>{get('[data-spotify-manual]').value=url;get('[data-spotify-use]').click()};
  for(const origin of ['https://open.spotify.com.evil.test','http://open.spotify.com','https://user@open.spotify.com']){
   paste(origin+'/track/'+id);assert.equal(track,undefined);
  }
  paste('https://open.spotify.com/intl-fr/track/'+id+'?si=discard');assert.equal(track.id,id);
  assert.equal(get('.spotify-track-card a').href,'https://open.spotify.com/track/'+id);
  assert.equal(get('[data-spotify-manual]').value,'');
  get('[data-spotify-manual-card] > button').click();assert.equal(track,null);assert.equal(get('.spotify-track-card'),null);
 }finally{w.close()}
});

test('astro filters use fictional declared choices, never a missing sign as an affinity',()=>{
 const prefs={choices:[['Bélier']],details:{signFilter:'Affinités par élément'}};
 assert.ok(themes.astroAllows('demo-0',prefs));assert.ok(themes.astroAllows('demo-4',prefs));
 assert.ok(!themes.astroAllows('demo-1',prefs));assert.ok(!themes.astroAllows('demo-0',{...prefs,choices:[[]]}));
 assert.ok(themes.astroAllows('demo-13',{details:{signFilter:'Taureau'}}));
});
test('legacy music preferences do not add a default song, and travel uses the chosen destination',()=>{
 assert.equal(themes.cleanPreferences('music',{details:{track:'soleil'}}).details.track,undefined);
 assert.deepEqual(themes.themeMoment('music',{details:{track:'soleil'}},'demo-1'),{question:'Quelle sera la musique de votre mariage et pourquoi ?'});
 assert.match(themes.themeMoment('travel',{choices:[['Japon']]},'demo-0').question,/Japon/);
});

test('Spotify reconnect prompt and keyboard selection work without per-key network requests',async()=>{
 const dom=new JSDOM('<main></main>',{runScripts:'outside-only'}),w=dom.window;
 try{
  w.eval(await readFile('src/client/themes.js','utf8'));
  let calls=0,chosen;
  const items=['Un','Deux','Trois'].map((name,i)=>({name,id:String(i).padStart(22,'0'),artists:'Groupe'}));
  w.fetch=async()=>++calls===1?Response.json({error:'spotify_reconnect'},{status:401}):Response.json({items});
  const panel=w.MomentoThemes.mountPreferences(w.document.querySelector('main'),'music',{onTrack:t=>chosen=t});
  const get=selector=>panel.querySelector(selector);
  const load=async()=>{get('[data-spotify-load]').click();await new Promise(r=>setImmediate(r))};
  await load();assert.equal(get('dialog [data-spotify-connect]').hidden,false);
  get('[data-library-close]').click();await load();assert.equal(get('dialog [data-spotify-connect]').hidden,true);
  const search=get('input[type=search]');
  const key=(el,key)=>el.dispatchEvent(new w.KeyboardEvent('keydown',{key,bubbles:true}));
  search.value='ux';search.dispatchEvent(new w.Event('input'));key(search,'ArrowDown');
  assert.equal(w.document.activeElement.dataset.songId,items[1].id);
  key(w.document.activeElement,'ArrowUp');assert.equal(w.document.activeElement,search);
  key(search,'Enter');assert.equal(chosen.name,'Deux');assert.equal(calls,2);assert.equal(get('dialog').open,false);
 }finally{w.close()}
});

test('Spotify playback is opt-in and remains in one isolated frame until closed or hidden',async()=>{
 const dom=new JSDOM('<main></main>',{runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window;
 try{
  w.eval(await readFile('src/client/themes.js','utf8'));w.open=()=>{throw Error('Playback must not open a window')};
  const host=w.document.querySelector('main'),card=id=>w.MomentoThemes.spotifyTrackCard({id,name:'Titre'});
  const first=card('1'.repeat(22)),second=card('2'.repeat(22)),invalid=card('https://example.org/');
  host.append(first,second,invalid);assert.equal(host.querySelector('iframe'),null);
  assert.equal(invalid.querySelector('button'),null);
  first.querySelector('.spotify-listen').click();
  assert.equal(first.querySelector('iframe').src,'https://open.spotify.com/embed/track/'+'1'.repeat(22));
  assert.equal(first.querySelector('iframe').getAttribute('allow'),'encrypted-media');
  assert.equal(first.querySelector('iframe').getAttribute('referrerpolicy'),'no-referrer');
  second.querySelector('.spotify-listen').click();
  assert.equal(first.querySelector('iframe'),null);assert.equal(host.querySelectorAll('iframe').length,1);
  Object.defineProperty(w.document,'hidden',{value:true});
  w.document.dispatchEvent(new w.Event('visibilitychange'));assert.equal(host.querySelector('iframe'),null);
  second.querySelector('.spotify-listen').click();assert.equal(host.querySelector('iframe'),null);
 }finally{w.close()}
});

test('each lounge offers three distinct private prompts with keyboard focus and reversible selection',async()=>{
 const dom=new JSDOM('<main></main>',{runScripts:'outside-only'});
 const w=dom.window;
 w.eval(await readFile('src/client/themes.js','utf8'));
 const questions=new Set();
 for(const theme of w.MomentoThemes.catalog){
  const card=w.MomentoThemes.conversationCard(theme.slug);
  w.document.querySelector('main').replaceChildren(card);
  const line=card.querySelector('[aria-live]'),initial=line.textContent;
  const buttons=card.querySelectorAll('button');
  assert.equal(buttons.length,3);
  for(const button of buttons){
   button.focus();
   button.click();
   assert.equal(w.document.activeElement,button);
   assert.equal(card.querySelectorAll('[aria-pressed=true]').length,1);
   assert.equal(button.getAttribute('aria-pressed'),'true');
   assert.notEqual(line.textContent,initial);
   questions.add(line.textContent);
  }
  buttons[2].click();
  assert.equal(line.textContent,initial);
  assert.equal(card.querySelector('[aria-pressed=true]'),null);
 }
 assert.equal(questions.size,24);
 w.close();
});

test('voice games give the two seats different instructions for the same numbered round',async t=>{
 const dom=new JSDOM('<main/>',{runScripts:'outside-only'});
 t.after(()=>dom.window.close());
 const w=dom.window;
 w.eval(await readFile('src/client/themes.js','utf8'));
 const titles=new Set();
 for(const {slug} of w.MomentoThemes.catalog){
  const pair=[true,false].map(host=>w.MomentoThemes.duetGame(slug,host));
  w.document.querySelector('main').replaceChildren(...pair);
  titles.add(pair[0].querySelector('summary').textContent);
  for(const n of [2,0,1]){
   for(const game of pair){
    const button=game.querySelectorAll('button')[n];
    button.click();
    assert.equal(game.querySelector('[aria-pressed=true]'),button);
   }
   assert.equal(pair[0].querySelector('b').textContent,pair[1].querySelector('b').textContent);
   assert.notEqual(pair[0].querySelector('p').textContent,pair[1].querySelector('p').textContent);
  }
  assert.equal(w.MomentoThemes.duetGame(slug,true).open,false);
 }
 assert.equal(titles.size,8);
});
