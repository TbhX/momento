-- Isolated pilot only. Never loaded by Pages or by Supabase migrations.
-- A mutual match alone does not grant messaging: each side also opts in.
create table private.pilot_note_grants (
 match_id uuid not null references public.matches(id) on delete cascade,
 member_id uuid not null references public.profiles(id) on delete cascade,
 primary key(match_id,member_id)
);
create table private.pilot_notes (
 id uuid primary key default gen_random_uuid(),
 match_id uuid not null references public.matches(id) on delete cascade,
 sender uuid not null references public.profiles(id) on delete cascade,
 request_id uuid not null, content text check(length(content) between 1 and 500),
 sent_at timestamptz not null default clock_timestamp(),unique(match_id,sender,request_id)
);
create index pilot_notes_page on private.pilot_notes(match_id,sent_at,id);
alter table private.pilot_note_grants enable row level security;
alter table private.pilot_notes enable row level security;
revoke all on private.pilot_note_grants,private.pilot_notes from public,anon,authenticated,service_role;

-- A free-form report reason can never serve as proof of a reported message.
create table private.pilot_note_reports (
 report_id uuid primary key references public.reports(id) on delete cascade,
 note_id uuid not null unique references private.pilot_notes(id) on delete cascade
);
alter table private.pilot_note_reports enable row level security;
revoke all on private.pilot_note_reports from public,anon,authenticated,service_role;

