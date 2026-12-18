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
test('theme details have bounded choices and text, with explicit save and erase for each room',async()=>{
 const dom=new JSDOM('<main></main>',{runScripts:'outside-only'}),w=dom.window;w.eval(await readFile('src/client/themes.js','utf8'));let writes=0;
 w.fetch=()=>{throw Error('Unexpected network')};
 for(const t of w.MomentoThemes.catalog){const host=w.document.querySelector('main');host.replaceChildren();let value=null;const panel=w.MomentoThemes.mountPreferences(host,t.slug,{onSave:v=>{value=v;writes++}});assert.equal(panel.open,false);const boxes=panel.querySelectorAll('input[data-group="0"]');for(const b of [...boxes].slice(0,4))b.click();assert.equal(panel.querySelectorAll('input[data-group="0"]:checked').length,t.slug==='astrology'?1:3);assert.equal(value,null);panel.querySelector('textarea').value='<img src=x onerror=alert(1)>'+ 'x'.repeat(200);panel.querySelector('[data-save]').click();assert.equal(value.note.length,180);assert.equal(panel.querySelector('img'),null);assert.equal(value.choices[0].length,t.slug==='astrology'?1:3);panel.querySelector('[data-clear]').click();assert.equal(value.note,'');assert.equal(value.choices.flat().length,0);const before=writes;panel.remove();panel.querySelector('[data-save]').click();assert.equal(writes,before)}
 const clean=w.MomentoThemes.cleanPreferences('music',{choices:[['Rap / R&B','Rap / R&B','unknown'],['Concert']],note:12});assert.deepEqual(Array.from(clean.choices[0]),['Rap / R&B']);assert.equal(clean.note,'');dom.window.close();
});
test('theme details cannot write after account or flow replacement',async()=>{const dom=new JSDOM('<main></main>',{runScripts:'outside-only'}),w=dom.window;w.eval(await readFile('src/client/themes.js','utf8'));let active=true,writes=0;const panel=w.MomentoThemes.mountPreferences(w.document.querySelector('main'),'travel',{onSave:()=>writes++,isActive:()=>active});active=false;panel.querySelector('[data-save]').click();panel.querySelector('[data-clear]').click();assert.equal(writes,0);dom.window.close()});

test('missing or malformed theme preferences keep every form usable',async()=>{
 for(const t of themes.catalog)for(const raw of [null,undefined,false,42,'invalid',[]]){const clean=themes.cleanPreferences(t.slug,raw);assert.deepEqual(clean.choices,[[],[]]);assert.equal(clean.note,'');assert.equal(typeof clean.details,'object')};
 const dom=new JSDOM('<main></main>',{runScripts:'outside-only'}),w=dom.window;w.eval(await readFile('src/client/themes.js','utf8'));
 for(const t of w.MomentoThemes.catalog){const host=w.document.querySelector('main');host.replaceChildren();let saved;const panel=w.MomentoThemes.mountPreferences(host,t.slug,{value:null,onSave:v=>saved=v});panel.querySelector('input[data-group]').click();panel.querySelector('[data-save]').click();assert.equal(saved.choices[0].length,1);panel.querySelector('[data-clear]').click();assert.equal(saved.choices.flat().length,0)}dom.window.close();
});

test('opened theme panels reveal their contents within the app without moving focus',async()=>{
 const dom=new JSDOM('<main id="app"></main>',{runScripts:'outside-only'}),w=dom.window;w.eval(await readFile('src/client/themes.js','utf8'));const host=w.document.querySelector('main');host.getBoundingClientRect=()=>({top:100,bottom:600,height:500});
 for(const mount of [()=>w.MomentoThemes.mount(host,'music'),()=>w.MomentoThemes.mountPreferences(host,'music')]){const panel=mount();panel.getBoundingClientRect=()=>({top:450,bottom:750,height:300});host.scrollTop=0;panel.open=true;panel.dispatchEvent(new w.Event('toggle'));assert.equal(host.scrollTop,166);panel.getBoundingClientRect=()=>({top:150,bottom:450,height:300});panel.dispatchEvent(new w.Event('toggle'));assert.equal(host.scrollTop,166);panel.getBoundingClientRect=()=>({top:450,bottom:1250,height:800});panel.dispatchEvent(new w.Event('toggle'));assert.equal(host.scrollTop,500);panel.open=false;panel.dispatchEvent(new w.Event('toggle'));assert.equal(host.scrollTop,500);panel.remove();panel.open=true;panel.dispatchEvent(new w.Event('toggle'));assert.equal(host.scrollTop,500)}dom.window.close();
});

