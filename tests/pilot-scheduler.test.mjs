import test from 'node:test';
import {JSDOM} from 'jsdom';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {audioTransport} from '../development/thematic/audio-client.mjs';
import {audioService} from '../development/thematic/audio-worker.mjs';
import {mountAudioPanel} from '../development/thematic/audio-panel.mjs';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createSupabaseFixture} from './helpers/supabase-fixture.mjs';
import {runPilotClock} from '../development/thematic/pilot-clock.mjs';
import {reservePilotRound} from '../development/thematic/pilot-scheduler.mjs';
import {id,actor,own} from './helpers/readiness-pair.mjs';

for (const source of ['schemas','migrations']) test('isolated audio pilot: atomic rotation, retry, withdrawal and session checks · '+source,async()=>{
 const db=await createSupabaseFixture(source), room=id(70), ids=[1,2,3,4].map(id);
 const confirm=async(user,aal='aal1')=>db.transaction(async tx=>{
  await actor(tx,user,aal);await own(tx);
  return (await tx.query("select private.pilot_confirm_audio($1,array['woman','man'],array['love'],18,100) ok",[room])).rows[0].ok;
 });
 const turnFor=(user,action='state',expected=null,session=user)=>db.transaction(async tx=>{
  await actor(tx,user,'aal1',session);
  return (await tx.query('select public.pilot_audio_turn($1,$2,$3) as result',[room,action,expected])).rows[0].result;
 });
 // Move the fixture event only, without waiting five minutes per turn.
 async function turn(i){
  await db.query("update public.rooms set opens_at=date_trunc('milliseconds',clock_timestamp())-($1::int*interval '330 seconds') where id=$2",[i,room]);
  await db.query("update private.pilot_rounds set starts_at=starts_at-interval '330 seconds',ends_at=ends_at-interval '330 seconds' where room_id=$1",[room]);
  return reservePilotRound(db,room,i);
 }
 try {
  for(const name of ['introduced-pairs','pilot-rounds'])await db.exec(await readFile('development/thematic/'+name+'.sql','utf8'));
  await db.query("insert into public.rooms(id,title,opens_at,closes_at,status) values($1,'Pilot',date_trunc('milliseconds',now())-interval '123 microseconds',now()+interval '1 hour','live')",[room]);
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
  const optIn=(user,slots,use=true,reveal=true,version=1)=>db.transaction(async tx=>{
   await actor(tx,user);await own(tx);
   return (await tx.query("select private.pilot_confirm_audio($1,array['woman','man'],array['love'],18,100,$2,$3,$4,$5) ok",[room,use,slots,version,reveal])).rows[0].ok;
  });
  assert.equal(await optIn(ids[0],[2]),false); // Not a music room.
  await db.query("update public.rooms set theme_slug='music' where id=$1",[room]);
  assert.equal(await optIn(ids[0],[2],true,true,2),false);
  for(const invalid of [[0,0],[-1],[20],[null],[],Array(21).fill(2)])
   assert.equal(await optIn(ids[0],invalid),false);
  for(const [i,user] of ids.entries())assert.equal(await optIn(user,i%2?[19,6]:[0,2]),true);
  assert.equal((await db.query("select has_table_privilege('authenticated','private.pilot_checkins','SELECT') ok")).rows[0].ok,false);
  await db.exec("alter table private.pilot_rounds add constraint fixture_reject check(cardinality(encounter_ids)=0)");
  await assert.rejects(reservePilotRound(db,room,0),/fixture_reject/);
  for(const table of ['public.encounters','private.pilot_rounds','private.round_assignments'])
   assert.equal((await db.query('select count(*)::int as n from '+table)).rows[0].n,0);
  await db.exec('alter table private.pilot_rounds drop constraint fixture_reject');
  // Deterministic interleaving: change eligibility after all assignments are
  // written, before the final check. No real concurrent connection in PGlite.
  const interrupted=sql=>({transaction:work=>db.transaction(tx=>work({
   async query(statement,params){
    const result=await tx.query(statement,params);
    if(statement.startsWith('insert into private.pilot_rounds'))await tx.query(sql);
    return result;
   }
  }))});
  for(const sql of [
   `update public.room_presence set active=false where user_id='${ids[0]}'`,
   `update private.pilot_checkins set checked_at=clock_timestamp()-interval '46 seconds' where entry_id='${ids[1]}'`,
   `update private.pilot_checkins set confirmation_id=gen_random_uuid() where entry_id='${ids[0]}'`,
   `update private.pilot_checkins set min_age=32 where entry_id='${ids[1]}'`,
   `update private.pilot_checkins set music_rank=false where entry_id='${ids[0]}'`,
   `delete from auth.sessions where user_id='${ids[3]}'`,
   `insert into auth.mfa_factors(id,user_id,status) values('${ids[0]}','${ids[0]}','verified')`,
   `insert into public.blocks(actor_id,target_id) values('${ids[2]}','${ids[0]}')`,
   `insert into public.blocks(actor_id,target_id) values('${ids[0]}','${ids[2]}')`,
   `insert into private.introduced_pairs values('${ids[0]}','${ids[2]}',gen_random_uuid())`
  ]){
   await assert.rejects(reservePilotRound(interrupted(sql),room,0),{message:'pilot_selection_changed'},sql);
   for(const table of ['public.encounters','private.pilot_rounds','private.round_assignments','private.pilot_pair_confirmations'])
    assert.equal((await db.query('select count(*)::int as n from '+table)).rows[0].n,0,table);
  }
  let first, replay;
  const stopped=await runPilotClock(db,room,{
   signal:AbortSignal.timeout(5000),
   reserve:async(...args)=>{
    // A check-in renewal with unchanged choices must not invalidate the pair.
    const receipt=await reservePilotRound(first?db:interrupted('update private.pilot_checkins set checked_at=clock_timestamp()'),args[1],args[2]);
    if(!first){
     first=receipt;
     throw Object.assign(Error('lost after commit'),{code:'ECONNRESET'});
    }
    replay=receipt;
    return receipt;
   },
   wait:async ms=>{if(ms>500)await db.exec('update private.runtime_settings set admissions_enabled=false');}
  });
  assert.equal(stopped,'closed');
  assert.deepEqual(replay,first);
  await db.exec('update private.runtime_settings set admissions_enabled=true');
  assert.equal(first.encounterIds.length,2);
  assert.equal((await db.query(`select bool_and(e.starts_at=r.opens_at and e.ends_at=r.opens_at+interval '5 minutes') exact
   from public.encounters e join public.rooms r on r.id=e.room_id where r.id=$1`,[room])).rows[0].exact,true);
  assert.deepEqual((await db.query('select user_a,user_b from public.encounters where room_id=$1 order by user_a',[room])).rows,
   [{user_a:ids[0],user_b:ids[2]},{user_a:ids[1],user_b:ids[3]}]);
  assert.equal(await optIn(ids[0],[0,2],false,false),true);
  assert.equal((await db.query('select music_slots from private.pilot_checkins where entry_id=$1',[ids[0]])).rows[0].music_slots,null);
  assert.deepEqual(await reservePilotRound(db,room,0),first);
  assert.equal((await reservePilotRound(db,room,1)).status,'not_started');
  const hidden={state:'unavailable',mediaEnabled:false};
  assert.deepEqual(await turnFor(ids[0]),hidden);
  await db.exec('update private.call_readiness_settings set enabled=true');
  const [a,b,c,d]=await Promise.all(ids.map(user=>turnFor(user)));
  const common=(user,encounter)=>db.transaction(async tx=>{
   await actor(tx,user);
   return (await tx.query('select public.pilot_music_common($1,$2) result',[room,encounter])).rows[0].result;
  });
  assert.equal(await common(ids[1],b.encounterId),null);
  await db.query("insert into public.entitlements(user_id,environment,kind,ends_at) values($1,'test','premium',now()+interval '1 hour')",[ids[1]]);
  assert.deepEqual(await common(ids[1],b.encounterId),{catalogVersion:1,commonSlots:[6,19]});
  const transportFor=user=>audioTransport(room,async(path,init)=>{
   const response=await audioService(new Request('https://pilot.example'+path,init),{
    origin:'https://pilot.example',supabase:{rpc:async(name,args)=>{
     assert.equal(name,'pilot_music_common');assert.equal(args.p_room,room);
     return {data:await common(user,args.p_expected)};
    }}});
   assert.equal(response.headers.get('Cache-Control'),'private, no-store');return response;
  });
  const premiumDevice=transportFor(ids[1]),freeDevice=transportFor(ids[3]);
  assert.deepEqual(await premiumDevice('music',b.encounterId),{catalogVersion:1,commonSlots:[6,19]});
  assert.equal(await freeDevice('music',b.encounterId),null);
  assert.equal(await premiumDevice('music',a.encounterId),null);
  assert.equal(await common(ids[1],a.encounterId),null);
  assert.equal(await optIn(ids[3],[19,6],true,false),true);
  assert.equal(await common(ids[1],b.encounterId),null);
  assert.equal(await premiumDevice('music',b.encounterId),null);
  assert.equal(await optIn(ids[3],[19,6],false,true),true);
  assert.deepEqual(await common(ids[1],b.encounterId),{catalogVersion:1,commonSlots:[6,19]});
  await db.query("update public.entitlements set revoked_at=clock_timestamp() where user_id=$1",[ids[1]]);
  assert.equal(await common(ids[1],b.encounterId),null);
  assert.equal((await db.query("select has_function_privilege('anon','public.pilot_music_common(uuid,uuid)','EXECUTE') ok")).rows[0].ok,false);
  assert.deepEqual(Object.keys(a).sort(),['bothReady','encounterId','endsAt','mediaEnabled','selfReady','state']);
  assert.notEqual(a.encounterId,b.encounterId);
  assert.ok(first.encounterIds.includes(a.encounterId));
  const peer=c.encounterId===a.encounterId?ids[2]:ids[3];
  assert.equal([c,d].filter(x=>x.encounterId===a.encounterId).length,1);
  await db.query('insert into auth.sessions(id,user_id) values($1,$2)',[id(80),ids[0]]);
  assert.deepEqual(await turnFor(ids[0],'state',null,id(80)),hidden);
  assert.deepEqual(await turnFor(ids[0],'leave',a.encounterId,id(80)),hidden);
  assert.deepEqual(await turnFor(ids[1],'prepare',a.encounterId),hidden);
  assert.deepEqual(await turnFor(ids[1],'leave',a.encounterId),hidden);
  await assert.rejects(turnFor(ids[0],'prepare'),/invalid_request/);
  const dom=new JSDOM('<main></main>',{pretendToBeVisual:true});
  const host=dom.window.document.querySelector('main');
  // Loopback HTTP, with the member session and PostgREST layer simulated locally.
  const server=createServer(async(req,res)=>{
   try{
    const chunks=[];for await(const chunk of req)chunks.push(chunk);
    const request=new Request(origin+req.url,{method:req.method,headers:req.headers,
     body:req.method==='POST'?Buffer.concat(chunks):undefined});
    const response=await audioService(request,{origin,readJSON:r=>r.json(),supabase:{
     rpc:async(name,args)=>{
      assert.equal(name,'pilot_audio_turn');assert.equal(args.p_room,room);
      return {data:await turnFor(ids[0],args.p_action,args.p_expected)};
     }
    }});
    res.writeHead(response.status,Object.fromEntries(response.headers));res.end(await response.text());
   }catch{res.writeHead(500);res.end()}
  });
  server.listen(0,'127.0.0.1');await once(server,'listening');
  const origin='http://127.0.0.1:'+server.address().port;
  const send=audioTransport(room,(path,init)=>fetch(origin+path,{...init,headers:{...init.headers,Origin:origin}}));
  let pending;
  const destroy=mountAudioPanel(host,(action,expected)=>pending=send(action,expected));
  try{
   await pending;
   assert.match(host.textContent,/Votre tour est disponible/);
   host.querySelector('button').click();
   assert.equal((await pending).bothReady,false);
   assert.match(host.textContent,/En attente de votre partenaire/);
  }finally{destroy();dom.window.close();server.close();server.closeAllConnections()}
  const both=await turnFor(peer,'prepare',a.encounterId);
  assert.equal(both.bothReady,true);assert.equal(both.mediaEnabled,false);assert.equal(both.state,'waiting');
  assert.equal((await turnFor(ids[0],'heartbeat',a.encounterId)).bothReady,true);
  await db.exec('update private.call_readiness_settings set enabled=false');
  assert.equal((await turnFor(peer,'leave',a.encounterId)).state,'closed');
  await db.exec('update private.call_readiness_settings set enabled=true');
  assert.deepEqual(await turnFor(ids[0]),hidden);
  assert.equal(await confirm(ids[1]),true);
  assert.equal((await turnFor(ids[1])).encounterId,b.encounterId);
  await db.query("update private.pilot_checkins set checked_at=clock_timestamp()-interval '46 seconds' where entry_id=$1",[ids[1]]);
  assert.deepEqual(await turnFor(ids[1]),hidden);
  assert.equal(await confirm(ids[1]),true);
  assert.deepEqual(await turnFor(ids[1]),hidden);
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
  assert.equal(pairs.filter(e=>e.status==='cancelled').length,1);
  assert.equal(pairs.filter(e=>e.status==='scheduled').length,3);
  const fresh=await turnFor(ids[0]);
  assert.ok(fresh.encounterId && fresh.encounterId!==a.encounterId);
  assert.deepEqual(await turnFor(ids[0],'prepare',a.encounterId),hidden);
  assert.equal((await turnFor(ids[0])).selfReady,false);
  assert.deepEqual((await turn(4)).encounterIds,[]);
 }finally{await db.close()}
});

