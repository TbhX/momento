// Disposable loopback database. No hosted credentials or browser-supplied identity.
import {createSupabaseFixture} from '../../tests/helpers/supabase-fixture.mjs';
import {profiles} from './round-profiles.mjs';
import {actor,rpc,id} from '../../tests/helpers/readiness-pair.mjs';
import {supabaseCommunityAPI} from '../../worker/supabase-community.mjs';

import {bindZoneVisit,zoneMembers} from '../../development/thematic/zone-members.mjs';

export async function zoneSeats(room,fixture){
 const users=room.keys.map((_,i)=>id(i+1)), visits=new Map(), db=fixture??await createSupabaseFixture();
 const sessions=new Map(users.map((user,i)=>[user,id(500+i)]));
 for(const [i,user] of users.entries()){
  await db.query('insert into auth.users(id) values($1)',[user]);
  await db.query('insert into auth.sessions(id,user_id) values($1,$2)',[sessions.get(user),user]);
  const {name,age,gender}=profiles[i];
  await db.query("insert into public.profiles(id,display_name,age,gender,city,terms_version,privacy_version) values($1,$2,$3,$4,'Paris','test','test')",[user,name,age,gender]);
  if(i<2)await db.query("insert into public.entitlements(user_id,environment,kind,ends_at) values($1,'test','premium',now()+interval '1 hour')",[user]);
 }
 const origin='http://127.0.0.1:8790';
 return async function handle(path,input){
  const me=users[room.keys.indexOf(input.key)];
  if(!me)return null;
  if(path==='/zone'){
   const body=input.body;
   if(body?.theme!=='nearby'||!body.hub||!body.capacity)return null;
   const request=new Request(origin+'/api/service/community/lobby',{method:'POST',headers:{Origin:origin,'X-Momento-Request':'1'},body:JSON.stringify(body)});
   let binding;
   const supabase={rpc:(name,args)=>db.transaction(async tx=>{
    await actor(tx,me,'aal1',sessions.get(me));
    const data=await rpc(tx,name,Object.values(args));
    if(body.action==='join'&&data.active){
     await tx.exec('reset role'); // local supervisor, claims unchanged
     binding=await bindZoneVisit(tx,body.visit);
    }
    return {data};
   })};
   const response=await supabaseCommunityAPI(request,{},{origin,context:{supabase},readJSON:r=>r.json()});
   const data=await response.json();
   if(binding&&!visits.has(me))visits.set(me,binding);
   return data;
  }
  // Serialize eligibility and the in-memory relay decision, including every frame.
  return db.transaction(async tx=>{
   const access=await zoneMembers(tx,[...visits.values()]);
   return room.dispatch(input,room.keys.map((key,i)=>{
    const row=access.get(users[i]);
    return row&&{name:row.name,age:row.age,gender:row.gender,group:row.capacity+':'+row.table_no,premium:row.premium,blocked:row.blocked.map(u=>room.keys[users.indexOf(u)])};
   }));
  });
 };
}
