import {test} from 'node:test';
import {pilotWorker} from '../development/thematic/audio-worker.mjs';
import {notesTransport} from '../development/thematic/notes-client.mjs';
import {audioTransport} from '../development/thematic/audio-client.mjs';
import assert from 'node:assert/strict';
import {withExternalAuth,externalAuthConfiguration} from '../worker/external-auth.mjs';

const origin='https://momento.example',url='https://abcdefghijklmnopqrst.supabase.co';
const id='00000000-0000-4000-8000-000000000001',sid='00000000-0000-4000-8000-000000000002';
const pub='sb_publishable_fixture_key_only_123456',secret='sb_secret_fixture_server_key_only_123456';
const user={id,aud:'authenticated',role:'authenticated',email:'member@example.invalid',email_confirmed_at:'2026-10-20T08:00:00Z',app_metadata:{},user_metadata:{role:'admin'}};
const env=()=>({SUPABASE_URL:url,SUPABASE_PUBLISHABLE_KEY:pub,SUPABASE_SECRET_KEY:secret,SUPABASE_DATA_ENABLED:'true',MOMENTO_APP_ORIGIN:origin,AUTH_COOKIE_SECRET:'fixture-cookie-secret-at-least-32-characters',AUTH_EMAIL_ENABLED:'true'});
const legacy={fetch(){throw Error('Legacy D1/R2 backend must not receive this request');}};
function browser(){const cookies=new Map();return{header(){return [...cookies].map(([k,v])=>k+'='+v).join('; ')},apply(response){for(const value of response.headers.getSetCookie()){const item=value.split(';')[0],split=item.indexOf('=');if(/Max-Age=0(?:;|$)/.test(value))cookies.delete(item.slice(0,split));else cookies.set(item.slice(0,split),item.slice(split+1));}},get size(){return cookies.size;}};}
function req(path,{method='GET',body,cookie='',headers={}}={}){return new Request(origin+path,{method,headers:{...(method==='GET'?{}:{Origin:origin,'X-Momento-Request':'1','Content-Type':'application/json'}),...(cookie?{Cookie:cookie}:{}),...headers},...(body===undefined?{}:{body:typeof body==='string'||body instanceof Uint8Array?body:JSON.stringify(body)})});}
function fixture(){
 const f={calls:[],active:true,profile:null,media:[],background:'none',counter:0,authCounters:new Map(),tooMany:false,deleted:false,storage:[],exportRows:null,sessionFailures:0,settings:{external:{email:true,google:false,phone:false},mailer_autoconfirm:false,disable_signup:false}};
 const token={access_token:['eyJhbGciOiJIUzI1NiJ9',Buffer.from(JSON.stringify({sub:id,exp:Math.floor(Date.now()/1000)+3600,session_id:sid})).toString('base64url'),'fixture'].join('.'),refresh_token:'fixture-refresh',expires_in:3600,token_type:'bearer',user};
 f.fetch=async(input,init={})=>{
  const u=new URL(typeof input==='string'?input:input.url),headers=new Headers(init.headers),method=init.method||'GET';
  let body=null;if(typeof init.body==='string'&&headers.get('content-type')?.includes('json'))body=JSON.parse(init.body);
  f.calls.push({path:u.pathname,query:u.searchParams,method,body,apikey:headers.get('apikey'),authorization:headers.get('authorization')});
  const json=value=>Response.json(value,{headers:{'X-Supabase-Api-Version':'2024-01-01'}});
  if(u.pathname==='/auth/v1/settings')return f.settingsResponse?.()??json(f.settings);
  if(u.pathname==='/auth/v1/token')return json(token);
  if(u.pathname==='/auth/v1/signup')return json(token);
  if(u.pathname==='/auth/v1/user')return f.deleted?new Response('{}',{status:401}):json(user);
  if(u.pathname==='/auth/v1/logout'){f.active=false;return new Response(null,{status:204});}
  if(u.pathname==='/auth/v1/admin/users/'+id&&method==='DELETE'){f.deleted=true;return json({user});}
  if(u.pathname.startsWith('/rest/v1/rpc/')){
   switch(u.pathname.split('/').at(-1)){
    case 'server_auth_attempt':{f.counter++;const count=(f.authCounters.get(body.p_key)||0)+1;f.authCounters.set(body.p_key,count);return json(f.tooMany?100:count);}
    case 'server_session_active':if(f.sessionFailures-->0)return Response.json({message:'temporarily unavailable'},{status:503});return json(f.active);
    case 'server_begin_account_deletion':if(f.profile)f.profile.status='deleted';return json(null);
    case 'save_profile':f.profile={id,display_name:body.p_name,age:body.p_age,city:body.p_city,status:'active',created_at:'2026-10-20T08:00:00Z',profession:'',bio:'',gender:'unspecified'};return json(f.profile);
    case 'commit_profile_media':{const old=f.media.find(m=>m.kind===body.p_kind)?.object_path??null;f.media=f.media.filter(m=>m.kind!==body.p_kind);if(body.p_path)f.media.push({kind:body.p_kind,object_path:body.p_path,updated_at:'2026-10-20T09:00:00Z'});return json(old);}
    case 'theme_portrait_path':case 'room_photo_path':return json(f.roomPhoto??null);
    case 'pilot_match_notes':case 'pilot_review_note':
    case 'pilot_check_in':case 'pilot_audio_turn':return json(f.pilot);
    case 'account_status':return json({premium:false,admin:false,unlimited:false,dailyLimit:1,used:0,bookingLimit:1});
    case 'export_hosted_rooms':return json({owned:[],registrations:[]});
    case 'export_call_readiness':return f.readinessExportError?Response.json({message:f.readinessExportError},{status:400}):json([{encounterId:'fixture-encounter',mode:'audio',preparedAt:'2026-11-17T00:00:00Z',checkedAt:'2026-11-17T00:00:00Z',leftAt:null}]);
    case 'export_call_extensions':return json([{id:'fixture-extension',outgoing:true,status:'declined',chargedCredits:0}]);
    default:throw Error('Unexpected RPC '+u.pathname);
   }
  }
  if(u.pathname==='/rest/v1/profiles'){if(method==='PATCH'){if(f.denyProfilePatch)return json(null);f.profile.gender=body.gender;return json({gender:f.profile.gender})}return json(f.profile);}
  if(u.pathname==='/rest/v1/profile_media')return json(f.media);
  if(u.pathname==='/rest/v1/preferences'){
   if(method==='PATCH'){f.background=body.video_background;return new Response(null,{status:204});}
   return json({video_background:f.background});
  }
  if(u.pathname.startsWith('/rest/v1/'))return json(f.exportRows??[]);
  if(u.pathname==='/storage/v1/object/list/momento-media')return json(f.storage.map(name=>({name}))); 
  if(u.pathname==='/storage/v1/object/momento-media'&&method==='DELETE'){f.storage=[];return json([]);}
  if(u.pathname.startsWith('/storage/v1/object/momento-media/'))return method==='POST'?json({Key:'fixture'}):new Response(new Uint8Array([255,216,255,217]),{headers:{'content-type':'image/jpeg'}});
  throw Error('Unexpected request '+u.pathname);
 };
 return f;
}
async function run(fn,{codec}={}){const original=globalThis.fetch,f=fixture(),worker=withExternalAuth(legacy,{mediaCodec:codec}),e=env(),b=browser();globalThis.fetch=f.fetch;try{
 const signin=await worker.fetch(req('/api/auth/email/signin',{method:'POST',body:{email:user.email,password:'A test password 2026'}}),e);
 assert.equal(signin.status,200,await signin.clone().text());b.apply(signin);await fn({f,worker,e,b});
}finally{globalThis.fetch=original;}}
const registered=async({worker,e,b})=>worker.fetch(req('/api/me',{method:'POST',cookie:b.header(),body:{name:'Alice',age:28,city:'Paris',adultConfirmed:true,storageConsent:true}}),e);