test('a late preparation cannot revive an audio panel after leave or teardown',async()=>{
 const dom=new JSDOM('<main></main>',{pretendToBeVisual:true});
 const host=dom.window.document.querySelector('main'), calls=[];
 const destroy=mountAudioPanel(host,(action,expected)=>new Promise(resolve=>calls.push({action,expected,resolve})));
 try{
  const state={state:'waiting',endsAt:new Date(Date.now()+90000).toISOString(),encounterId:id(40),selfReady:false,bothReady:false,mediaEnabled:false};
  calls[0].resolve(state);await new Promise(r=>setImmediate(r));
  const [prepare,leave]=host.querySelectorAll('button');
  prepare.click();leave.click();
  assert.deepEqual(calls.map(c=>[c.action,c.expected]),[['state',null],['prepare',id(40)],['leave',id(40)]]);
  calls[2].resolve({state:'closed',mediaEnabled:false});calls[1].resolve({...state,selfReady:true});
  await new Promise(r=>setImmediate(r));assert.match(host.textContent,/quitté/);
  prepare.click();destroy();calls[3].resolve(state);await new Promise(r=>setImmediate(r));assert.equal(host.textContent,'');
 }finally{dom.window.close()}
});

test('only a visible prepared member renews; returning checks the new assignment first',async()=>{
 const dom=new JSDOM('<main></main>',{pretendToBeVisual:true});
 const w=dom.window,d=w.document,host=d.querySelector('main'),calls=[];
 let tick,hidden=false;
 Object.defineProperty(d,'hidden',{get:()=>hidden});
 w.setTimeout=(fn,ms)=>{if(ms>15000)return 2;assert.equal(ms,15000);tick=fn;return 1};
 w.clearTimeout=()=>{tick=null};
 const destroy=mountAudioPanel(host,async(action,expected)=>{
  calls.push([action,expected]);
  return {state:'waiting',endsAt:new Date(Date.now()+90000).toISOString(),encounterId:id(50),selfReady:true,bothReady:true,mediaEnabled:false};
 });
 try{
  await new Promise(r=>setImmediate(r));await tick();
  assert.deepEqual(calls[1],['heartbeat',id(50)]);
  hidden=true;d.dispatchEvent(new w.Event('visibilitychange'));assert.equal(tick,null);
  hidden=false;d.dispatchEvent(new w.Event('visibilitychange'));await new Promise(r=>setImmediate(r));
  assert.deepEqual(calls[2],['state',null]);
  host.remove();await tick();assert.equal(calls.length,3);
 }finally{destroy();w.close()}
});

