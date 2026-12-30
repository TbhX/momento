import {accountFailure,serverRPC,usesSupabaseData} from './supabase-server.mjs';

const catalog={
 entry:['Une entrée',99],entries:['Trois entrées',249],video:['Accès privé',190],
 host20:['Salon · 20 places',690],host50:['Salon · 50 places',1290],host100:['Salon · 100 places',2490],
 week:['Premium · 7 jours',390],month:['Premium mensuel',990,'month'],year:['Premium annuel',6990,'year']
};
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const sessionId=/^cs_test_[a-zA-Z0-9]+$/;
export function checkoutReady(env){
 return usesSupabaseData(env)&&env.STRIPE_SANDBOX_ENABLED==='true'&&
  /^rk_test_[A-Za-z0-9]{16,}$/.test(env.STRIPE_SANDBOX_KEY)&&
  /^pk_test_[A-Za-z0-9]{16,}$/.test(env.STRIPE_SANDBOX_PUBLIC)&&
  /^whsec_[A-Za-z0-9]{16,}$/.test(env.STRIPE_SANDBOX_SIGNING);
}
async function receipt(env,action,id,actor,sku=null,cents=null,session=null,event=null){
 const row=await serverRPC(env,'server_checkout_sandbox',{p_action:action,p_order:id,p_actor:actor,
  p_sku:sku,p_cents:cents,p_session:session,p_event:event});
 if(!row)throw accountFailure('checkout_unavailable',409);
 return row;
}
async function stripe(env,path,body,id){
 const headers={Authorization:'Bearer '+env.STRIPE_SANDBOX_KEY,'Stripe-Version':'2026-12-16.endive'};
 if(id)headers['Idempotency-Key']='momento-sandbox-'+id;
 const response=await fetch('https://api.stripe.com/v1/checkout/sessions'+path,
  {method:body?'POST':'GET',headers,body,redirect:'error',signal:AbortSignal.timeout(12000)});
 if(!response.ok)throw accountFailure('checkout_unavailable');
 return response.json();
}
function matches(s,id,sku){
 if(!Object.hasOwn(catalog,sku))return false;
 const [,cents,interval]=catalog[sku];
 return s.livemode===false&&sessionId.test(s.id)&&s.metadata?.momento_sandbox===id&&s.metadata.sku===sku&&
  s.amount_total===cents&&s.currency==='eur'&&s.mode===(interval?'subscription':'payment');
}
export async function sandboxCheckout(env,client,actor,input){
 if(!checkoutReady(env))throw accountFailure('feature_not_ready',404);
 const {data,error}=await client.rpc('admin_test_access',{});
 if(error||data!==true)throw accountFailure('admin_required',403);
 const {action,id,sku}=input;
 if(!uuid.test(id)||typeof id!=='string')throw accountFailure('invalid_request',400);
 if(action==='status')return receipt(env,'status',id,actor);
 if(action!=='start'||typeof sku!=='string'||!Object.hasOwn(catalog,sku)||input.consent!==true||
    Object.keys(input).some(k=>!['action','id','sku','consent'].includes(k)))throw accountFailure('invalid_request',400);
 const [name,cents,interval]=catalog[sku];
 await receipt(env,'reserve',id,actor,sku,cents);
 const body=new URLSearchParams({mode:interval?'subscription':'payment',ui_mode:'embedded_page',
  redirect_on_completion:'never','payment_method_types[0]':'card',locale:'fr',
  'metadata[momento_sandbox]':id,'metadata[sku]':sku,
  'line_items[0][price_data][product_data][name]':'Momento · Test · '+name,
  'line_items[0][price_data][unit_amount]':String(cents),'line_items[0][price_data][currency]':'eur',
  'line_items[0][quantity]':'1'});
 if(interval)body.set('line_items[0][price_data][recurring][interval]',interval);
 const session=await stripe(env,'',body,id);
 if(!matches(session,id,sku)||session.status!=='open'||!session.client_secret?.startsWith(session.id+'_secret_'))
  throw accountFailure('checkout_unavailable');
 await receipt(env,'attach',id,actor,sku,cents,session.id);
 return {publicKey:env.STRIPE_SANDBOX_PUBLIC,clientSecret:session.client_secret};
}

async function verifiedEvent(request,secret){
 const parts=(request.headers.get('Stripe-Signature')||'').split(',');
 const stamp=parts.find(p=>p.startsWith('t='))?.slice(2);
 if(!/^\d{10}$/.test(stamp)||Math.abs(Date.now()/1000-Number(stamp))>300||!request.body)return null;
 const chunks=[];let size=0;
 for await(const part of request.body){
  size+=part.length;if(size>131072)return null;
  chunks.push(part);
 }
 const enc=new TextEncoder(),prefix=enc.encode(stamp+'.'),bytes=new Uint8Array(prefix.length+size);
 bytes.set(prefix);let pos=prefix.length;
 for(const chunk of chunks){bytes.set(chunk,pos);pos+=chunk.length}
 const key=await crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['verify']);
 for(const entry of parts.filter(p=>/^v1=[a-f0-9]{64}$/.test(p)).slice(0,4)){
  const signature=Uint8Array.from(entry.slice(3).match(/../g),pair=>parseInt(pair,16));
  if(await crypto.subtle.verify('HMAC',key,signature,bytes))
   return JSON.parse(new TextDecoder().decode(bytes.subarray(prefix.length)));
 }
 return null;
}
export async function sandboxWebhook(request,env){
 const reply=status=>new Response(null,{status});
 if(!checkoutReady(env)||new URL(request.url).origin!==env.MOMENTO_APP_ORIGIN)return reply(404);
 if(request.method!=='POST')return reply(405);
 try{
  const event=await verifiedEvent(request,env.STRIPE_SANDBOX_SIGNING);
  if(!event||event.livemode!==false||!/^evt_[a-zA-Z0-9]+$/.test(event.id))return reply(400);
  if(event.type!=='checkout.session.completed')return reply(204);
  const object=event.data.object,id=object.metadata?.momento_sandbox,sku=object.metadata?.sku;
  if(!id)return reply(204);
  if(!uuid.test(id)||!matches(object,id,sku))return reply(400);
  const s=await stripe(env,'/'+object.id+'?expand[]=line_items');
  const items=s.line_items,line=items?.data?.[0];
  if(s.id!==object.id||!matches(s,id,sku)||s.status!=='complete'||s.payment_status!=='paid'||
    items?.has_more!==false||items.data.length!==1||line.quantity!==1||line.price?.currency!=='eur'||
    line.price.unit_amount!==s.amount_total||line.price.recurring?.interval!==catalog[sku][2])return reply(400);
  await receipt(env,'confirm',id,null,sku,s.amount_total,s.id,event.id);
  return reply(204);
 }catch{return reply(503)}
}
