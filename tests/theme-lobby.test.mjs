import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createSupabaseFixture} from './helpers/supabase-fixture.mjs';
import {actor,id,scalar,rpc,A,B} from './helpers/readiness-pair.mjs';
import {supabaseCommunityAPI} from '../worker/supabase-community.mjs';

for(const source of ['schemas','migrations'])test('theme presence, independent accounts · '+source,async()=>{
 const db=await createSupabaseFixture(source);
 const send=(user,action,theme='music',visit=user)=>db.transaction(async tx=>{
  await actor(tx,user);return rpc(tx,'theme_lobby_action',[theme,action,visit]);
 });
 try{
  await db.exec(await readFile('supabase/schemas/99_theme_lobby.sql','utf8'));
  assert.equal(await scalar(db,"select has_function_privilege('anon','public.theme_lobby_action(text,text,uuid)','execute')"),false);
  assert.equal(await scalar(db,"select has_table_privilege('authenticated','private.theme_lobby','select')"),false);
  for(const user of [A,B]){
   await db.query('insert into auth.users(id) values($1)',[user]);
   await db.query('insert into auth.sessions(id,user_id) values($1,$1)',[user]);
   await db.query("insert into public.profiles(id,display_name,age,city,terms_version,privacy_version) values($1,$2,28,'Paris','test','test')",[user,user===A?'Lou Test':'Ali']);
  }
  assert.deepEqual(await send(A,'join'),{active:true,names:[]});
  assert.deepEqual((await send(B,'join','sport')).names,[]);
  assert.deepEqual((await send(B,'join')).names,['Lou']);
  assert.deepEqual((await send(A,'renew')).names,['Ali']);
  await send(B,'leave','music',id(8));
  assert.deepEqual((await send(A,'renew')).names,['Ali']);
  await send(B,'leave');
  assert.equal((await send(B,'renew')).active,false);
  assert.deepEqual((await send(A,'renew')).names,[]);
  await send(B,'join');
  await db.query('insert into public.blocks(actor_id,target_id) values($1,$2)',[B,A]);
  for(const u of [A,B])assert.deepEqual((await send(u,'renew')).names,[]);
  await db.exec('delete from public.blocks');
  await db.query("insert into auth.mfa_factors(id,user_id,status) values($1,$1,'verified')",[B]);
  await assert.rejects(send(B,'renew'),/registration_required/);
  assert.deepEqual((await send(A,'renew')).names,[]);
  await db.exec('delete from auth.mfa_factors');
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
 assert.deepEqual(await (await send(body)).json(),{name:'theme_lobby_action',args:{p_theme:'music',p_action:'join',p_visit:A}});
});