test('the panel stops renewing when authentication expires and does not replay preparation',async()=>{
 const dom=new JSDOM('<main></main>',{pretendToBeVisual:true});
 const host=dom.window.document.querySelector('main'),calls=[];
 const send=audioTransport(id(70),async(url,options)=>{
  calls.push(options.method);
  return options.method==='GET'?Response.json({state:'waiting',endsAt:new Date(Date.now()+90000).toISOString(),encounterId:id(50),selfReady:false,bothReady:false,mediaEnabled:false}):new Response(null,{status:401});
 });
 const destroy=mountAudioPanel(host,send);
 try{
  await new Promise(r=>setImmediate(r));host.querySelector('button').click();
  await new Promise(r=>setImmediate(r));assert.match(host.textContent,/Reconnectez-vous/);
  assert.equal(host.querySelectorAll('button')[1].hidden,true);
  host.querySelector('button').click();await new Promise(r=>setImmediate(r));
  assert.deepEqual(calls,['GET','POST','GET']);
 }finally{destroy();dom.window.close()}
});

test('pilot audio panel shows only returned common titles, clears while refreshing and ignores late responses',async()=>{
 const dom=new JSDOM('<main></main>',{pretendToBeVisual:true});
 const w=dom.window,d=w.document,host=d.querySelector('main');
 let musicResolve,tick;
 w.setTimeout=(fn)=>{tick=fn;return 1};w.clearTimeout=()=>{};
 const destroy=mountAudioPanel(host,async(action)=>({state:action==='leave'?'closed':'waiting',endsAt:new Date(Date.now()+90000).toISOString(),encounterId:id(40),selfReady:true,bothReady:true,mediaEnabled:false}),()=>new Promise(resolve=>{musicResolve=resolve}));
 try{
  await new Promise(r=>setImmediate(r));musicResolve({catalogVersion:1,commonSlots:[0,19]});
  await new Promise(r=>setImmediate(r));assert.match(host.textContent,/2 titres en commun · One More Time, September/);
  const refreshing=tick();await new Promise(r=>setImmediate(r));assert.doesNotMatch(host.textContent,/One More Time/);
  const late=musicResolve;host.querySelectorAll('button')[1].click();await new Promise(r=>setImmediate(r));late({catalogVersion:1,commonSlots:[0]});await refreshing;
  assert.doesNotMatch(host.textContent,/One More Time/);assert.match(host.textContent,/quitté/);
 }finally{destroy();w.close()}
});

test('expiry discards an in-flight music response and clears already displayed titles',async()=>{
 for(const late of [false,true]){
  const dom=new JSDOM('<main></main>',{pretendToBeVisual:true});
  const w=dom.window,host=w.document.querySelector('main');
  let expire,resolveMusic;
  w.setTimeout=(fn,ms)=>{if(ms<15000)expire=fn;return 1};w.clearTimeout=()=>{};
  const destroy=mountAudioPanel(host,async()=>({state:'waiting',endsAt:new Date(Date.now()+8000).toISOString(),encounterId:id(40),selfReady:true,bothReady:true,mediaEnabled:false}),()=>new Promise(resolve=>resolveMusic=resolve));
  try{
   await new Promise(r=>setImmediate(r));
   if(late)expire();
   resolveMusic({catalogVersion:1,commonSlots:[0]});await new Promise(r=>setImmediate(r));
   if(!late){assert.match(host.textContent,/One More Time/);expire()}
   assert.doesNotMatch(host.textContent,/One More Time/);
   assert.match(host.textContent,/Tour terminé/);assert.equal(host.querySelector('button').disabled,false);
  }finally{destroy();w.close()}
 }
});