test('Supabase backend requires a server key and supports guarded email without D1',()=>{
 const e=env();assert.equal(externalAuthConfiguration(e).email,true);assert.equal(externalAuthConfiguration(e).configured,true);
 delete e.SUPABASE_SECRET_KEY;assert.equal(externalAuthConfiguration(e).configured,false);assert.equal(externalAuthConfiguration(e).email,false);
});
test('native Supabase email settings control the target despite an old disabled hosting switch',async()=>run(async c=>{
 c.e.AUTH_EMAIL_ENABLED='false';c.e.AUTH_OAUTH_PROVIDERS='';
 assert.equal(externalAuthConfiguration(c.e).emailSource,'supabase');
 let response=await c.worker.fetch(req('/api/auth/config'),c.e),config=await response.json();
 assert.equal(config.email,true);assert.equal(config.emailSignup,true);assert.deepEqual(config.providers,[]);
 assert.match(response.headers.get('cache-control'),/no-store/);
 c.f.settings.external.email=false;
 config=await(await c.worker.fetch(req('/api/auth/config'),c.e)).json();assert.equal(config.email,false);assert.equal(config.emailSignup,false);
 c.f.calls=[];
 const denied=await c.worker.fetch(req('/api/auth/email/signin',{method:'POST',body:{email:user.email,password:'A test password 2026'}}),c.e);
 assert.equal(denied.status,409);assert.equal(c.f.calls.some(call=>call.path==='/auth/v1/token'),false);
 assert.ok(c.f.calls.every(call=>call.apikey===pub));
 c.f.settings.external.email=true;delete c.e.AUTH_EMAIL_ENABLED;
 assert.equal((await(await c.worker.fetch(req('/api/auth/config'),c.e)).json()).emailSignup,true);
}));
test('closing native signups blocks creation before counters while existing members can still sign in',async()=>run(async c=>{
 c.f.settings.disable_signup=true;c.f.calls=[];
 const config=await(await c.worker.fetch(req('/api/auth/config'),c.e)).json();assert.equal(config.email,true);assert.equal(config.emailSignup,false);
 const response=await c.worker.fetch(req('/api/auth/email/signup',{method:'POST',body:{email:user.email,password:'A test password 2026',disable_signup:false,role:'admin'}}),c.e);
 assert.equal(response.status,409);assert.deepEqual(await response.json(),{error:'signup_closed'});
 assert.equal(c.f.calls.some(call=>call.path==='/auth/v1/signup'||call.path.endsWith('/server_auth_attempt')),false);
 const signin=await c.worker.fetch(req('/api/auth/email/signin',{method:'POST',body:{email:user.email,password:'A test password 2026'}}),c.e);assert.equal(signin.status,200);
 assert.doesNotMatch(await signin.text(),/access_token|refresh_token/);
 assert.equal((await c.worker.fetch(req('/api/me',{cookie:c.b.header()}),c.e)).status,200);
}));
test('unknown signup settings fail closed and a mode mismatch never sends credentials upstream',async()=>run(async c=>{
 for(const value of [undefined,null,'false',0]){
  c.f.settings.disable_signup=value;
  const config=await(await c.worker.fetch(req('/api/auth/config'),c.e)).json();assert.equal(config.email,true);assert.equal(config.emailSignup,false);
  assert.equal((await c.worker.fetch(req('/api/auth/email/signup',{method:'POST',body:{email:user.email,password:'A test password 2026'}}),c.e)).status,409);
 }
 c.f.settings.disable_signup=false;c.f.settings.mailer_autoconfirm=true;
 const config=await(await c.worker.fetch(req('/api/auth/config'),c.e)).json();assert.equal(config.email,false);assert.equal(config.emailSignup,false);
 assert.equal(c.f.calls.some(call=>call.path==='/auth/v1/signup'),false);
}));
test('Supabase basic signup works with the stale hosting flag and keeps credentials in HttpOnly cookies',async()=>run(async c=>{
 c.e.AUTH_EMAIL_ENABLED='false';c.e.AUTH_EMAIL_MODE='basic';c.e.AUTH_OAUTH_PROVIDERS='';c.f.settings.mailer_autoconfirm=true;c.f.calls=[];
 const response=await c.worker.fetch(req('/api/auth/email/signup',{method:'POST',body:{email:user.email,password:'A test password 2026',role:'admin',premium:true}}),c.e);
 assert.equal(response.status,200);assert.deepEqual(await response.json(),{authenticated:true,next:'profile',emailVerified:false});
 assert.ok(response.headers.getSetCookie().some(value=>/HttpOnly/.test(value)&&/Secure/.test(value)&&/SameSite=lax/i.test(value)));
 const signup=c.f.calls.find(call=>call.path==='/auth/v1/signup');assert.equal(signup.apikey,pub);assert.equal(signup.body.code_challenge??null,null);assert.deepEqual(signup.body.data,{});
 assert.equal(c.f.calls.some(call=>/recover|resend/.test(call.path)),false);
}));
test('basic signups use a separate daily budget, retain abuse limits and publish Retry-After',async()=>run(async c=>{
 c.e.AUTH_EMAIL_MODE='basic';c.e.AUTH_BASIC_SIGNUP_DAILY_BUDGET='1';c.f.settings.mailer_autoconfirm=true;
 const signup=email=>req('/api/auth/email/signup',{method:'POST',body:{email,password:'A test password 2026'}});
 const first=await c.worker.fetch(signup('first@example.invalid'),c.e);assert.equal(first.status,200);
 const second=await c.worker.fetch(signup('next@example.invalid'),c.e);assert.equal(second.status,429);assert.ok(Number(second.headers.get('Retry-After'))>0);
 assert.equal(c.f.calls.filter(x=>x.path==='/auth/v1/signup').length,1);
 const keys=[...c.f.authCounters.keys()];assert.ok(keys.some(k=>k.startsWith('auth:basic-signup-budget:')));assert.equal(keys.some(k=>k.startsWith('auth:email-send-budget:')),false);assert.doesNotMatch(keys.join(' '),/first@|next@/);
}));
test('unavailable, malformed or oversized native settings cannot enable signup or expose diagnostics',async()=>run(async c=>{
 for(const response of [()=>Response.json({detail:'private upstream detail'},{status:503}),()=>new Response('{oops',{headers:{'Content-Type':'application/json'}}),()=>Response.json([]),()=>new Response(' '.repeat(32769),{headers:{'Content-Type':'application/json'}})]){
  c.f.settingsResponse=response;c.f.calls=[];
  const config=await c.worker.fetch(req('/api/auth/config'),c.e);assert.equal(config.status,503);assert.deepEqual(await config.json(),{error:'auth_provider_unavailable'});
  const signup=await c.worker.fetch(req('/api/auth/email/signup',{method:'POST',body:{email:user.email,password:'A test password 2026'}}),c.e);assert.equal(signup.status,503);
  assert.equal(c.f.calls.some(call=>call.path==='/auth/v1/signup'||call.path.endsWith('/server_auth_attempt')),false);
 }
}));
test('profile writes use the member JWT, ignore supplied roles/ids and never fall back to legacy storage',async()=>run(async c=>{
 const result=await c.worker.fetch(req('/api/me',{method:'POST',cookie:c.b.header(),headers:{'oai-authenticated-user-id':'forged'},body:{name:'Alice',age:28,city:'Paris',adultConfirmed:true,storageConsent:true,id:sid,role:'admin',premium:true}}),c.e);
 assert.equal(result.status,200);assert.equal((await result.json()).profile.name,'Alice');
 const save=c.f.calls.find(call=>call.path.endsWith('/save_profile'));assert.equal(save.apikey,pub);assert.ok(save.authorization.startsWith('Bearer eyJ'));assert.deepEqual(Object.keys(save.body).sort(),['p_adult','p_age','p_city','p_name','p_storage']);
 const own=await c.worker.fetch(req('/api/me',{cookie:c.b.header()}),c.e),data=await own.json();assert.equal(data.persistence,'supabase');assert.equal(data.accountRef,'supabase:'+id);assert.doesNotMatch(JSON.stringify(data),/sb_secret_|access_token|refresh_token|session_id/);
}));
test('revoked sessions fail closed before accessing profile data',async()=>run(async c=>{
 c.f.active=false;const result=await c.worker.fetch(req('/api/me',{cookie:c.b.header()}),c.e);assert.equal(result.status,401);
 assert.equal(c.f.calls.some(call=>call.path==='/rest/v1/profiles'),false);
 const session=c.f.calls.find(call=>call.path.endsWith('/server_session_active'));assert.equal(session.apikey,secret);assert.deepEqual(session.body,{p_user:id,p_session:sid});
}));
test('Postgres counters keep email/IP hashed and stop sign-in attempts before Auth',async()=>run(async c=>{
 c.f.calls=[];c.f.tooMany=true;
 const result=await c.worker.fetch(req('/api/auth/email/signin',{method:'POST',headers:{'CF-Connecting-IP':'192.0.2.1'},body:{email:user.email,password:'A test password 2026'}}),c.e);assert.equal(result.status,429);
 assert.equal(c.f.calls.some(call=>call.path==='/auth/v1/token'),false);
 const counters=c.f.calls.filter(call=>call.path.endsWith('/server_auth_attempt'));assert.ok(counters.length);assert.doesNotMatch(JSON.stringify(counters.map(call=>call.body)),/member@|192\.0\.2\.1/);assert.equal(counters[0].apikey,secret);
}));
test('only a temporary read-only session lookup is retried, without replaying counters',async()=>run(async c=>{
 c.f.sessionFailures=1;const response=await c.worker.fetch(req('/api/me',{cookie:c.b.header()}),c.e);assert.equal(response.status,200);
 assert.equal(c.f.calls.filter(call=>call.path.endsWith('/server_session_active')).length,2);
 assert.equal(c.f.calls.filter(call=>call.path.endsWith('/server_auth_attempt')).length,2);
}));
test('profile validation and same-origin protection reject invalid or cross-site changes',async()=>run(async c=>{
 for(const age of [17,101,1.5])assert.equal((await c.worker.fetch(req('/api/me',{method:'POST',cookie:c.b.header(),body:{name:'Alice',age,city:'Paris',adultConfirmed:true,storageConsent:true}}),c.e)).status,400);
 assert.equal((await c.worker.fetch(req('/api/me',{method:'DELETE',cookie:c.b.header(),headers:{Origin:'https://evil.invalid'}}),c.e)).status,403);
 assert.equal(c.f.calls.some(call=>call.path.endsWith('/server_begin_account_deletion')),false);
}));
test('private media uploads use the server key and commit an owner-scoped reference through the member',async()=>run(async c=>{
 assert.equal((await registered(c)).status,200);
 const result=await c.worker.fetch(req('/api/me/photo',{method:'POST',cookie:c.b.header(),body:new Uint8Array([255,216,255,217]),headers:{'Content-Type':'image/jpeg'}}),c.e);assert.equal(result.status,200,await result.clone().text());
 const upload=c.f.calls.find(call=>call.path.startsWith('/storage/v1/object/momento-media/')&&call.method==='POST');assert.equal(upload.apikey,secret);assert.match(upload.path,new RegExp('/'+id+'/avatar-[0-9a-f-]+\\.jpg$'));
 const commit=c.f.calls.find(call=>call.path.endsWith('/commit_profile_media'));assert.equal(commit.apikey,pub);assert.equal(commit.body.p_kind,'avatar');
 const image=await c.worker.fetch(req('/api/me/photo',{cookie:c.b.header()}),c.e);assert.equal(image.status,200);assert.match(image.headers.get('cache-control'),/no-store/);
 const download=c.f.calls.findLast(call=>call.path.includes('/storage/v1/object/')&&call.method==='GET');assert.equal(download.apikey,secret);
},{codec:{boundedMediaBytes:async stream=>new Uint8Array(await new Response(stream).arrayBuffer()),cleanProfileJPEG:bytes=>bytes}}));
test('account deletion closes the profile, removes owned storage and deletes Auth before clearing cookies',async()=>run(async c=>{
 await registered(c);c.f.storage=['avatar-00000000-0000-4000-8000-000000000099.jpg'];
 const result=await c.worker.fetch(req('/api/me',{method:'DELETE',cookie:c.b.header()}),c.e);assert.equal(result.status,200,await result.clone().text());assert.equal((await result.json()).identityDeleted,true);c.b.apply(result);assert.equal(c.b.size,0);
 const paths=c.f.calls.map(call=>call.path);assert.ok(paths.indexOf('/rest/v1/rpc/server_begin_account_deletion')<paths.indexOf('/auth/v1/admin/users/'+id));
 const deletion=c.f.calls.find(call=>call.path==='/auth/v1/admin/users/'+id);assert.equal(deletion.apikey,secret);
}));
test('real-session actions stay closed and account status comes from Postgres',async()=>run(async c=>{
 await registered(c);const status=await c.worker.fetch(req('/api/service/status',{cookie:c.b.header()}),c.e);const data=await status.json();assert.equal(data.realSessions,false);assert.equal(data.readiness.enabled,false);
 assert.equal((await c.worker.fetch(req('/api/service/events',{cookie:c.b.header()}),c.e)).status,503);
}));

