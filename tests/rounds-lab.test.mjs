import test from 'node:test';
import assert from 'node:assert/strict';
import {table} from '../scripts/staging/rounds.mjs';

test('private rounds require two choices, reciprocal extension and fresh consent on pass',()=>{
 let time=0;
 const {keys,dispatch}=table(()=>time);
 const call=(i,action='sync',id,extra={})=>dispatch({key:keys[i],action,id,...extra});
 assert.equal(call(0,'join').waiting,true);
 const {id}=call(1,'join');
 assert.equal(call(2,'join').waiting,true);
 assert.equal(call(0,'ready',id,{mode:'video'}).remaining,0);
 assert.equal(call(0,'extend',id),null);
 assert.equal(call(1,'ready',id,{mode:'video'}).remaining,300000);
 const req=call(0,'extend',id).proposal.id;
 assert.equal(call(0,'accept',id,{request:req}),null);
 assert.equal(call(1,'decline',id,{request:req}).remaining,300000);
 const request=call(0,'extend',id).proposal.id;
 assert.equal(call(1,'accept',id,{request:req}),null);
 assert.equal(call(1,'accept',id,{request}).remaining,480000);
 assert.equal(call(1,'accept',id,{request}),null);
 assert.equal(call(0,'extend',id),null);
 assert.ok(call(0,'pass',id));
 const next=call(0);
 assert.equal(next.name,'Camille');
 assert.equal(next.remaining,0);
 assert.equal(call(0,'pass',id),null);
 assert.equal(call(2,'ready',next.id,{mode:'video'}),null);
 call(2,'ready',next.id,{mode:'audio'});
 assert.equal(call(0,'ready',next.id,{mode:'video'}).video,false);
 time+=7001;
 assert.equal(call(0),null);
});

test('expired extension cannot move the end of a round',()=>{
 let t=0;
 const {keys,dispatch}=table(()=>t);
 const [a,b]=keys;
 dispatch({key:a,action:'join'});
 const {id}=dispatch({key:b,action:'join'});
 for(const key of [a,b])dispatch({key,id,action:'ready',mode:'audio'});
 const request=dispatch({key:a,id,action:'extend'}).proposal.id;
 for(t=5000;t<=30000;t+=5000)for(const key of [a,b])dispatch({key,action:'sync'});
 assert.equal(dispatch({key:b,id,action:'accept',request}),null);
 assert.equal(dispatch({key:a,action:'sync'}).remaining,265000);
});

test('loopback frames belong only to the current pair after mutual consent',()=>{
 const {keys,dispatch}=table();
 const send=(i,action,id)=>dispatch({key:keys[i],action,id,mode:'audio',signal:'AQI='});
 send(0,'join');
 const {id}=send(1,'join');
 send(2,'join');
 send(1,'ready',id);
 assert.equal(send(1,'signal',id),null);
 send(0,'ready',id);
 assert.ok(send(1,'signal',id));
 assert.equal(send(2,'signal',id),null);
 assert.deepEqual(send(1,'sync').frames,[]);
 assert.deepEqual(send(0,'sync').frames,['AQI=']);
 send(1,'signal',id);
 send(0,'pass',id);
 assert.deepEqual(send(0,'sync').frames,[]);
 assert.equal(send(1,'signal',id),null);
});

test('zone relay excludes other formats and drops queued frames on block or Premium loss',()=>{
 for(const cause of ['block','premium','visit','table']){
  const {keys,dispatch}=table();
  const seats=keys.map(()=>({group:'50:1',premium:true,blocked:[]}));
  seats[1].group='20:1';
  const send=(i,action,id)=>dispatch({key:keys[i],action,id,mode:'video',signal:'AQI='},seats);
  assert.ok(send(0,'join').waiting);
  assert.ok(send(1,'join').waiting);
  const {id}=send(2,'join');
  send(0,'ready',id);send(2,'ready',id);
  assert.ok(send(2,'signal',id));
  if(cause==='block')seats[2].blocked.push(keys[0]);
  if(cause==='premium')seats[2].premium=false;
  if(cause==='visit')seats[2]=null;
  if(cause==='table')seats[2].group='50:2';
  assert.deepEqual(send(0,'sync'),{waiting:true});
  assert.equal(send(2,'signal',id),null);
 }
});

test('directional switch binds the visible neighbour, discards old frames and requires two new choices',()=>{
 for(const index of [0,1]){
  const {keys,dispatch}=table(Date.now,true);
  const call=(i,action='sync',id,target)=>dispatch({key:keys[i],action,id,target,mode:'audio',signal:'AQI='});
  call(0,'join');
  const {id}=call(1,'join');
  call(0,'ready',id);call(1,'ready',id);
  call(2,'join');call(2,'pass',call(3,'join').id);
  const {neighbours}=call(0);
  assert.deepEqual(neighbours.map(n=>n.name),['Camille','Noa']);
  const {token,name}=neighbours[index];
  assert.ok(!keys.includes(token));
  assert.deepEqual(call(1,'switch',id,token),{stale:true});
  call(1,'signal',id);
  assert.ok(call(0,'switch',id,token).changed);
  const next=call(0);
  assert.equal(next.name,name);
  assert.deepEqual(next.frames,[]);
  assert.equal(next.ready,false);
  assert.equal(call(0,'switch',id,token),null);
  assert.equal(call(0,'ready',next.id).remaining,0);
  assert.equal(call(0,'signal',next.id),null);
  assert.ok(call(index+2,'ready',next.id).remaining>0);
 }
});

test('a departure mid-gesture preserves the original pair instead of selecting the other neighbour',()=>{
 const {keys,dispatch}=table(Date.now,true);
 const send=(i,action='sync',id,target)=>dispatch({key:keys[i],action,id,target,mode:'audio'});
 send(0,'join');const {id}=send(1,'join');
 send(0,'ready',id);send(1,'ready',id);
 send(2,'join');send(2,'pass',send(3,'join').id);
 const [left]=send(0).neighbours;
 send(2,'leave');
 assert.deepEqual(send(0,'switch',id,left.token),{stale:true});
 assert.equal(send(0).id,id);
 assert.equal(send(1).id,id);
});
