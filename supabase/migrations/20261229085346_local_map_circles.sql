-- Ephemeral presence only. Separate from hosted publication, admissions and media.
create table if not exists private.map_circles (
 id integer generated always as identity primary key,
 owner_id uuid not null references public.profiles(id) on delete cascade,
 request_id uuid not null,
 local_day date not null,
 lat int, lon int, hub int not null, radius int not null check(radius in (5,20,100)),
 capacity int not null check(capacity in (20,50,100)),
 ends_at timestamptz not null,
 unique(owner_id,local_day), unique(owner_id,request_id)
);
alter table private.map_circles enable row level security;
revoke all on private.map_circles from public,anon,authenticated;
create index if not exists map_circles_expiry on private.map_circles(ends_at);

-- Angular distance on the sphere, in km. Inputs are rounded to hundredths of a degree.
create or replace function private.circle_km(a int,b int,c int,d int)
returns double precision language sql immutable strict set search_path='' as $$
 select 12742*asin(sqrt(least(1.0,
  sin(radians((a-c)/200.0))^2+cos(radians(a/100.0))*cos(radians(c/100.0))*sin(radians((b-d)/200.0))^2)))
$$;
revoke all on function private.circle_km(int,int,int,int) from public,anon,authenticated;

-- Keep a member's rounded position only on the current circle visit.
alter table private.theme_lobby add column if not exists circle_lat int, add column if not exists circle_lon int;
create or replace function private.clear_circle_position() returns trigger
language plpgsql set search_path='' as $$
begin
 if new.theme<>'circle' then new.circle_lat:=null;new.circle_lon:=null;end if;
 return new;
end $$;
revoke all on function private.clear_circle_position() from public,anon,authenticated;
create or replace trigger clear_circle_position before update of theme on private.theme_lobby
for each row execute function private.clear_circle_position();

create or replace function private.map_circle(p_action text,p_visit uuid,p_lat int,p_lon int,p_radius int,p_capacity int,p_id int)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 me uuid:=auth.uid(); sid uuid; t timestamptz; today date; room private.map_circles;
 available boolean; nearby jsonb; premium boolean; roster jsonb; credits bigint; nearest int;
