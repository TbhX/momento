-- Isolated receipts only. No path to entitlements, the ledger or live orders.
create table if not exists private.checkout_sandbox (
 id uuid primary key, actor uuid not null references auth.users(id) on delete cascade,
 sku text not null, cents integer not null check(cents>0), session_ref text unique,
 event_ref text unique, created_at timestamptz not null default now(), confirmed_at timestamptz
);
create index if not exists checkout_sandbox_actor on private.checkout_sandbox(actor,created_at);
alter table private.checkout_sandbox enable row level security;
revoke all on private.checkout_sandbox from public,anon,authenticated;

create or replace function private.server_checkout_sandbox(
 p_action text,p_order uuid,p_actor uuid,p_sku text,p_cents integer,p_session text,p_event text
) returns jsonb language plpgsql security definer set search_path='' as $$
declare item private.checkout_sandbox;
begin
 if p_action='reserve' and p_actor is not null then
  insert into private.checkout_sandbox(id,actor,sku,cents) values(p_order,p_actor,p_sku,p_cents)
  on conflict(id) do nothing;
 end if;
 select * into item from private.checkout_sandbox where id=p_order for update;
 if not found then return null; end if;
 if p_action='confirm' then
  if p_session is null or p_event is null or item.session_ref is distinct from p_session
   or item.sku is distinct from p_sku or item.cents is distinct from p_cents then return null; end if;
  if item.confirmed_at is null then
   update private.checkout_sandbox set event_ref=p_event,confirmed_at=now() where id=p_order returning * into item;
  end if;
 elsif item.actor is distinct from p_actor then return null;
 elsif p_action='attach' then
  if p_session is null or item.sku is distinct from p_sku or item.cents is distinct from p_cents
   or (item.session_ref is not null and item.session_ref<>p_session) then return null; end if;
  update private.checkout_sandbox set session_ref=p_session where id=p_order;
 elsif p_action='reserve' then
  if item.sku is distinct from p_sku or item.cents is distinct from p_cents
   or item.created_at<now()-interval '30 minutes' or item.confirmed_at is not null then return null; end if;
 elsif p_action is distinct from 'status' then return null;
 end if;
 return jsonb_build_object('sku',item.sku,'cents',item.cents,'confirmed',item.confirmed_at is not null);
end $$;
revoke execute on function private.server_checkout_sandbox(text,uuid,uuid,text,integer,text,text) from public,anon,authenticated;
grant execute on function private.server_checkout_sandbox(text,uuid,uuid,text,integer,text,text) to service_role;
create or replace function public.server_checkout_sandbox(
 p_action text,p_order uuid,p_actor uuid,p_sku text,p_cents integer,p_session text,p_event text
) returns jsonb language sql security invoker set search_path='' as $$
 select private.server_checkout_sandbox(p_action,p_order,p_actor,p_sku,p_cents,p_session,p_event);
$$;
revoke execute on function public.server_checkout_sandbox(text,uuid,uuid,text,integer,text,text) from public,anon,authenticated;
grant execute on function public.server_checkout_sandbox(text,uuid,uuid,text,integer,text,text) to service_role;
