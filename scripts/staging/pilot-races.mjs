// Two independent PostgreSQL backends. Never accept a database URL or an existing cluster.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {randomBytes,randomInt} from 'node:crypto';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {fixtureStatements} from '../../tests/helpers/supabase-fixture.mjs';
import {actor,id,own,scalar} from '../../tests/helpers/readiness-pair.mjs';
import {reservePilotRound} from '../../development/thematic/pilot-scheduler.mjs';

const {Client}=createRequire(import.meta.url)('pg');
if(process.argv.length!==3)throw Error('Usage: node scripts/staging/pilot-races.mjs /path/to/postgresql/bin');
const bin=resolve(process.argv[2]);
const run=(cmd,args)=>execFileSync(resolve(bin,cmd),args,{env:{LC_ALL:'C'},timeout:30000});

async function transaction(client,work){
 await client.query('begin');
 try{
  const result=await work(client);
  await client.query('commit');
  return result;
 }catch(error){await client.query('rollback');throw error}
}

// Pause the real scheduler at the first tentative insert, while the room is locked.
function scheduler(client,beforeInsert){
 return {transaction:work=>transaction(client,tx=>work({
  async query(sql,args){
   if(beforeInsert&&sql.startsWith('insert into public.encounters')){
    const pause=beforeInsert;beforeInsert=null;
    await pause();
   }
   return tx.query(sql,args);
  }
 }))};
}

async function pair(client,n){
 const room=id(n),a=id(n+1),b=id(n+2);
 await client.query("insert into public.rooms(id,title,opens_at,closes_at,status) values($1,'Local',now(),now()+interval '1 hour','live')",[room]);
 for(const user of [a,b]){
  await client.query('insert into auth.users(id) values($1)',[user]);
  await client.query('insert into auth.sessions(id,user_id) values($1,$1)',[user]);
  await client.query("insert into public.profiles(id,display_name,age,gender,city,terms_version,privacy_version) values($1,'Local',28,$2,'Paris','test','test')",[user,user===a?'woman':'man']);
  await client.query("insert into public.room_entries(id,user_id,room_id,request_id,quota_day,admission_type,media_mode) values($1,$1,$2,$1,current_date,'free','audio')",[user,room]);
  await client.query("insert into public.room_presence(user_id,room_id,entry_id,expires_at) values($1,$2,$1,clock_timestamp()+interval '2 minutes')",[user,room]);
  await transaction(client,async tx=>{
   await actor(tx,user);await own(tx);
   assert.equal(await scalar(tx,"select private.pilot_confirm_audio($1,array['woman','man'],array['love'],18,100)",[room]),true);
  });
 }
 await client.query('insert into public.friendships(user_a,user_b) values($1,$2)',[a,b]);
 return {room,a,b};
}

async function withdrawal(writer,member,action,n){
 const {room,a,b}=await pair(writer,n);
 const db=scheduler(writer,()=>transaction(member,async tx=>{
  await actor(tx,b);
  if(action==='leave')await tx.query('select public.leave_room()');
  else assert.equal((await scalar(tx,'select public.block_peer($1)',[a])).blocked,true);
 }));
 await assert.rejects(reservePilotRound(db,room,0),{code:'PILOT_SELECTION_CHANGED'});
 // The independent member commit survives rollback of the entire scheduler transaction.
 assert.equal(await scalar(writer,action==='leave'?
  'select not active from public.room_presence where user_id=$1':
  'select exists(select 1 from public.blocks where actor_id=$1)',[b]),true);
 for(const table of ['public.encounters','private.round_assignments','private.pilot_pair_confirmations'])
  assert.equal(await scalar(writer,'select count(*)::int from '+table),0);
 assert.equal(await scalar(writer,'select count(*)::int from private.pilot_rounds where room_id=$1',[room]),0);
 assert.deepEqual(await reservePilotRound(scheduler(writer),room,0),{status:'reserved',encounterIds:[]});
}

