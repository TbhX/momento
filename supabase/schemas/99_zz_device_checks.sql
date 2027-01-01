-- Private two-device diagnostic only. No encounter, admission or plan change.
create table if not exists private.device_checks(
 owner_id uuid primary key references public.profiles(id) on delete cascade,
 ticket uuid not null unique default gen_random_uuid(),
 host_visit uuid not null,guest_visit uuid not null unique,
 host_mode text,guest_mode text,offer text,answer text,
 deadline timestamptz not null,host_seen timestamptz not null,guest_seen timestamptz
);
alter table private.device_checks enable row level security;
revoke all on private.device_checks from public,anon,authenticated;

alter table private.device_checks
 add column if not exists host_like boolean not null default false,
 add column if not exists guest_like boolean not null default false,
 add column if not exists requested_by_host boolean,
 add column if not exists request_until timestamptz,
 add column if not exists extended boolean not null default false;

create or replace function private.device_check(p_action text,p_visit uuid,p_ticket uuid,p_value text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 me uuid:=auth.uid(); mine private.theme_lobby; other private.theme_lobby; d private.device_checks;
 is_host boolean; t timestamptz; partner text; mode text;
begin
 perform private.community_read_limit();
 if (p_ticket is null)<>(p_action='discover') or p_visit is null
 or p_action is null or p_action not in ('discover','state','ack','ready','offer','answer','leave','like','extend','accept','decline')
 or (case when p_action='ready' then p_value is null or p_value not in ('audio','video')
         when p_action in ('offer','answer') then p_value is null or length(p_value) not between 48 and 32768 or p_value !~ '^[A-Za-z0-9+/=]+$'
         else p_value is not null end)
 then raise exception 'invalid_request'; end if;
 if not exists(select 1 from private.runtime_settings where billing_environment='test' and not admissions_enabled)
 then return null; end if;
 select * into mine from private.theme_lobby where member_id=me and session_id=(auth.jwt()->>'session_id')::uuid
 and visit=p_visit and expires_at>clock_timestamp()
 and theme in ('zone','music','nearby','culture','travel','astrology','sport','profession','random');
 if not found then return null; end if;
 if p_action='discover' then
  delete from private.device_checks where deadline<=clock_timestamp();
  if exists(select 1 from private.admin_roles where user_id=me and role='admin' and not setup_required)
   and mine.strong and exists(select 1 from auth.mfa_factors where user_id=me and status='verified') then
   if private.require_administrator()<>'admin' then return null;end if;
   perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('device-check'),pg_catalog.hashtext(me::text));
   select * into other from private.theme_lobby where theme=mine.theme and member_id<>me and capacity=mine.capacity
    and table_no=mine.table_no and expires_at>clock_timestamp() limit 1;
   if not found or private.is_blocked(other.member_id) then return null; end if;
   delete from private.device_checks where owner_id=me and (host_visit<>mine.portrait_id or guest_visit<>other.portrait_id
    or least(host_seen,guest_seen)<clock_timestamp()-interval '20 seconds');
   insert into private.device_checks(owner_id,host_visit,guest_visit,deadline,host_seen)
    values(me,mine.portrait_id,other.portrait_id,clock_timestamp()+interval '2 minutes',clock_timestamp()) on conflict do nothing;
   select ticket into p_ticket from private.device_checks where host_visit=mine.portrait_id;
  else
   select ticket into p_ticket from private.device_checks where guest_visit=mine.portrait_id and host_mode is not null;
  end if;
 end if;
 select * into d from private.device_checks where ticket=p_ticket for update;
 if not found then return null; end if;
 t:=clock_timestamp();
 is_host:=me=d.owner_id and mine.portrait_id=d.host_visit;
 if not is_host and mine.portrait_id is distinct from d.guest_visit then return null;end if;
 if p_action='leave' or d.deadline<=t or least(d.host_seen,d.guest_seen)<=t-interval '20 seconds' then
  delete from private.device_checks where ticket=p_ticket;return null;
 end if;
 -- Every exchange requires the original visits and exactly two active seats.
 select split_part(btrim(case when is_host then gp.display_name else hp.display_name end),' ',1) into partner
 from private.theme_lobby h
 join private.admin_roles r on r.user_id=h.member_id and r.role='admin' and not r.setup_required
 join public.profiles hp on hp.id=h.member_id and hp.status='active'
 join auth.sessions hs on hs.user_id=h.member_id and hs.id=h.session_id and (hs.not_after is null or hs.not_after>t)
 join private.theme_lobby g on g.portrait_id=d.guest_visit
 join auth.sessions gs on gs.user_id=g.member_id and gs.id=g.session_id and (gs.not_after is null or gs.not_after>t)
 join public.profiles gp on gp.id=g.member_id and gp.status='active'
 where h.portrait_id=d.host_visit and h.member_id=d.owner_id and h.theme=mine.theme and h.strong and h.expires_at>t
 and exists(select 1 from auth.mfa_factors where user_id=h.member_id and status='verified')
 and not exists(select 1 from private.theme_lobby third where third.theme=h.theme and third.capacity=h.capacity
  and third.table_no=h.table_no and third.expires_at>t and third.member_id not in (h.member_id,g.member_id))
 and g.theme=h.theme and g.capacity=h.capacity and g.table_no=h.table_no and g.expires_at>t
 and (g.strong or not exists(select 1 from auth.mfa_factors where user_id=g.member_id and status='verified'))
 and (h.theme<>'zone' or private.radar_overlap(h.zone_hub,h.radar_km,g.zone_hub,g.radar_km) is true)
 and not private.is_blocked(case when is_host then g.member_id else h.member_id end);
 if not found then delete from private.device_checks where ticket=p_ticket;return null;end if;
 if p_action='ready' then
  if is_host and d.host_mode is null then d.host_mode:=p_value;
  elsif not is_host and d.host_mode is not null and d.guest_mode is null then
   d.guest_mode:=p_value;d.deadline:=t+interval '5 minutes';
  else return null; end if;
 end if;
 if d.host_mode is not null and d.guest_mode is not null then
  mode:=case when d.host_mode='video' and d.guest_mode='video' then 'video' else 'audio' end;
 end if;
 if p_action='ack' then
  if not is_host or d.answer is null then return null;end if;
  d.answer:='';
 elsif p_action='offer' then
  if mode is null or not is_host or d.offer is not null or d.answer is not null then return null; end if;
  d.offer:=p_value;
 elsif p_action='answer' then
  if mode is null or is_host or d.offer is null or d.answer is not null then return null; end if;
  d.answer:=p_value;d.offer:=null;
 end if;
 -- A single, free, mutually agreed extra period for this diagnostic only.
 if p_action in ('like','extend','accept','decline') then
  if mode is null or d.answer is distinct from '' then return null;end if;
  if p_action='like' then
   if is_host then d.host_like:=true;else d.guest_like:=true;end if;
  elsif d.host_like and d.guest_like and not d.extended then
   if p_action='extend' and d.requested_by_host is null then
    d.requested_by_host:=is_host;
    d.request_until:=least(d.deadline,t+interval '30 seconds');
   elsif d.request_until>t and d.requested_by_host<>is_host and p_action in ('accept','decline') then
    if p_action='accept' then
     d.deadline:=d.deadline+interval '3 minutes';d.extended:=true;
    end if;
    d.request_until:=null;
   end if;
  end if;
 end if;
 if is_host then d.host_seen:=t;else d.guest_seen:=t;end if;
 update private.device_checks set host_like=d.host_like,guest_like=d.guest_like,
 requested_by_host=d.requested_by_host,request_until=d.request_until,extended=d.extended,
 host_seen=d.host_seen,guest_seen=d.guest_seen,
 host_mode=d.host_mode,guest_mode=d.guest_mode,deadline=d.deadline,offer=d.offer,answer=d.answer where ticket=p_ticket;
 return jsonb_build_object('ticket',d.ticket,'host',is_host,'peer',partner,'mode',mode,'remaining',floor(extract(epoch from d.deadline-t)*1000),
 'liked',case when is_host then d.host_like else d.guest_like end,'match',d.host_like and d.guest_like,
 'extra',case when d.extended then 'extended' when d.requested_by_host is null then 'none'
   when d.request_until is null or d.request_until<=t then 'ended'
   when d.requested_by_host=is_host then 'sent' else 'received' end,
 'signal',case when is_host then nullif(d.answer,'') else d.offer end);
end $$;
create or replace function public.device_check(p_action text,p_visit uuid,p_ticket uuid,p_value text)
returns jsonb language sql security invoker set search_path='' as $$ select private.device_check(p_action,p_visit,p_ticket,p_value); $$;
revoke all on function private.device_check(text,uuid,uuid,text),public.device_check(text,uuid,uuid,text) from public,anon,authenticated;
grant execute on function private.device_check(text,uuid,uuid,text),public.device_check(text,uuid,uuid,text) to authenticated;

create or replace function private.discard_device_check() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 delete from private.device_checks where host_visit=old.portrait_id or guest_visit=old.portrait_id;
 return null;
end $$;
revoke all on function private.discard_device_check() from public,anon,authenticated;
create or replace trigger discard_device_check after delete or update of portrait_id on private.theme_lobby
for each row execute function private.discard_device_check();
