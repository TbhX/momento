-- Separate from admissions. A visit key only prevents stale renewals and exits.
create table if not exists private.theme_lobby (
 member_id uuid primary key references public.profiles(id) on delete cascade,
 session_id uuid not null references auth.sessions(id) on delete cascade,
 visit uuid not null, theme text not null, strong boolean not null,
 joined_at timestamptz not null, expires_at timestamptz not null
);
alter table private.theme_lobby enable row level security;
revoke all on private.theme_lobby from public,anon,authenticated;
create index if not exists theme_lobby_expiry on private.theme_lobby(expires_at);

alter table private.theme_lobby add column if not exists capacity int not null default 20 check(capacity in (20,50,100)),
 add column if not exists table_no int not null default 1 check(table_no>0);
create index if not exists theme_lobby_tables on private.theme_lobby(theme,capacity,table_no,expires_at);

alter table private.theme_lobby add column if not exists portrait_id uuid not null default gen_random_uuid();
create unique index if not exists theme_lobby_portrait on private.theme_lobby(portrait_id);

-- One preset per active visit; no free text or message history.
alter table private.theme_lobby add column if not exists greeting text
 check(greeting in ('hello','welcome','coffee','wave'));

create or replace function private.theme_tables_action(p_theme text,p_action text,p_visit uuid,p_capacity int,p_number int)
returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); sid uuid; t timestamptz:=clock_timestamp(); names jsonb; portraits jsonb; greetings jsonb; premium boolean; chosen int;
begin
 if not private.is_active_member() then raise exception 'registration_required'; end if;
 sid:=(auth.jwt()->>'session_id')::uuid;
 if p_visit is null or p_theme is null or p_theme not in ('music','nearby','culture','travel','astrology','sport','profession','random')
 or p_action is null or p_action not in ('join','renew','leave','list','hello','welcome','coffee','wave','clear') or p_capacity is null or p_capacity not in (20,50,100) or p_number is null or p_number<0 then raise exception 'invalid_request'; end if;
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
 if p_action in ('hello','welcome','coffee','wave','clear') then
  update private.theme_lobby set greeting=nullif(p_action,'clear')
   where member_id=me and session_id=sid and visit=p_visit and theme=p_theme
    and capacity=p_capacity and expires_at>clock_timestamp();
  return jsonb_build_object('sent',found);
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
  on conflict(member_id) do update set greeting=null,portrait_id=excluded.portrait_id,capacity=p_capacity,table_no=chosen,session_id=sid,visit=p_visit,theme=p_theme,strong=excluded.strong,joined_at=t,expires_at=excluded.expires_at;
 else
  update private.theme_lobby set expires_at=t+interval '25 seconds'
   where member_id=me and session_id=sid and visit=p_visit and theme=p_theme and capacity=p_capacity and expires_at>t returning table_no into chosen;
  if not found then return jsonb_build_object('active',false); end if;
 end if;
 premium:=private.has_premium();
 select coalesce(jsonb_agg(first_name order by joined_at,member_id),'[]'::jsonb),
  coalesce(jsonb_agg(portrait order by joined_at,member_id),'[]'::jsonb),
  jsonb_agg(greeting order by joined_at,member_id)
  into names,portraits,greetings from (
  select split_part(btrim(p.display_name),' ',1) first_name,l.greeting,l.joined_at,l.member_id,
   case when premium and exists(select 1 from public.profile_media m where m.user_id=l.member_id and m.kind='avatar') then l.portrait_id end portrait
  from private.theme_lobby l join public.profiles p on p.id=l.member_id and p.status='active'
  join auth.sessions s on s.id=l.session_id and s.user_id=l.member_id and (s.not_after is null or s.not_after>t)
  where l.theme=p_theme and l.capacity=p_capacity and l.table_no=chosen and l.member_id<>me and l.expires_at>t and not private.is_blocked(l.member_id)
   and (l.strong or not exists(select 1 from auth.mfa_factors f where f.user_id=l.member_id and f.status='verified'))
  order by l.joined_at,l.member_id limit 99
 ) visible;
 return jsonb_build_object('active',true,'number',chosen,'capacity',p_capacity,'names',names,'premium',premium) ||
  case when greetings is not null then jsonb_build_object('greetings',greetings) else '{}'::jsonb end ||
  case when premium then jsonb_build_object('portraits',portraits) else '{}'::jsonb end;
end $$;
create or replace function public.theme_tables_action(p_theme text,p_action text,p_visit uuid,p_capacity int,p_number int)
returns jsonb language sql security invoker set search_path='' as $$ select private.theme_tables_action(p_theme,p_action,p_visit,p_capacity,p_number); $$;
revoke all on function private.theme_tables_action(text,text,uuid,int,int),public.theme_tables_action(text,text,uuid,int,int) from public,anon,authenticated;
grant execute on function private.theme_tables_action(text,text,uuid,int,int),public.theme_tables_action(text,text,uuid,int,int) to authenticated;

-- Existing clients use automatic placement at a 20-seat table.
create or replace function private.theme_lobby_action(p_theme text,p_action text,p_visit uuid)
returns jsonb language sql security definer set search_path='' as $$ select private.theme_tables_action(p_theme,p_action,p_visit,20,0); $$;
create or replace function public.theme_lobby_action(p_theme text,p_action text,p_visit uuid)
returns jsonb language sql security invoker set search_path='' as $$ select private.theme_lobby_action(p_theme,p_action,p_visit); $$;
revoke all on function private.theme_lobby_action(text,text,uuid),public.theme_lobby_action(text,text,uuid) from public,anon,authenticated;
grant execute on function private.theme_lobby_action(text,text,uuid),public.theme_lobby_action(text,text,uuid) to authenticated;

create or replace function private.theme_portrait_path(p_portrait uuid) returns text
language plpgsql security definer set search_path='' as $$
declare result text;
begin
 perform private.community_read_limit();
 if not private.has_premium() then return null; end if;
 select m.object_path into result from private.theme_lobby viewer
 join private.theme_lobby peer using(theme,capacity,table_no)
 join public.profiles p on p.id=peer.member_id and p.status='active'
 join auth.sessions s on s.id=peer.session_id and s.user_id=peer.member_id and (s.not_after is null or s.not_after>now())
 join public.profile_media m on m.user_id=peer.member_id and m.kind='avatar'
 where viewer.member_id=auth.uid() and viewer.session_id=(auth.jwt()->>'session_id')::uuid
 and peer.portrait_id=p_portrait and peer.member_id<>viewer.member_id
 and viewer.expires_at>now() and peer.expires_at>now() and not private.is_blocked(peer.member_id)
 and (peer.strong or not exists(select 1 from auth.mfa_factors f where f.user_id=peer.member_id and f.status='verified'));
 return result;
end $$;
create or replace function public.theme_portrait_path(p_portrait uuid) returns text
language sql security invoker set search_path='' as $$ select private.theme_portrait_path(p_portrait); $$;
revoke all on function private.theme_portrait_path(uuid),public.theme_portrait_path(uuid) from public,anon,authenticated;
grant execute on function private.theme_portrait_path(uuid),public.theme_portrait_path(uuid) to authenticated;
