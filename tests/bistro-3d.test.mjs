import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
import {roomLayout,overviewBounds} from '../src/vendor/bistro-layout.js';
const source=(await readFile('src/client/themes.js','utf8'))+'\n'+(await readFile('src/client/bistro-3d.js','utf8'));
const tick=()=>new Promise(r=>setTimeout(r,0));
const room='<section class="roundtable-demo" data-room-capacity="50"><section class="table-room-overview"><div class="table-room-canvas"><div id="tableSeats"><button data-room-seat="0" data-seat-state="occupied"></button><button data-room-seat="1" data-seat-state="free"></button></div></div><select id="tableInspectNumber"><option value="1">1</option><option value="25">25</option></select></section></section>';
test('3D stays lazy, synchronizes stable seat states without profiles and disposes on navigation',async()=>{
 const dom=new JSDOM('<main id="app"></main>',{runScripts:'outside-only'}),w=dom.window;w.WebGL2RenderingContext=function(){};w.eval(source);assert.equal(w.document.querySelector('script'),null);
 const app=w.document.querySelector('main');app.innerHTML=room;await tick();let mounted=0,disposed=0,seats=[],table=0,pick;w.MomentoBistro3D={mount(host,capacity,onSeat){mounted++;assert.equal(capacity,50);pick=onSeat;return{dispose(){disposed++},resize(){},view(){},setSeats(states,t){seats=states;table=t}}}};w.document.querySelector('script').dispatchEvent(new w.Event('load'));await tick();assert.equal(mounted,1);assert.deepEqual(Array.from(seats),['occupied','free']);assert.equal(table,1);assert.equal(w.document.querySelector('#tableSeats').hidden,true);assert.equal(w.document.querySelector('.bistro-viewport').hasAttribute('aria-hidden'),false);assert.equal(w.document.querySelector('.bistro-viewport button'),null);
 const root=w.document.querySelector('.roundtable-demo');let clicked;root.addEventListener('bistro-seat-pick',e=>clicked=e.detail.index);pick(48);assert.equal(clicked,48);
 w.document.querySelector('[data-room-seat="1"]').dataset.seatState='mine';w.document.querySelector('#tableInspectNumber').value='25';root.dispatchEvent(new w.CustomEvent('bistro-seating-update'));assert.deepEqual(Array.from(seats),['occupied','mine']);assert.equal(table,25);assert.equal(mounted,1);
 w.document.querySelector('[data-view=flat]').click();assert.equal(w.document.querySelector('#tableSeats').hidden,false);assert.equal(root.classList.contains('bistro-simple'),true);w.document.querySelector('[data-view=wide]').click();assert.equal(w.document.querySelector('#tableSeats').hidden,true);assert.equal(root.classList.contains('bistro-simple'),false);
 app.innerHTML='<h1>Accueil</h1>';await tick();assert.equal(disposed,1);dom.window.close();
});
test('late engine cannot mount a departed room; unsupported devices retain full selectable fallback',async()=>{
 const dom=new JSDOM('<main id="app">'+room+'</main>',{runScripts:'outside-only'}),w=dom.window;w.WebGL2RenderingContext=function(){};w.eval(source);const script=w.document.querySelector('script');w.document.querySelector('main').innerHTML='';await tick();let mounted=0;w.MomentoBistro3D={mount(){mounted++}};script.dispatchEvent(new w.Event('load'));await tick();assert.equal(mounted,0);dom.window.close();
 const fallback=new JSDOM('<main id="app">'+room+'</main>',{runScripts:'outside-only'});fallback.window.eval(source);assert.ok(fallback.window.document.querySelector('.bistro-simple'));assert.equal(fallback.window.document.querySelector('script'),null);assert.equal(fallback.window.document.querySelector('[data-view=flat]').disabled,true);assert.equal(fallback.window.document.querySelector('[data-view=full]').disabled,false);assert.equal(fallback.window.document.querySelector('#tableSeats').hidden,false);assert.equal(fallback.window.document.querySelectorAll('[data-room-seat]').length,2);fallback.window.close();
});
test('GPU context loss preserves the accessible complete plan and cleanup on pagehide',async()=>{
 const dom=new JSDOM('<main id="app">'+room+'</main>',{runScripts:'outside-only'}),w=dom.window;let disposed=0;w.WebGL2RenderingContext=function(){};w.eval(source);w.MomentoBistro3D={mount(){return{setSeats(){},dispose(){disposed++}}}};w.document.querySelector('script').dispatchEvent(new w.Event('load'));await tick();w.document.querySelector('.bistro-viewport').dispatchEvent(new w.CustomEvent('bistro-context-lost',{bubbles:true}));assert.equal(w.document.querySelector('#tableSeats').hidden,false);assert.ok(w.document.querySelector('.bistro-simple'));assert.match(w.document.querySelector('[role=status]').textContent,/interrompue/);w.dispatchEvent(new w.Event('pagehide'));assert.equal(disposed,1);assert.equal(w.document.querySelector('.bistro-stage'),null);dom.window.close();
});
test('20, 50 and 100 seats fit the overview on wide and portrait screens, including all room corners',()=>{
 for(const capacity of [20,50,100]){const l=roomLayout(capacity);assert.equal(l.tables,capacity/2);assert.equal(l.centers.length,capacity/2);for(const p of l.centers){assert.ok(Math.abs(p.x)+.85<l.width/2);assert.ok(Math.abs(p.z)+1.7<l.depth/2)}for(const aspect of [.35,.6,1,1.78,3.2])for(const yaw of [0,.12,.65]){const b=overviewBounds(l.width,l.depth,aspect,yaw);assert.ok(Number.isFinite(b.halfHeight));assert.equal(b.halfWidth,b.halfHeight*aspect);for(const p of b.points){assert.ok(Math.abs(p.x)<b.halfWidth);assert.ok(p.y>b.centerY-b.halfHeight&&p.y<b.centerY+b.halfHeight)}}}
 assert.equal(roomLayout(999).capacity,20);
});

test('theme discovery keeps just the round selector and never loads the room engine',async()=>{
 const dom=new JSDOM('<main id="app"></main>',{runScripts:'outside-only'});
 const w=dom.window,app=w.document.querySelector('main');
 w.WebGL2RenderingContext=function(){};
 w.eval(source);
 for(const theme of ['music','travel']){
  app.innerHTML=`<section class="table-public-teaser" data-room-theme="${theme}"><div class="lounge-board round-board"></div></section>`;
  await tick();
  assert.equal(app.querySelector('.round-board').parentElement.childElementCount,1);
  assert.equal(w.document.querySelector('script[src="/bistro-3d-engine.js"]'),null);
 }
 w.close();
});
