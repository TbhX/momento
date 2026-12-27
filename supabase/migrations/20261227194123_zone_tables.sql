alter table private.theme_lobby add column if not exists zone_hub int check(zone_hub between 1 and 46);
create or replace function private.zone_table_action(p_action text,p_visit uuid,p_hub int,p_radius int,p_capacity int)
returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); sid uuid; t timestamptz:=clock_timestamp(); premium boolean; roster jsonb; chosen int;
begin
 if not private.is_active_member() then raise exception 'registration_required'; end if;
 sid:=(auth.jwt()->>'session_id')::uuid;
 if p_capacity is null or p_capacity not in (20,50,100) or p_visit is null or p_action is null or p_action not in ('join','renew','leave','hello','welcome','coffee','wave','clear')
 or private.radar_overlap(p_hub,p_radius,p_hub,p_radius) is not true then raise exception 'invalid_request'; end if;
 perform private.community_read_limit();
 if p_action='leave' then
  delete from private.theme_lobby where member_id=me and session_id=sid and visit=p_visit and theme='zone';
  return '{}'::jsonb;
 elsif p_action='join' then
  -- All occupants must be within reciprocal reach. Fill the oldest compatible
  -- group before opening another, serialized by format, including nearby hubs.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('zone'),p_capacity);
  t:=clock_timestamp();
  delete from private.theme_lobby where expires_at<=t and theme='zone' and capacity=p_capacity;
  select table_no into chosen from private.theme_lobby
   where theme='zone' and capacity=p_capacity and expires_at>t and member_id<>me
   group by table_no having count(*)<p_capacity
    and bool_and(private.radar_overlap(p_hub,p_radius,zone_hub,radar_km) is true)
   order by table_no limit 1;
  if chosen is null then
   select coalesce(max(table_no),0)+1 into chosen from private.theme_lobby
    where theme='zone' and capacity=p_capacity and member_id<>me;
  end if;
  insert into private.theme_lobby(member_id,session_id,visit,theme,strong,joined_at,expires_at,radar_km,zone_hub,capacity,table_no)
   values(me,sid,p_visit,'zone',coalesce(auth.jwt()->>'aal'='aal2',false),t,t+interval '25 seconds',p_radius,p_hub,p_capacity,chosen)
  on conflict(member_id) do update set capacity=excluded.capacity,zone_hub=excluded.zone_hub,greeting=null,portrait_id=excluded.portrait_id,radar_km=excluded.radar_km,table_no=excluded.table_no,
   session_id=sid,visit=p_visit,theme='zone',strong=excluded.strong,joined_at=t,expires_at=excluded.expires_at;
 elsif p_action='renew' then
  update private.theme_lobby set expires_at=t+interval '25 seconds'
   where member_id=me and session_id=sid and visit=p_visit and theme='zone' and capacity=p_capacity and zone_hub=p_hub
   and radar_km=p_radius and expires_at>clock_timestamp() returning table_no into chosen;
  if not found then return jsonb_build_object('active',false); end if;
 else
  update private.theme_lobby set greeting=nullif(p_action,'clear')
   where member_id=me and session_id=sid and visit=p_visit and theme='zone' and capacity=p_capacity and zone_hub=p_hub and radar_km=p_radius and expires_at>clock_timestamp();
  return jsonb_build_object('sent',found);
 end if;
 premium:=private.has_premium();
 select coalesce(jsonb_agg(to_jsonb(v) order by v.seq),'[]'::jsonb) into roster from (
  select row_number() over(order by l.joined_at,l.member_id) seq,split_part(btrim(p.display_name),' ',1) name,l.zone_hub hub,l.greeting,
   case when premium and exists(select 1 from public.profile_media m where m.user_id=l.member_id and m.kind='avatar') then l.portrait_id end portrait
  from private.theme_lobby l join public.profiles p on p.id=l.member_id and p.status='active'
  join auth.sessions s on s.id=l.session_id and s.user_id=l.member_id and (s.not_after is null or s.not_after>t)
  where l.theme='zone' and l.capacity=p_capacity and l.table_no=chosen and l.member_id<>me and l.expires_at>t and not private.is_blocked(l.member_id)
   and private.radar_overlap(p_hub,p_radius,l.zone_hub,l.radar_km)
   and (l.strong or not exists(select 1 from auth.mfa_factors f where f.user_id=l.member_id and f.status='verified'))
  order by l.joined_at,l.member_id limit 101
 ) v;
 return jsonb_build_object('number',chosen,'capacity',p_capacity,'active',true,'premium',premium,'members',roster);
end $$;
create or replace function public.zone_table_action(p_action text,p_visit uuid,p_hub int,p_radius int,p_capacity int)
returns jsonb language sql security invoker set search_path='' as $$ select private.zone_table_action(p_action,p_visit,p_hub,p_radius,p_capacity); $$;
revoke all on function private.zone_table_action(text,uuid,int,int,int),public.zone_table_action(text,uuid,int,int,int) from public,anon,authenticated;
grant execute on function private.zone_table_action(text,uuid,int,int,int),public.zone_table_action(text,uuid,int,int,int) to authenticated;
