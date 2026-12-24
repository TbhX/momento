// Only the isolated pilot entry point installs this adapter. No production binding.
import {withExternalAuth} from '../../worker/external-auth.mjs';
import {accountFailure} from '../../worker/supabase-server.mjs';
import {notesService} from './notes-worker.mjs';

const uuid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
const fail=()=>{throw accountFailure('pilot_unavailable',503)};
function receipt(value,expected,action){
 if(value?.mediaEnabled!==false)return fail();
 const {state,encounterId,selfReady,bothReady,endsAt}=value;
 if(state==='unavailable'||state==='closed')return {state,mediaEnabled:false};
 if(action==='leave'||!['waiting','ready'].includes(state)||typeof encounterId!=='string'||!uuid.test(encounterId)
   ||(expected && expected!==encounterId)||typeof selfReady!=='boolean'||typeof bothReady!=='boolean'
   ||(bothReady&&!selfReady)||(state==='ready'&&!bothReady)
   ||typeof endsAt!=='string'||!Number.isFinite(Date.parse(endsAt)))return fail();
 return {state,encounterId,selfReady,bothReady,endsAt:new Date(endsAt).toISOString(),mediaEnabled:false};
}

export async function audioService(request,{supabase,origin,readJSON}){
 const url=new URL(request.url);
 if(!url.pathname.startsWith('/api/service/pilot-audio/'))return null;
 const [room,kind,encounter,...rest]=url.pathname.slice('/api/service/pilot-audio/'.length).split('/');
 if(!uuid.test(room)||url.search||rest.length||(kind!==undefined&&(kind!=='music'||!uuid.test(encounter||''))))throw accountFailure('invalid_request',400);
 if(kind==='music'){
  if(request.method!=='GET')throw accountFailure('method_not_allowed',405);
  const {data,error}=await supabase.rpc('pilot_music_common',{p_room:room,p_expected:encounter});
  if(error){if(error.message==='registration_required')throw accountFailure('registration_required',403);if(error.message==='rate_limit')throw accountFailure('rate_limit',429);return fail()}
  let result=null;
  if(data!==null){
   const {catalogVersion,commonSlots}=data||{};
   if(catalogVersion!==1||!Array.isArray(commonSlots)||commonSlots.length>20||new Set(commonSlots).size!==commonSlots.length||commonSlots.some(n=>!Number.isInteger(n)||n<0||n>19))return fail();
   result={catalogVersion,commonSlots};
  }
  return Response.json(result,{headers:{'Cache-Control':'private, no-store'}});
 }
 let action='state',expected=null;
 if(request.method==='POST'){
  if(request.headers.get('Origin')!==origin||request.headers.get('X-Momento-Request')!=='1'
    ||request.headers.get('Sec-Fetch-Site')==='cross-site')throw accountFailure('invalid_origin',403);
  const body=await readJSON(request,512);
  if(body?.action==='check-in'){
   const {genders,intentions,minAge,maxAge}=body;
   const list=(items,allowed)=>Array.isArray(items)&&items.length>0&&items.length<=allowed.length
    &&new Set(items).size===items.length&&items.every(item=>allowed.includes(item));
   if(Object.keys(body).length!==5||!list(genders,['woman','man','nonbinary','other','unspecified'])
    ||!list(intentions,['love','friendship'])||!Number.isInteger(minAge)||!Number.isInteger(maxAge)
    ||minAge<18||maxAge>100||minAge>maxAge)throw accountFailure('invalid_request',400);
   const {data,error}=await supabase.rpc('pilot_check_in',{
    p_room:room,p_genders:genders,p_intentions:intentions,p_min:minAge,p_max:maxAge
   });
   if(error?.message==='rate_limit')throw accountFailure('rate_limit',429);
   if(error||typeof data!=='boolean')return fail();
   if(!data)throw accountFailure('presence_required',409);
   return Response.json({checkedIn:true,mediaEnabled:false},{headers:{'Cache-Control':'private, no-store'}});
  }
  if(Object.keys(body).length!==2||!['prepare','heartbeat','leave'].includes(body.action)
     ||typeof body.expected!=='string'||!uuid.test(body.expected))throw accountFailure('invalid_request',400);
  ({action,expected}=body);
 }else if(request.method!=='GET')throw accountFailure('method_not_allowed',405);
 const {data,error}=await supabase.rpc('pilot_audio_turn',{p_room:room,p_action:action,p_expected:expected});
 if(error){
  const statuses=new Map([['registration_required',403],['rate_limit',429],['invalid_request',400],
   ['preparation_required',409],['participant_session_changed',409],['presence_required',409]]);
  if(!statuses.has(error.message))return fail();
  throw accountFailure(error.message,statuses.get(error.message));
 }
 return Response.json(receipt(data,expected,action),{headers:{'Cache-Control':'private, no-store'}});
}

async function memberService(request, context){
 return await audioService(request,context) ?? notesService(request,context);
}
export const pilotWorker=withExternalAuth({fetch:()=>new Response(null,{status:404})},{memberService});