async function concurrentWriters(first,second){
 const {room,a,b}=await pair(first,30);
 let competitor;
 const db=scheduler(first,async()=>{
  competitor=reservePilotRound(scheduler(second),room,0);
  competitor.catch(()=>{}); // awaited below after the first transaction releases its lock
  const deadline=performance.now()+3000;
  while(!await scalar(first,'select pg_backend_pid()=any(pg_blocking_pids($1))',[second.processID])){
   if(performance.now()>=deadline)throw Error('room_lock_not_observed');
   await delay(10);
  }
 });
 const receipt=await reservePilotRound(db,room,0);
 assert.equal(receipt.encounterIds.length,1);
 assert.deepEqual(await competitor,receipt);
 assert.equal(await scalar(first,'select count(*)::int from private.pilot_rounds where room_id=$1',[room]),1);
 const result=await first.query('select user_a,user_b from public.encounters where id=$1',[receipt.encounterIds[0]]);
 assert.deepEqual(result.rows,[{user_a:a,user_b:b}]);
 assert.equal(await scalar(first,'select count(*)::int from public.encounters where room_id=$1',[room]),1);
 assert.equal(await scalar(first,'select count(*)::int from private.round_assignments where room_id=$1',[room]),2);
}

async function lateWithdrawal(writer,member){
 const {room,a,b}=await pair(writer,40);
 await writer.query('update private.call_readiness_settings set enabled=true');
 const receipt=await reservePilotRound(scheduler(writer),room,0);
 const [encounter]=receipt.encounterIds;
 assert.ok(encounter);
 const turn=(action,expected=null)=>transaction(writer,async tx=>{
  await actor(tx,a);
  return scalar(tx,'select public.pilot_audio_turn($1,$2,$3)',[room,action,expected]);
 });
 assert.equal((await turn('state')).encounterId,encounter);
 await transaction(member,async tx=>{
  await actor(tx,b);
  await tx.query('select public.leave_room()');
 });
 assert.deepEqual(await reservePilotRound(scheduler(writer),room,0),receipt);
 const hidden={state:'unavailable',mediaEnabled:false};
 assert.deepEqual(await turn('prepare',encounter),hidden);
 assert.deepEqual(await turn('state'),hidden);
}

async function exercise(source){
 const root=await mkdtemp('/tmp/momento-pilot-'),data=root+'/db';
 const clients=[];
 let started=false;
 try{
  const password=randomBytes(32).toString('hex'),port=randomInt(49152,65536);
  const file=root+'/password';
  await writeFile(file,password+'\n',{mode:0o600});
  run('initdb',['-D',data,'-U','postgres','-A','scram-sha-256','--pwfile='+file,'--no-locale','-E','UTF8']);
  await rm(file);
  try{
   run('pg_ctl',['-D',data,'-l',root+'/server.log','-o',"-h 127.0.0.1 -p "+port+" -c unix_socket_directories=''",'-w','start']);
  }catch(error){
   console.error(await readFile(root+'/server.log','utf8').catch(()=>''));
   throw error;
  }
  started=true;
  for(let i=0;i<2;i++){
   const client=new Client({host:'127.0.0.1',port,password,user:'postgres',database:'postgres',ssl:false,
    options:'-c statement_timeout=6000 -c lock_timeout=4000',connectionTimeoutMillis:4000});
   await client.connect();clients.push(client);
   client.exec=sql=>client.query(sql);
   assert.equal(await scalar(client,'show data_directory'),data);
  }
  const [writer,member]=clients;
  assert.notEqual(writer.processID,member.processID);
  for await(const sql of fixtureStatements(source))await writer.query(sql);
  for(const name of ['introduced-pairs','pilot-rounds'])await writer.query(await readFile('development/thematic/'+name+'.sql','utf8'));
  await writer.query('update private.runtime_settings set admissions_enabled=true');
  await withdrawal(writer,member,'leave',10);
  await withdrawal(writer,member,'block',20);
  await concurrentWriters(writer,member);
  await lateWithdrawal(writer,member);
  console.log(source,await scalar(writer,'show server_version'),'leave, block, concurrent writers, late withdrawal: OK');
 }finally{
  try{
   for(const client of clients)await client.end();
  }finally{
   if(started)run('pg_ctl',['-D',data,'-m','fast','-w','stop']);
   await rm(root,{recursive:true,force:true});
  }
 }
}
for(const source of ['schemas','migrations'])await exercise(source);
