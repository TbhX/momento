import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spotifyRoute,spotifyCallbackFailure,sealSpotify,readSpotify,SPOTIFY_COOKIES as cookies} from '../worker/spotify.mjs';
const origin='https://momento.example',secret='isolated-test-secret-with-over-32-characters';
function fixture(){const jar=new Map(),writes=[],claims=new Set(),calls=[];return {env:{SUPABASE_DATA_ENABLED:'true',AUTH_COOKIE_SECRET:secret},user:{id:'member'},session:'session',origin,context:{jar,put(n,v,o){jar.set(n,v);writes.push({n,v,o})}},writes,calls,limit:async()=>{},claim:async(k)=>{assert.ok(k.startsWith('auth:recovery-use:spotify:'));if(claims.has(k))return false;claims.add(k);return true},fetcher:async(url,init)=>{calls.push({url,init});return Response.json({access_token:'TEST-ACCESS',refresh_token:'TEST-REFRESH',scope:'user-library-read',expires_in:3600})}}}
function req(path,method='GET',headers={}){return new Request(origin+path,{method,headers:{Origin:origin,'X-Momento-Request':'1',...headers}})}
async function connect(f){const r=await spotifyRoute(req('/api/spotify/connect','POST'),f);return new URL((await r.json()).url)}
test('Spotify PKCE uses least privilege, one-use state and encrypted short-lived session cookies',async()=>{
 const f=fixture(),url=await connect(f),flowCookie=f.context.jar.get(cookies[0]);const flow=await readSpotify(secret,flowCookie,'member','session');
 assert.equal(url.origin,'https://accounts.spotify.com');assert.equal(url.searchParams.get('scope'),'user-library-read');assert.equal(url.searchParams.get('redirect_uri'),origin+'/spotify');assert.equal(url.searchParams.get('code_challenge_method'),'S256');
 assert.equal(url.searchParams.get('code_challenge'),Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(flow.verifier))).toString('base64url'));
 assert.ok(!flowCookie.includes(flow.verifier));const callback=req('/spotify?state='+flow.state+'&code=fixture');const r=await spotifyRoute(callback,f);assert.equal(r.status,303);assert.equal(r.headers.get('Location'),origin+'/?salon=music&spotify=return#table-ronde');assert.equal(await r.text(),'');
 const access=await readSpotify(secret,f.context.jar.get(cookies[1]),'member','session');assert.equal(access.token,'TEST-ACCESS');assert.equal(access.refresh_token,undefined);assert.ok(access.expires<=Date.now()+600000);assert.equal(f.calls.length,1);assert.equal(f.calls[0].init.body.get('client_secret'),null);
 f.context.jar.set(cookies[0],flowCookie);await assert.rejects(spotifyRoute(callback,f),/spotify_invalid_state/);assert.equal(f.calls.length,1);
});
test('Spotify cookies reject other accounts, sessions, expiry, tampering and wrong purpose',async()=>{
 const f=fixture();await connect(f);const value=f.context.jar.get(cookies[0]);for(const [u,s] of [['other','session'],['member','other']])await assert.rejects(readSpotify(secret,value,u,s),/spotify_reconnect/);
 await assert.rejects(readSpotify(secret,value+'x','member','session'),/spotify_reconnect/);await assert.rejects(readSpotify(secret,value,'member','session',Date.now()+600001),/spotify_reconnect/);
 f.context.jar.set(cookies[1],value);await assert.rejects(spotifyRoute(req('/api/spotify/likes'),f),/spotify_reconnect/);assert.equal(f.calls.length,0);
});
test('Spotify rejects wrong/duplicate state and CSRF before external requests',async()=>{
 const f=fixture(),url=await connect(f),value=f.context.jar.get(cookies[0]),state=url.searchParams.get('state');for(const query of ['state=wrong&code=x','state='+state+'&state='+state+'&code=x']){f.context.jar.set(cookies[0],value);await assert.rejects(spotifyRoute(req('/spotify?'+query),f),/spotify_invalid_state/)}
 await assert.rejects(spotifyRoute(req('/api/spotify/connect','POST',{Origin:'https://foreign.example'}),f),e=>e.status===403);assert.equal(f.calls.length,0);
});
test('Spotify library exposes bounded metadata only, handles malformed items and upstream revocation',async()=>{
 const f=fixture();f.context.jar.set(cookies[1],await sealSpotify(secret,{kind:'access',user:'member',session:'session',token:'TEST-ACCESS',expires:Date.now()+600000}));
 f.fetcher=async(url,init)=>{assert.equal(url,'https://api.spotify.com/v1/me/tracks?limit=20&offset=0');assert.equal(init.headers.Authorization,'Bearer TEST-ACCESS');return Response.json({items:[null,{track:{id:'invalid',name:'x'}},...Array.from({length:30},()=>({track:{id:'a'.repeat(22),name:'x'.repeat(300),artists:[null,{name:'artist'}],secret:'never'}}))]})};
 const result=await (await spotifyRoute(req('/api/spotify/likes'),f)).json();assert.equal(result.items.length,1);assert.equal(result.limit,20);assert.equal(result.items[0].name.length,180);assert.deepEqual(Object.keys(result.items[0]),['id','name','artists','url']);assert.ok(!JSON.stringify(result).includes('TEST-ACCESS'));
 f.fetcher=async()=>new Response(null,{status:429,headers:{'Retry-After':'9000'}});await assert.rejects(spotifyRoute(req('/api/spotify/likes'),f),e=>e.status===429&&e.retryAfter===3600);
 for(const malformed of [Response.json({}),new Response('invalid JSON')]){
  f.fetcher=async()=>malformed;await assert.rejects(spotifyRoute(req('/api/spotify/likes'),f),e=>e.status===502&&e.message==='spotify_library_unavailable');
 }
 f.fetcher=async()=>new Response(null,{status:403});await assert.rejects(spotifyRoute(req('/api/spotify/likes'),f),e=>e.status===403&&e.message==='spotify_library_forbidden');
 f.fetcher=async()=>new Response(null,{status:401});await assert.rejects(spotifyRoute(req('/api/spotify/likes'),f),e=>e.status===401);assert.ok(cookies.every(n=>f.context.jar.get(n)===''));
});
test('Spotify cancellation and disconnect do not fetch or retain access',async()=>{
 const f=fixture(),url=await connect(f);const cancelled=await spotifyRoute(req('/spotify?state='+url.searchParams.get('state')+'&error=access_denied'),f);
 assert.equal(cancelled.status,303);assert.equal(cancelled.headers.get('Location'),origin+'/?salon=music&spotify=cancelled#table-ronde');assert.equal(f.calls.length,0);
 assert.equal((await spotifyRoute(req('/api/spotify/disconnect','POST'),f)).status,200);assert.ok(cookies.every(n=>f.context.jar.get(n)===''));
});

