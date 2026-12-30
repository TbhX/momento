import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {checkoutReady,sandboxCheckout,sandboxWebhook} from '../worker/checkout-sandbox.mjs';
import {hardenResponse} from '../worker/security-headers.mjs';
const suffix='fixture'.repeat(4);
const env={SUPABASE_URL:'https://example.invalid',SUPABASE_DATA_ENABLED:'true',SUPABASE_SECRET_KEY:'sb_secret_'+suffix,
 MOMENTO_APP_ORIGIN:'https://app.invalid',STRIPE_SANDBOX_ENABLED:'true',STRIPE_SANDBOX_KEY:'rk_test_'+suffix,
 STRIPE_SANDBOX_PUBLIC:'pk_test_'+suffix,STRIPE_SANDBOX_SIGNING:'whsec_'+suffix};
const actor=crypto.randomUUID(),id=crypto.randomUUID(),input={action:'start',id,sku:'entry',consent:true};
const admin={rpc:async name=>({data:name==='admin_test_access'})};
const session={id:'cs_test_fixture',client_secret:'cs_test_fixture_secret_x',livemode:false,metadata:{momento_sandbox:id,sku:'entry'},
 status:'open',currency:'eur',amount_total:99,mode:'payment'};
test('sandbox disabled by default, denies live keys, fake prices, non-admin and foreign shells',async()=>{
 const off={...env,STRIPE_SANDBOX_KEY:'rk_live_'+suffix};
 assert.equal(checkoutReady(off),false);
 const policy=(e,url)=>hardenResponse(new Response('',{headers:{'Content-Type':'text/html'}}),new Request(url),e).headers.get('Content-Security-Policy');
 assert.doesNotMatch(policy(off,env.MOMENTO_APP_ORIGIN),/stripe/);
 assert.doesNotMatch(policy(env,'https://other.invalid'),/stripe/);
 assert.match(policy(env,env.MOMENTO_APP_ORIGIN),/https:\/\/js.stripe.com/);
 await assert.rejects(sandboxCheckout(off,admin,actor,input),/feature_not_ready/);
 await assert.rejects(sandboxCheckout(env,{rpc:async()=>({data:false})},actor,input),/admin_required/);
 await assert.rejects(sandboxCheckout(env,admin,actor,{...input,amount:1}),/invalid_request/);
});
test('server sets price and binds session; only verified paid sandbox events confirm',async t=>{
 const writes=[];let total=99;
 t.mock.method(globalThis,'fetch',async(url,init)=>{
  if(String(url).includes('/rpc/server_checkout_sandbox')){
   writes.push(JSON.parse(init.body));return Response.json({sku:'entry',cents:99,confirmed:false});
  }
  assert.ok(String(url).startsWith('https://api.stripe.com/v1/checkout/sessions'));
  if(init.method==='POST'){
   assert.equal(init.body.get('line_items[0][price_data][unit_amount]'),'99');
   assert.equal(init.body.get('redirect_on_completion'),'never');
   assert.equal(init.headers['Idempotency-Key'],'momento-sandbox-'+id);
   return Response.json(session);
  }
  return Response.json({...session,status:'complete',payment_status:'paid',amount_total:total,
   line_items:{has_more:false,data:[{quantity:1,price:{unit_amount:99,currency:'eur'}}]}});
 });
 const result=await sandboxCheckout(env,admin,actor,input);
 assert.deepEqual(result,{publicKey:env.STRIPE_SANDBOX_PUBLIC,clientSecret:session.client_secret});
 assert.deepEqual(writes.map(x=>x.p_action),['reserve','attach']);
 assert.ok(writes.every(x=>x.p_actor===actor));
 const hook=async({age=0,live=false,tamper=false}={})=>{
  const stamp=Math.floor(Date.now()/1000)-age;
  const body=JSON.stringify({id:'evt_fixture',type:'checkout.session.completed',livemode:live,data:{object:session}});
  const sig=createHmac('sha256',env.STRIPE_SANDBOX_SIGNING).update(stamp+'.'+body).digest('hex');
  return (await sandboxWebhook(new Request(env.MOMENTO_APP_ORIGIN+'/api/stripe/sandbox-hook',
   {method:'POST',headers:{'Stripe-Signature':'t='+stamp+',v1='+sig},body:body+(tamper?' ':'')}),env)).status;
 };
 for(const options of [{age:601},{live:true},{tamper:true}])assert.equal(await hook(options),400);
 total=1;assert.equal(await hook(),400);assert.equal(writes.length,2);
 total=99;assert.equal(await hook(),204);assert.equal(writes[2].p_action,'confirm');
 assert.equal(writes[2].p_session,session.id);
});
