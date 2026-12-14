begin;
alter table public.email_outbox drop constraint if exists email_outbox_kind_check;
alter table public.email_outbox add constraint email_outbox_kind_check check(kind in ('welcome','payment','shipment','offer','departure','arrival','delay','refund','abandoned','admin_sale','admin_offer','test'));
-- Use the existing customer RPC under the order owner's identity, only from service role.
create or replace function public.siraj_email_passes(p_order uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare o record; result jsonb; previous_sub text; previous_claims text;
begin
 select * into o from public.orders where id=p_order and status in ('paid','confirmed','in_transit','completed');
 if not found then return '[]'::jsonb; end if;
 previous_sub:=current_setting('request.jwt.claim.sub',true); previous_claims:=current_setting('request.jwt.claims',true);
 perform set_config('request.jwt.claim.sub',o.customer_id::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',o.customer_id,'role','authenticated')::text,true);
 select coalesce(jsonb_agg(to_jsonb(p)),'[]'::jsonb) into result from public.customer_pickup_passes() p where to_jsonb(p)->>'order_number'=o.order_number;
 perform set_config('request.jwt.claim.sub',coalesce(previous_sub,''),true);
 perform set_config('request.jwt.claims',coalesce(previous_claims,''),true);
 return result;
end; $$;
revoke all on function public.siraj_email_passes(uuid) from public,anon,authenticated;
grant execute on function public.siraj_email_passes(uuid) to service_role;
create or replace function public.siraj_v19_payment_event() returns trigger language plpgsql security definer set search_path='' as $$
declare o record;
begin
 if tg_op='UPDATE' then if old.status=new.status then return new; end if; end if;
 select * into o from public.orders where id=new.order_id;
 if not found then return new; end if;
 if new.status='succeeded' and new.stripe_payment_intent_id is not null and new.amount_cents=o.total_cents and lower(new.currency)=lower(o.currency) then
  perform public.queue_siraj_email('admin-sale:'||o.id,'admin_sale','admin@internal.invalid',jsonb_build_object('order_number',o.order_number,'total_cents',o.total_cents,'currency',o.currency));
 elsif new.status='refunded' then
  perform public.queue_siraj_email('refund:'||new.id,'refund',o.sender_email,jsonb_build_object('order_number',o.order_number));
 end if;
 return new;
end; $$;
drop trigger if exists siraj_v19_payment on public.payments;
create trigger siraj_v19_payment after insert or update of status on public.payments for each row execute function public.siraj_v19_payment_event();
create or replace function public.siraj_v19_offer_event() returns trigger language plpgsql security definer set search_path='' as $$
begin
 perform public.queue_siraj_email('admin-offer:'||new.id,'admin_offer','admin@internal.invalid',jsonb_build_object('flight_number',new.flight_number,'departure_airport',new.departure_airport,'arrival_airport',new.arrival_airport,'capacity_kg',new.capacity_kg)); return new;
end; $$;
drop trigger if exists siraj_v19_offer on public.baggage_offers;
create trigger siraj_v19_offer after insert on public.baggage_offers for each row execute function public.siraj_v19_offer_event();
create or replace function public.siraj_v19_delay_event() returns trigger language plpgsql security definer set search_path='' as $$
declare r record;
begin
 if new.status='delayed' and old.status is distinct from new.status then
 for r in select distinct o.id,o.order_number,o.sender_email from public.orders o join public.order_items i on i.order_id=o.id where i.flight_id=new.id and o.status in ('paid','confirmed','in_transit') loop
 perform public.queue_siraj_email('delay:'||new.id||':'||r.id,'delay',r.sender_email,jsonb_build_object('order_number',r.order_number,'flight_number',new.flight_number));
 end loop; end if; return new;
end; $$;
drop trigger if exists siraj_v19_delay on public.flights;
create trigger siraj_v19_delay after update of status on public.flights for each row execute function public.siraj_v19_delay_event();
create or replace function public.siraj_v19_abandoned() returns void language plpgsql security definer set search_path='' as $$
declare o record;
begin
 for o in select * from public.orders where status='pending' and expires_at>now() and created_at<now()-interval '10 minutes' and not exists(select 1 from public.payments p where p.order_id=orders.id and p.status in ('processing','succeeded')) loop
 perform public.queue_siraj_email('abandoned:'||o.id,'abandoned',o.sender_email,jsonb_build_object('order_number',o.order_number,'order_id',o.id));
 end loop;
end; $$;
revoke all on function public.siraj_v19_payment_event(),public.siraj_v19_offer_event(),public.siraj_v19_delay_event(),public.siraj_v19_abandoned() from public,anon,authenticated;
grant execute on function public.siraj_v19_abandoned() to service_role;
commit;