test('conditional extension endpoints cannot bypass an expired Auth session or closed admissions',async()=>run(async c=>{
 await registered(c);c.f.calls=[];
 const path='/api/service/extensions/propose',body={encounter:id,requestId:sid,maxCredits:1};
 let response=await c.worker.fetch(req(path,{method:'POST',cookie:c.b.header(),body}),c.e);
 assert.equal(response.status,503);assert.deepEqual(await response.json(),{error:'call_extensions_disabled'});
 c.f.active=false;response=await c.worker.fetch(req(path,{method:'POST',cookie:c.b.header(),body}),c.e);assert.equal(response.status,401);
 assert.equal(c.f.calls.some(x=>x.path.endsWith('/propose_call_extension')),false);
}));

test('personal exports include conditional call consent through the member RPC',async()=>run(async c=>{
 await registered(c);c.f.calls=[];
 const response=await c.worker.fetch(req('/api/me/export',{cookie:c.b.header()}),c.e);assert.equal(response.status,200);
 const data=await response.json();assert.deepEqual(data.data.call_extensions,[{id:'fixture-extension',outgoing:true,status:'declined',chargedCredits:0}]);
 assert.deepEqual(data.data.call_readiness,[{encounterId:'fixture-encounter',mode:'audio',preparedAt:'2026-11-17T00:00:00Z',checkedAt:'2026-11-17T00:00:00Z',leftAt:null}]);
 const readiness=c.f.calls.find(x=>x.path.endsWith('/export_call_readiness'));assert.equal(readiness.apikey,pub);assert.notEqual(readiness.authorization,'Bearer '+secret);assert.deepEqual(readiness.body,{});
 const call=c.f.calls.find(x=>x.path.endsWith('/export_call_extensions'));assert.equal(call.apikey,pub);assert.notEqual(call.authorization,'Bearer '+secret);
 assert.match(response.headers.get('cache-control'),/no-store/);
}));

