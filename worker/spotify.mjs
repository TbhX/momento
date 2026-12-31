// Optional, short-lived Spotify library import. Tokens never enter page JavaScript.
export const SPOTIFY_COOKIES=['__Host-momento-spotify-flow','__Host-momento-spotify'];
const client='93613b73b6ec47f2a1da346b55dd5890';
const fail=(code,status=400)=>Object.assign(Error(code),{momentoAuthError:true,status});
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const bytes=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
async function key(secret){if(typeof secret!=='string'||secret.length<32)throw fail('spotify_unavailable',503);return crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',new TextEncoder().encode('momento:spotify:v1:'+secret)),{name:'AES-GCM'},false,['encrypt','decrypt'])}
export async function sealSpotify(secret,data){const iv=crypto.getRandomValues(new Uint8Array(12));return b64(iv)+'.'+b64(await crypto.subtle.encrypt({name:'AES-GCM',iv},await key(secret),new TextEncoder().encode(JSON.stringify(data))))}
export async function readSpotify(secret,value,user,session,now=Date.now(),max=3800){try{if(typeof value!=='string'||value.length>max)throw 0;const parts=value.split('.');if(parts.length!==2)throw 0;const [iv,body]=parts;const record=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(iv)},await key(secret),bytes(body))));if(record.user!==user||record.session!==session||!Number.isFinite(record.expires)||record.expires<=now||record.expires>now+600000)throw 0;return record}catch{throw fail('spotify_reconnect',401)}}
// Keep credentials on the original Spotify host on all Pages compatibility dates.
async function spotifyFetch(fetcher,url,init,failure){
 try{return await fetcher(url,{...init,redirect:'manual',signal:AbortSignal.timeout(10000)})}
 catch{throw fail(failure,502)}
}

