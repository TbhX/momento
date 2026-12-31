import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
import {mountMatchNotes,mountReportedNote} from '../development/thematic/notes-panel.mjs';
import {notesTransport} from '../development/thematic/notes-client.mjs';
import {notesService} from '../development/thematic/notes-worker.mjs';
import {createSupabaseFixture} from './helpers/supabase-fixture.mjs';
import {id,A,B,C,CALL,scalar,actor,rpc,denied,fixture,own} from './helpers/readiness-pair.mjs';

for(const source of ['schemas','migrations'])test('isolated match notes require mutual consent, active sessions and an unblocked pair · '+source,async()=>{
 const db=await createSupabaseFixture(source),match=id(41);
 const notes=(action,key=null,text=null,before=null)=>rpc(db,'pilot_match_notes',[match,action,key,text,before]);
 const origin='https://pilot.example';
 const transport=notesTransport((path,init)=>notesService(new Request(origin+path,{
  ...init,headers:{...init.headers,Origin:origin}
 }),{origin,readJSON:r=>r.json(),supabase:{rpc:async(name,args)=>{
  const data=await rpc(db,name,name==='pilot_review_note'?[args.p_report]:
   [args.p_match,args.p_action,args.p_key,args.p_text,args.p_before]);
  return {data};
 }}}));
 const viaHTTP=(p_action,p_key=null,p_text=null,p_before=null)=>transport('pilot_match_notes',{p_match:match,p_action,p_key,p_text,p_before});
 try{
  await db.exec(await readFile('development/thematic/match-notes.sql','utf8'));
  await fixture(db);await own(db);
  await db.exec(`update public.encounters set status='ended', starts_at=now()-interval '6 minutes',ends_at=now()-interval '1 minute';
    insert into public.matches(id,encounter_id,user_a,user_b) values('${match}','${CALL}','${A}','${B}');
    insert into public.encounter_votes(encounter_id,user_id,interested) values('${CALL}','${A}',true);`);
  assert.equal(await scalar(db,"select has_function_privilege('anon','public.pilot_match_notes(uuid,text,uuid,text,uuid)','execute')"),false);
  assert.equal(await scalar(db,"select has_table_privilege('authenticated','private.pilot_notes','select')"),false);
  await actor(db,A);await denied(db,()=>notes('allow'),/unavailable/);
  await own(db);await db.exec(`insert into public.encounter_votes(encounter_id,user_id,interested) values('${CALL}','${B}',true)`);
  await actor(db,C);await denied(db,()=>notes('read'),/unavailable/);
  await actor(db,A);assert.deepEqual(await viaHTTP('allow'),{enabled:false});
  assert.deepEqual(await notes('send',id(100),'salut'),{enabled:false});
  await actor(db,B);assert.deepEqual(await viaHTTP('allow'),{enabled:true});
  assert.deepEqual((await notes('read')).items,[]);
  for(const body of ['   ','\n','a'.repeat(501)])await denied(db,()=>notes('send',id(99),body),/invalid_request/);
  const first=await viaHTTP('send',id(100),'bonjour');
  assert.deepEqual(await notes('send',id(100),'bonjour'),first);
  await denied(db,()=>notes('send',id(100),'autre'),/request_conflict/);
  const sent=[first.id];
  for(let i=1;i<=12;i++)sent.push((await notes('send',id(100+i),'B'+i)).id);
  // PGlite can timestamp several inserts identically. Exercise the UUID
  // tie-break across pages, and erase exactly the request being retried.
  await own(db);
  await db.query('update private.pilot_notes set sent_at=now() where match_id=$1',[match]);
  await actor(db,A);const {items}=await notes('read');
  assert.equal(items.length,12);assert.ok(items.every(x=>!x.mine&&!x.sender&&!x.request_id));
  const tail=await notes('read',null,null,items.at(-1).id);
  assert.deepEqual([...items,...tail.items].map(x=>x.id),[...sent].sort().reverse());
  await actor(db,B);await notes('erase',sent[12]);
  await denied(db,()=>notes('send',id(112),'B12'),/request_conflict/);
  await actor(db,A);await viaHTTP('withdraw');await actor(db,B);assert.deepEqual(await viaHTTP('read'),{enabled:false});
  await actor(db,A);await notes('allow');
  await own(db);await db.exec("update private.runtime_settings set billing_environment='live'");
  await actor(db,A);await denied(db,()=>notes('read'),/unavailable/);
  await own(db);await db.exec("update private.runtime_settings set billing_environment='test'");
  await actor(db,B);
  await denied(db,()=>notes('report',first.id),/unavailable/);
  await actor(db,A);await denied(db,()=>notes('erase',first.id),/unavailable/);
  assert.deepEqual((await notes('export')).items,[]);
  // An ordinary report with a copied reason cannot suppress a genuine report.
  await own(db);
  await db.query("insert into public.reports(id,reporter_id,target_id,encounter_id,reason,status) values($1,$2,$3,$4,$5,'reviewing')",[id(98),A,B,CALL,'Message signalé · '+first.id]);
  await actor(db,A);
  const memberDom=new JSDOM('<main></main>',{pretendToBeVisual:true});
  const memberHost=memberDom.window.document.querySelector('main');
  let memberRequest;
  const unmountMember=mountMatchNotes(memberHost,match,(name,args)=>{
   assert.equal(name,'pilot_match_notes');assert.equal(args.p_match,match);
   return memberRequest=transport(name,args);
  });
  try {
   [...memberHost.querySelectorAll('button')].find(x=>x.textContent==='Actualiser').click();
   await memberRequest;
   const reportedRow=[...memberHost.querySelectorAll('article')].find(row=>row.querySelector('p')?.textContent==='bonjour');
   assert.ok(reportedRow);reportedRow.querySelector('button').click();
   [...memberHost.querySelectorAll('button')].find(x=>x.textContent==='Signaler et bloquer').click();
   await memberRequest;
   assert.match(memberHost.textContent,/échanges sont bloqués/);
   assert.ok(!memberHost.textContent.includes('bonjour'));
  } finally {unmountMember();memberDom.window.close()}
  assert.deepEqual(await notes('report',first.id),{blocked:true,reported:true});
  await own(db);assert.equal(await scalar(db,"select count(*)::int from public.reports where encounter_id=$1 and reporter_id=$2 and target_id=$3 and reason='Message signalé'",[CALL,A,B]),1);
  const report=await scalar(db,"select report_id from private.pilot_note_reports where note_id=$1",[first.id]);
  assert.ok(report);
  assert.equal(await scalar(db,"select has_table_privilege('authenticated','private.pilot_note_reports','select')"),false);
  assert.equal(await scalar(db,"select has_function_privilege('anon','public.pilot_review_note(uuid)','execute')"),false);
  const review=(key=report)=>rpc(db,'pilot_review_note',[key]);
  await actor(db,C,'aal2');await denied(db,review,/admin_required/);
  await own(db);await db.query("insert into private.admin_roles(user_id,role) values($1,'moderator'),($2,'admin')",[C,B]);
  await actor(db,C,'aal2');await denied(db,review,/mfa_enrollment_required/);
  await own(db);await db.query("insert into auth.mfa_factors(id,user_id,status) values($1,$1,'verified'),($2,$2,'verified')",[C,B]);
  await actor(db,C);await denied(db,review,/admin_required|mfa_required/);
  await actor(db,C,'aal2');await denied(db,review,/unavailable/);
  await rpc(db,'admin_report_action',[report,'reviewing','open']);
  await denied(db,()=>review(id(98)),/unavailable/);
  await actor(db,B,'aal2');await denied(db,review,/unavailable/);
  await actor(db,C,'aal2');
  const reviewDom=new JSDOM('<main></main>',{pretendToBeVisual:true});
  const reviewHost=reviewDom.window.document.querySelector('main');
  let reviewRequest;
  const unmountReview=mountReportedNote(reviewHost,report,(name,args)=>{
   assert.equal(name,'pilot_review_note');return reviewRequest=transport(name,args);
  });
  try {
   [...reviewHost.querySelectorAll('button')].find(x=>x.textContent==='Consulter le message').click();
   await reviewRequest;
   assert.equal(reviewHost.querySelector('blockquote').textContent,'bonjour');
   [...reviewHost.querySelectorAll('button')].find(x=>x.textContent==='Masquer le message').click();
   assert.equal(reviewHost.querySelector('blockquote').textContent,'');
  } finally {unmountReview();reviewDom.window.close()}
  await own(db);
  assert.deepEqual((await db.query("select actor_id,target_ref from private.admin_audit where action='pilot_note_review'")).rows,[{actor_id:C,target_ref:report}]);
  await db.exec("update private.runtime_settings set billing_environment='live'");
  await actor(db,C,'aal2');await denied(db,review,/unavailable/);
  await own(db);await db.exec("update private.runtime_settings set billing_environment='test'");
  await actor(db,B,'aal2');assert.equal((await notes('export')).items.length,12);
  assert.deepEqual(await notes('erase',first.id),{erased:true});
  await own(db);assert.equal(await scalar(db,'select content from private.pilot_notes where id=$1',[first.id]),null);
  await actor(db,C,'aal2');assert.deepEqual(await review(),{erased:true});
  await rpc(db,'admin_report_action',[report,'resolved','reviewing']);
  await denied(db,review,/unavailable/);
  await own(db);await db.query('delete from auth.sessions where user_id=$1',[C]);
  await actor(db,C,'aal2');await denied(db,review,/admin_required/);
  await actor(db,B,'aal2');
  await denied(db,()=>notes('send',id(120),'test'),/unavailable/);
  await actor(db,A);await denied(db,()=>notes('read'),/unavailable/);
  await own(db);await db.exec(`delete from auth.sessions where user_id='${A}'`);
  await actor(db,A);await denied(db,()=>notes('read'),/registration_required/);
 }finally{await db.exec('rollback');await db.close()}
});
