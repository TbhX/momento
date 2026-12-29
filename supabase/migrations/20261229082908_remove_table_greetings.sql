create or replace function private.theme_tables_action(p_theme text,p_action text,p_visit uuid,p_capacity int,p_number int)
returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); sid uuid; t timestamptz:=clock_timestamp(); names jsonb; portraits jsonb; premium boolean; chosen int;
begin
 if not private.is_active_member() then raise exception 'registration_required'; end if;
 sid:=(auth.jwt()->>'session_id')::uuid;
 if p_visit is null or p_theme is null or p_theme not in ('music','nearby','culture','travel','astrology','sport','profession','random')
 or p_action is null or p_action not in ('join','renew','leave','list') or p_capacity is null or p_capacity not in (20,50,100) or p_number is null or p_number<0 then raise exception 'invalid_request'; end if;
 perform private.community_read_limit();
 if p_action='leave' then
  delete from private.theme_lobby where member_id=me and session_id=sid and visit=p_visit and theme=p_theme;
  return '{}'::jsonb;
 end if;
 if p_action='list' then
  return jsonb_build_object('tables',coalesce((select jsonb_agg(jsonb_build_object('number',n,'occupied',seats) order by n)
   from (select table_no n,count(*) seats from private.theme_lobby
    where theme=p_theme and capacity=p_capacity and expires_at>t and table_no>p_number
    group by table_no order by table_no limit 13) page),'[]'::jsonb));
 end if;
 if p_action='join' then
  -- Serialize placement only within a theme and format. No room or admission is created.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(p_theme),p_capacity);
  t:=clock_timestamp();
  delete from private.theme_lobby where expires_at<=t;
  if p_number>0 then
   select table_no into chosen from private.theme_lobby
    where theme=p_theme and capacity=p_capacity and table_no=p_number and expires_at>t
    group by table_no having count(*) filter(where member_id<>me)<p_capacity;
   if chosen is null then return jsonb_build_object('active',false,'unavailable',true); end if;
  else
   select table_no into chosen from private.theme_lobby
    where theme=p_theme and capacity=p_capacity and expires_at>t
    group by table_no having count(*) filter(where member_id<>me)<p_capacity
    -- Backfill the earliest active table first, even if a later one is busier.
    order by table_no limit 1;
   if chosen is null then
    select coalesce(max(table_no),0)+1 into chosen from private.theme_lobby where theme=p_theme and capacity=p_capacity;
   end if;
  end if;
  insert into private.theme_lobby(member_id,session_id,visit,theme,strong,joined_at,expires_at,capacity,table_no) values(me,sid,p_visit,p_theme,coalesce(auth.jwt()->>'aal'='aal2',false),t,t+interval '25 seconds',p_capacity,chosen)
  on conflict(member_id) do update set portrait_id=excluded.portrait_id,capacity=p_capacity,table_no=chosen,session_id=sid,visit=p_visit,theme=p_theme,strong=excluded.strong,joined_at=t,expires_at=excluded.expires_at;
 else
  update private.theme_lobby set expires_at=t+interval '25 seconds'
   where member_id=me and session_id=sid and visit=p_visit and theme=p_theme and capacity=p_capacity and expires_at>t returning table_no into chosen;
  if not found then return jsonb_build_object('active',false); end if;
 end if;
 premium:=private.has_premium();
 select coalesce(jsonb_agg(first_name order by joined_at,member_id),'[]'::jsonb),
  coalesce(jsonb_agg(portrait order by joined_at,member_id),'[]'::jsonb)
  into names,portraits from (
  select split_part(btrim(p.display_name),' ',1) first_name,l.joined_at,l.member_id,
   case when premium and exists(select 1 from public.profile_media m where m.user_id=l.member_id and m.kind='avatar') then l.portrait_id end portrait
  from private.theme_lobby l join public.profiles p on p.id=l.member_id and p.status='active'
  join auth.sessions s on s.id=l.session_id and s.user_id=l.member_id and (s.not_after is null or s.not_after>t)
  where l.theme=p_theme and l.capacity=p_capacity and l.table_no=chosen and l.member_id<>me and l.expires_at>t and not private.is_blocked(l.member_id)
   and (l.strong or not exists(select 1 from auth.mfa_factors f where f.user_id=l.member_id and f.status='verified'))
  order by l.joined_at,l.member_id limit 99
 ) visible;
 return jsonb_build_object('active',true,'number',chosen,'capacity',p_capacity,'names',names,'premium',premium) ||
  case when premium then jsonb_build_object('portraits',portraits) else '{}'::jsonb end;
