import {accountFailure} from './supabase-server.mjs';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const knownErrors={registration_required:403,peer_unavailable:403,request_unavailable:409,request_cooldown:429,invitation_limit:409,rate_limit:429,invalid_request:400,admissions_disabled:503,room_unavailable:409,media_mode_unavailable:409,age_not_eligible:403,already_in_room:409,already_in_private_call:409,room_full:409,daily_limit_reached:403,request_conflict:409};
async function rpc(client,name,args={}){
 const {data,error}=await client.rpc(name,args);
 if(error)throw accountFailure(Object.hasOwn(knownErrors,error.message)?error.message:'community_unavailable',knownErrors[error.message]??503);
 return data;
}
function mutation(request,origin){
 if(request.method!=='POST')throw accountFailure('method_not_allowed',405);
 if(request.headers.get('Origin')!==origin||request.headers.get('X-Momento-Request')!=='1'||request.headers.get('Sec-Fetch-Site')==='cross-site')throw accountFailure('invalid_origin',403);
}
function identifier(value){if(typeof value!=='string'||!UUID.test(value))throw accountFailure('invalid_request',400);return value;}
export function communityPageArguments(params){
 const allowed=['kind','q','theme','city','profession','minAge','maxAge','mode','available','eligible','direction','after','afterId'];
 for(const key of params.keys())if(!allowed.includes(key)||params.getAll(key).length!==1)throw accountFailure('invalid_request',400);
 const kind=params.get('kind');if(!['rooms','friends','requests','invitations'].includes(kind))throw accountFailure('invalid_request',400);
 const filters={};for(const [key,max] of Object.entries({q:60,theme:50,city:100,profession:120,mode:5,direction:8})){
  const value=params.get(key);if(value!==null){if(value.length>max)throw accountFailure('invalid_request',400);filters[key]=value.trim()}
 }
 if(filters.mode&&!['audio','video'].includes(filters.mode)||filters.direction&&!['incoming','outgoing'].includes(filters.direction))throw accountFailure('invalid_request',400);
 for(const key of ['minAge','maxAge'])if(params.has(key)){
  const value=params.get(key);if(!/^\d{2,3}$/.test(value)||Number(value)<18||Number(value)>100)throw accountFailure('invalid_request',400);filters[key]=Number(value);
 }
 if((filters.minAge??18)>(filters.maxAge??100))throw accountFailure('invalid_request',400);
 for(const key of ['eligible','available'])if(params.has(key)){
  const value=params.get(key);if(!['true','false'].includes(value))throw accountFailure('invalid_request',400);filters[key]=value==='true';
 }
 const after=params.get('after'),id=params.get('afterId');
 if((after===null)!==(id===null)||after!==null&&(after.length>64||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(after)||!Number.isFinite(Date.parse(after))))throw accountFailure('invalid_request',400);
 return{p_kind:kind,p_filters:filters,p_after:after,p_after_id:id===null?null:identifier(id)};
}
export async function supabaseCommunityAPI(request,env,{context,origin,readJSON}){
 const path=new URL(request.url).pathname.slice('/api/service'.length);
 if(path==='/community/circles'){
  mutation(request,origin);
  const body=await readJSON(request,1024);
  const {action,visit,lat,lon,radius,capacity,id=null}=body||{};
  if(!body||Object.keys(body).some(k=>!['action','visit','lat','lon','radius','capacity','id'].includes(k))
   ||!['list','create','join','renew','leave'].includes(action)
   ||!Number.isInteger(lat)||lat<4120||lat>5120||!Number.isInteger(lon)||lon< -550||lon>980
   ||![5,20,100].includes(radius)||![20,50,100].includes(capacity)
   ||(['join','renew'].includes(action)?!Number.isInteger(id)||id<1||id>2147483647:id!==null))throw accountFailure('invalid_request',400);
  const data=await rpc(context.supabase,'map_circle',{p_action:action,p_visit:identifier(visit),p_lat:lat,p_lon:lon,p_radius:radius,p_capacity:capacity,p_id:id});
  return Response.json(data,{headers:{'Cache-Control':'private, no-store'}});
 }
 if(path==='/community/device-check'){
  mutation(request,origin);
  const body=await readJSON(request,34000);
  const {action,visit,ticket=null,value=null}=body;
  if(Object.keys(body).some(k=>!['action','visit','ticket','value'].includes(k))
   ||(action==='discover'?ticket!==null:typeof ticket!=='string'||!UUID.test(ticket))
   ||!['discover','ack','state','ready','offer','answer','leave','like','extend','accept','decline'].includes(action)
   ||(action==='ready'?!['audio','video'].includes(value):['offer','answer'].includes(action)
    ?typeof value!=='string'||!/^[A-Za-z0-9+/=]{48,32768}$/.test(value):value!==null))throw accountFailure('invalid_request',400);
  const result=await rpc(context.supabase,'device_check',{p_action:action,p_visit:identifier(visit),p_ticket:ticket,p_value:value});
  const headers={'Cache-Control':'private, no-store'};
  if(!result)return Response.json({closed:true},{headers});
  const {peer,mode,remaining,signal}=result;
  if(!UUID.test(result.ticket)||typeof result.host!=='boolean'||typeof peer!=='string'||![null,'video','audio'].includes(mode)
   ||!Number.isInteger(remaining)||remaining<0||remaining>480000
   ||!(signal===null||typeof signal==='string'&&signal.length<=32768))throw accountFailure('community_unavailable',503);
  return Response.json({ticket:result.ticket,host:result.host,peer,mode,remaining,signal,
   liked:result.liked===true,match:result.match===true,
   extra:['sent','received','ended','extended'].includes(result.extra)?result.extra:'none'},{headers});
 }
 if(path==='/community/lobby'){
  mutation(request,origin);
  const body=await readJSON(request);
  if(body?.theme==='nearby'&&Object.hasOwn(body,'hub')){
   if(Object.keys(body).some(k=>!['theme','action','visit','hub','radius','capacity'].includes(k))||
      !Number.isInteger(body.hub)||body.hub<1||body.hub>46||![5,20,100].includes(body.radius)||
      !['join','renew','leave'].includes(body.action))throw accountFailure('invalid_request',400);
   if(Object.hasOwn(body,'capacity')){
    if(![20,50,100].includes(body.capacity))throw accountFailure('invalid_request',400);
    return Response.json(await rpc(context.supabase,'zone_table_action',{p_action:body.action,p_visit:identifier(body.visit),p_hub:body.hub,p_radius:body.radius,p_capacity:body.capacity}));
   }
   return Response.json(await rpc(context.supabase,'radar_action',{p_action:body.action,p_visit:identifier(body.visit),p_hub:body.hub,p_radius:body.radius}));
  }
  if(!body||Object.keys(body).some(k=>!['theme','action','visit','capacity','number','picks'].includes(k))||!['join','renew','leave','list'].includes(body.action)||
   !['music','nearby','culture','travel','astrology','sport','profession','random'].includes(body.theme))throw accountFailure('invalid_request',400);
  const {capacity=20,number=0}=body;
  if(![20,50,100].includes(capacity)||!Number.isInteger(number)||number<0||number>2147483647)throw accountFailure('invalid_request',400);
  const args={p_theme:body.theme,p_action:body.action,p_visit:identifier(body.visit),p_capacity:capacity,p_number:number};
  if(Object.hasOwn(body,'picks')){
   const {picks}=body;
   if(!['join','renew'].includes(body.action)||!Array.isArray(picks)||picks.length>24||
    picks.some(k=>typeof k!=='string'||k.length>103||!/^(?:[a-z][0-9]{1,2}|[nv][A-Z]{2}|in:[a-zA-Z0-9][a-zA-Z0-9-]{2,99})$/.test(k)))
    throw accountFailure('invalid_request',400);
   return Response.json(await rpc(context.supabase,'theme_picks_action',{...args,p_picks:picks}));
  }
  return Response.json(await rpc(context.supabase,'theme_tables_action',args));
 }
 if(path==='/community/seats'){
  if(request.method!=='GET')throw accountFailure('method_not_allowed',405);
  const params=new URL(request.url).searchParams;
  if([...params.keys()].some(k=>k!=='rooms')||params.getAll('rooms').length!==1)throw accountFailure('invalid_request',400);
  const rooms=params.get('rooms').split(',');if(rooms.length<1||rooms.length>12)throw accountFailure('invalid_request',400);
  rooms.forEach(identifier);
  return Response.json({items:await rpc(context.supabase,'room_seat_snapshots',{p_rooms:[...new Set(rooms)]})});
 }
 if(path==='/community/overview'||path==='/community/page'){
  if(request.method!=='GET')throw accountFailure('method_not_allowed',405);
  if(path==='/community/page')return Response.json(await rpc(context.supabase,'community_page',communityPageArguments(new URL(request.url).searchParams)));
  const value=await rpc(context.supabase,'community_overview');
  return Response.json({...value,admissionsEnabled:value.admissionsEnabled===true&&env.LIVE_EVENTS_ENABLED==='true'&&env.VIDEO_VALIDATED==='true'&&env.LEGAL_VALIDATED==='true',callsEnabled:false});
 }
 if(path==='/community'){
  if(request.method!=='GET')throw accountFailure('method_not_allowed',405);
  const value=await rpc(context.supabase,'community_snapshot');
  return Response.json({...value,admissionsEnabled:value.admissionsEnabled===true&&env.LIVE_EVENTS_ENABLED==='true'&&env.VIDEO_VALIDATED==='true'&&env.LEGAL_VALIDATED==='true',callsEnabled:false});
 }
 const preview=path.match(/^\/rooms\/([0-9a-f-]+)\/preview$/i);
 if(preview){
  if(request.method!=='GET')throw accountFailure('method_not_allowed',405);
  const people=await rpc(context.supabase,'room_preview',{p_room:identifier(preview[1])});
  return Response.json({people:people.map(({user_id,display_name})=>({user_id,display_name}))});
 }
 if(!['/friends/action','/invitations/action','/community/block','/rooms/enter','/rooms/leave','/rooms/heartbeat'].includes(path))return null;
 mutation(request,origin);const body=await readJSON(request);let value;
 if(path==='/friends/action')value=await rpc(context.supabase,'friend_action',{p_target:identifier(body.target),p_action:body.action});
 if(path==='/invitations/action')value=await rpc(context.supabase,'invitation_action',{p_target:identifier(body.target),p_action:body.action,p_mode:body.mode??'video'});
 if(path==='/community/block')value=await rpc(context.supabase,'block_peer',{p_target:identifier(body.target),p_reason:body.reason??null});
 if(path==='/rooms/enter'){
  if(env.LIVE_EVENTS_ENABLED!=='true'||env.VIDEO_VALIDATED!=='true'||env.LEGAL_VALIDATED!=='true')throw accountFailure('admissions_disabled',503);
  value=await rpc(context.supabase,'enter_room',{p_room:identifier(body.room),p_mode:body.mode,p_request:identifier(body.requestId)});
 }
 if(path==='/rooms/leave'){await rpc(context.supabase,'leave_room');value={left:true};}
 if(path==='/rooms/heartbeat')value={active:await rpc(context.supabase,'heartbeat_room',{p_entry:identifier(body.entry)})};
 return Response.json(value);
}