test('optional gender changes update only the authenticated active profile through the member client',async()=>run(async c=>{
 await registered(c);c.f.calls=[];
 const response=await c.worker.fetch(req('/api/me',{method:'PATCH',cookie:c.b.header(),body:{gender:'woman'}}),c.e);assert.equal(response.status,200);assert.deepEqual(await response.json(),{gender:'woman'});
 const patch=c.f.calls.find(call=>call.path==='/rest/v1/profiles'&&call.method==='PATCH');assert.deepEqual(patch.body,{gender:'woman'});assert.equal(patch.query.get('id'),'eq.'+id);assert.equal(patch.query.get('status'),'eq.active');assert.equal(patch.query.get('select'),'gender');assert.equal(patch.apikey,pub);assert.notEqual(patch.authorization,'Bearer '+secret);
 const profile=await(await c.worker.fetch(req('/api/me',{cookie:c.b.header()}),c.e)).json();assert.equal(profile.profile.gender,'woman');
}));
test('gender changes reject unknown values, extra identity fields, cross-origin writes and missing profiles',async()=>run(async c=>{
 let response=await c.worker.fetch(req('/api/me',{method:'PATCH',cookie:c.b.header(),body:{gender:'man'}}),c.e);assert.equal(response.status,403);
 await registered(c);c.f.calls=[];
 for(const body of [{gender:'invalid'},{gender:null},{gender:'man',id:'00000000-0000-4000-8000-000000000099'},{gender:'woman',role:'admin'},{gender:'man',premium:true}]){response=await c.worker.fetch(req('/api/me',{method:'PATCH',cookie:c.b.header(),body}),c.e);assert.equal(response.status,400)}
 response=await c.worker.fetch(req('/api/me',{method:'PATCH',cookie:c.b.header(),body:{gender:'man'},headers:{Origin:'https://other.example'}}),c.e);assert.equal(response.status,403);assert.equal(c.f.calls.some(call=>call.method==='PATCH'),false);
}));
test('a suspended profile or a concurrent denied profile update cannot report a successful gender change',async()=>run(async c=>{
 await registered(c);c.f.profile.status='suspended';assert.equal((await c.worker.fetch(req('/api/me',{method:'PATCH',cookie:c.b.header(),body:{gender:'man'}}),c.e)).status,403);
 c.f.profile.status='active';c.f.denyProfilePatch=true;const response=await c.worker.fetch(req('/api/me',{method:'PATCH',cookie:c.b.header(),body:{gender:'man'}}),c.e);assert.equal(response.status,403);assert.equal(c.f.profile.gender,'unspecified');
}));