test('theme-specific values are bounded and Spotify links use a strict canonical origin',()=>{
 const good='https://open.spotify.com/playlist/1234567890123456789012';assert.equal(themes.cleanPreferences('music',{details:{spotify:good+'?si=tracking'}}).details.spotify,good);
 for(const bad of ['javascript:alert(1)','https://open.spotify.com.evil.test/playlist/1234567890123456789012','https://name@open.spotify.com/playlist/1234567890123456789012','https://open.spotify.com/track/1234567890123456789012'])assert.equal(themes.cleanPreferences('music',{details:{spotify:bad}}).details.spotify,'');
 assert.equal(themes.cleanPreferences('nearby',{details:{radiusKm:50}}).details.radiusKm,20);assert.equal(themes.cleanPreferences('nearby',{details:{radiusKm:5}}).details.radiusKm,5);assert.equal(themes.cleanPreferences('profession',{details:{job:'x'.repeat(100)}}).details.job.length,80);assert.equal(themes.cleanPreferences('astrology',{choices:[['Bélier','Lion']]}).choices[0].length,1);
});
test('Spotify sharing requires saving a valid link and an explicit copy; late replies are ignored',async()=>{
 const dom=new JSDOM('<main></main>',{runScripts:'outside-only'}),w=dom.window;w.eval(await readFile('src/client/themes.js','utf8'));let saved,copies=0,resolve;Object.defineProperty(w.navigator,'clipboard',{value:{writeText:()=>{copies++;return new Promise(r=>resolve=r)}}});const p=w.MomentoThemes.mountPreferences(w.document.querySelector('main'),'music',{onSave:v=>saved=v});const f=p.querySelector('[data-detail=spotify]');f.value='https://evil.test/';p.querySelector('[data-save]').click();assert.equal(saved,undefined);assert.equal(copies,0);f.value='https://open.spotify.com/playlist/1234567890123456789012?si=x';p.querySelector('[data-save]').click();assert.equal(p.querySelector('[data-spotify-actions]').hidden,false);assert.equal(p.querySelector('a').search,'');p.querySelector('[data-spotify-copy]').click();assert.equal(copies,1);p.querySelector('[data-clear]').click();resolve();await new Promise(r=>setImmediate(r));assert.match(p.querySelector('.theme-preferences-body > [role=status]').textContent,/effacés/);assert.equal(p.querySelector('[data-spotify-actions]').hidden,true);dom.window.close();
});
test('proximity, destinations, practiced sports and job are saved only in the active visit',async()=>{
 const dom=new JSDOM('<main></main>',{runScripts:'outside-only'}),w=dom.window;w.eval(await readFile('src/client/themes.js','utf8'));for(const [slug,key,value] of [['nearby','radiusKm','10'],['travel','otherCountries','Pérou'],['sport','otherSports','Escrime'],['profession','job','Artisan']]){const host=w.document.querySelector('main');host.replaceChildren();let saved;const p=w.MomentoThemes.mountPreferences(host,slug,{onSave:v=>saved=v});p.querySelector('[data-detail='+key+']').value=value;p.querySelector('[data-save]').click();assert.equal(String(saved.details[key]),value);assert.match(p.textContent,slug==='nearby'?/Seul le rayon filtre/:/ne filtrent pas encore/)}dom.window.close();
});

test('Spotify import is explicit, shares only the single chosen song, and ignores cleared late responses',async()=>{
 const dom=new JSDOM('<main></main>',{runScripts:'outside-only'}),w=dom.window;w.eval(await readFile('src/client/themes.js','utf8'));let calls=0,resolve,copied='';w.fetch=()=>{calls++;return new Promise(r=>resolve=r)};Object.defineProperty(w.navigator,'clipboard',{value:{writeText:async text=>{copied=text}}});const panel=w.MomentoThemes.mountPreferences(w.document.querySelector('main'),'music');assert.equal(calls,0);
 const settle=()=>new Promise(r=>setTimeout(r,0));const data={items:Array.from({length:4},(_,i)=>({id:String(i).padStart(22,'0'),name:'Song '+i,artists:'Artist',url:'https://open.spotify.com/track/'+i}))};
 panel.querySelector('[data-spotify-load]').click();resolve({ok:true,json:async()=>data});await settle();
 const picker=panel.querySelector('.vibe-spotify'),rows=picker.querySelectorAll('[data-song-id]');
 assert.equal(rows.length,4);
 for(const row of rows){
  picker.open=true;row.click();assert.equal(picker.open,false);
  assert.deepEqual([...picker.querySelectorAll('[data-song-id][aria-pressed=true]')],[row]);
 }
 assert.equal(copied,'');assert.equal(panel.querySelectorAll('.spotify-track-card a').length,1);const url='https://open.spotify.com/track/'+String(3).padStart(22,'0');assert.equal(panel.querySelector('.spotify-track-card a').href,url);panel.querySelector('.spotify-track-card button').click();await settle();assert.equal(copied,url);
 panel.querySelector('[data-spotify-load]').click();panel.querySelector('[data-clear]').click();resolve({ok:true,json:async()=>data});await settle();assert.equal(panel.querySelector('[data-spotify-likes]').textContent,'');dom.window.close();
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