create function private.pilot_match_notes(p_match uuid,p_action text,p_key uuid,p_text text,p_before uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 actor uuid:=auth.uid(); pair public.matches; note private.pilot_notes; cursor_at timestamptz; report_key uuid;
begin
 if not private.is_active_member() then raise exception 'registration_required'; end if;
 if p_action is null or p_action not in ('allow','withdraw','send','read','export','erase','report')
 or (p_action='send' and (p_key is null or p_text is null or length(p_text)>500 or p_text!~'[^[:space:]]'))
 or (p_action in ('erase','report') and (p_key is null or p_text is not null))
 or (p_action not in ('send','erase','report') and (p_key is not null or p_text is not null))
 or (p_action not in ('read','export') and p_before is not null) then raise exception 'invalid_request'; end if;
 select * into pair from public.matches where id=p_match and actor in(user_a,user_b);
 if not found then raise exception 'unavailable'; end if;
 perform id from public.profiles where id in(pair.user_a,pair.user_b) order by id for update;
 if not private.is_active_member() then raise exception 'registration_required'; end if;
 if p_action='withdraw' then
  delete from private.pilot_note_grants where match_id=p_match and member_id=actor;
  return '{"enabled":false}'::jsonb;
 end if;
 perform singleton from private.runtime_settings where singleton and admissions_enabled and billing_environment='test' for share;
 if not found then raise exception 'unavailable'; end if;
 -- A member can still get or erase their own text after a block or withdrawal.
 if p_action in ('export','erase') then
  perform private.community_read_limit();
  if p_action='erase' then
   -- Keep the request key as a tombstone: a stale send must not restore the body.
   update private.pilot_notes set content=null where match_id=p_match and sender=actor and id=p_key;
   if not found then raise exception 'unavailable'; end if;
   return '{"erased":true}'::jsonb;
  end if;
  if p_before is not null then
   select sent_at into cursor_at from private.pilot_notes where match_id=p_match and sender=actor and id=p_before;
   if not found then raise exception 'invalid_request'; end if;
  end if;
  return jsonb_build_object('items',coalesce((
   select jsonb_agg(to_jsonb(x) order by x.sent_at desc,x.id desc) from (
    select id,content,sent_at from private.pilot_notes
    where match_id=p_match and sender=actor and content is not null
     and (p_before is null or (sent_at,id)<(cursor_at,p_before))
    order by sent_at desc,id desc limit 12
   ) x),'[]'::jsonb));
 end if;
 if p_action='report' then
  select * into note from private.pilot_notes where match_id=p_match and id=p_key and sender<>actor and content is not null;
  if not found then raise exception 'unavailable'; end if;
  if exists(select 1 from private.pilot_note_reports where note_id=note.id) then
   return '{"blocked":true,"reported":true}'::jsonb;
  end if;
  perform private.block_peer(note.sender,null);
  delete from private.pilot_note_grants where match_id=p_match;
  perform private.community_limit('report',10);
  insert into public.reports(reporter_id,target_id,encounter_id,reason)
  values(actor,note.sender,pair.encounter_id,'Message signalé') returning id into report_key;
  insert into private.pilot_note_reports(report_id,note_id) values(report_key,note.id);
  return '{"blocked":true,"reported":true}'::jsonb;
 end if;
 if (select count(*) from public.profiles where id in(pair.user_a,pair.user_b) and status='active')<>2
 or private.is_blocked(case when pair.user_a=actor then pair.user_b else pair.user_a end)
 or not exists(select 1 from public.matches m join public.encounters e on e.id=m.encounter_id
  where m.id=p_match and m.user_a=pair.user_a and m.user_b=pair.user_b
  and e.user_a=m.user_a and e.user_b=m.user_b and e.status='ended'
  and (m.expires_at is null or m.expires_at>clock_timestamp())
  and (select count(*) from public.encounter_votes v where v.encounter_id=e.id and v.interested and v.user_id in(e.user_a,e.user_b))=2)
 then raise exception 'unavailable'; end if;
 perform private.community_read_limit();
 if p_action='allow' then
  insert into private.pilot_note_grants values(p_match,actor) on conflict do nothing;
 end if;
 if (select count(*) from private.pilot_note_grants where match_id=p_match and member_id in(pair.user_a,pair.user_b))<>2 then
  return '{"enabled":false}'::jsonb;
 end if;
 if p_action='allow' then return '{"enabled":true}'::jsonb; end if;
 if p_action='send' then
  select * into note from private.pilot_notes where match_id=p_match and sender=actor and request_id=p_key;
  if not found then
   perform private.community_limit('pilot_note',100);
   insert into private.pilot_notes(match_id,sender,request_id,content) values(p_match,actor,p_key,p_text) returning * into note;
  elsif note.content is distinct from p_text then raise exception 'request_conflict'; end if;
  return jsonb_build_object('enabled',true,'id',note.id);
 end if;
 if p_before is not null then
  select sent_at into cursor_at from private.pilot_notes where match_id=p_match and id=p_before;
  if not found then raise exception 'invalid_request'; end if;
 end if;
 return jsonb_build_object('enabled',true,'items',coalesce((
  select jsonb_agg(to_jsonb(x) order by x.sent_at desc,x.id desc) from (
   select id,sender=actor as mine,content,sent_at from private.pilot_notes
   where match_id=p_match and content is not null and (p_before is null or (sent_at,id)<(cursor_at,p_before))
   order by sent_at desc,id desc limit 12
  ) x),'[]'::jsonb));
end $$;
revoke all on function private.pilot_match_notes(uuid,text,uuid,text,uuid) from public,anon,authenticated,service_role;
grant execute on function private.pilot_match_notes(uuid,text,uuid,text,uuid) to authenticated;
create function public.pilot_match_notes(p_match uuid,p_action text,p_key uuid,p_text text,p_before uuid)
returns jsonb language sql security invoker set search_path='' as $$
 select private.pilot_match_notes(p_match,p_action,p_key,p_text,p_before);
$$;
revoke all on function public.pilot_match_notes(uuid,text,uuid,text,uuid) from public,anon,authenticated,service_role;
grant execute on function public.pilot_match_notes(uuid,text,uuid,text,uuid) to authenticated;

-- One reported note only, without copying any text into the queue or audit log.
create function private.pilot_review_note(p_report uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 actor uuid:=auth.uid(); body text;
begin
 perform private.require_administrator();
 perform private.community_limit('moderation',200);
 perform singleton from private.runtime_settings where singleton and admissions_enabled and billing_environment='test' for share;
 if not found then raise exception 'unavailable'; end if;
 select n.content into body
 from public.reports r
 join private.pilot_note_reports link on link.report_id=r.id
 join private.pilot_notes n on n.id=link.note_id and n.sender=r.target_id
 join public.matches m on m.id=n.match_id and m.encounter_id=r.encounter_id
 where r.id=p_report and r.status='reviewing'
   and actor not in (r.target_id,r.reporter_id)
   and r.reporter_id<>r.target_id and r.reporter_id in (m.user_a,m.user_b)
   and n.sender in (m.user_a,m.user_b)
 for share of r,n;
 if not found then raise exception 'unavailable'; end if;
 perform private.require_administrator();
 insert into private.admin_audit(actor_id,action,target_ref)
 values(actor,'pilot_note_review',p_report::text);
 if body is null then return '{"erased":true}'::jsonb; end if;
 return jsonb_build_object('content',body);
end $$;
create function public.pilot_review_note(p_report uuid)
returns jsonb language sql security invoker set search_path='' as $$
 select private.pilot_review_note(p_report);
$$;
revoke all on function private.pilot_review_note(uuid),public.pilot_review_note(uuid) from public,anon,authenticated,service_role;
grant execute on function private.pilot_review_note(uuid),public.pilot_review_note(uuid) to authenticated;