test('Spotify requests use Pages-compatible manual redirects and never follow a redirected exchange or library read',async()=>{
 const f=fixture(),u=await connect(f),seen=[];
 f.fetcher=async(url,init)=>{assert.equal(init.redirect,'manual');seen.push(url);return Response.redirect('https://elsewhere.invalid/')};
 await assert.rejects(spotifyRoute(req('/spotify?state='+u.searchParams.get('state')+'&code=fixture'),f),/spotify_connection_failed/);
 assert.equal(f.context.jar.get(cookies[1]),'');
 f.context.jar.set(cookies[1],await sealSpotify(secret,{kind:'access',user:'member',session:'session',token:'fake',expires:Date.now()+60000}));
 await assert.rejects(spotifyRoute(req('/api/spotify/likes'),f),/spotify_library_unavailable/);
 assert.deepEqual(seen,['https://accounts.spotify.com/api/token','https://api.spotify.com/v1/me/tracks?limit=20&offset=0']);
 f.fetcher=async()=>{throw Error('private upstream details')};await assert.rejects(spotifyRoute(req('/api/spotify/likes'),f),/spotify_library_unavailable/);
});
test('failed browser return offers a safe exit without echoing provider parameters',async()=>{
 const r=spotifyCallbackFailure(Error('private callback details'));assert.equal(r.status,503);assert.match(r.headers.get('Content-Type'),/text\/html/);const body=await r.text();assert.match(body,/Revenir aux salons/);assert.doesNotMatch(body,/private callback details/);
});

