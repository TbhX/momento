// Playwright bridge: local PGlite only, no hosted accounts or sockets.
import {createInterface} from 'node:readline';
import {createSupabaseFixture} from '../../tests/helpers/supabase-fixture.mjs';
import {actor,rpc,A,B} from '../../tests/helpers/readiness-pair.mjs';
import {supabaseCommunityAPI} from '../../worker/supabase-community.mjs';
const db=await createSupabaseFixture();
  for(const [i,user] of [A,B].entries()){
   await db.query('insert into auth.users(id) values($1)',[user]);
   await db.query('insert into auth.sessions(id,user_id) values($1,$1)',[user]);
   await db.query("insert into public.profiles(id,display_name,age,city,terms_version,privacy_version) values($1,$2,28,'Paris','test','test')",[user,['Lou','Ali'][i]]);
  }
  await db.query("insert into private.admin_roles(user_id,role) values($1,'admin')",[A]);
  await db.query("insert into auth.mfa_factors(id,user_id,status) values($1,$1,'verified')",[A]);

const origin='http://127.0.0.1:8790';
for await(const line of createInterface({input:process.stdin})){
 const [i,path,body]=JSON.parse(line);
 const request=new Request(origin+path,{method:'POST',headers:{Origin:origin,'X-Momento-Request':'1'},body:JSON.stringify(body)});
 const supabase={rpc:(name,args)=>db.transaction(async tx=>{
  await actor(tx,[A,B][i],i?'aal1':'aal2');
  return {data:await rpc(tx,name,Object.values(args))};
 })};
 const response=await supabaseCommunityAPI(request,{},{origin,context:{supabase},readJSON:r=>r.json()});
 console.log(await response.text());
}
await db.close();
