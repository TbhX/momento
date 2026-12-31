// Development only. Trusted scheduler transaction with verified Auth claims.
// Never serialize bindings or the eligibility graph to the browser.
export async function bindZoneVisit(tx,visit){
 const {rows}=await tx.query(`select l.member_id,l.session_id,l.portrait_id,l.visit
  from private.theme_lobby l
  where private.is_active_member() and l.member_id=auth.uid()
    and l.session_id::text=auth.jwt()->>'session_id' and l.visit=$1
    and l.theme='zone' and l.expires_at>clock_timestamp()
  for share of l`,[visit]);
 return rows[0]??null;
}

// A fresh DB snapshot for every rotation and frame. No impersonation of peers.
export async function zoneMembers(tx,bindings){
 const live=bindings.filter(Boolean);
 if(live.length>100||new Set(live.map(b=>b.member_id)).size!==live.length)
  throw Error('invalid_zone_roster');
 const {rows}=await tx.query(`with moment as (select clock_timestamp() as t),
  eligible as (
   select l.member_id,l.capacity,l.table_no,l.zone_hub,l.radar_km,p.age,p.gender,
    split_part(btrim(p.display_name),' ',1) as name,
    exists(select 1 from public.entitlements e join private.runtime_settings r
     on e.environment=r.billing_environment where e.user_id=l.member_id and e.kind='premium'
      and e.starts_at<=t and e.ends_at>t and e.revoked_at is null) premium
   from jsonb_to_recordset($1::jsonb) b(member_id uuid,session_id uuid,portrait_id uuid,visit uuid)
   join private.theme_lobby l using(member_id,session_id,portrait_id,visit)
   join public.profiles p on p.id=l.member_id and p.status='active'
   join auth.sessions s on s.id=l.session_id and s.user_id=l.member_id
   cross join moment
   where l.theme='zone' and l.expires_at>t and (s.not_after is null or s.not_after>t)
    and (l.strong or not exists(select 1 from auth.mfa_factors f
     where f.user_id=l.member_id and f.status='verified'))
  )
  select a.member_id,a.capacity,a.table_no,a.name,a.age,a.gender,a.premium,
   array(select b.member_id from eligible b where a.member_id<>b.member_id and
    (private.radar_overlap(a.zone_hub,a.radar_km,b.zone_hub,b.radar_km) is not true
     or exists(select 1 from public.blocks x where (x.actor_id,x.target_id)
       in ((a.member_id,b.member_id),(b.member_id,a.member_id))))) blocked
  from eligible a`,[JSON.stringify(live)]);
 return new Map(rows.map(row=>[row.member_id,row]));
}
