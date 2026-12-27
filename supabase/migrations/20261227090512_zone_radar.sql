-- Voluntary rendezvous centres, never GPS coordinates. Stable IDs; append only.
create or replace function private.radar_overlap(a int,ar int,b int,br int)
returns boolean language sql immutable strict set search_path='' as $$
 with hubs(id,lat,lon) as (values
 (1,48.8566::float8,2.3522::float8),
 (2,48.8049::float8,2.1204::float8),
 (3,48.8924::float8,2.2071::float8),
 (4,48.9362::float8,2.3574::float8),
 (5,48.7904::float8,2.4556::float8),
 (6,48.96::float8,2.88::float8),
 (7,50.6292::float8,3.0573::float8),
 (8,50.69::float8,3.17::float8),
 (9,49.89::float8,2.3::float8),
 (10,49.44::float8,1.1::float8),
 (11,49.18::float8,-0.37::float8),
 (12,48.39::float8,-4.49::float8),
 (13,48.1173::float8,-1.6778::float8),
 (14,47.2184::float8,-1.5536::float8),
 (15,47.47::float8,-0.55::float8),
 (16,47.39::float8,0.69::float8),
 (17,47.9::float8,1.91::float8),
 (18,46.58::float8,0.34::float8),
 (19,46.16::float8,-1.15::float8),
 (20,44.8378::float8,-0.5792::float8),
 (21,43.49::float8,-1.47::float8),
 (22,43.6047::float8,1.4442::float8),
 (23,43.3::float8,-0.37::float8),
 (24,42.7::float8,2.9::float8),
 (25,43.6108::float8,3.8767::float8),
 (26,43.84::float8,4.36::float8),
 (27,43.2965::float8,5.3698::float8),
 (28,43.53::float8,5.45::float8),
 (29,43.71::float8,7.26::float8),
 (30,43.12::float8,5.93::float8),
 (31,45.19::float8,5.72::float8),
 (32,45.764::float8,4.8357::float8),
 (33,45.44::float8,4.39::float8),
 (34,45.78::float8,3.09::float8),
 (35,45.83::float8,1.26::float8),
 (36,47.32::float8,5.04::float8),
 (37,47.24::float8,6.03::float8),
 (38,48.5734::float8,7.7521::float8),
 (39,48.69::float8,6.18::float8),
 (40,49.12::float8,6.18::float8),
 (41,49.26::float8,4.03::float8),
 (42,41.92::float8,8.74::float8),
 (43,42.7::float8,9.45::float8),
 (44,45.9::float8,6.13::float8),
 (45,48.847::float8,2.439::float8),
 (46,48.817::float8,2.32::float8))
 select exists(select 1 from hubs x,hubs y where x.id=a and y.id=b and ar in (5,20,100) and br in (5,20,100)
 and sin(radians(x.lat-y.lat)/2)^2+cos(radians(x.lat))*cos(radians(y.lat))*sin(radians(x.lon-y.lon)/2)^2
 <= sin(least(ar,br)/12800.0)^2)
$$;
revoke all on function private.radar_overlap(int,int,int,int) from public,anon,authenticated;

-- Disjoint from numbered tables: table_no is the hub only for radar.
alter table private.theme_lobby add column if not exists radar_km int check(radar_km in (5,20,100));
create or replace function private.radar_action(p_action text,p_visit uuid,p_hub int,p_radius int)
returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); sid uuid; t timestamptz:=clock_timestamp(); premium boolean; roster jsonb;
begin
 if not private.is_active_member() then raise exception 'registration_required'; end if;
 sid:=(auth.jwt()->>'session_id')::uuid;
 if p_visit is null or p_action is null or p_action not in ('join','renew','leave','hello','welcome','coffee','wave','clear')
 or private.radar_overlap(p_hub,p_radius,p_hub,p_radius) is not true then raise exception 'invalid_request'; end if;
 perform private.community_read_limit();
 if p_action='leave' then
  delete from private.theme_lobby where member_id=me and session_id=sid and visit=p_visit and theme='radar';
  return '{}'::jsonb;
 elsif p_action='join' then
  delete from private.theme_lobby where expires_at<=t;
  insert into private.theme_lobby(member_id,session_id,visit,theme,strong,joined_at,expires_at,radar_km,table_no)
   values(me,sid,p_visit,'radar',coalesce(auth.jwt()->>'aal'='aal2',false),t,t+interval '25 seconds',p_radius,p_hub)
  on conflict(member_id) do update set greeting=null,portrait_id=excluded.portrait_id,radar_km=excluded.radar_km,table_no=excluded.table_no,
   session_id=sid,visit=p_visit,theme='radar',strong=excluded.strong,joined_at=t,expires_at=excluded.expires_at;
 elsif p_action='renew' then
  update private.theme_lobby set expires_at=t+interval '25 seconds'
   where member_id=me and session_id=sid and visit=p_visit and theme='radar' and table_no=p_hub
   and radar_km=p_radius and expires_at>clock_timestamp();
  if not found then return jsonb_build_object('active',false); end if;
 else
  update private.theme_lobby set greeting=nullif(p_action,'clear')
   where member_id=me and session_id=sid and visit=p_visit and theme='radar' and expires_at>clock_timestamp();
  return jsonb_build_object('sent',found);
 end if;
 premium:=private.has_premium();
 select coalesce(jsonb_agg(to_jsonb(v) order by v.seq),'[]'::jsonb) into roster from (
  select row_number() over(order by l.joined_at,l.member_id) seq,split_part(btrim(p.display_name),' ',1) name,l.table_no hub,l.greeting,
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
create or replace function public.radar_action(p_action text,p_visit uuid,p_hub int,p_radius int)
returns jsonb language sql security invoker set search_path='' as $$ select private.radar_action(p_action,p_visit,p_hub,p_radius); $$;
revoke all on function private.radar_action(text,uuid,int,int),public.radar_action(text,uuid,int,int) from public,anon,authenticated;
grant execute on function private.radar_action(text,uuid,int,int),public.radar_action(text,uuid,int,int) to authenticated;

create or replace function private.theme_portrait_path(p_portrait uuid) returns text
language plpgsql security definer set search_path='' as $$
declare result text;
begin
 perform private.community_read_limit();
 if not private.has_premium() then return null; end if;
 select m.object_path into result from private.theme_lobby viewer
 join private.theme_lobby peer on viewer.theme=peer.theme and (
  (viewer.theme<>'radar' and viewer.capacity=peer.capacity and viewer.table_no=peer.table_no)
  or (viewer.theme='radar' and private.radar_overlap(viewer.table_no,viewer.radar_km,
     peer.table_no,peer.radar_km)))
 join public.profiles p on p.id=peer.member_id and p.status='active'
 join auth.sessions s on s.id=peer.session_id and s.user_id=peer.member_id and (s.not_after is null or s.not_after>now())
 join public.profile_media m on m.user_id=peer.member_id and m.kind='avatar'
 where viewer.member_id=auth.uid() and viewer.session_id=(auth.jwt()->>'session_id')::uuid
 and peer.portrait_id=p_portrait and peer.member_id<>viewer.member_id
 and viewer.expires_at>now() and peer.expires_at>now() and not private.is_blocked(peer.member_id)
 and (peer.strong or not exists(select 1 from auth.mfa_factors f where f.user_id=peer.member_id and f.status='verified'));
 return result;
end $$;
