import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';

const source=await readFile('src/client/device-check.js','utf8');
const flush=()=>new Promise(resolve=>setImmediate(resolve));

async function setup(t){
 const dom=new JSDOM('<main><details class="zone-members"></details></main>',{runScripts:'outside-only',pretendToBeVisual:true});
 const w=dom.window,panel=w.document.querySelector('main');
 const state={now:0,actions:[],connections:0};
 w.performance.now=()=>state.now;
 const track={kind:'audio',stop(){this.stopped=true}};
 const stream={getTracks:()=>[track],getVideoTracks:()=>[]};
 w.MomentoMedia={acquire:async()=>stream,stop:()=>track.stop(),error:()=>'Erreur'};
 w.MediaStream=class {};
 w.RTCPeerConnection=class {
  constructor(){state.connections++}
  addTrack(){}
  close(){state.closed=true}
 };
 const ticket={ticket:'one',peer:'Camille',host:false,remaining:30000,mode:null};
 let reply;
 w.api=async(_,body)=>{
  state.actions.push(body.action);
  if(body.action==='discover')return ticket;
  if(body.action==='ready')return new Promise(resolve=>{reply=resolve});
  return {closed:true};
 };
 w.eval(source);
 const check=w.MomentoDeviceCheck(panel,'visit',()=>{},()=>true);
 t.after(()=>{check.destroy();w.close()});
 await check.refresh([ticket.peer]);
 panel.querySelector('.duet-actions button').click();
 await flush();
 return {w,state,track,check,ready:async(overrides={})=>{
  reply({...ticket,mode:'audio',remaining:300000,...overrides});
  await flush();
 }};
}

test('a late ready reply cannot restart expired media before the watchdog runs',async t=>{
 const {state,track,ready}=await setup(t);
 state.now=11001;
 await ready();
 assert.equal(state.connections,0);
 assert.equal(track.stopped,true);
 assert.deepEqual(state.actions,['discover','ready','leave']);
});

test('a reply for the opposite role cannot attach the microphone',async t=>{
 const {state,track,ready}=await setup(t);
 await ready({host:true});
 assert.equal(state.connections,0);
 assert.equal(track.stopped,true);
});

test('offline and a single replacement peer each terminate an established media session',async t=>{
 for(const reason of ['offline','replacement']){
  const {w,state,track,ready,check}=await setup(t);
  await ready();
  assert.equal(state.connections,1);
  if(reason==='offline')w.dispatchEvent(new w.Event('offline'));
  else await check.refresh(['Lou']);
  assert.equal(state.closed,true);
  assert.equal(track.stopped,true);
  assert.equal(state.actions.filter(action=>action==='leave').length,1);
 }
});
