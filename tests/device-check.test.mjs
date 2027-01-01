import {readFile} from 'node:fs/promises';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createSupabaseFixture} from './helpers/supabase-fixture.mjs';
import {actor,id,scalar,rpc,A,B,C} from './helpers/readiness-pair.mjs';

for(const source of ['schemas','migrations'])test('owner device check · '+source,async()=>{
 const db=await createSupabaseFixture(source);
 try{
  const sql=await readFile('supabase/schemas/99_zz_device_checks.sql','utf8');
  await db.exec(sql);await db.exec(sql);
  for(const [i,user] of [A,B,C].entries()){
   await db.query('insert into auth.users(id) values($1)',[user]);
   await db.query('insert into auth.sessions(id,user_id) values($1,$1)',[user]);
   await db.query("insert into public.profiles(id,display_name,age,city,terms_version,privacy_version) values($1,$2,28,'Paris','test','test')",[user,['Lou','Ali','Camille'][i]]);
  }
  await db.query("insert into private.admin_roles(user_id,role) values($1,'admin')",[A]);
  await db.query("insert into auth.mfa_factors(id,user_id,status) values($1,$1,'verified')",[A]);
  const zone=(user,capacity=20)=>db.transaction(async tx=>{await actor(tx,user,user===A?'aal2':'aal1');return rpc(tx,'zone_table_action',['join',user,1,20,capacity])});
  let ticket=null;const signal='Q'.repeat(70);
  const call=(user,action,value=null,visit=user)=>db.transaction(async tx=>{await actor(tx,user,user===A?'aal2':'aal1');return rpc(tx,'device_check',[action,visit,action==='discover'?null:ticket,value])});
  assert.equal(await scalar(db,"select has_function_privilege('anon','public.device_check(text,uuid,uuid,text)','execute')"),false);
  assert.equal(await scalar(db,"select has_table_privilege('authenticated','private.device_checks','select')"),false);
  await zone(A);await zone(B,50);
  assert.equal(await call(A,'discover'),null);
  await zone(B);
  await assert.rejects(db.transaction(async tx=>{await actor(tx,A,'aal1');await rpc(tx,'device_check',['discover',A,null,null])}),/registration_required/);
  assert.equal(await call(B,'discover'),null);
  ticket=(await call(A,'discover')).ticket;
  assert.equal(await call(B,'discover'),null);
  assert.equal(await call(C,'state'),null);
  assert.equal(await call(B,'state',null,id(9)),null);
  assert.equal((await call(A,'ready','video')).mode,null);
  assert.equal((await call(B,'discover')).peer,'Lou');
  assert.equal(await call(A,'offer',signal),null);
  assert.equal((await call(B,'ready','audio')).mode,'audio');
  assert.equal(await call(B,'offer',signal),null);
  await call(A,'offer',signal);
  assert.equal((await call(B,'state')).signal,signal);
  await call(B,'answer',signal);
  assert.equal((await call(A,'state')).signal,signal);
  await call(A,'ack');
  assert.equal((await call(A,'state')).signal,null);
  assert.equal(await call(A,'offer',signal),null);
  assert.equal((await call(A,'like')).match,false);
  assert.equal((await call(B,'state')).liked,false);
  assert.equal((await call(A,'extend')).extra,'none');
  assert.equal((await call(B,'like')).match,true);
  assert.equal((await call(A,'extend')).extra,'sent');
  assert.equal((await call(A,'accept')).extra,'sent');
  assert.equal((await call(B,'state')).extra,'received');
  const more=await call(B,'accept');
  assert.equal(more.extra,'extended');
  assert.ok(more.remaining>450000 && (await call(B,'accept')).remaining<=more.remaining);
  await call(A,'leave');
  for(const reason of ['decline','expired']){
   ticket=(await call(A,'discover')).ticket;
   await call(A,'ready','audio');await call(B,'ready','audio');
   assert.equal(await call(A,'like'),null);
   await call(A,'offer',signal);await call(B,'answer',signal);await call(A,'ack');
   await call(A,'like');await call(B,'like');await call(B,'extend');
   if(reason==='decline')await call(A,'decline');
   else await db.exec("update private.device_checks set request_until=now()-interval '1 second'");
   assert.equal((await call(A,'accept')).extra,'ended');
   assert.ok((await call(B,'state')).remaining<=300000);
   if(reason==='decline')await call(B,'leave');
  }
  await db.query('insert into public.blocks(actor_id,target_id) values($1,$2)',[B,A]);
  assert.equal(await call(A,'state'),null);
  await db.exec('delete from public.blocks');
  for(const reason of ['expiry','third','rejoin','role','session']){
   ticket=(await call(A,'discover')).ticket;
   await call(A,'ready','video');assert.equal((await call(B,'ready','video')).mode,'video');
   if(reason==='third')await zone(C);
   if(reason==='expiry')await db.exec("update private.device_checks set guest_seen=now()-interval '21 seconds'");
   if(reason==='rejoin')await zone(B);
   if(reason==='role')await db.exec('update private.admin_roles set setup_required=true');
   if(reason==='session')await db.query('delete from auth.sessions where user_id=$1',[B]);
   assert.equal(await call(A,'state'),null);
   if(reason==='third')await zone(C,50);
   await db.exec('update private.admin_roles set setup_required=false');
  }
  assert.equal(await scalar(db,'select count(*)::int from public.encounters'),0);
 }finally{await db.close()}
});

