// Isolated pilot only. Called after external Auth, active session and MFA checks.
import {accountFailure} from '../../worker/supabase-server.mjs';

const uuid = value => typeof value === 'string' && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(value);
const message = value => typeof value === 'string' && value.trim() && !value.includes('\0') && [...value].length <= 500;
const invalid = () => { throw accountFailure('invalid_request', 400); };
const failed = () => { throw accountFailure('pilot_unavailable'); };

function parse(body, review) {
 if (review) {
  if (Object.keys(body).length !== 1 || !uuid(body.p_report)) invalid();
  return {p_report:body.p_report};
 }
 const {p_match, p_action, p_key, p_text, p_before} = body;
 if (Object.keys(body).length !== 5 || !uuid(p_match) ||
     !['allow','withdraw','send','read','export','erase','report'].includes(p_action)) invalid();
 if (['send','erase','report'].includes(p_action) ? !uuid(p_key) : p_key !== null) invalid();
 if (p_action === 'send' ? !message(p_text) : p_text !== null) invalid();
 if (p_before !== null && (!['read','export'].includes(p_action) || !uuid(p_before))) invalid();
 return {p_match, p_action, p_key, p_text, p_before};
}

// Never proxy arbitrary PostgREST fields (sender, request key, moderation details).
function project(data, action) {
 if (action === 'review') {
  if (data?.erased === true && !Object.hasOwn(data,'content')) return {erased:true};
  if (message(data?.content) && !Object.hasOwn(data,'erased')) return {content:data.content};
  return failed();
 }
 if (action === 'erase') return data?.erased === true ? {erased:true} : failed();
 if (action === 'report') return data?.reported === true && data.blocked === true ? {reported:true,blocked:true} : failed();
 const own = action === 'export';
 if (!own) {
  if (data?.enabled === false) return {enabled:false};
  if (data?.enabled !== true || action === 'withdraw') return failed();
  if (action === 'allow') return {enabled:true};
  if (action === 'send') return uuid(data.id) ? {enabled:true,id:data.id} : failed();
 }
 if (!Array.isArray(data?.items) || data.items.length > 12) return failed();
 const seen = new Set();
 const items = data.items.map(item => {
  if (!uuid(item?.id) || seen.has(item.id) || !message(item.content) ||
      typeof item.sent_at !== 'string' || !Number.isFinite(Date.parse(item.sent_at)) ||
      (!own && typeof item.mine !== 'boolean')) failed();
  seen.add(item.id);
  const note = {id:item.id,content:item.content,sent_at:new Date(item.sent_at).toISOString()};
  return own ? note : {...note,mine:item.mine};
 });
 return own ? {items} : {enabled:true,items};
}

export async function notesService(request, {supabase,origin,readJSON}) {
 const url = new URL(request.url);
 const review = url.pathname === '/api/service/pilot-notes/review';
 if (!review && url.pathname !== '/api/service/pilot-notes') return null;
 if (url.search) invalid();
 if (request.method !== 'POST') throw accountFailure('method_not_allowed',405);
 if (!origin || url.origin !== origin || request.headers.get('Origin') !== origin ||
     request.headers.get('X-Momento-Request') !== '1' || request.headers.get('Sec-Fetch-Site') === 'cross-site')
  throw accountFailure('invalid_origin',403);
 const args = parse(await readJSON(request,4096),review);
 const {data,error} = await supabase.rpc(review ? 'pilot_review_note' : 'pilot_match_notes',args);
 if (error) {
  const status = new Map([['registration_required',403],['unavailable',403],['rate_limit',429],
   ['invalid_request',400],['request_conflict',409]]).get(error.message);
  if (!status) failed();
  throw accountFailure(error.message,status);
 }
 return Response.json(project(data,review ? 'review' : args.p_action),{headers:{'Cache-Control':'private, no-store'}});
}
