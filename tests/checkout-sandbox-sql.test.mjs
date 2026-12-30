import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createSupabaseFixture} from './helpers/supabase-fixture.mjs';

for(const source of ['schemas','migrations'])test('sandbox checkout isolation and replay: '+source,async()=>{
 const db=await createSupabaseFixture(source);
 try{
  const sql=await readFile('supabase/schemas/99_zzzz_checkout_sandbox.sql','utf8');
  await db.exec(sql);await db.exec(sql);
  const a=crypto.randomUUID(),b=crypto.randomUUID(),id=crypto.randomUUID();
  await db.exec(`insert into auth.users(id) values ('${a}'),('${b}')`);
  const call=async(action,actor=a,cents=99,session=null,event=null)=>
    (await db.query('select public.server_checkout_sandbox($1,$2,$3,$4,$5,$6,$7) as result',[action,id,actor,'entry',cents,session,event])).rows[0].result;
  for(const role of ['anon','authenticated']){
   await db.exec('set role '+role);
   await assert.rejects(call('reserve'),/permission denied/);
   await assert.rejects(db.query('select * from private.checkout_sandbox'),/permission denied/);
   await db.exec('reset role');
  }
  await db.exec('set role service_role');
  assert.equal((await call('reserve')).confirmed,false);
  assert.equal((await call('reserve')).confirmed,false);
  assert.equal(await call('reserve',b),null);
  assert.equal(await call('status',b),null);
  assert.equal(await call('reserve',a,1),null);
  await call('attach',a,99,'cs_test_a');
  assert.equal(await call('attach',a,99,'cs_test_b'),null);
  assert.equal(await call('confirm',null,99,'cs_test_b','evt_a'),null);
  assert.equal(await call('confirm',null,1,'cs_test_a','evt_a'),null);
  for(let i=0;i<2;i++)assert.equal((await call('confirm',null,99,'cs_test_a','evt_a')).confirmed,true);
  assert.equal(await call('reserve'),null);
  assert.equal((await call('status')).confirmed,true);
  await db.exec('reset role');
  for(const table of ['orders','credit_ledger','entitlements'])assert.equal((await db.query('select * from public.'+table)).rows.length,0);
 }finally{await db.close()}
});
