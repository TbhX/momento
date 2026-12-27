import test from 'node:test';
import assert from 'node:assert/strict';
import {createDuo,localServer} from '../scripts/staging/duo.mjs';

const packet=Buffer.alloc(2048,42).toString('base64');
const join=(duo,code)=>duo.exchange({action:'join',code});
const ready=(duo,token)=>duo.exchange({action:'ready',token});
const sync=(duo,token,frames=[])=>duo.exchange({action:'sync',token,frames});

test('local audio: two one-use codes, no early transmission, bounded one-way delivery',()=>{
 const duo=createDuo();
 const [first,second]=duo.codes;
 const a=join(duo,first).token;
 assert.equal(join(duo,first),null);
 assert.equal(sync(duo,a).paired,false);
 assert.equal(ready(duo,a),null);
 assert.equal(sync(duo,a,[packet]),null);
 const b=join(duo,second).token;
 assert.notEqual(a,b);
 assert.equal(sync(duo,a).present,true);
 assert.equal(sync(duo,a).paired,false);
 assert.ok(ready(duo,a));
 assert.equal(sync(duo,a,[packet]),null);
 assert.equal(sync(duo,b).paired,false);
 assert.ok(ready(duo,b));
 assert.equal(join(duo,second),null);
 assert.equal(sync(duo,first),null);
 assert.equal(sync(duo,a,['bad']),null);
 assert.equal(sync(duo,a,Array(4).fill(packet)),null);
 for(let i=0;i<6;i++)assert.deepEqual(sync(duo,a,[packet]).frames,[]);
 assert.deepEqual(sync(duo,b).frames,Array(4).fill(packet));
 assert.deepEqual(sync(duo,b).frames,[]);
 sync(duo,b,[packet]);
 duo.exchange({action:'leave',token:b});
 assert.equal(sync(duo,a),null);
 assert.equal(join(duo,second),null);
});

test('local audio: stale peer, brute guesses and absolute timeout close both seats',()=>{
 let now=0;
 const lab=()=>createDuo(()=>now);
 const denied=lab();
 for(let i=0;i<12;i++)join(denied,'invalid');
 assert.equal(join(denied,denied.codes[0]),null);
 const stale=lab();
 const [a,b]=stale.codes.map(code=>join(stale,code).token);
 now=9000;sync(stale,a,[packet]);
 now=10000;assert.equal(sync(stale,b),null);assert.equal(sync(stale,a),null);
 const duo=lab();
 const tokens=duo.codes.map(code=>join(duo,code).token);
 now+=3000;
 for(const token of tokens)assert.ok(ready(duo,token));
 for(let i=0;i<60;i++){
  assert.ok(ready(duo,tokens[0]));
  for(const token of tokens)assert.equal(sync(duo,token).remaining,300000-i*5000);
  now+=5000;
 }
 for(const token of tokens)assert.equal(sync(duo,token),null);
});

test('loopback signalling refuses other origins and unbounded payloads before using codes',async t=>{
 const duo=createDuo();
 const server=localServer(duo);
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 t.after(()=>server.close());
 const origin='http://127.0.0.1:'+server.address().port;
 const call=(from,body)=>fetch(origin+'/pair',{method:'POST',headers:{Origin:from,'Content-Type':'application/json'},body});
 const payload=JSON.stringify({action:'join',code:duo.codes[0]});
 assert.equal((await call('https://elsewhere.invalid',payload)).status,403);
 assert.equal((await call(origin,'x'.repeat(25000))).status,413);
 const ok=await call(origin,payload);
 assert.equal(ok.status,200);
 assert.equal(ok.headers.get('cache-control'),'no-store');
 assert.deepEqual(Object.keys(await ok.json()),['token']);
});
