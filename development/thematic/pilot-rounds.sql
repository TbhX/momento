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
 max_age int not null check(max_age between min_age and 100)
);
alter table private.pilot_rounds enable row level security;
alter table private.pilot_checkins enable row level security;
revoke all on private.pilot_rounds,private.pilot_checkins from public,anon,authenticated,service_role;

-- Internal, explicit audio confirmation. The caller supplies only room and preferences.
create function private.pilot_confirm_audio(room uuid, genders text[], intentions text[], lo int, hi int)
returns boolean language plpgsql set search_path='' as $$
begin
 if not private.has_active_session() then return false; end if;
 insert into private.pilot_checkins
 select n.id,(auth.jwt()->>'session_id')::uuid,
  case when auth.jwt()->>'aal'='aal2' then 'aal2' else 'aal1' end,
  clock_timestamp(),$2,$3,$4,$5
 from public.room_entries n join public.room_presence p on (p.entry_id,p.room_id,p.user_id)=(n.id,n.room_id,n.user_id)
 join public.profiles u on u.id=n.user_id and u.status='active'
 where n.room_id=$1 and n.user_id=auth.uid() and n.media_mode='audio' and n.admission_type='free'
 and p.active and p.expires_at>clock_timestamp()
 and exists(select 1 from private.runtime_settings where singleton and admissions_enabled and billing_environment='test')
 on conflict(entry_id) do update set session_id=excluded.session_id,assurance=excluded.assurance,
 checked_at=excluded.checked_at,genders=excluded.genders,intentions=excluded.intentions,
 min_age=excluded.min_age,max_age=excluded.max_age;
 return found;
end $$;
revoke all on function private.pilot_confirm_audio(uuid,text[],text[],int,int) from public,anon,authenticated,service_role;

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