test('salon photo downloads depend on the member-bound room RPC before any private Storage read',async()=>run(async c=>{
 await registered(c);const path='/api/profile-photo/room/'+sid+'/'+id;c.f.calls=[];let response=await c.worker.fetch(req(path,{cookie:c.b.header(),headers:{'X-Premium':'true'}}),c.e);assert.equal(response.status,404);assert.equal(c.f.calls.some(x=>x.path.startsWith('/storage/v1/')),false);const check=c.f.calls.find(x=>x.path.endsWith('/room_photo_path'));assert.equal(check.apikey,pub);assert.deepEqual(check.body,{p_room:sid,p_peer:id});
 c.f.roomPhoto=id+'/avatar-00000000-0000-4000-8000-000000000099.jpg';response=await c.worker.fetch(req(path,{cookie:c.b.header()}),c.e);assert.equal(response.status,200);assert.match(response.headers.get('cache-control'),/no-store/);assert.equal(c.f.calls.findLast(x=>x.path.startsWith('/storage/v1/object/')).apikey,secret);
 assert.equal((await c.worker.fetch(req(path+'/extra',{cookie:c.b.header()}),c.e)).status,404);
}));
test('table portrait downloads depend on the member-bound presence RPC before any private Storage read',async()=>run(async c=>{
 await registered(c);const path='/api/profile-photo/table/'+sid;c.f.calls=[];let response=await c.worker.fetch(req(path,{cookie:c.b.header(),headers:{'X-Premium':'true'}}),c.e);assert.equal(response.status,404);assert.equal(c.f.calls.some(x=>x.path.startsWith('/storage/v1/')),false);const check=c.f.calls.find(x=>x.path.endsWith('/theme_portrait_path'));assert.equal(check.apikey,pub);assert.deepEqual(check.body,{p_portrait:sid});
 c.f.roomPhoto=id+'/avatar-00000000-0000-4000-8000-000000000099.jpg';response=await c.worker.fetch(req(path,{cookie:c.b.header()}),c.e);assert.equal(response.status,200);assert.match(response.headers.get('cache-control'),/no-store/);assert.equal(c.f.calls.findLast(x=>x.path.startsWith('/storage/v1/object/')).apikey,secret);
 assert.equal((await c.worker.fetch(req(path+'/extra',{cookie:c.b.header()}),c.e)).status,404);
}));