export function spotifyCallbackFailure(error){
 const status=error?.momentoAuthError&&Number.isInteger(error.status)?error.status:503;
 const message=status===401?'Votre session a expiré. Reconnectez-vous à Momento, puis relancez Spotify depuis le salon Musique.':status===429?'Il y a eu trop de tentatives. Patientez avant de réessayer depuis le salon Musique.':status===400?'Cette invitation Spotify a expiré ou a déjà été utilisée. Relancez la connexion depuis le salon Musique.':'La connexion Spotify n’a pas abouti. Revenez dans le salon Musique pour réessayer.';
 return new Response('<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Connexion Spotify · Momento</title><style>body{margin:0;min-height:100svh;display:grid;place-items:center;background:#faf4fa;color:#423549;font:1rem/1.6 system-ui}main{max-width:28rem;padding:2rem}a{display:inline-block;padding:.65rem 1rem;background:#66436d;color:white;border-radius:1rem}</style><main><small>Momento · Salon Musique</small><h1>Connexion Spotify interrompue</h1><p>'+message+'</p><a href="/speed-dating/">Revenir aux salons</a></main></html>',{status,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store','Referrer-Policy':'no-referrer'}});
}
export async function spotifyRoute(request,{env,context,user,session,origin,limit,claim,readJSON,fetcher=fetch}){
 const url=new URL(request.url),path=url.pathname;const put=(name,value,age=600)=>context.put(name,value,{maxAge:age});const clear=()=>SPOTIFY_COOKIES.forEach(n=>put(n,'',0));
 const json=v=>Response.json(v,{headers:{'Cache-Control':'private, no-store'}});
 const redirect=(flow,result='return')=>{
  // The return target is fixed. Never relay OAuth state, code or tokens to a window.
  const path=flow.channel?'/spotify-return#'+flow.channel+'.'+result:'/?salon=music&spotify='+result+'#table-ronde';
  return new Response(null,{status:303,headers:{Location:origin+path,'Cache-Control':'private, no-store'}});
 };
 if(!session||env.SUPABASE_DATA_ENABLED!=='true')throw fail('spotify_unavailable',503);
 if(path!=='/spotify'&&request.method==='POST'&&(request.headers.get('Origin')!==origin||request.headers.get('X-Momento-Request')!=='1'))throw fail('invalid_origin',403);
 if(path==='/api/spotify/disconnect'&&request.method==='POST'){clear();return json({disconnected:true})}
 await limit(user.id);
 const redirectURI=origin+'/spotify',clientId=env.SPOTIFY_CLIENT_ID||client;
 if(path==='/api/spotify/connect'&&request.method==='POST'){
  const channel=request.headers.get('X-Momento-Spotify-Window');
  if(channel!==null&&!/^[a-f0-9]{32}$/.test(channel))throw fail('spotify_invalid_window');
  const verifier=b64(crypto.getRandomValues(new Uint8Array(32))),state=b64(crypto.getRandomValues(new Uint8Array(32))),expires=Date.now()+600000;
  put(SPOTIFY_COOKIES[0],await sealSpotify(env.AUTH_COOKIE_SECRET,{kind:'flow',user:user.id,session,verifier,state,expires,channel}));put(SPOTIFY_COOKIES[1],'',0);
  const auth=new URL('https://accounts.spotify.com/authorize');auth.search=new URLSearchParams({client_id:clientId,response_type:'code',redirect_uri:redirectURI,scope:'user-library-read',state,code_challenge_method:'S256',code_challenge:b64(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier)))}).toString();return json({url:auth.href});
 }
 if(path==='/spotify'&&request.method==='GET'){
  const flow=await readSpotify(env.AUTH_COOKIE_SECRET,context.jar.get(SPOTIFY_COOKIES[0]),user.id,session);put(SPOTIFY_COOKIES[0],'',0);
  if(flow.kind!=='flow'||!/^[A-Za-z0-9_-]{43}$/.test(flow.state)||!/^[A-Za-z0-9_-]{43}$/.test(flow.verifier))throw fail('spotify_invalid_state',400);
  if(url.searchParams.getAll('state').length!==1||url.searchParams.get('state')!==flow.state||!await claim('auth:recovery-use:spotify:'+flow.state,flow.expires))throw fail('spotify_invalid_state',400);
  if(url.searchParams.has('error'))return redirect(flow,'cancelled');
  const code=url.searchParams.get('code');if(url.searchParams.getAll('code').length!==1||!code||code.length>2048)throw fail('spotify_invalid_code',400);
  try{
   const response=await spotifyFetch(fetcher,'https://accounts.spotify.com/api/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'authorization_code',code,redirect_uri:redirectURI,client_id:clientId,code_verifier:flow.verifier})},'spotify_connection_failed');
   if(!response.ok)throw fail('spotify_connection_failed',502);const token=await response.json().catch(()=>null);if(typeof token?.access_token!=='string'||!token.access_token||token.access_token.length>1500||!String(token.scope||'').split(' ').includes('user-library-read')||!Number.isFinite(Number(token.expires_in))||Number(token.expires_in)<1)throw fail('spotify_connection_failed',502);
   const age=Math.min(600,Math.floor(Number(token.expires_in)));put(SPOTIFY_COOKIES[1],await sealSpotify(env.AUTH_COOKIE_SECRET,{kind:'access',user:user.id,session,token:token.access_token,expires:Date.now()+age*1000}),age);return redirect(flow);
  }catch(error){
   if(flow.channel&&error.message==='spotify_connection_failed')return redirect(flow,'failed');
   throw error;
  }
 }
 // The packet travels only over the private pair's negotiated channel.
 // Bind it to the original ticket and opposite seat, never a browser-provided peer.
 const share=path==='/api/spotify/share'&&request.method==='POST';
 const receive=path==='/api/spotify/receive'&&request.method==='POST';
 let packet,role,secret;
 if(share||receive){
  packet=await readJSON(request,receive?64000:2048);
  const {visit,ticket,ids,value}=packet;
  const uuid=v=>typeof v==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(v);
  if(!uuid(visit)||!uuid(ticket)||Object.keys(packet).length!==3||
   (share?(!Array.isArray(ids)||!ids.length||ids.length>20||new Set(ids).size!==ids.length||
    ids.some(id=>typeof id!=='string'||!/^[a-zA-Z0-9]{22}$/.test(id))):
    (typeof value!=='string'||value.length>63000)))throw fail('invalid_request');
  const {data,error}=await context.supabase.rpc('device_check',{p_action:'state',p_visit:visit,p_ticket:ticket,p_value:null});
  if(error||data?.ticket!==ticket||typeof data.host!=='boolean'||!['audio','video'].includes(data.mode)||
   !Number.isInteger(data.remaining)||data.remaining<=0)throw fail('spotify_pair_closed',403);
  role=data.host===share?'host':'guest';
  if(typeof env.AUTH_COOKIE_SECRET!=='string'||env.AUTH_COOKIE_SECRET.length<32)throw fail('spotify_unavailable',503);
  secret='duet:v1:'+env.AUTH_COOKIE_SECRET;
  if(receive){
   const record=await readSpotify(secret,value,ticket,role,Date.now(),63000).catch(()=>null);
   if(record?.kind!=='selection')throw fail('spotify_pair_closed',403);
   return json({items:record.items});
  }
 }
 if(share||(path==='/api/spotify/likes'&&request.method==='GET')){
  let record;try{record=await readSpotify(env.AUTH_COOKIE_SECRET,context.jar.get(SPOTIFY_COOKIES[1]),user.id,session);if(record.kind!=='access'||typeof record.token!=='string'||!record.token)throw 0}catch{clear();throw fail('spotify_reconnect',401)}
  const response=await spotifyFetch(fetcher,'https://api.spotify.com/v1/me/tracks?limit=20&offset=0',{headers:{Authorization:'Bearer '+record.token}},'spotify_library_unavailable');
  if(response.status===401){clear();throw fail('spotify_reconnect',401)}
  if(response.status===403)throw fail('spotify_library_forbidden',403);
  if(response.status===429)throw Object.assign(fail('spotify_rate_limited',429),{retryAfter:Math.min(3600,Math.max(1,Number(response.headers.get('Retry-After'))||60))});
  if(!response.ok)throw fail('spotify_library_unavailable',502);
  const data=await response.json().catch(()=>null);
  if(!Array.isArray(data?.items))throw fail('spotify_library_unavailable',502);
  const items=[],seen=new Set();
  for(const item of data.items.slice(0,20)){
   const t=item?.track;
   if(!t||typeof t.id!=='string'||!/^[A-Za-z0-9]{22}$/.test(t.id)||seen.has(t.id)||typeof t.name!=='string'||!t.name.trim())continue;
   seen.add(t.id);
   const artists=(Array.isArray(t.artists)?t.artists:[]).slice(0,5).map(a=>typeof a?.name==='string'?a.name.slice(0,80):'').filter(Boolean).join(', ');
   const artistIds=(Array.isArray(t.artists)?t.artists:[]).slice(0,5)
    .filter(a=>typeof a?.name==='string'&&a.name&&typeof a.id==='string'&&/^[a-zA-Z0-9]{22}$/.test(a.id)).map(a=>a.id);
   items.push({id:t.id,name:t.name.slice(0,180),artists,url:'https://open.spotify.com/track/'+t.id,...(artistIds.length?{artistIds}:{})});
  }
  if(share){
   const selection=items.filter(t=>packet.ids.includes(t.id));
   if(selection.length!==packet.ids.length)throw fail('spotify_selection_changed',409);
   const value=await sealSpotify(secret,{kind:'selection',user:packet.ticket,session:role,
    expires:Date.now()+30000,items:selection});
   if(value.length>63000)throw fail('spotify_selection_too_large',413);
   return json({value,items:selection});
  }
  return json({items,limit:20});
 }
 throw fail('method_not_allowed',405);
}
