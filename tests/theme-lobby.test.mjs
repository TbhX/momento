import {readFile} from 'node:fs/promises';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createSupabaseFixture} from './helpers/supabase-fixture.mjs';
import {actor,id,scalar,rpc,A,B} from './helpers/readiness-pair.mjs';
import {supabaseCommunityAPI} from '../worker/supabase-community.mjs';

for(const source of ['schemas','migrations'])test('theme presence, independent accounts · '+source,async()=>{
 const db=await createSupabaseFixture(source);
 const send=(user,action,theme='music',visit=user)=>db.transaction(async tx=>{
  await actor(tx,user);return rpc(tx,'theme_lobby_action',[theme,action,visit]);
 });
 try{
  assert.equal(await scalar(db,"select has_function_privilege('anon','public.theme_portrait_path(uuid)','execute')"),false);
  assert.equal(await scalar(db,"select has_function_privilege('authenticated','public.theme_portrait_path(uuid)','execute')"),true);
  assert.equal(await scalar(db,"select has_function_privilege('anon','public.theme_lobby_action(text,text,uuid)','execute')"),false);
  assert.equal(await scalar(db,"select has_table_privilege('authenticated','private.theme_lobby','select')"),false);
  for(const user of [A,B]){
   await db.query('insert into auth.users(id) values($1)',[user]);
   await db.query('insert into auth.sessions(id,user_id) values($1,$1)',[user]);
   await db.query("insert into public.profiles(id,display_name,age,city,terms_version,privacy_version) values($1,$2,28,'Paris','test','test')",[user,user===A?'Lou Test':'Ali']);
  }
  assert.deepEqual(await send(A,'join'),{active:true,names:[],number:1,capacity:20,premium:false});
  assert.deepEqual((await send(B,'join','sport')).names,[]);
  assert.deepEqual((await send(B,'join')).names,['Lou']);
  assert.deepEqual((await send(A,'renew')).names,['Ali']);
  for(const action of ['hello','wave','coffee','welcome','clear','custom'])await assert.rejects(send(A,action),/invalid_request/);
  assert.equal((await send(B,'renew')).greetings,undefined);
  const pick=(user,theme,picks,action='join',visit=user)=>db.transaction(async tx=>{
   await actor(tx,user);return rpc(tx,'theme_picks_action',[theme,action,visit,20,0,picks]);
  });
  assert.equal(await scalar(db,"select has_function_privilege('anon','public.theme_picks_action(text,text,uuid,int,int,text[])','execute')"),false);
  for(const [theme,mine,theirs] of [['culture',['c2'],['c2','c23']],['travel',['vFR'],['nFR']],['astrology',['a7'],['a11']],['sport',['s99'],['p99']],['profession',['j15','in:lou-test'],['j2']]]){
   assert.deepEqual((await pick(A,theme,mine)).picks,[]);
   assert.deepEqual((await pick(B,theme,theirs)).picks,[mine]);
   assert.deepEqual((await pick(A,theme,[],'renew')).picks,[theirs]);
   assert.deepEqual((await pick(B,theme,theirs,'renew')).picks,[[]]);
   assert.equal((await pick(B,theme,[],'renew',A)).active,false);
  }
  for(const [theme,tags] of [['travel',['vZZ']],['culture',['c24']],['sport',['s1','s1']],['astrology',['a2','a3']],['profession',['in:../../evil']],['music',['in:lou-test']]])
   await assert.rejects(pick(A,theme,tags),/invalid_request/);
  await db.query('insert into public.blocks(actor_id,target_id) values($1,$2)',[B,A]);
  assert.deepEqual((await pick(A,'profession',[],'renew')).picks,[]);
  await db.exec('delete from public.blocks');
  await send(A,'join');await send(B,'join');
  const path=B+'/avatar-'+id(99)+'.jpg';
  await db.query("insert into public.profile_media(user_id,kind,object_path) values($1,'avatar',$2)",[B,path]);
  const portrait=key=>db.transaction(async tx=>{await actor(tx,A);return rpc(tx,'theme_portrait_path',[key])});
  assert.equal((await send(A,'renew')).portraits,undefined);
  await db.query("insert into public.entitlements(user_id,environment,kind,ends_at) values($1,'test','premium',now()+interval '1 day')",[A]);
  const [key]=(await send(A,'renew')).portraits;
  assert.ok(key&&key!==B);assert.equal(await portrait(key),path);
  await db.query('insert into public.blocks(actor_id,target_id) values($1,$2)',[B,A]);
  assert.equal(await portrait(key),null);await db.exec('delete from public.blocks');
  await db.query('update private.theme_lobby set table_no=2 where member_id=$1',[B]);
  assert.equal(await portrait(key),null);
  await send(B,'join');assert.equal(await portrait(key),null);
  const [fresh]=(await send(A,'renew')).portraits;
  await db.exec('update public.entitlements set revoked_at=now()');
  assert.equal(await portrait(fresh),null);
  const place=(capacity,number=0,action='join')=>db.transaction(async tx=>{
   await actor(tx,A);return rpc(tx,'theme_tables_action',['sport',action,A,capacity,number]);
  });
  await assert.rejects(place(21),/invalid_request/);
  assert.equal(await scalar(db,"select has_function_privilege('anon','public.theme_tables_action(text,text,uuid,int,int)','execute')"),false);
  await db.exec(`insert into auth.users(id) select gen_random_uuid() from generate_series(1,100);
   insert into auth.sessions(id,user_id) select id,id from auth.users on conflict do nothing;
   insert into public.profiles(id,display_name,age,city,terms_version,privacy_version) select id,'Sport',28,'Paris','test','test' from auth.users on conflict do nothing;`);
  for(const size of [20,50,100]){
   await db.query(`insert into private.theme_lobby(member_id,session_id,visit,theme,strong,joined_at,expires_at,capacity,table_no)
    select id,id,id,'sport',false,now(),now()+interval '20 seconds',$1,1 from auth.users where id not in ($2,$3) limit $1::int`,[size,A,B]);
   assert.deepEqual((await place(size,0,'list')).tables,[{number:1,occupied:size}]);
   assert.equal((await place(size,1)).unavailable,true);
   const overflow=await place(size);
   assert.equal(overflow.number,2);assert.deepEqual(overflow.names,[]);
   await db.exec("delete from private.theme_lobby where member_id=(select member_id from private.theme_lobby where theme='sport' and table_no=1 limit 1)");
   assert.equal((await place(size,0,'renew')).number,2);
   assert.equal((await place(size,1)).names.length,size-1);
   // After departures, table 2 has more occupants but table 1 is no longer full.
   await place(size,0,'leave');
   await db.exec("update private.theme_lobby set table_no=2 where theme='sport' and member_id not in (select member_id from private.theme_lobby where theme='sport' limit 2)");
   const backfill=await place(size);
   assert.equal(backfill.number,1);
   assert.equal(backfill.names.length,2);
   assert.equal((await place(size,2)).number,2);
   assert.equal((await place(size,0,'renew')).number,2);
   await db.exec("delete from private.theme_lobby where theme='sport'");
  }
  await send(A,'join');
  await send(B,'leave','music',id(8));
  assert.deepEqual((await send(A,'renew')).names,['Ali']);
  await send(B,'leave');
  assert.equal((await send(B,'renew')).active,false);
  assert.deepEqual((await send(A,'renew')).names,[]);
  await send(B,'join');
  await db.query('insert into public.blocks(actor_id,target_id) values($1,$2)',[B,A]);
  assert.equal((await send(A,'renew')).greetings,undefined);
  for(const u of [A,B])assert.deepEqual((await send(u,'renew')).names,[]);
  await db.exec('delete from public.blocks');
  await db.query("insert into auth.mfa_factors(id,user_id,status) values($1,$1,'verified')",[B]);
  await assert.rejects(send(B,'renew'),/registration_required/);
  assert.deepEqual((await send(A,'renew')).names,[]);
  await db.exec('delete from auth.mfa_factors');
  await db.exec(await readFile('supabase/schemas/99_zone_radar.sql','utf8'));
  await db.exec('update public.entitlements set revoked_at=null');
  const radar=(user,hub,radius,action='join')=>db.transaction(async tx=>{
   await actor(tx,user);return rpc(tx,'radar_action',[action,user,hub,radius]);
  });
  assert.equal(await scalar(db,"select has_function_privilege('anon','public.radar_action(text,uuid,int,int)','execute')"),false);
  await assert.rejects(radar(A,0,20),/invalid_request/);
  await assert.rejects(radar(A,1,50),/invalid_request/);
  await assert.rejects(radar(A,1,20,'wave'),/invalid_request/);
  await radar(A,1,20);
  assert.deepEqual((await radar(B,2,5)).members,[]);
  assert.deepEqual((await radar(A,1,20,'renew')).members,[]);
  assert.equal((await radar(B,2,20)).members[0].name,'Lou');
  const inside=(await radar(A,1,20,'renew')).members[0];
  assert.equal(inside.hub,2);
  assert.equal(await portrait(inside.portrait),path);
  await radar(A,1,5);
  assert.equal(await portrait(inside.portrait),null);
  await radar(A,1,20);
  await db.query('insert into public.blocks(actor_id,target_id) values($1,$2)',[B,A]);
  assert.deepEqual((await radar(A,1,20,'renew')).members,[]);
  await db.exec('delete from public.blocks');
  await radar(B,2,20,'leave');
  assert.deepEqual((await radar(A,1,20,'renew')).members,[]);
  await radar(B,1,5);
  await db.query('update private.theme_lobby set expires_at=now() where member_id=$1',[B]);
  assert.deepEqual((await radar(A,1,20,'renew')).members,[]);
  const delta=await readFile('supabase/schemas/99_zone_tables.sql','utf8');
  await db.exec(delta);await db.exec(delta);
  const zone=(user,capacity,hub=1,radius=20,action='join')=>db.transaction(async tx=>{
   await actor(tx,user);return rpc(tx,'zone_table_action',[action,user,hub,radius,capacity]);
  });
  assert.equal(await scalar(db,"select has_function_privilege('anon','public.zone_table_action(text,uuid,int,int,int)','execute')"),false);
  await assert.rejects(zone(A,21),/invalid_request/);
  for(const size of [20,50,100]){
   assert.deepEqual((await zone(A,size)).members,[]);
   assert.deepEqual((await zone(B,size,2,5)).members,[]);
   assert.equal((await zone(B,size,2)).members[0].name,'Lou');
   await assert.rejects(zone(B,size,2,20,'hello'),/invalid_request/);
   const peer=(await zone(A,size,1,20,'renew')).members[0];
   assert.equal(peer.greeting,undefined);
   assert.equal(await portrait(peer.portrait),path);
   await zone(A,size===20?50:20);
   assert.equal(await portrait(peer.portrait),null);
   assert.deepEqual((await zone(B,size,2,20,'renew')).members,[]);
   await send(A,'join');await send(B,'join');
   await db.query(`insert into private.theme_lobby(member_id,session_id,visit,theme,strong,joined_at,expires_at,capacity,table_no,zone_hub,radar_km)
    select id,id,id,'zone',false,now(),now()+interval '20 seconds',$1,1,1,20 from auth.users where id not in ($2,$3) limit $1::int`,[size,A,B]);
   assert.equal((await zone(A,size)).number,2);
   await db.exec("delete from private.theme_lobby where member_id=(select member_id from private.theme_lobby where theme='zone' and table_no=1 limit 1)");
   assert.equal((await zone(B,size)).number,1);
   await db.exec("delete from private.theme_lobby where theme='zone'");
  }
  await send(A,'join');await send(B,'join');
  await db.query('delete from auth.sessions where id=$1',[B]);
  assert.deepEqual((await send(A,'renew')).names,[]);
  await db.exec("update private.theme_lobby set expires_at=now()-interval '1 second'");
  assert.equal((await send(A,'renew')).active,false);
  assert.equal(await scalar(db,'select count(*)::int from public.room_entries'),0);
 }finally{await db.close()}
});
test('lobby accepts only a same-origin action without account selectors',async()=>{
 const origin='https://local.invalid',body={theme:'music',action:'join',visit:A};
 const send=(payload,site=origin)=>supabaseCommunityAPI(new Request(origin+'/api/service/community/lobby',{method:'POST',headers:{Origin:site,'X-Momento-Request':'1'},body:JSON.stringify(payload)}),{},{origin,readJSON:r=>r.json(),context:{supabase:{rpc:async(name,args)=>({data:{name,args}})}}});
 await assert.rejects(send(body,'https://other.invalid'));
 await assert.rejects(send({...body,user:B}));
 const zone={...body,theme:'nearby',hub:1,radius:20};
 for(const scope of [body,zone,{...zone,capacity:20}])await assert.rejects(send({...scope,action:'hello'}));
 await assert.rejects(send({...zone,capacity:25}));
 assert.equal((await (await send({...zone,capacity:50})).json()).name,'zone_table_action');
 await assert.rejects(send({...zone,radius:50}));
 await assert.rejects(send({...zone,latitude:42}));
 assert.equal((await (await send(zone)).json()).name,'radar_action');
 await assert.rejects(send({...body,picks:['https://example.com']}));
 assert.equal((await (await send({...body,picks:['m1']})).json()).name,'theme_picks_action');
 assert.deepEqual(await (await send(body)).json(),{name:'theme_tables_action',args:{p_theme:'music',p_action:'join',p_visit:A,p_capacity:20,p_number:0}});
});