test('pending readiness schema cannot break closed routes or bypass revoked sessions',async()=>run(async c=>{
 await registered(c);c.f.calls=[];const path='/api/service/encounters/'+id+'/readiness';
 let response=await c.worker.fetch(req(path,{cookie:c.b.header()}),c.e);assert.equal(response.status,200);assert.deepEqual(await response.json(),{state:'disabled',mediaEnabled:false});
 response=await c.worker.fetch(req(path,{method:'POST',cookie:c.b.header(),body:{action:'prepare',mode:'video'}}),c.e);assert.equal(response.status,200);assert.equal((await response.json()).state,'disabled');
 c.f.active=false;response=await c.worker.fetch(req(path,{cookie:c.b.header()}),c.e);assert.equal(response.status,401);assert.equal(c.f.calls.some(x=>/call_readiness/.test(x.path)),false);
}));


test('personal export fails atomically if readiness is unavailable or oversized',async()=>run(async c=>{
 await registered(c);
 for(const [error,status,expected] of [['export_too_large',413,'export_too_large'],['private diagnostic',503,'call_readiness_unavailable']]){
  c.f.readinessExportError=error;c.f.calls=[];
  const response=await c.worker.fetch(req('/api/me/export',{cookie:c.b.header()}),c.e);
  assert.equal(response.status,status);assert.deepEqual(await response.json(),{error:expected});assert.match(response.headers.get('cache-control'),/no-store/);
  assert.equal(c.f.calls.filter(x=>x.path.endsWith('/export_call_readiness')).length,1);
 }
}));

