import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
import {actor,id,scalar,rpc} from './helpers/readiness-pair.mjs';
import {createSupabaseFixture} from './helpers/supabase-fixture.mjs';
import {audioService} from '../development/thematic/audio-worker.mjs';
import {audioTransport,mountPilotCheckIn} from '../development/thematic/audio-client.mjs';
import {reservePilotRound} from '../development/thematic/pilot-scheduler.mjs';

const room=id(50),a=id(1),b=id(2);
const prefs={genders:['woman','man'],intentions:['love'],minAge:20,maxAge:40};
for(const source of ['schemas','migrations'])test('two authenticated check-ins to one private turn · '+source,async()=>{
 const db=await createSupabaseFixture(source);
 const as=(user,work,session=user)=>db.transaction(async tx=>{await actor(tx,user,'aal1',session);return work(tx)});
 const check=(user,session=user,genders=prefs.genders)=>as(user,tx=>rpc(tx,'pilot_check_in',[room,genders,['love'],20,40]),session);
 const origin='https://local.invalid';
 const device=user=>audioTransport(room,(path,init)=>audioService(new Request(origin+path,{...init,headers:{...init.headers,Origin:origin}}),{
  origin,readJSON:r=>r.json(),supabase:{rpc:async(name,args)=>({data:await as(user,tx=>rpc(tx,name,Object.values(args)))})}
 }));
 try{
  for(const name of ['introduced-pairs','pilot-rounds'])await db.exec(await readFile('development/thematic/'+name+'.sql','utf8'));
  assert.equal(await scalar(db,"select has_function_privilege('anon','public.pilot_check_in(uuid,text[],text[],int,int)','EXECUTE')"),false);
  await db.query("insert into public.rooms(id,title,opens_at,closes_at,status) values($1,'Local',now(),now()+interval '1 hour','live')",[room]);
  for(const user of [a,b]){
   await db.query('insert into auth.users(id) values($1)',[user]);
   await db.query('insert into auth.sessions(id,user_id) values($1,$1)',[user]);
   await db.query("insert into public.profiles(id,display_name,age,gender,city,terms_version,privacy_version) values($1,'Local',28,$2,'Paris','test','test')",[user,user===a?'woman':'man']);
   await db.query("insert into public.room_entries(id,user_id,room_id,request_id,quota_day,admission_type,media_mode) values($1,$1,$2,$1,current_date,'free','audio')",[user,room]);
   await db.query("insert into public.room_presence(user_id,room_id,entry_id,expires_at) values($1,$2,$1,clock_timestamp()+interval '10 minutes')",[user,room]);
  }
  assert.equal(await check(a),false);
  await db.exec('update private.runtime_settings set admissions_enabled=true');
  for(const bad of [[],['woman','woman'],['invalid'],[null]])assert.equal(await check(a,a,bad),false);
  const pc=device(a),phone=device(b);
  for(const send of [pc,phone])assert.deepEqual(await send('check-in',prefs),{checkedIn:true,mediaEnabled:false});
  await db.query('insert into auth.sessions(id,user_id) values($1,$2)',[id(9),a]);
  assert.equal(await check(a,id(9)),false);
  await db.query("update private.pilot_checkins set music_slots=array[3],music_version=1,music_rank=true where entry_id=$1",[a]);
  assert.equal(await check(a),false);
  assert.deepEqual(await scalar(db,'select music_slots from private.pilot_checkins where entry_id=$1',[a]),[3]);
  await db.query("update private.pilot_checkins set music_slots=null,music_version=null,music_rank=false where entry_id=$1",[a]);
  await db.query("update public.rooms set opens_at=clock_timestamp()-interval '1 second' where id=$1",[room]);
  const planned=await reservePilotRound(db,room,0);
  assert.equal(planned.encounterIds.length,1);
  const [turn]=planned.encounterIds;
  assert.equal(await check(a),true);
  assert.equal((await pc('state')).state,'unavailable');
  await db.exec('update private.call_readiness_settings set enabled=true');
  for(const send of [pc,phone])assert.equal((await send('state')).encounterId,turn);
  assert.equal((await pc('prepare',turn)).bothReady,false);
  assert.equal((await phone('prepare',turn)).bothReady,true);
  assert.equal((await phone('leave',turn)).state,'closed');
  assert.equal((await pc('state')).state,'unavailable');
  await db.query('delete from auth.sessions where id=$1',[a]);
  assert.equal(await check(a),false);
 }finally{await db.close()}
});

test('check-in is explicit, single flight and cannot reopen a departed panel',async()=>{
 const dom=new JSDOM('<main></main>',{pretendToBeVisual:true});
 const host=dom.window.document.querySelector('main');
 let finish,calls=0;
 const stop=mountPilotCheckIn(host,room,async(path,init)=>{
  calls++;assert.deepEqual(JSON.parse(init.body),{action:'check-in',...prefs});
  return new Promise(resolve=>{finish=resolve});
 });
 try{
  const form=host.querySelector('form');
  assert.equal(calls,0);
  form.elements.gender.value='both';form.elements.intent.value='love';
  form.elements.min.value='20';form.elements.max.value='40';
  const first=form.onsubmit({preventDefault(){}});
  await form.onsubmit({preventDefault(){}});
  assert.equal(calls,1);
  stop();host.textContent='Autre page';
  finish(Response.json({checkedIn:true,mediaEnabled:false}));
  await first;
  assert.equal(host.textContent,'Autre page');assert.equal(calls,1);
 }finally{dom.window.close()}
});
