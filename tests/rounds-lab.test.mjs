import test from 'node:test';
import assert from 'node:assert/strict';
import {createSupabaseFixture} from './helpers/supabase-fixture.mjs';
import {id as uid} from './helpers/readiness-pair.mjs';
import {zoneSeats} from '../scripts/staging/zone-seats.mjs';
import {table} from '../scripts/staging/rounds.mjs';

const preferences={minAge:18,maxAge:100,genders:['man','woman','nonbinary','unspecified','other'],intentions:['friendship','love'],interest:'any'};

test('private rounds require two choices, reciprocal extension and fresh consent on pass',()=>{
 let time=0;
 const {keys,dispatch}=table(()=>time);
 const call=(i,action='sync',id,extra={})=>dispatch({key:keys[i],preferences,action,id,...extra});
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
 dispatch({key:a,action:'join',preferences});
 const {id}=dispatch({key:b,action:'join',preferences});
 for(const key of [a,b])dispatch({key,id,action:'ready',mode:'audio'});
 const request=dispatch({key:a,id,action:'extend'}).proposal.id;
 for(t=5000;t<=30000;t+=5000)for(const key of [a,b])dispatch({key,action:'sync'});
 assert.equal(dispatch({key:b,id,action:'accept',request}),null);
 assert.equal(dispatch({key:a,action:'sync'}).remaining,265000);
});

test('loopback frames belong only to the current pair after mutual consent',()=>{
 const {keys,dispatch}=table();
 const send=(i,action,id)=>dispatch({key:keys[i],preferences,action,id,mode:'audio',signal:'AQI='});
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
  const seats=keys.map(()=>({age:29,gender:'unspecified',group:'50:1',premium:true,blocked:[]}));
  seats[1].group='20:1';
  const send=(i,action,id)=>dispatch({key:keys[i],preferences,action,id,mode:'video',signal:'AQI='},seats);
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
  const call=(i,action='sync',id,target)=>dispatch({key:keys[i],preferences,action,id,target,mode:'audio',signal:'AQI='});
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
 const send=(i,action='sync',id,target)=>dispatch({key:keys[i],preferences,action,id,target,mode:'audio'});
 send(0,'join');const {id}=send(1,'join');
 send(0,'ready',id);send(1,'ready',id);
 send(2,'join');send(2,'pass',send(3,'join').id);
 const [left]=send(0).neighbours;
 send(2,'leave');
 assert.deepEqual(send(0,'switch',id,left.token),{stale:true});
 assert.equal(send(0).id,id);
 assert.equal(send(1).id,id);
});

test('four zone seats recheck both radars, blocks and sessions before switching or delivering media',async()=>{
 const db=await createSupabaseFixture();
 try{
  const room=table(()=>1000,true);
  const handle=await zoneSeats(room,db);
  const send=(i,action='sync',id,target)=>handle('/round',{key:room.keys[i],preferences:{...preferences,maxAge:35},action,id,target,mode:'audio',signal:'AQI='});
  for(const [i,key] of room.keys.entries()){
   const body={action:'join',visit:uid(100+i),theme:'nearby',capacity:50,hub:i===2?2:1,radius:20};
   const row=await handle('/zone',{key,body});
   assert.equal(row.members.length,i);
  }
  await send(0,'join');
  const {id}=await send(1,'join');
  await send(0,'ready',id);await send(1,'ready',id);
  await send(2,'join');await send(2,'pass',(await send(3,'join')).id);
  const choices=async()=> (await send(0)).neighbours;
  const [expired]=await choices();
  await db.query('update public.profiles set age=36 where id=$1',[uid(3)]);
  assert.deepEqual(await send(0,'switch',id,expired.token),{stale:true});
  assert.deepEqual((await choices()).map(c=>c.name),['Noa']);
  await db.query('update public.profiles set age=35 where id=$1',[uid(3)]);
  const [left,right]=await choices();
  assert.notEqual(left.token,expired.token);
  assert.equal(left.name,'Camille');
  assert.equal(right.name,'Noa');
  await db.query('update private.theme_lobby set radar_km=5 where member_id=$1',[uid(3)]);
  assert.deepEqual(await send(0,'switch',id,left.token),{stale:true});
  assert.deepEqual(await choices(),[right]);
  await db.query('insert into public.blocks(actor_id,target_id) values($1,$2)',[uid(4),uid(1)]);
  assert.deepEqual(await send(0,'switch',id,right.token),{stale:true});
  assert.deepEqual(await choices(),[]);
  assert.equal((await send(0)).id,id);
  await db.query('update private.theme_lobby set radar_km=20 where member_id=$1',[uid(3)]);
  const [fresh]=await choices();
  assert.notEqual(fresh.token,left.token);
  assert.deepEqual(await send(0,'switch',id,fresh.token),{changed:true});
  const next=await send(0);
  assert.equal(next.name,'Camille');
  assert.equal(next.ready,false);
  await send(0,'ready',next.id);await send(2,'ready',next.id);
  assert.ok(await send(2,'signal',next.id));
  await db.query("update auth.sessions set not_after=now()-interval '1 minute' where user_id=$1",[uid(3)]);
  assert.deepEqual(await send(0),{waiting:true});
  assert.equal(await send(2,'signal',next.id),null);
 }finally{await db.close()}
});

