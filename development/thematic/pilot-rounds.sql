-- Isolated audio pilot, one event per room. Never install as a production migration.
-- Existing private.round_assignments already protects one seat per user per round.
create table private.pilot_rounds (
 room_id uuid not null references public.rooms on delete cascade,
 round_number int not null check (round_number>=0),
 starts_at timestamptz not null,
 ends_at timestamptz not null check (ends_at>starts_at),
 encounter_ids uuid[] not null check(cardinality(encounter_ids)<=50),
 primary key(room_id,round_number), unique(room_id,starts_at)
);
create table private.pilot_checkins (
 entry_id uuid primary key references public.room_entries on delete cascade,
 session_id uuid not null references auth.sessions on delete cascade,
 assurance text not null check(assurance in ('aal1','aal2')),
 checked_at timestamptz not null,
 genders text[] not null, intentions text[] not null,
 min_age int not null check(min_age between 18 and 100),
 max_age int not null check(max_age between min_age and 100),
 -- Null unless the member explicitly opted into this room's Momento catalog.
 music_slots int[] check (music_slots is null or
  (array_ndims(music_slots)=1 and cardinality(music_slots) between 1 and 20
   and 0<=all(music_slots) and 20>all(music_slots) and array_position(music_slots,null) is null)),
 music_version int,
 music_rank boolean not null default false,
 music_reveal boolean not null default false,
 check ((music_slots is null and music_version is null and not music_rank and not music_reveal)
   or (music_slots is not null and music_version is not distinct from 1 and (music_rank or music_reveal))),
 confirmation_id uuid not null unique default gen_random_uuid()
);
alter table private.pilot_rounds enable row level security;
alter table private.pilot_checkins enable row level security;
revoke all on private.pilot_rounds,private.pilot_checkins from public,anon,authenticated,service_role;

-- Internal, explicit audio confirmation. The caller supplies only room and preferences.
create function private.pilot_confirm_audio(room uuid, genders text[], intentions text[], lo int, hi int,
 use_music boolean default false, slots int[] default null, catalog_version int default null, reveal_music boolean default false)
returns boolean language plpgsql set search_path='' as $$
declare
 selected_slots int[];
begin
 if not private.has_active_session() then return false; end if;
 if use_music is true or reveal_music is true then
  if catalog_version is distinct from 1 then return false; end if;
  if slots is null or cardinality(slots) not between 1 and 20 or array_ndims(slots)<>1 then return false; end if;
  select array_agg(distinct slot order by slot) into selected_slots from unnest(slots) slot where slot between 0 and 19;
  if cardinality(selected_slots) is distinct from cardinality(slots) then return false; end if;
 end if;
 insert into private.pilot_checkins(entry_id,session_id,assurance,checked_at,genders,intentions,min_age,max_age,music_slots,music_version,music_rank,music_reveal)
 select n.id,(auth.jwt()->>'session_id')::uuid,
  case when auth.jwt()->>'aal'='aal2' then 'aal2' else 'aal1' end,
  clock_timestamp(),$2,$3,$4,$5,selected_slots,case when selected_slots is not null then catalog_version end,
  selected_slots is not null and use_music is true,selected_slots is not null and reveal_music is true
 from public.room_entries n join public.room_presence p on (p.entry_id,p.room_id,p.user_id)=(n.id,n.room_id,n.user_id)
 join public.profiles u on u.id=n.user_id and u.status='active'
 where n.room_id=$1 and n.user_id=auth.uid() and n.media_mode='audio' and n.admission_type='free'
 and (selected_slots is null or exists(select 1 from public.rooms where id=$1 and theme_slug='music'))
 and p.active and p.expires_at>clock_timestamp()
 and exists(select 1 from private.runtime_settings where singleton and admissions_enabled and billing_environment='test')
 on conflict(entry_id) do update set session_id=excluded.session_id,assurance=excluded.assurance,
 checked_at=excluded.checked_at,genders=excluded.genders,intentions=excluded.intentions,
 min_age=excluded.min_age,max_age=excluded.max_age,music_slots=excluded.music_slots,
 music_version=excluded.music_version,music_rank=excluded.music_rank,music_reveal=excluded.music_reveal,
 confirmation_id=case when private.pilot_checkins.session_id=excluded.session_id
  and private.pilot_checkins.checked_at>excluded.checked_at-interval '45 seconds'
  and (private.pilot_checkins.genders,private.pilot_checkins.intentions,private.pilot_checkins.min_age,private.pilot_checkins.max_age)
   =(excluded.genders,excluded.intentions,excluded.min_age,excluded.max_age)
 then private.pilot_checkins.confirmation_id else excluded.confirmation_id end;
 return found;
end $$;
revoke all on function private.pilot_confirm_audio(uuid,text[],text[],int,int,boolean,int[],int,boolean) from public,anon,authenticated,service_role;

-- A returning member must opt in again, even if the old 45-second lease is fresh.
create function private.pilot_forget_checkin() returns trigger
language plpgsql set search_path='' as $$
begin
 if tg_op='DELETE' or not new.active or old.entry_id<>new.entry_id or old.expires_at<=clock_timestamp() then
  delete from private.pilot_checkins where entry_id=old.entry_id;
 end if;
 return null;
