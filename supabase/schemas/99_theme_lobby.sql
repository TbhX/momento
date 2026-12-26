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

create or replace function private.theme_lobby_action(p_theme text,p_action text,p_visit uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); sid uuid; t timestamptz:=clock_timestamp(); names jsonb;
begin
 if not private.is_active_member() then raise exception 'registration_required'; end if;
 sid:=(auth.jwt()->>'session_id')::uuid;
 if p_visit is null or p_theme is null or p_theme not in ('music','nearby','culture','travel','astrology','sport','profession','random')
 or p_action is null or p_action not in ('join','renew','leave') then raise exception 'invalid_request'; end if;
 perform private.community_read_limit();
 if p_action='leave' then
  delete from private.theme_lobby where member_id=me and session_id=sid and visit=p_visit and theme=p_theme;
  return '{}'::jsonb;
 end if;
 if p_action='join' then
  delete from private.theme_lobby where expires_at<=t;
  insert into private.theme_lobby values(me,sid,p_visit,p_theme,coalesce(auth.jwt()->>'aal'='aal2',false),t,t+interval '25 seconds')
  on conflict(member_id) do update set session_id=sid,visit=p_visit,theme=p_theme,strong=excluded.strong,joined_at=t,expires_at=excluded.expires_at;
 else
  update private.theme_lobby set expires_at=t+interval '25 seconds'
   where member_id=me and session_id=sid and visit=p_visit and theme=p_theme and expires_at>t;
  if not found then return jsonb_build_object('active',false); end if;
 end if;
 select coalesce(jsonb_agg(first_name order by joined_at,member_id),'[]'::jsonb) into names from (
  select split_part(btrim(p.display_name),' ',1) first_name,l.joined_at,l.member_id
  from private.theme_lobby l join public.profiles p on p.id=l.member_id and p.status='active'
  join auth.sessions s on s.id=l.session_id and s.user_id=l.member_id and (s.not_after is null or s.not_after>t)
  where l.theme=p_theme and l.member_id<>me and l.expires_at>t and not private.is_blocked(l.member_id)
   and (l.strong or not exists(select 1 from auth.mfa_factors f where f.user_id=l.member_id and f.status='verified'))
  order by l.joined_at,l.member_id limit 19
 ) visible;
 return jsonb_build_object('active',true,'names',names);
end $$;
create or replace function public.theme_lobby_action(p_theme text,p_action text,p_visit uuid)
returns jsonb language sql security invoker set search_path='' as $$ select private.theme_lobby_action(p_theme,p_action,p_visit); $$;
revoke all on function private.theme_lobby_action(text,text,uuid),public.theme_lobby_action(text,text,uuid) from public,anon,authenticated;
grant execute on function private.theme_lobby_action(text,text,uuid),public.theme_lobby_action(text,text,uuid) to authenticated;
