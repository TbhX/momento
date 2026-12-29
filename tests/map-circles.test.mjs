import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createSupabaseFixture} from './helpers/supabase-fixture.mjs';
import {actor,id,scalar,rpc,A,B,C} from './helpers/readiness-pair.mjs';
import {supabaseCommunityAPI} from '../worker/supabase-community.mjs';

for(const source of ['schemas','migrations'])test('map circles · '+source,async()=>{
 const db=await createSupabaseFixture(source);
 try{
  const delta=await readFile('supabase/schemas/99_zzz_map_circles.sql','utf8');
  await db.exec(delta);await db.exec(delta);
  await db.exec(`insert into auth.users(id) values('${A}'),('${B}'),('${C}');
   insert into auth.sessions(id,user_id) select id,id from auth.users;
   insert into public.profiles(id,display_name,age,city,terms_version,privacy_version) select id,'Lou',28,'Paris','test','test' from auth.users;`);
  const call=(user,action,lat=4886,room=null,visit=user,radius=5)=>db.transaction(async tx=>{
   await actor(tx,user);return rpc(tx,'map_circle',[action,visit,lat,235,radius,20,room]);
  });
  assert.equal(await scalar(db,"select has_function_privilege('anon','public.map_circle(text,uuid,int,int,int,int,int)','execute')"),false);
  assert.equal(await scalar(db,"select has_table_privilege('authenticated','private.map_circles','select')"),false);
  await assert.rejects(call(A,'create',9999),/invalid_request/);
  const a=await call(A,'create');
  assert.ok(a.active&&a.remaining<=900000&&a.remaining>890000);
  assert.equal((await call(A,'create')).id,a.id);
  const overlap=await call(B,'create',4893);
  assert.equal(overlap.nearby[0].inside,false);
  assert.equal(overlap.available,true);
  assert.equal(overlap.nearby[0].lat,undefined);
  assert.equal(overlap.nearby[0].overlap,true);
  const remote=await call(B,'join',5000,a.id);
  assert.ok(remote.active&&remote.members[0].km>=120);
  assert.equal(remote.members[0].lat,undefined);
  assert.equal((await call(B,'renew',4886,a.id)).members[0].km,remote.members[0].km);
  assert.equal((await call(B,'join',4887,a.id)).members[0].km,0);
  assert.equal((await call(A,'renew',4886,a.id)).members.length,1);
  assert.equal((await call(B,'create',5000)).active,true);
  assert.equal((await call(A,'create',4500,null,id(11))).available,false);
  await db.query('insert into public.blocks(actor_id,target_id) values($1,$2)',[A,C]);
  assert.equal((await call(C,'list')).nearby.some(r=>r.id===a.id),false);
  assert.equal((await call(C,'join',4886,a.id)).active,false);
  await db.exec("update private.map_circles set ends_at=now()-interval '1 second'");
  assert.equal((await call(A,'renew',4886,a.id)).active,false);
  assert.equal((await call(A,'list')).available,false);
  assert.equal((await call(C,'create')).active,true);
  await db.query('delete from auth.sessions where user_id=$1',[C]);
  await assert.rejects(call(C,'list'),/registration_required/);
  assert.equal(await scalar(db,'select count(*)::int from public.credit_ledger'),0);
  assert.equal(await scalar(db,'select count(*)::int from public.room_entries'),0);
 }finally{await db.close()}
});
test('circle API rejects paid or forged inputs before RPC',async()=>{
 const origin='https://local.invalid';
 const call=body=>supabaseCommunityAPI(new Request(origin+'/api/service/community/circles',{method:'POST',headers:{Origin:origin,'X-Momento-Request':'1'}}),{},{origin,readJSON:async()=>({action:'create',lat:4886,lon:235,radius:5,capacity:20,visit:A,...body}),context:{supabase:{rpc:async()=>({data:{active:true}})}}});
 for(const input of [{duration:0},{owner:B},{credits:9},{radius:200},{action:'join'},{lat:48.86}])await assert.rejects(call(input),/invalid_request/);
 assert.equal((await call({})).status,200);
});