end $$;

create or replace function private.radar_action(p_action text,p_visit uuid,p_hub int,p_radius int)
returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); sid uuid; t timestamptz:=clock_timestamp(); premium boolean; roster jsonb;
begin
 if not private.is_active_member() then raise exception 'registration_required'; end if;
 sid:=(auth.jwt()->>'session_id')::uuid;
 if p_visit is null or p_action is null or p_action not in ('join','renew','leave')
 or private.radar_overlap(p_hub,p_radius,p_hub,p_radius) is not true then raise exception 'invalid_request'; end if;
 perform private.community_read_limit();
 if p_action='leave' then
  delete from private.theme_lobby where member_id=me and session_id=sid and visit=p_visit and theme='radar';
  return '{}'::jsonb;
 elsif p_action='join' then
  delete from private.theme_lobby where expires_at<=t;
  insert into private.theme_lobby(member_id,session_id,visit,theme,strong,joined_at,expires_at,radar_km,table_no)
   values(me,sid,p_visit,'radar',coalesce(auth.jwt()->>'aal'='aal2',false),t,t+interval '25 seconds',p_radius,p_hub)
  on conflict(member_id) do update set portrait_id=excluded.portrait_id,radar_km=excluded.radar_km,table_no=excluded.table_no,
   session_id=sid,visit=p_visit,theme='radar',strong=excluded.strong,joined_at=t,expires_at=excluded.expires_at;
 elsif p_action='renew' then
  update private.theme_lobby set expires_at=t+interval '25 seconds'
   where member_id=me and session_id=sid and visit=p_visit and theme='radar' and table_no=p_hub
   and radar_km=p_radius and expires_at>clock_timestamp();
  if not found then return jsonb_build_object('active',false); end if;
 end if;
 premium:=private.has_premium();
 select coalesce(jsonb_agg(to_jsonb(v) order by v.seq),'[]'::jsonb) into roster from (
  select row_number() over(order by l.joined_at,l.member_id) seq,split_part(btrim(p.display_name),' ',1) name,l.table_no hub,
   case when premium and exists(select 1 from public.profile_media m where m.user_id=l.member_id and m.kind='avatar') then l.portrait_id end portrait
  from private.theme_lobby l join public.profiles p on p.id=l.member_id and p.status='active'
  join auth.sessions s on s.id=l.session_id and s.user_id=l.member_id and (s.not_after is null or s.not_after>t)
  where l.theme='radar' and l.member_id<>me and l.expires_at>t and not private.is_blocked(l.member_id)
   and private.radar_overlap(p_hub,p_radius,l.table_no,l.radar_km)
   and (l.strong or not exists(select 1 from auth.mfa_factors f where f.user_id=l.member_id and f.status='verified'))
  order by l.joined_at,l.member_id limit 101
 ) v;
 return jsonb_build_object('active',true,'premium',premium,'members',roster);
end $$;

create or replace function private.zone_table_action(p_action text,p_visit uuid,p_hub int,p_radius int,p_capacity int)
returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); sid uuid; t timestamptz:=clock_timestamp(); premium boolean; roster jsonb; chosen int;
begin
 if not private.is_active_member() then raise exception 'registration_required'; end if;
 sid:=(auth.jwt()->>'session_id')::uuid;
 if p_capacity is null or p_capacity not in (20,50,100) or p_visit is null or p_action is null or p_action not in ('join','renew','leave')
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
  on conflict(member_id) do update set capacity=excluded.capacity,zone_hub=excluded.zone_hub,portrait_id=excluded.portrait_id,radar_km=excluded.radar_km,table_no=excluded.table_no,
   session_id=sid,visit=p_visit,theme='zone',strong=excluded.strong,joined_at=t,expires_at=excluded.expires_at;
 elsif p_action='renew' then
  update private.theme_lobby set expires_at=t+interval '25 seconds'
   where member_id=me and session_id=sid and visit=p_visit and theme='zone' and capacity=p_capacity and zone_hub=p_hub
   and radar_km=p_radius and expires_at>clock_timestamp() returning table_no into chosen;
  if not found then return jsonb_build_object('active',false); end if;
 end if;
 premium:=private.has_premium();
 select coalesce(jsonb_agg(to_jsonb(v) order by v.seq),'[]'::jsonb) into roster from (
  select row_number() over(order by l.joined_at,l.member_id) seq,split_part(btrim(p.display_name),' ',1) name,l.zone_hub hub,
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