begin
 perform private.community_read_limit();
 sid:=(auth.jwt()->>'session_id')::uuid;
 if p_visit is null or p_action is null or p_action not in ('list','create','join','renew','leave')
  or p_lat is null or p_lon is null or p_lat not between 4120 and 5120 or p_lon not between -550 and 980
  or p_radius is null or p_radius not in (5,20,100) or p_capacity is null or p_capacity not in (20,50,100)
  or (p_action in ('join','renew'))<>(p_id is not null) then raise exception 'invalid_request'; end if;
 if p_action='leave' then
  delete from private.theme_lobby where member_id=me and session_id=sid and visit=p_visit and theme='circle';
  return jsonb_build_object('active',false);
 end if;
 if p_action='create' then
  -- Two different centres can overlap: serialize the short check-and-insert, not heartbeats.
  perform pg_catalog.pg_advisory_xact_lock(72026,1215);
 end if;
 t:=clock_timestamp(); today:=(t at time zone 'Europe/Paris')::date;
 if p_action in ('list','create') then
  delete from private.theme_lobby where theme='circle' and expires_at<=t;
  delete from private.map_circles where ends_at<=t and local_day<today;
  update private.map_circles set lat=null,lon=null where ends_at<=t and lat is not null;
  select * into room from private.map_circles where owner_id=me and request_id=p_visit and ends_at>t;
  if p_action='list' or not found then
   available:=not exists(select 1 from private.map_circles where owner_id=me and local_day=today);
   select coalesce(jsonb_agg(to_jsonb(q) order by q.overlap desc,q.inside desc,q.id),'[]'::jsonb) into nearby from (
    select r.id,r.hub,r.radius,r.capacity,r.ends_at as "endsAt",dist.km<=r.radius as inside,dist.km<=p_radius+r.radius as overlap,
      (select count(*) from private.theme_lobby l where l.theme='circle' and l.table_no=r.id and l.expires_at>t and not private.is_blocked(l.member_id)) as seats
    from private.map_circles r join public.profiles p on p.id=r.owner_id and p.status='active'
    cross join lateral (select private.circle_km(p_lat,p_lon,r.lat,r.lon) km) dist
    where r.ends_at>t and not private.is_blocked(r.owner_id)
    order by dist.km<=p_radius+r.radius desc,dist.km,r.id limit 12
   ) q;
   if p_action='list' or not available or nearby @> '[{"overlap":true}]'::jsonb then
    select coalesce(sum(c.amount),0) into credits from public.credit_ledger c join private.runtime_settings s
     on s.billing_environment=c.environment where c.user_id=me and c.unit='room_host';
    return jsonb_build_object('available',available,'nearby',nearby,'credits',credits);
   end if;
   if exists(select 1 from private.map_circles r where r.ends_at>t
     and private.circle_km(p_lat,p_lon,r.lat,r.lon)<=p_radius+r.radius) then raise exception 'room_unavailable';end if;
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
   select id into nearest from hubs order by private.circle_km(p_lat,p_lon,round(100*lat)::int,round(100*lon)::int) limit 1;
   insert into private.map_circles(owner_id,request_id,local_day,lat,lon,hub,radius,capacity,ends_at)
    values(me,p_visit,today,p_lat,p_lon,nearest,p_radius,p_capacity,t+interval '15 minutes') returning * into room;
  end if;
  p_id:=room.id;
 end if;
 if p_action in ('join','create') then
  select * into room from private.map_circles where id=p_id for update;
 else
  select * into room from private.map_circles where id=p_id;
 end if;
 t:=clock_timestamp();
 if room.id is null or room.lat is null or room.lon is null or room.ends_at<=t or private.is_blocked(room.owner_id)
  or not exists(select 1 from public.profiles where id=room.owner_id and status='active')
  then
  return jsonb_build_object('active',false);
 end if;
 if p_action='renew' then
  update private.theme_lobby set expires_at=least(room.ends_at,t+interval '25 seconds')
   where member_id=me and session_id=sid and visit=p_visit and theme='circle' and table_no=room.id and expires_at>t returning circle_lat,circle_lon into p_lat,p_lon;
  if not found then return jsonb_build_object('active',false);end if;
 else
  if (select count(*) from private.theme_lobby where theme='circle' and table_no=room.id and member_id<>me and expires_at>t)>=room.capacity
   then raise exception 'room_full'; end if;
  insert into private.theme_lobby(member_id,session_id,visit,theme,strong,joined_at,expires_at,capacity,table_no,circle_lat,circle_lon)
   values(me,sid,p_visit,'circle',coalesce(auth.jwt()->>'aal'='aal2',false),t,least(room.ends_at,t+interval '25 seconds'),room.capacity,room.id,p_lat,p_lon)
   on conflict(member_id) do update set session_id=sid,visit=p_visit,theme='circle',strong=excluded.strong,
    joined_at=t,expires_at=excluded.expires_at,capacity=room.capacity,table_no=room.id,portrait_id=excluded.portrait_id,circle_lat=p_lat,circle_lon=p_lon;
 end if;
 premium:=private.has_premium();
 select coalesce(jsonb_agg(jsonb_build_object('name',split_part(btrim(p.display_name),' ',1),
  'km',case when private.circle_km(p_lat,p_lon,l.circle_lat,l.circle_lon)<5 then 0 else round(private.circle_km(p_lat,p_lon,l.circle_lat,l.circle_lon)/5)::int*5 end,
  'portrait',case when premium and exists(select 1 from public.profile_media m where m.user_id=l.member_id and m.kind='avatar') then l.portrait_id end)
  order by l.joined_at,l.member_id),'[]'::jsonb) into roster
 from private.theme_lobby l join public.profiles p on p.id=l.member_id and p.status='active'
 join auth.sessions s on s.id=l.session_id and s.user_id=l.member_id and (s.not_after is null or s.not_after>t)
 where l.theme='circle' and l.table_no=room.id and l.member_id<>me and l.expires_at>t and not private.is_blocked(l.member_id)
 and (l.strong or not exists(select 1 from auth.mfa_factors f where f.user_id=l.member_id and f.status='verified'));
 return jsonb_build_object('active',true,'id',room.id,'hub',room.hub,'capacity',room.capacity,'radius',room.radius,'premium',premium,
  'members',roster,'remaining',floor(extract(epoch from room.ends_at-t)*1000));
end $$;
create or replace function public.map_circle(p_action text,p_visit uuid,p_lat int,p_lon int,p_radius int,p_capacity int,p_id int)
returns jsonb language sql security invoker set search_path='' as $$
 select private.map_circle(p_action,p_visit,p_lat,p_lon,p_radius,p_capacity,p_id);
$$;
revoke all on function private.map_circle(text,uuid,int,int,int,int,int),public.map_circle(text,uuid,int,int,int,int,int) from public,anon,authenticated;
grant execute on function private.map_circle(text,uuid,int,int,int,int,int),public.map_circle(text,uuid,int,int,int,int,int) to authenticated;
