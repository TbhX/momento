import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {mountMatchNotes,mountReportedNote} from '../development/thematic/notes-panel.mjs';
import {id} from './helpers/readiness-pair.mjs';

function fixture() {
 const dom = new JSDOM('<main></main>',{pretendToBeVisual:true});
 const doc = dom.window.document, host = doc.querySelector('main');
 const button = name => [...host.querySelectorAll('button')].find(x => x.textContent === name);
 const click = async name => { assert.ok(button(name),name); button(name).click(); await new Promise(resolve=>setImmediate(resolve)); };
 const hide = () => { Object.defineProperty(doc,'hidden',{configurable:true,value:true}); doc.dispatchEvent(new dom.window.Event('visibilitychange')); };
 const show = () => { Object.defineProperty(doc,'hidden',{configurable:true,value:false}); doc.dispatchEvent(new dom.window.Event('visibilitychange')); };
 return {dom,doc,host,button,click,hide,show};
}
test('isolated message panel waits for reciprocal consent, escapes text and separates report from erase',async()=>{
 const {dom,host,button,click}=fixture();
 const requests=[];
 const body='<img src=x onerror=alert(1)> Bonjour';
 let granted=false, reported=false;
 const rpc=async(name,args)=>{
  requests.push([name,args]); assert.equal(args.p_match,id(41));
  if(args.p_action==='allow')return {enabled:granted};
  if(args.p_action==='read')return granted?{enabled:true,items:[{id:id(101),mine:false,content:body}]}:{enabled:false};
  if(args.p_action==='send')return {enabled:true,id:id(102)};
  if(args.p_action==='report'){reported=true;return {reported:true,blocked:true}}
  if(args.p_action==='export')return {items:[{id:id(102),content:'Mon texte'}]};
  if(args.p_action==='erase')return {erased:true};
  throw Error('unexpected action');
 };
 const dispose=mountMatchNotes(host,id(41),rpc);
 try{
  assert.equal(requests.length,0);
  assert.equal(host.querySelector('textarea').closest('.pilot-notes-compose').hidden,true);
  await click('Autoriser les messages');
  assert.match(host.textContent,/deux accords/);
  granted=true; await click('Actualiser');
  assert.equal(host.querySelectorAll('img').length,0);
  assert.ok(host.textContent.includes(body));
  assert.equal(host.querySelector('.pilot-notes-compose').hidden,false);
  host.querySelector('textarea').value='  Salut  ';
  await click('Envoyer');
  const sent=requests.find(([,a])=>a.p_action==='send')[1];
  assert.equal(sent.p_text,'Salut');assert.match(sent.p_key,/^[a-f0-9-]{36}$/);
  assert.equal(host.querySelector('textarea').value,'');
  await click('Signaler');assert.equal(reported,false);
  await click('Annuler');assert.equal(reported,false);
  await click('Signaler');await click('Signaler et bloquer');
  assert.equal(reported,true);assert.ok(!host.textContent.includes(body));
  assert.equal(host.querySelector('.pilot-notes-compose').hidden,true);
  await click('Mes messages envoyés');assert.match(host.textContent,/Mon texte/);
  assert.equal(button('Signaler'),undefined);
  await click('Effacer');await click('Effacer le texte');
  assert.equal(requests.at(-1)[1].p_key,id(102));
  assert.ok(!host.textContent.includes('Mon texte'));
 }finally{dispose();dom.window.close()}
});
test('pagination replaces previous private content, denial and uncertain sends never replay',async()=>{
 const {dom,host,click}=fixture();const requests=[];
 let fail=false;
 const items=Array.from({length:12},(_,i)=>({id:id(101+i),mine:false,content:'Première page '+i}));
 const dispose=mountMatchNotes(host,id(41),async(_,args)=>{
  requests.push(args);
  if(args.p_action==='send')throw Error('response lost');
  if(fail)throw Error('denied');
  return {enabled:true,items:args.p_before?[{id:id(99),mine:true,content:'Page suivante'}]:items};
 });
 try{
  await click('Actualiser');await click('Messages précédents');
  assert.equal(requests.at(-1).p_before,items.at(-1).id);
  assert.ok(!host.textContent.includes('Première page'));
  host.querySelector('textarea').value='Envoi incertain';await click('Envoyer');
  assert.match(host.textContent,/Envoi non confirmé/);
  assert.equal(host.querySelector('textarea').value,'');
  assert.ok(!host.textContent.includes('Page suivante'));
  fail=true;await click('Actualiser');
  assert.equal(requests.filter(a=>a.p_action==='send').length,1);
  assert.equal(host.querySelector('.pilot-notes-compose').hidden,true);
 }finally{dispose();dom.window.close()}
});
test('hidden document and disposed panel discard late responses and do not overlap consent mutations',async()=>{
 const {dom,host,button,click,hide,show}=fixture();
 let resolve, calls=0;
 const dispose=mountMatchNotes(host,id(41),()=>{calls++;return new Promise(r=>resolve=r)});
 try{
  await click('Autoriser les messages');
  assert.equal(button('Retirer mon accord').disabled,true);
  hide();show();await click('Actualiser');assert.equal(calls,1);
  resolve({enabled:true,items:[{id:id(101),mine:false,content:'secret'}]});
  await new Promise(r=>setImmediate(r));
  assert.equal(host.querySelector('.pilot-notes-compose').hidden,true);
  assert.ok(!host.textContent.includes('secret'));
  await click('Actualiser');dispose();resolve({enabled:true,items:[{id:id(101),mine:false,content:'secret'}]});
  await new Promise(r=>setImmediate(r));assert.equal(host.children.length,0);
 }finally{dispose();dom.window.close()}
});
test('reported note requires explicit view and clears on close, hide, expiry and denial',async()=>{
 const {dom,host,click,hide,show}=fixture();
 let resolve,calls=0, expire;
 const original=dom.window.setTimeout.bind(dom.window);
 dom.window.setTimeout=(fn,ms)=>{if(ms===30000)expire=fn;return original(fn,ms)};
 const dispose=mountReportedNote(host,id(88),async(name,args)=>{
  assert.equal(name,'pilot_review_note');assert.deepEqual(args,{p_report:id(88)});
  calls++;
  if(calls===1)return {content:'<script>secret</script>'};
  if(calls===2)return new Promise(r=>resolve=r);
  if(calls===3)return {erased:true};
  throw Error('denied');
 });
 try{
  assert.equal(calls,0);await click('Consulter le message');
  assert.equal(host.querySelector('blockquote').textContent,'<script>secret</script>');
  assert.equal(host.querySelector('script'),null);expire();
  assert.equal(host.querySelector('blockquote').textContent,'');
  await click('Consulter le message');hide();show();resolve({content:'late'});
  await new Promise(r=>setImmediate(r));
  assert.equal(host.querySelector('blockquote').textContent,'');
  await click('Consulter le message');assert.match(host.textContent,/texte a été effacé/);
  await click('Consulter le message');assert.match(host.textContent,/indisponible/);
  await click('Masquer le message');assert.match(host.textContent,/Message masqué/);
 }finally{dispose();dom.window.close()}
});
