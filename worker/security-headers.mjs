import {checkoutReady} from './checkout-sandbox.mjs';
/* Applied to successes and failures, including native Pages assets. */
export function hardenResponse(response,request,env={}){
 const headers=new Headers(response.headers),type=headers.get('Content-Type')||'',path=new URL(request.url).pathname;
 headers.set('X-Content-Type-Options','nosniff');headers.set('X-Frame-Options','DENY');
 headers.set('Referrer-Policy','no-referrer');headers.set('Strict-Transport-Security','max-age=31536000');
 const allowSpotify=type.includes('text/html')&&response.ok&&(/^\/(?:|index\.html|concept\/?|formules\/?|speed-dating\/?|creer-un-salon\/?|salon\/[a-f0-9-]{36}\/?)$/i.test(path));
 const allowPosition=type.includes('text/html')&&response.ok&&!path.startsWith('/api/')&&path!=='/confidentialite.html';
 headers.set('Permissions-Policy','camera=(self), microphone=(self), geolocation='+ (allowPosition?'(self)':'()') +', payment=(), usb=(), serial=(), bluetooth=(), accelerometer=(), gyroscope=(), magnetometer=(), browsing-topics=(), encrypted-media='+ (allowSpotify?'(self "https://open.spotify.com")':'()'));
 headers.set('Cross-Origin-Opener-Policy','same-origin');
 if(path.startsWith('/api/')||type.includes('text/html')){headers.set('Cache-Control','private, no-store');headers.set('Pragma','no-cache');headers.set('Cross-Origin-Resource-Policy','same-origin')}
 if(type.includes('text/html')){
  let csp=headers.get('Content-Security-Policy')||"default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; font-src 'self'; object-src 'none'; form-action 'self'";
  // Native calls stay closed. Only the explicit, provider-owned track embed
  // is allowed on shell documents; never allow a conferencing frame or signalling.
  if(env.SUPABASE_DATA_ENABLED==='true')csp=csp.replace(/(?:^|;)\s*(?:connect-src|frame-src)\s+[^;]*/g,'')+"; connect-src 'self'; frame-src "+(allowSpotify?"https://open.spotify.com/embed/track/":"'none'");
  const sandbox=allowSpotify&&checkoutReady(env)&&new URL(request.url).origin===env.MOMENTO_APP_ORIGIN;
  if(sandbox)csp=csp.replace("connect-src 'self'","connect-src 'self' https://api.stripe.com https://checkout.stripe.com")
    .replace('https://open.spotify.com/embed/track/','https://open.spotify.com/embed/track/ https://js.stripe.com https://hooks.stripe.com https://checkout.stripe.com');
  headers.set('Content-Security-Policy',csp.replace(/(?:^|;)\s*(?:base-uri|frame-ancestors|script-src-elem)\s+[^;]*/g,'')+"; base-uri 'none'; frame-ancestors 'none'; script-src-elem 'self'"+(sandbox?' https://js.stripe.com':'')+';');
 }
 return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
}