test('Spotify reads one page and never follows pagination beyond twenty likes',async()=>{
 const f=fixture();f.context.jar.set(cookies[1],await sealSpotify(secret,{kind:'access',user:'member',session:'session',token:'fake',expires:Date.now()+60000}));
 const urls=[];
 f.fetcher=async url=>{
  urls.push(url);
  const items=Array.from({length:25},(_,i)=>({track:{id:String(i).padStart(22,'0'),name:'Titre '+i}}));
  return Response.json({items,total:500,next:'https://elsewhere.invalid/next'});
 };
 const data=await (await spotifyRoute(req('/api/spotify/likes'),f)).json();
 assert.deepEqual(urls,['https://api.spotify.com/v1/me/tracks?limit=20&offset=0']);
 assert.equal(data.items.length,20);assert.equal(data.items.at(-1).name,'Titre 19');
});

test('Spotify popup returns only a one-attempt signal after validated OAuth state',async()=>{
 const channel='b'.repeat(32);
 for(const result of ['return','cancelled','failed']){
  const f=fixture();
  const response=await spotifyRoute(req('/api/spotify/connect','POST',{'X-Momento-Spotify-Window':channel}),f);
  const target=new URL((await response.json()).url);
  assert.equal(target.href.includes(channel),false);
  if(result==='failed')f.fetcher=async()=>new Response(null,{status:500});
  const state=target.searchParams.get('state'),query=result==='cancelled'?'error=access_denied':'code=test-only';
  const callback=await spotifyRoute(req('/spotify?state='+state+'&'+query+'&channel=ignored'),f);
  assert.equal(callback.headers.get('Location'),origin+'/spotify-return#'+channel+'.'+result);
  assert.equal(callback.status,303);assert.match(callback.headers.get('Cache-Control'),/no-store/);
  assert.equal(Boolean(f.context.jar.get(cookies[1])),result==='return');
 }
 await assert.rejects(spotifyRoute(req('/api/spotify/connect','POST',{'X-Momento-Spotify-Window':'https://elsewhere.invalid'}),fixture()),/spotify_invalid_window/);
});

test('duet selections are scoped to active opposite seats, fresh Spotify likes and the exact ticket',async()=>{
 const ticket=crypto.randomUUID(),visit=crypto.randomUUID(),f=fixture();
 const id='A'.repeat(22),artist='B'.repeat(22);
 let host=true,closed=false;
 f.readJSON=r=>r.json();
 f.context.supabase={rpc:async(name,args)=>{
  assert.equal(name,'device_check');assert.equal(args.p_action,'state');assert.equal(args.p_visit,visit);
  return {data:closed?null:{ticket:args.p_ticket,host,remaining:30000,mode:'audio'}};
 }};
 f.context.jar.set(cookies[1],await sealSpotify(secret,{kind:'access',user:'member',session:'session',token:'fake',expires:Date.now()+60000}));
 f.fetcher=async()=>Response.json({items:[{track:{id,name:'Choix',artists:[{name:'Nom',id:artist}]}},{track:{id:'Z'.repeat(22),name:'Privé'}}]});
 const post=(path,body)=>spotifyRoute(new Request(origin+'/api/spotify/'+path,{method:'POST',
  headers:{Origin:origin,'X-Momento-Request':'1'},body:JSON.stringify({ticket,visit,...body})}),f);
 await assert.rejects(post('share',{ids:[id,id]}),/invalid_request/);
 await assert.rejects(post('share',{ids:['C'.repeat(22)]}),/spotify_selection_changed/);
 const {value}=await (await post('share',{ids:[id]})).json();
 assert.ok(!value.includes('Choix'));
 await assert.rejects(post('receive',{value}),/pair_closed/);
 host=false;f.context.jar.clear();
 const {items}=await (await post('receive',{value})).json();
 assert.deepEqual(items.map(t=>t.id),[id]);
 assert.deepEqual(items[0].artistIds,[artist]);
 await assert.rejects(post('receive',{value,ticket:crypto.randomUUID()}),/pair_closed/);
 await assert.rejects(post('receive',{value:'x'+value}),/pair_closed/);
 closed=true;
 await assert.rejects(post('receive',{value}),/pair_closed/);
});