for(const source of ['schemas','migrations'])test('private calls are isolated by theme, capacity, number and visit · '+source,async()=>{
 const db=await createSupabaseFixture(source);
 try{
  const delta=await readFile('supabase/migrations/20270101192124_private_theme_calls.sql','utf8');
  await db.exec(delta);await db.exec(delta);
  for(const [i,user] of [A,B,C].entries()){
   await db.query('insert into auth.users(id) values($1)',[user]);
   await db.query('insert into auth.sessions(id,user_id) values($1,$1)',[user]);
   await db.query("insert into public.profiles(id,display_name,age,city,terms_version,privacy_version) values($1,$2,28,'Paris','test','test')",[user,['Lou','Ali','Camille'][i]]);
  }
  await db.query("insert into private.admin_roles(user_id,role) values($1,'admin')",[A]);
  await db.query("insert into auth.mfa_factors(id,user_id,status) values($1,$1,'verified')",[A]);
  let ticket=null;const signal='Q'.repeat(70);
  const call=(user,action,value=null,visit=user)=>db.transaction(async tx=>{await actor(tx,user,user===A?'aal2':'aal1');return rpc(tx,'device_check',[action,visit,action==='discover'?null:ticket,value])});
  const join=(user,theme,capacity=20)=>db.transaction(async tx=>{
   await actor(tx,user,user===A?'aal2':'aal1');
   return rpc(tx,'theme_tables_action',[theme,'join',user,capacity,0]);
  });
  await join(B,'music');await join(C,'music');
  assert.equal(await call(B,'discover'),null);
  await join(A,'travel');assert.equal(await call(A,'discover'),null);
  await join(C,'sport',100);
  await join(B,'travel',50);assert.equal(await call(A,'discover'),null);
  await join(B,'travel');
  await db.query('update private.theme_lobby set table_no=2 where member_id=$1',[B]);
  assert.equal(await call(A,'discover'),null);
  for(const theme of ['music','travel','astrology','culture','nearby','profession','sport','random']){
   await join(A,theme);await join(B,theme);
   ticket=(await call(A,'discover')).ticket;
   await call(A,'ready','video');
   assert.equal((await call(B,'discover')).ticket,ticket);
   assert.equal((await call(B,'ready',theme==='music'?'video':'audio')).mode,theme==='music'?'video':'audio');
   await call(A,'offer',signal);
   assert.equal((await call(B,'state')).signal,signal);
   await join(B,theme==='music'?'culture':'music');
   assert.equal(await scalar(db,'select count(*)::int from private.device_checks'),0);
   assert.equal(await call(A,'state'),null);
  }
  await join(A,'music');await join(B,'music');
  ticket=(await call(A,'discover')).ticket;
  await join(C,'music');
  assert.equal(await call(A,'state'),null);
  assert.equal(await scalar(db,'select count(*)::int from public.encounters'),0);
 }finally{await db.close()}
});