test('Spotify connection preserves active-session and MFA guards, secure cookies and logout cleanup',async()=>run(async({f,worker,e,b})=>{
 const connect=()=>worker.fetch(req('/api/spotify/connect',{method:'POST',cookie:b.header()}),e);
 let r=await connect();assert.equal(r.status,200);assert.ok((await r.json()).url.startsWith('https://accounts.spotify.com/authorize?'));
 const flow=r.headers.getSetCookie().find(c=>c.startsWith('__Host-momento-spotify-flow='));for(const flag of ['HttpOnly','Secure','SameSite=Lax','Max-Age=600','Path=/'])assert.ok(flow.includes(flag));b.apply(r);
 f.active=false;assert.equal((await connect()).status,401);f.active=true;
 user.factors=[{factor_type:'totp',status:'verified',id:'fixture'}];try{assert.equal((await connect()).status,403)}finally{delete user.factors}
 r=await worker.fetch(req('/api/auth/logout',{method:'POST',cookie:b.header()}),e);assert.equal(r.status,200);assert.ok(r.headers.getSetCookie().some(c=>c.startsWith('__Host-momento-spotify-flow=')&&c.includes('Max-Age=0')));
}));

test('isolated notes require active member cookies, MFA and CSRF; Pages never handles pilot writes',async()=>run(async c=>{
 const path='/api/service/pilot-notes';
 const body={p_match:id,p_action:'send',p_text:'Salut',p_key:sid,p_before:null};
 const post=(payload=body,headers={},suffix='')=>pilotWorker.fetch(req(path+suffix,{method:'POST',cookie:c.b.header(),headers,body:payload}),c.e);
 const calls=()=>c.f.calls.filter(x=>/pilot_(match_notes|review_note)$/.test(x.path));
 assert.equal((await pilotWorker.fetch(req(path,{method:'POST',body}),c.e)).status,401);
 assert.equal((await c.worker.fetch(req(path,{method:'POST',body,cookie:c.b.header()}),c.e)).status,503);
 assert.equal((await post(body,{Origin:'https://other.invalid'})).status,403);
 assert.equal((await post(body,{'X-Momento-Request':'0'})).status,403);
 assert.equal((await post(body,{},'?text=unexpected')).status,400);
 assert.equal((await post('x'.repeat(4097))).status,413);
 for(const changes of [{sender:id},{p_key:null},{p_before:sid},{p_text:' '},{p_text:'a'.repeat(501)},{p_action:'read'},{p_action:'review'}])
  assert.equal((await post({...body,...changes})).status,400);
 c.f.active=false;assert.equal((await post()).status,401);c.f.active=true;
 user.factors=[{factor_type:'totp',status:'verified',id:'fixture'}];
 try{
  assert.equal((await post()).status,403);
  assert.equal((await post({p_report:id},{},'/review')).status,403);
 }finally{delete user.factors}
 assert.equal(calls().length,0);
 c.f.pilot={enabled:true,id:sid,sender:id,token:'private'};
 const response=await post();
 assert.match(response.headers.get('cache-control'),/no-store/);
 assert.deepEqual(await response.json(),{enabled:true,id:sid});
 assert.equal(calls()[0].apikey,pub);assert.deepEqual(calls()[0].body,body);
 const read={...body,p_action:'read',p_key:null,p_text:null};
 const item={id:sid,mine:false,content:'Bonjour',sent_at:'2026-12-01T10:00:00.000Z'};
 c.f.pilot={enabled:true,items:[{...item,sender:id,request_id:sid}]};
 assert.deepEqual(await (await post(read)).json(),{enabled:true,items:[item]});
 c.f.pilot.items.push(item);
 assert.equal((await post(read)).status,503);
 c.f.pilot.enabled=false;
 assert.deepEqual(await (await post(read)).json(),{enabled:false});
 c.f.pilot={content:'Bonjour',sender:id};
 assert.deepEqual(await (await post({p_report:sid},{},'/review')).json(),{content:'Bonjour'});
 assert.equal(calls().at(-1).apikey,pub);
}));

test('notes client never follows redirects, caches, or replays an uncertain send',async()=>{
 let count=0;
 const transport=notesTransport(async(path,options)=>{
  count++;
  assert.equal(path,'/api/service/pilot-notes');
  assert.equal(options.credentials,'same-origin');assert.equal(options.cache,'no-store');
  assert.equal(options.redirect,'error');assert.equal(options.method,'POST');
  assert.equal(options.headers['X-Momento-Request'],'1');
  throw Error('lost');
 });
 await assert.rejects(transport('other',{}),/invalid_operation/);
 await assert.rejects(transport('pilot_match_notes',{p_action:'send',p_text:'Bonjour'}),/lost/);
 assert.equal(count,1);
});

