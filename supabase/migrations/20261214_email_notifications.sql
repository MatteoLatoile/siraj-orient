begin;
create table if not exists public.email_outbox (
  id uuid primary key default gen_random_uuid(),
  event_key text unique not null,
  kind text not null check (kind in ('welcome','payment','shipment','offer','departure','arrival')),
  recipient text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  available_at timestamptz not null default now(),
  first_attempt_at timestamptz,
  attempts integer not null default 0,
  status text not null default 'pending' check (status in ('pending','sending','sent','failed')),
  claim_token uuid,
  locked_until timestamptz,
  sent_at timestamptz,
  provider_id text,
  last_error text
);
alter table public.email_outbox enable row level security;
revoke all on public.email_outbox from public, anon, authenticated;
grant select,insert,update on public.email_outbox to service_role;
create index if not exists email_outbox_pending_idx on public.email_outbox(status,available_at);

-- Internal queue only. Trigger failures must not block a payment or signup.
create or replace function public.queue_siraj_email(p_key text,p_kind text,p_to text,p_payload jsonb)
returns void language plpgsql security definer set search_path='' as $$
begin
  if p_to is null or length(trim(p_to))<3 or p_to not like '%@%' or p_to like '%@example.invalid' then return; end if;
  insert into public.email_outbox(event_key,kind,recipient,payload)
  values (p_key,p_kind,trim(p_to),p_payload) on conflict(event_key) do nothing;
exception when others then
  raise warning 'Could not enqueue email event %',p_kind;
end;
$$;
revoke all on function public.queue_siraj_email(text,text,text,jsonb) from public,anon,authenticated,service_role;

create or replace function public.siraj_payment_email_trigger()
returns trigger language plpgsql security definer set search_path='' as $$
declare o record;
begin
  if new.status <> 'succeeded' or new.stripe_payment_intent_id is null then return new; end if;
  if tg_op='UPDATE' then if old.status='succeeded' then return new; end if; end if;
  select * into o from public.orders where id=new.order_id;
  if found and new.amount_cents=o.total_cents and lower(new.currency)=lower(o.currency) then
    perform public.queue_siraj_email('payment:'||o.id,'payment',o.sender_email,
      jsonb_build_object('order_number',o.order_number,'total_cents',o.total_cents,'currency',o.currency));
  end if;
  return new;
exception when others then raise warning 'Payment notification enqueue failed'; return new;
end;
$$;
drop trigger if exists siraj_payment_email on public.payments;
create trigger siraj_payment_email after insert or update of status on public.payments for each row execute function public.siraj_payment_email_trigger();

create or replace function public.siraj_shipment_email_trigger()
returns trigger language plpgsql security definer set search_path='' as $$
declare o record;
begin
  if new.status is not distinct from old.status or new.status not in ('received','in_transit','landed','ready_for_pickup','delivered','cancelled') then return new; end if;
  select ord.* into o from public.orders ord join public.order_items i on i.order_id=ord.id where i.id=new.order_item_id;
  if found and exists(select 1 from public.payments p where p.order_id=o.id and p.status='succeeded') then
    perform public.queue_siraj_email('shipment:'||new.id||':'||new.status,'shipment',o.sender_email,
      jsonb_build_object('order_number',o.order_number,'tracking_number',new.tracking_number,'status',new.status));
  end if;
  return new;
exception when others then raise warning 'Shipment notification enqueue failed'; return new;
end;
$$;
drop trigger if exists siraj_shipment_email on public.shipments;
create trigger siraj_shipment_email after update of status on public.shipments for each row execute function public.siraj_shipment_email_trigger();

create or replace function public.siraj_offer_email_trigger()
returns trigger language plpgsql security definer set search_path='' as $$
declare mail text;
begin
  if new.status is not distinct from old.status or new.status not in ('accepted','rejected') then return new; end if;
  select email into mail from auth.users where id=new.customer_id;
  perform public.queue_siraj_email('offer:'||new.id||':'||new.status,'offer',mail,
    jsonb_build_object('status',new.status,'flight_number',new.flight_number,'departure_airport',new.departure_airport,'arrival_airport',new.arrival_airport,'capacity_kg',new.capacity_kg));
  return new;
