import test from 'node:test';
import assert from 'node:assert/strict';
import {runPilotClock} from '../development/thematic/pilot-clock.mjs';

function fixture(now,closes=3600000){
 const calls=[];
 const db={query:async()=>({rows:[{opens_at:new Date(0),closes_at:new Date(closes),moment:new Date(now)}]})};
 const wait=async ms=>{assert.ok(ms>0&&ms<=30000);now+=ms;};
 const reserve=async(_,room,index)=>{calls.push([index,now]);now+=500;return {status:'reserved'};};
 return {calls,advance:ms=>{now+=ms;},reserve,run:options=>runPilotClock(db,'room',{wait,reserve,...options})};
}

test('pilot clock: fixed starts despite transaction latency, ten rounds maximum',async()=>{
 const f=fixture(-45000);
 assert.equal(await f.run(),'finished');
 assert.deepEqual(f.calls,Array.from({length:10},(_,i)=>[i,i*330000]));
});

test('pilot clock: delayed wake skips missed starts and excludes incomplete choices',async()=>{
 const f=fixture(-1,4*330000-1);
 let first=true;
 await f.run({wait:async ms=>{f.advance(first?340001:ms);first=false;}});
 assert.deepEqual(f.calls,[[2,660000]]);
});

test('pilot clock: retry only inside the boundary and surface permanent failures',async()=>{
 const reset=Object.assign(Error('lost'),{code:'ECONNRESET'});
 const f=fixture(9900,660000);
 let attempts=0;
 await f.run({reserve:async(...args)=>{if(!attempts++)throw reset;return f.reserve(...args);}});
 assert.deepEqual(f.calls,[[1,330000]]);
 await assert.rejects(fixture(0).run({reserve:async()=>{throw Error('pilot_round_conflict');}}),/pilot_round_conflict/);
 let count=0;
 await assert.rejects(fixture(0).run({reserve:async()=>{count++;throw reset;}}),/lost/);
 assert.equal(count,3);
});

test('pilot clock retries an unsealed selection, skips persistent churn and keeps the next fixed start',async()=>{
 const f=fixture(0,990000), attempts=[];
 await f.run({reserve:async(...args)=>{
  const index=args[2];
  attempts.push(index);
  if(attempts.length===1||index===1)throw Object.assign(Error('pilot_selection_changed'),{code:'PILOT_SELECTION_CHANGED'});
  return f.reserve(...args);
 }});
 assert.deepEqual(attempts,[0,0,1,1,1,2]);
 assert.deepEqual(f.calls,[[0,250],[2,660000]]);
});

test('pilot clock: cancellation during a read prevents dispatch',async()=>{
 const controller=new AbortController();
 const db={query:async()=>{controller.abort();return {rows:[{}]};}};
 await assert.rejects(runPilotClock(db,'room',{signal:controller.signal}),{name:'AbortError'});
});