test('mutual filters check both profiles and never accept forged age, gender or ignored wishes',()=>{
 for(const [a,b] of [
  [{maxAge:30},{}],[{},{minAge:29}],[{genders:['woman']},{}],[{},{genders:['man']}],
  [{intentions:['love']},{intentions:['friendship']}]
 ]){
  const {keys,dispatch}=table();
  const join=(i,criteria)=>dispatch({key:keys[i],action:'join',gender:'woman',age:25,preferences:{...preferences,...criteria}});
  assert.deepEqual(join(0,a),{waiting:true});
  assert.deepEqual(join(1,b),{waiting:true});
  assert.deepEqual(join(1,{}),{waiting:true});
 }
 const {keys,dispatch}=table();
 for(const input of [undefined,{},...[
  {minAge:17},{maxAge:101},{minAge:40,maxAge:39},{genders:[]},{intentions:['all']},{interest:'unknown'}
 ].map(overrides=>({...preferences,...overrides}))]){
  assert.equal(dispatch({key:keys[0],action:'join',preferences:input}),null);
 }
 const join=(i,age,gender)=>dispatch({key:keys[i],action:'join',preferences:{...preferences,minAge:age,maxAge:age,genders:[gender]}});
 assert.equal(join(0,31,'man').waiting,true);
 assert.equal(join(1,28,'woman').name,'Lou');
});

test('common interest ranks compatible neighbours without sharing their filters or excluding the other card',()=>{
 const {keys,dispatch}=table(Date.now,true);
 const send=(i,action,id)=>dispatch({key:keys[i],action,id,mode:'audio',preferences:{...preferences,interest:i===2?'sport':'music'}});
 send(0,'join');const {id}=send(1,'join');
 send(0,'ready',id);send(1,'ready',id);
 send(2,'join');send(2,'pass',send(3,'join').id);
 const {neighbours}=send(0,'sync');
 assert.deepEqual(neighbours.map(c=>c.name),['Noa','Camille']);
 for(const c of neighbours)assert.deepEqual(Object.keys(c).sort(),['name','token']);
});

test('an unanswered invitation releases the ready member and parks the idle one until explicit resume',()=>{
 let t=0;
 const {keys,dispatch}=table(()=>t,true);
 const send=(i,action='sync',id)=>dispatch({key:keys[i],action,id,preferences,mode:'audio'});
 send(0,'join');
 const {id,choiceMs}=send(1,'join');
 assert.equal(choiceMs,30000);
 send(0,'ready',id);
 send(2,'join');
 for(t=5000;t<30000;t+=5000)for(const i of [0,1,2])send(i);
 t=29999;
 assert.equal(send(1).choiceMs,1);
 t=30000;
 assert.equal(send(1,'ready',id),null);
 assert.deepEqual(send(1),{paused:true});
 const next=send(0);
 assert.equal(next.name,'Camille');
 assert.equal(next.ready,false);
 assert.equal(next.choiceMs,30000);
 assert.equal(send(2).id,next.id);
 assert.deepEqual(send(3,'join'),{waiting:true});
 assert.deepEqual(send(1,'join'),{paused:true});
 const resumed=send(1,'resume');
 assert.equal(resumed.name,'Noa');
 assert.equal(resumed.remaining,0);
 assert.equal(send(1,'ready',id),null);
 assert.equal(send(3).id,resumed.id);
});

test('both idle participants pause; a disconnected partner does not pause the survivor',()=>{
 for(const disconnect of [true,false]){
  let t=0;
  const {keys,dispatch}=table(()=>t);
  const send=(i,action='sync')=>dispatch({key:keys[i],action,preferences});
  send(0,'join');send(1,'join');
  for(t=5000;t<30000;t+=5000){
   send(0);
   if(!disconnect||t<=20000)send(1);
  }
  assert.deepEqual(send(0),disconnect?{waiting:true}:{paused:true});
  assert.deepEqual(send(1),disconnect?null:{paused:true});
 }
});

for(const source of ['schemas','migrations'])test('zone relay pins each Auth session and visit generation on '+source,async()=>{
 const db=await createSupabaseFixture(source);
 try{
  const room=table(()=>1000,true);
  const handle=await zoneSeats(room,db);
  const enter=i=>handle('/zone',{key:room.keys[i],body:{
   action:'join',theme:'nearby',capacity:50,hub:1,radius:20,visit:uid(100+i)
  }});
  const send=(i,action='sync',id)=>handle('/round',{key:room.keys[i],preferences,action,id,
   mode:'audio',signal:'AQI=',member_id:uid(4),session_id:uid(503),strong:true,premium:true});
  for(let i=0;i<4;i++)assert.equal((await enter(i)).active,true);
  await db.query("update public.profiles set display_name='Lou Martin' where id=$1",[uid(1)]);
  for(const i of [0,2]){
   await send(i,'join');
   const pair=await send(i+1,'join');
   if(i===0)assert.equal(pair.name,'Lou');
   else assert.equal((await send(i)).premium,false);
   assert.ok(!JSON.stringify(pair).includes('00000000-'));
   await send(i,'ready',pair.id);
   await send(i+1,'ready',pair.id);
   assert.ok(await send(i,'signal',pair.id));
   if(i===0){
    // Identical browser visit and same session; SQL rotates the internal portrait.
    assert.equal((await enter(i)).active,true);
   }else if(source==='schemas'){
    await db.query("insert into auth.mfa_factors(id,user_id,status) values($1,$2,'verified')",[uid(80),uid(3)]);
   }else{
    await db.query('insert into auth.sessions(id,user_id) values($1,$2)',[uid(90),uid(3)]);
    await db.query('update private.theme_lobby set session_id=$1 where member_id=$2',[uid(90),uid(3)]);
   }
   assert.equal(await send(i,'signal',pair.id),null);
   const current=await send(i+1);
   assert.notEqual(current.id,pair.id);
   assert.deepEqual(current.frames??[],[]);
   assert.ok(!current.ready);
   await send(i+1,'leave');
  }
 }finally{await db.close()}
});
