// Disposable loopback database. No hosted credentials or browser-supplied identity.
import {createSupabaseFixture} from '../../tests/helpers/supabase-fixture.mjs';
import {profiles} from './round-profiles.mjs';
import {actor,rpc,id} from '../../tests/helpers/readiness-pair.mjs';
import {supabaseCommunityAPI} from '../../worker/supabase-community.mjs';

export async function zoneSeats(room,fixture){
 const users=room.keys.map((_,i)=>id(i+1)), visits=new Map(), db=fixture??await createSupabaseFixture();
 for(const [i,user] of users.entries()){
  await db.query('insert into auth.users(id) values($1)',[user]);
  await db.query('insert into auth.sessions(id,user_id) values($1,$1)',[user]);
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
   const supabase={rpc:(name,args)=>db.transaction(async tx=>{
    await actor(tx,me);
    return {data:await rpc(tx,name,Object.values(args))};
   })};
   const response=await supabaseCommunityAPI(request,{},{origin,context:{supabase},readJSON:r=>r.json()});
   const data=await response.json();
   if(body.action==='join'&&data.active&&!visits.has(me))visits.set(me,body.visit);
   return data;
  }
  // Serialize eligibility and the in-memory relay decision, including every frame.
  return db.transaction(async tx=>{
   const access=new Map();
   for(const user of users){
    if(!visits.has(user))continue;
    await actor(tx,user);
    await tx.exec('reset role'); // local fixture supervisor reads private presence only here
    const {rows}=await tx.query(`select l.table_no,l.capacity,p.age,p.gender,private.has_premium() premium,
      array(select other.member_id from private.theme_lobby other
       where other.member_id=any($3::uuid[]) and (private.is_blocked(other.member_id)
         or private.radar_overlap(l.zone_hub,l.radar_km,other.zone_hub,other.radar_km) is not true)) blocked
      from private.theme_lobby l join public.profiles p on p.id=l.member_id where l.member_id=$1 and l.session_id=$1 and l.visit=$2
      and l.theme='zone' and l.expires_at>clock_timestamp() and private.is_active_member()`,
     [user,visits.get(user),users]);
    if(rows.length)access.set(user,rows[0]);
   }
   return room.dispatch(input,room.keys.map((key,i)=>{
    const row=access.get(users[i]);
    return row&&{age:row.age,gender:row.gender,group:row.capacity+':'+row.table_no,premium:row.premium,blocked:row.blocked.map(u=>room.keys[users.indexOf(u)])};
   }));
  });
 };
}