end $$;
revoke all on function private.pilot_forget_checkin() from public,anon,authenticated,service_role;
create trigger pilot_forget_checkin after delete or update on public.room_presence
 for each row execute function private.pilot_forget_checkin();

-- Keep only opaque confirmation references. Rejoining cannot revive a previous pair.
create table private.pilot_pair_confirmations (
 encounter_id uuid primary key references public.encounters on delete cascade,
 confirmation_a uuid not null, confirmation_b uuid not null,
 check(confirmation_a<>confirmation_b)
);
alter table private.pilot_pair_confirmations enable row level security;
revoke all on private.pilot_pair_confirmations from public,anon,authenticated,service_role;

-- Isolated authenticated adapter: discovery by room, mutations pinned to the displayed turn.
-- No browser-supplied user, partner, round, clock, media mode or authorization.
create function private.pilot_audio_turn(p_room uuid,p_action text,p_expected uuid default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 actor uuid:=auth.uid(); moment timestamptz:=clock_timestamp(); item uuid; result jsonb;
 unavailable constant jsonb:='{"state":"unavailable","mediaEnabled":false}';
begin
 if p_action is null or p_action not in ('state','prepare','heartbeat','leave')
    or (p_action<>'state' and p_expected is null) then raise exception 'invalid_request'; end if;
 if not private.is_active_member() then raise exception 'registration_required'; end if;
 -- A withdrawal remains possible after shutdown, but must match this member and pilot.
 if p_action='leave' then
  if not exists(select 1 from private.pilot_pair_confirmations pc join public.encounters e on e.id=pc.encounter_id
   join private.pilot_checkins c on c.confirmation_id=case when actor=e.user_a then pc.confirmation_a else pc.confirmation_b end
   where c.session_id=(auth.jwt()->>'session_id')::uuid and e.id=p_expected and e.room_id=p_room and actor in(e.user_a,e.user_b)
   and e.status in ('scheduled','live') and e.ends_at>moment) then return unavailable; end if;
  return private.call_readiness(p_expected,'leave',null);
 end if;
 select e.id into item from private.round_assignments ra
 join public.encounters e on e.id=ra.encounter_id
 join private.pilot_pair_confirmations pc on pc.encounter_id=e.id
 join private.pilot_rounds r on r.room_id=e.room_id and r.round_number=e.round_number and e.id=any(r.encounter_ids)
 where ra.user_id=actor and ra.room_id=p_room and e.status in ('scheduled','live')
 and e.starts_at<=moment and e.ends_at>moment and e.starts_at=r.starts_at and e.ends_at=r.ends_at
 and exists(select 1 from private.runtime_settings where singleton and admissions_enabled and billing_environment='test')
 and (select count(*) from private.pilot_checkins c
  join public.room_presence p on p.entry_id=c.entry_id and p.room_id=e.room_id
  join auth.sessions s on s.id=c.session_id and s.user_id=p.user_id
  where (p.user_id,c.confirmation_id) in ((e.user_a,pc.confirmation_a),(e.user_b,pc.confirmation_b))
  and (p.user_id<>actor or c.session_id=(auth.jwt()->>'session_id')::uuid)
  and p.active and p.expires_at>moment and (s.not_after is null or s.not_after>moment)
  and (c.assurance='aal2' or not exists(select 1 from auth.mfa_factors f where f.user_id=p.user_id and f.status='verified'))
  and ((c.checked_at<=moment and c.checked_at>moment-interval '45 seconds')
       or private.call_participant_valid(e.id,p.user_id,moment,'test')))=2
 order by e.starts_at desc limit 1;
 if item is null or (p_expected is not null and p_expected<>item) then
  perform private.community_read_limit();return unavailable;
 end if;
 result:=private.call_readiness(item,p_action,case when p_action='prepare' then 'audio' end);
 if result->>'state' not in ('waiting','ready') then return unavailable; end if;
 return jsonb_build_object('encounterId',item,'state',result->>'state','selfReady',result->'selfReady',
  'bothReady',result->'bothReady','endsAt',result->'endsAt','mediaEnabled',false);
end $$;
revoke all on function private.pilot_audio_turn(uuid,text,uuid) from public,anon,authenticated,service_role;
grant execute on function private.pilot_audio_turn(uuid,text,uuid) to authenticated;
-- Only in this isolated fixture: prevent bypassing the pilot binding via the generic RPC.
revoke execute on function private.call_readiness(uuid,text,text) from authenticated;

-- Development PostgREST entry. All decisions remain bound to the caller's session.
create function public.pilot_audio_turn(p_room uuid,p_action text,p_expected uuid)
returns jsonb language sql security invoker set search_path='' as $$
 select private.pilot_audio_turn(p_room,p_action,p_expected);
$$;
revoke all on function public.pilot_audio_turn(uuid,text,uuid) from public,anon,service_role;
grant execute on function public.pilot_audio_turn(uuid,text,uuid) to authenticated;

-- Isolated disclosure for the currently assigned pair only. No arbitrary peer
-- or private list, no score on the generic readiness receipt.
create function private.pilot_music_common(p_room uuid,p_expected uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare receipt jsonb; shared int[];
begin
 if not private.is_active_member() then raise exception 'registration_required'; end if;
 if not private.has_premium() or p_expected is null then
  perform private.community_read_limit();return null;
 end if;
 receipt:=private.pilot_audio_turn(p_room,'state',p_expected);
 if receipt->>'encounterId' is distinct from p_expected::text then return null; end if;
 -- Read the latest grants, not a copy frozen at reservation. The readiness
 -- read holds the existing profile, gate, room, encounter and presence locks.
 select array(select distinct slot from unnest(a.music_slots) slot
   where slot=any(b.music_slots) order by slot) into shared
 from private.pilot_pair_confirmations pc
 join public.encounters e on e.id=pc.encounter_id
 join public.rooms r on r.id=e.room_id and r.theme_slug='music'
 join private.pilot_checkins a on a.confirmation_id=pc.confirmation_a
 join private.pilot_checkins b on b.confirmation_id=pc.confirmation_b
 where e.id=p_expected and e.room_id=p_room and auth.uid() in(e.user_a,e.user_b)
 and e.ends_at>clock_timestamp() and a.music_reveal and b.music_reveal
 and a.music_version=1 and b.music_version=1 and private.has_premium();
 if shared is null then return null; end if;
 return jsonb_build_object('catalogVersion',1,'commonSlots',shared);
end $$;
revoke all on function private.pilot_music_common(uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function private.pilot_music_common(uuid,uuid) to authenticated;
create function public.pilot_music_common(p_room uuid,p_expected uuid)
returns jsonb language sql security invoker set search_path='' as $$
 select private.pilot_music_common(p_room,p_expected);
$$;
revoke all on function public.pilot_music_common(uuid,uuid) from public,anon,service_role;
grant execute on function public.pilot_music_common(uuid,uuid) to authenticated;

-- Member-facing check-in, only in the isolated pilot. Never admits a member.
create function private.pilot_check_in(p_room uuid, p_genders text[], p_intentions text[], p_min int, p_max int)
returns boolean language plpgsql security definer set search_path='' as $$
declare
 entry uuid;
begin
 if not private.is_active_member() or not private.has_active_session() then return false; end if;
 perform private.community_read_limit();
 if (p_min between 18 and 100 and p_max between p_min and 100
  and array_ndims(p_genders)=1 and cardinality(p_genders) between 1 and 5
  and p_genders <@ array['woman','man','nonbinary','other','unspecified']
  and cardinality(p_genders)=(select count(distinct g) from unnest(p_genders) g)
  and array_ndims(p_intentions)=1 and cardinality(p_intentions) between 1 and 2
  and p_intentions <@ array['love','friendship']
  and cardinality(p_intentions)=(select count(distinct i) from unnest(p_intentions) i)
 ) is not true then return false; end if;
 perform 1 from private.runtime_settings where singleton and admissions_enabled and billing_environment='test' for share;
 if not found then return false; end if;
 perform 1 from public.rooms r where r.id=p_room and r.status in ('published','live')
  and r.opens_at<=clock_timestamp() and r.closes_at>clock_timestamp()
  and 'audio'=any(r.allowed_modes) and r.round_seconds=300 and r.break_seconds=30
  and r.theme_slug is distinct from 'nearby'
  and not exists(select 1 from private.hosted_rooms h where h.room_id=r.id) for share;
 if not found then return false; end if;
 select p.entry_id into entry from public.room_presence p where p.room_id=p_room
  and p.user_id=auth.uid() and p.active and p.expires_at>clock_timestamp() for update;
 if not found then return false; end if;
 -- Never replace another live session or silently reset music consent.
 if exists(select 1 from private.pilot_checkins c where c.entry_id=entry and
   (c.music_slots is not null or (c.checked_at>clock_timestamp()-interval '45 seconds'
    and c.session_id<>(auth.jwt()->>'session_id')::uuid))) then return false; end if;
 return private.pilot_confirm_audio(p_room,array(select unnest(p_genders) order by 1),
  array(select unnest(p_intentions) order by 1),p_min,p_max);
end $$;
revoke all on function private.pilot_check_in(uuid,text[],text[],int,int) from public,anon,authenticated,service_role;
grant execute on function private.pilot_check_in(uuid,text[],text[],int,int) to authenticated;

create function public.pilot_check_in(p_room uuid, p_genders text[], p_intentions text[], p_min int, p_max int)
returns boolean language sql security invoker set search_path='' as $$
 select private.pilot_check_in(p_room,p_genders,p_intentions,p_min,p_max);
$$;
revoke all on function public.pilot_check_in(uuid,text[],text[],int,int) from public,anon,authenticated,service_role;
grant execute on function public.pilot_check_in(uuid,text[],text[],int,int) to authenticated;