exception when others then raise warning 'Offer notification enqueue failed'; return new;
end;
$$;
drop trigger if exists siraj_offer_email on public.baggage_offers;
create trigger siraj_offer_email after update of status on public.baggage_offers for each row execute function public.siraj_offer_email_trigger();

create or replace function public.siraj_welcome_email_trigger()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  if new.email_confirmed_at is null then return new; end if;
  if tg_op='UPDATE' then if old.email_confirmed_at is not null then return new; end if; end if;
  perform public.queue_siraj_email('welcome:'||new.id,'welcome',new.email,'{}'::jsonb);
  return new;
exception when others then raise warning 'Welcome notification enqueue failed'; return new;
end;
$$;
drop trigger if exists siraj_welcome_email on auth.users;
create trigger siraj_welcome_email after insert or update of email_confirmed_at on auth.users for each row execute function public.siraj_welcome_email_trigger();

-- Upcoming departure and arrival reminders, not claims about shipment status.
-- Only paid bookings, only future scheduled times. Never resend for a shipment.
create or replace function public.enqueue_siraj_reminders()
returns void language plpgsql security definer set search_path='' as $$
declare r record;
begin
  for r in
    select s.id shipment_id,s.tracking_number,o.sender_email,o.order_number,f.flight_number,f.departure_airport,f.arrival_airport,f.departure_at,f.arrival_at,f.status flight_status
    from public.shipments s join public.order_items i on i.id=s.order_item_id
    join public.orders o on o.id=i.order_id join public.flights f on f.id=i.flight_id
    where s.status not in ('delivered','cancelled') and f.status <> 'cancelled'
      and exists(select 1 from public.payments p where p.order_id=o.id and p.status='succeeded')
      and ((f.departure_at > now() and f.departure_at <= now()+interval '24 hours' and f.status in ('scheduled','delayed','boarding'))
      or (f.arrival_at > now() and f.arrival_at <= now()+interval '3 hours' and f.status in ('departed','delayed','scheduled','boarding')))
  loop
    if r.departure_at>now() and r.departure_at<=now()+interval '24 hours' and r.flight_status in ('scheduled','delayed','boarding') then
      perform public.queue_siraj_email('departure:'||r.shipment_id,'departure',r.sender_email,to_jsonb(r)-'sender_email');
    end if;
    if r.arrival_at>now() and r.arrival_at<=now()+interval '3 hours' then
      perform public.queue_siraj_email('arrival:'||r.shipment_id,'arrival',r.sender_email,to_jsonb(r)-'sender_email');
    end if;
  end loop;
end;
$$;

create or replace function public.claim_siraj_emails(p_limit integer default 5)
returns setof public.email_outbox language plpgsql security definer set search_path='' as $$
begin
  update public.email_outbox set status='failed',claim_token=null,locked_until=null,last_error='Retry window exhausted'
    where status in ('pending','sending') and (attempts>=5 or first_attempt_at<now()-interval '23 hours')
      and (locked_until is null or locked_until<now());
  return query with picked as (
    select id from public.email_outbox
    where status in ('pending','sending') and available_at<=now() and attempts<5
      and (locked_until is null or locked_until<now())
      and (first_attempt_at is null or first_attempt_at>now()-interval '23 hours')
    order by created_at limit greatest(1,least(p_limit,10)) for update skip locked
  ) update public.email_outbox q set status='sending',attempts=q.attempts+1,
    first_attempt_at=coalesce(q.first_attempt_at,now()),claim_token=gen_random_uuid(),locked_until=now()+interval '5 minutes'
  from picked where q.id=picked.id returning q.*;
end;
$$;
revoke all on function public.siraj_payment_email_trigger(),public.siraj_shipment_email_trigger(),public.siraj_offer_email_trigger(),public.siraj_welcome_email_trigger(),public.enqueue_siraj_reminders(),public.claim_siraj_emails(integer) from public,anon,authenticated;
grant execute on function public.enqueue_siraj_reminders(),public.claim_siraj_emails(integer) to service_role;
commit;
