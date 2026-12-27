// Disposable three-seat database. No hosted credentials or browser-supplied identity.
import {createSupabaseFixture} from '../../tests/helpers/supabase-fixture.mjs';
import {actor,rpc,A,B,C} from '../../tests/helpers/readiness-pair.mjs';
import {supabaseCommunityAPI} from '../../worker/supabase-community.mjs';

export async function zoneSeats(room){
 const users=[A,B,C], visits=new Map(), db=await createSupabaseFixture();
 for(const [i,user] of users.entries()){
  await db.query('insert into auth.users(id) values($1)',[user]);
  await db.query('insert into auth.sessions(id,user_id) values($1,$1)',[user]);
  await db.query("insert into public.profiles(id,display_name,age,city,terms_version,privacy_version) values($1,$2,28,'Paris','test','test')",[user,['Lou','Ali','Camille'][i]]);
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
    const {rows}=await tx.query(`select l.table_no,l.capacity,private.has_premium() premium,
      array(select other from unnest($3::uuid[]) other where private.is_blocked(other)) blocked
      from private.theme_lobby l where l.member_id=$1 and l.session_id=$1 and l.visit=$2
      and l.theme='zone' and l.expires_at>clock_timestamp() and private.is_active_member()`,
     [user,visits.get(user),users]);
    if(rows.length)access.set(user,rows[0]);
   }
   return room.dispatch(input,room.keys.map((key,i)=>{
    const row=access.get(users[i]);
    return row&&{group:row.capacity+':'+row.table_no,premium:row.premium,blocked:row.blocked.map(u=>room.keys[users.indexOf(u)])};
   }));
  });
 };
}
