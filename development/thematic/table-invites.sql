-- Isolated pilot only. Never grants media, admission, or financial rights.
alter table private.theme_lobby add column if not exists invite_target uuid,
 add column if not exists invite_until timestamptz;
create function private.clear_visit_invite() returns trigger language plpgsql set search_path='' as $$
begin
 new.invite_target:=null;new.invite_until:=null;return new;
end $$;
revoke all on function private.clear_visit_invite() from public,anon,authenticated;
create trigger clear_visit_invite before update of portrait_id on private.theme_lobby
for each row execute function private.clear_visit_invite();
create or replace function private.table_invite(p_action text,p_target uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare me private.theme_lobby; peer private.theme_lobby; t timestamptz; result text;
begin
 perform private.community_read_limit();
 if p_action is null or p_action not in ('state','offer','accept','decline','cancel') then raise exception 'invalid_request'; end if;
 select * into me from private.theme_lobby where member_id=auth.uid() and session_id=(auth.jwt()->>'session_id')::uuid;
 if not found then return null; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(me.theme),me.capacity);
 t:=clock_timestamp();
 select * into me from private.theme_lobby where member_id=auth.uid() and session_id=(auth.jwt()->>'session_id')::uuid and expires_at>t for update;
 if not found then return null; end if;
 if p_action='cancel' then
  update private.theme_lobby set invite_target=null,invite_until=null where member_id=me.member_id;
  return null;
 end if;
 select l.* into peer from private.theme_lobby l join public.profiles p on p.id=l.member_id and p.status='active'
 join auth.sessions s on s.id=l.session_id and s.user_id=l.member_id and (s.not_after is null or s.not_after>t)
 where l.theme=me.theme and l.capacity=me.capacity and l.table_no=me.table_no and l.expires_at>t
 and l.member_id<>me.member_id and not private.is_blocked(l.member_id)
 and (l.strong or not exists(select 1 from auth.mfa_factors f where f.user_id=l.member_id and f.status='verified'))
 and (p_target is null or p_target=l.portrait_id)
 order by (l.invite_target=me.portrait_id and l.invite_until>t) desc nulls last,
  (l.portrait_id=me.invite_target and me.invite_until>t) desc nulls last,l.joined_at,l.member_id limit 1 for update of l;
 if not found or (p_action<>'state' and p_target is null) then return null; end if;
 if p_action='offer' and (me.invite_until is null or me.invite_until<=t)
 and (peer.invite_until is null or peer.invite_until<=t) then
  update private.theme_lobby set invite_target=peer.portrait_id,invite_until=t+interval '30 seconds'
   where member_id=me.member_id returning * into me;
 elsif p_action='accept' and peer.invite_target=me.portrait_id and peer.invite_until>t
 and (me.invite_until is null or me.invite_until<=t) then
  update private.theme_lobby set invite_target=peer.portrait_id,invite_until=peer.invite_until
   where member_id=me.member_id returning * into me;
 elsif p_action='decline' and peer.invite_target=me.portrait_id then
  update private.theme_lobby set invite_target=null,invite_until=null where member_id=peer.member_id;
  return null;
 end if;
 result:=case
  when me.invite_target=peer.portrait_id and me.invite_until>t then
   case when peer.invite_target=me.portrait_id and peer.invite_until>t then 'agreed' else 'sent' end
  when peer.invite_target=me.portrait_id and peer.invite_until>t then 'incoming'
  else 'available' end;
 return jsonb_build_object('target',peer.portrait_id,'state',result,'mediaEnabled',false,
  'name',(select split_part(btrim(display_name),' ',1) from public.profiles where id=peer.member_id));
end $$;
revoke all on function private.table_invite(text,uuid) from public,anon,authenticated;
grant execute on function private.table_invite(text,uuid) to authenticated;