test('audio pilot uses authenticated cookies, rejects cross-site and revoked sessions and strips private fields',async()=>run(async c=>{
 const path='/api/service/pilot-audio/'+id;
 const call=(body,headers={})=>pilotWorker.fetch(req(path,{cookie:c.b.header(),method:'POST',body,headers}),c.e);
 const valid={action:'prepare',expected:sid};
 const calls=()=>c.f.calls.filter(x=>x.path.endsWith('/pilot_audio_turn'));
 assert.equal((await pilotWorker.fetch(req(path),c.e)).status,401);
 assert.equal((await call(valid,{Origin:'https://other.invalid'})).status,403);
 assert.equal((await call(valid,{'X-Momento-Request':'0'})).status,403);
 assert.equal((await call({...valid,user:id})).status,400);
 assert.equal((await call({action:'prepare'})).status,400);
 assert.equal((await call({action:'join',expected:sid})).status,400);
 assert.equal((await call('x'.repeat(513))).status,413);
 const disabled=await c.worker.fetch(req(path,{cookie:c.b.header()}),c.e);
 assert.equal(disabled.status,503);assert.equal((await disabled.json()).error,'feature_not_ready');
 assert.equal(calls().length,0);
 c.f.pilot={state:'waiting',mediaEnabled:false,encounterId:sid,selfReady:true,bothReady:false,
  endsAt:'2026-12-07T20:00:00Z',session:'private',token:'private',user:id};
 const response=await call(valid);
 assert.equal(response.status,200);assert.match(response.headers.get('cache-control'),/no-store/);
 assert.deepEqual(await response.json(),{state:'waiting',mediaEnabled:false,encounterId:sid,selfReady:true,bothReady:false,endsAt:'2026-12-07T20:00:00.000Z'});
 assert.equal(calls()[0].apikey,pub);assert.deepEqual(calls()[0].body,{p_room:id,p_action:'prepare',p_expected:sid});
 c.f.pilot.mediaEnabled=true;assert.equal((await call(valid)).status,503);
 c.f.pilot.mediaEnabled=false;assert.equal((await call({...valid,expected:id})).status,503);
 c.f.active=false;assert.equal((await call(valid)).status,401);
 assert.equal(calls().length,3);
}));

test('audio transport does not replay a failed mutation or follow a redirect',async()=>{
 let attempts=0;
 const send=audioTransport(id,async(path,init)=>{
  attempts++;assert.equal(path,'/api/service/pilot-audio/'+id);
  assert.equal(init.redirect,'error');assert.equal(init.credentials,'same-origin');
  assert.equal(init.cache,'no-store');assert.equal(init.method,'POST');
  assert.deepEqual(JSON.parse(init.body),{action:'leave',expected:sid});
  throw Error('connection reset');
 });
 await assert.rejects(send('leave',sid),/connection reset/);assert.equal(attempts,1);
});

test('pilot check-in requires active cookies, MFA and same origin; no actor or media grant',async()=>run(async c=>{
 const path='/api/service/pilot-audio/'+id;
 const body={action:'check-in',genders:['woman'],intentions:['love'],minAge:18,maxAge:35};
 const post=(extra={},headers={})=>pilotWorker.fetch(req(path,{method:'POST',cookie:c.b.header(),body:{...body,...extra},headers}),c.e);
 const calls=()=>c.f.calls.filter(x=>x.path.endsWith('/pilot_check_in'));
 assert.equal((await pilotWorker.fetch(req(path,{method:'POST',body}),c.e)).status,401);
 assert.equal((await post({},{Origin:'https://other.invalid'})).status,403);
 assert.equal((await post({},{'X-Momento-Request':'0'})).status,403);
 for(const bad of [{user:id},{genders:[]},{intentions:['love','love']},{maxAge:17},{minAge:'20'},{minAge:36},{premium:true}])
  assert.equal((await post(bad)).status,400);
 c.f.active=false;assert.equal((await post()).status,401);c.f.active=true;
 user.factors=[{factor_type:'totp',status:'verified',id:'fixture'}];
 try{assert.equal((await post()).status,403)}finally{delete user.factors}
 assert.equal(calls().length,0);
 c.f.pilot=false;assert.equal((await post()).status,409);
 c.f.pilot={mediaEnabled:true};assert.equal((await post()).status,503);
 c.f.pilot=true;
 const response=await post();
 assert.match(response.headers.get('cache-control'),/no-store/);
 assert.deepEqual(await response.json(),{checkedIn:true,mediaEnabled:false});
 assert.equal(calls()[0].apikey,pub);
 assert.deepEqual(calls()[0].body,{p_room:id,p_genders:['woman'],p_intentions:['love'],p_min:18,p_max:35});
}));
