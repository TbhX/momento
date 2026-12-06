import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createSupabaseFixture} from './helpers/supabase-fixture.mjs';
import {reservePilotRound} from '../development/thematic/pilot-scheduler.mjs';
import {id,actor,own} from './helpers/readiness-pair.mjs';

for (const source of ['schemas','migrations']) test('isolated audio pilot: atomic rotation, retry, withdrawal and session checks · '+source,async()=>{
 const db=await createSupabaseFixture(source), room=id(70), ids=[1,2,3,4].map(id);
 const confirm=async(user,aal='aal1')=>db.transaction(async tx=>{
  await actor(tx,user,aal);await own(tx);
  return (await tx.query("select private.pilot_confirm_audio($1,array['woman','man'],array['love'],18,100) ok",[room])).rows[0].ok;
 });
 // Move the fixture event only, without waiting five minutes per turn.
 async function turn(i){
  await db.query("update public.rooms set opens_at=date_trunc('milliseconds',clock_timestamp())-($1::int*interval '330 seconds') where id=$2",[i,room]);
  await db.query("update private.pilot_rounds set starts_at=starts_at-interval '330 seconds',ends_at=ends_at-interval '330 seconds' where room_id=$1",[room]);
  return reservePilotRound(db,room,i);
 }
 try {
  for(const name of ['introduced-pairs','pilot-rounds'])await db.exec(await readFile('development/thematic/'+name+'.sql','utf8'));
  await db.query("insert into public.rooms(id,title,opens_at,closes_at,status) values($1,'Pilot',now(),now()+interval '1 hour','live')",[room]);
  assert.deepEqual(await reservePilotRound(db,room,0),{status:'closed'});
  await db.exec('update private.runtime_settings set admissions_enabled=true');
  for(const user of ids){
   await db.query('insert into auth.users(id) values($1)',[user]);
   await db.query('insert into auth.sessions(id,user_id) values($1,$1)',[user]);
   await db.query("insert into public.profiles(id,display_name,age,gender,city,terms_version,privacy_version) values($1,'Local',28,$2,'Paris','test','test')",[user,user<=ids[1]?'woman':'man']);
   await db.query("insert into public.room_entries(id,user_id,room_id,request_id,quota_day,admission_type,media_mode) values($1,$1,$2,$1,current_date,'free','audio')",[user,room]);
   await db.query("insert into public.room_presence(user_id,room_id,entry_id,expires_at) values($1,$2,$1,clock_timestamp()+interval '10 minutes')",[user,room]);
   assert.equal(await confirm(user),true);
  }
  await db.exec("alter table private.pilot_rounds add constraint fixture_reject check(cardinality(encounter_ids)=0)");
  await assert.rejects(reservePilotRound(db,room,0),/fixture_reject/);
  for(const table of ['public.encounters','private.pilot_rounds','private.round_assignments'])
   assert.equal((await db.query('select count(*)::int as n from '+table)).rows[0].n,0);
  await db.exec('alter table private.pilot_rounds drop constraint fixture_reject');
  const first=await reservePilotRound(db,room,0);
  assert.equal(first.encounterIds.length,2);
  assert.deepEqual(await reservePilotRound(db,room,0),first);
  assert.equal((await reservePilotRound(db,room,1)).status,'not_started');
  await db.query('delete from auth.sessions where id=$1',[ids[0]]);
  await db.query("insert into auth.mfa_factors(id,user_id,status) values($1,$1,'verified')",[ids[1]]);
  assert.equal(await confirm(ids[0]),false);
  assert.equal(await confirm(ids[1]),false);
  assert.deepEqual((await turn(1)).encounterIds,[]);
  await db.query('insert into auth.sessions(id,user_id) values($1,$1)',[ids[0]]);
  assert.equal(await confirm(ids[0]),true);
  assert.equal(await confirm(ids[1],'aal2'),true);
  assert.deepEqual((await reservePilotRound(db,room,1)).encounterIds,[]);
  await db.query('delete from public.room_presence where user_id=$1',[ids[0]]);
  assert.equal((await db.query('select count(*)::int as n from private.pilot_checkins where entry_id=$1',[ids[0]])).rows[0].n,0);
  await db.query('insert into public.blocks(actor_id,target_id) values($1,$2),($3,$2)',[ids[2],ids[1],ids[3]]);
  assert.deepEqual((await turn(2)).encounterIds,[]);
  await db.exec('delete from public.blocks');
  await db.query("insert into public.room_presence(user_id,room_id,entry_id,expires_at) values($1,$2,$1,clock_timestamp()+interval '10 minutes')",[ids[0],room]);
  assert.equal(await confirm(ids[0]),true);
  assert.equal((await turn(3)).encounterIds.length,2);
  const pairs=(await db.query('select user_a,user_b,status from public.encounters')).rows;
  assert.equal(new Set(pairs.map(e=>e.user_a+e.user_b)).size,4);
  assert.ok(pairs.every(e=>e.status==='scheduled'));
  assert.deepEqual((await turn(4)).encounterIds,[]);
 }finally{await db.close()}
});
