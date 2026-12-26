import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
import {createSupabaseFixture} from './helpers/supabase-fixture.mjs';
import {actor,scalar,rpc,A,B} from './helpers/readiness-pair.mjs';
import {mountTableInvite} from '../development/thematic/table-invites.mjs';

test('pilot invitation needs two visible peers and two choices; no media grant',async()=>{
 const db=await createSupabaseFixture(),dom=new JSDOM('<main></main>',{pretendToBeVisual:true});
 const as=(user,work)=>db.transaction(async tx=>{await actor(tx,user);return work(tx)});
 const join=(user,theme='travel')=>as(user,tx=>rpc(tx,'theme_tables_action',[theme,'join',user,20,0]));
 const invite=(user,action='state',target=null)=>as(user,tx=>scalar(tx,'select private.table_invite($1,$2)',[action,target]));
 try{
  await db.exec(await readFile('development/thematic/table-invites.sql','utf8'));
  for(const user of [A,B]){
   await db.query('insert into auth.users(id) values($1)',[user]);
   await db.query('insert into auth.sessions(id,user_id) values($1,$1)',[user]);
   await db.query("insert into public.profiles(id,display_name,age,city,terms_version,privacy_version) values($1,$2,28,'Paris','test','test')",[user,user===A?'Lou':'Ali']);
  }
  await join(A);assert.equal(await invite(A),null);
  await join(B,'music');assert.equal(await invite(A),null);
  await join(B);
  const a=(await invite(B)).target,b=(await invite(A)).target;
  assert.equal((await invite(A,'accept',b)).state,'available');
  assert.equal((await invite(A,'offer',b)).state,'sent');
  const host=dom.window.document.querySelector('main');
  let done;
  const stop=mountTableInvite(host,(action,target)=>done=invite(B,action,target));
  await done;await Promise.resolve();
  assert.match(host.textContent,/Lou propose/);
  host.querySelector('button').click();await done;await Promise.resolve();
  assert.match(host.textContent,/Accord réciproque/);stop();
  const result=await invite(A);assert.equal(result.state,'agreed');assert.equal(result.mediaEnabled,false);
  await join(B);assert.equal((await invite(B)).state,'available');
  await invite(B,'offer',a);
  await db.exec("update private.theme_lobby set invite_until=now()-interval '1 second'");
  assert.equal((await invite(A,'accept',(await invite(A)).target)).state,'available');
  await db.query('insert into public.blocks(actor_id,target_id) values($1,$2)',[A,B]);
  assert.equal(await invite(B),null);
  assert.equal(await scalar(db,'select count(*)::int from public.encounters'),0);
 }finally{dom.window.close();await db.close()}
});
