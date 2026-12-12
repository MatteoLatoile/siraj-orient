begin;

create table if not exists public.baggage_offers (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  full_name text not null check (char_length(btrim(full_name)) between 2 and 120),
  phone text not null check (char_length(btrim(phone)) between 6 and 40),
  airline text not null check (char_length(btrim(airline)) between 2 and 100),
  flight_number text not null check (char_length(btrim(flight_number)) between 2 and 30),
  departure_airport text not null references public.airports(code),
  arrival_airport text not null references public.airports(code),
  departure_at timestamptz not null,
  arrival_at timestamptz not null,
  capacity_kg integer not null check (capacity_kg between 1 and 500),
  notes text not null default '' check (char_length(notes) <= 1000),
  status text not null default 'pending' check (status in ('pending','accepted','rejected','withdrawn')),
  declaration_accepted_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  check (departure_airport <> arrival_airport),
  check (arrival_at > departure_at)
);

create index if not exists baggage_offers_customer_idx on public.baggage_offers(customer_id, created_at desc);
create index if not exists baggage_offers_status_idx on public.baggage_offers(status, created_at desc);
alter table public.baggage_offers enable row level security;
revoke all on public.baggage_offers from public, anon, authenticated;
grant select on public.baggage_offers to authenticated;
-- Writable columns deliberately exclude identity, status and timestamps.
grant insert (full_name, phone, airline, flight_number, departure_airport, arrival_airport, departure_at, arrival_at, capacity_kg, notes) on public.baggage_offers to authenticated;

drop policy if exists baggage_offers_read on public.baggage_offers;
create policy baggage_offers_read on public.baggage_offers for select to authenticated
  using (customer_id = (select auth.uid()) or coalesce((select public.is_admin()), false));
drop policy if exists baggage_offers_create on public.baggage_offers;
create policy baggage_offers_create on public.baggage_offers for insert to authenticated
  with check (customer_id = (select auth.uid()) and status = 'pending' and departure_at > now());

create or replace function public.review_baggage_offer(p_id uuid, p_status text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not coalesce(public.is_admin(), false) then raise exception 'Accès non autorisé'; end if;
  if p_status is null or p_status not in ('accepted', 'rejected') then raise exception 'Statut invalide'; end if;
  update public.baggage_offers set status = p_status, reviewed_at = now()
  where id = p_id and status = 'pending' and (p_status = 'rejected' or departure_at > now());
  if not found then raise exception 'Cette proposition ne peut plus être traitée'; end if;
end;
$$;
revoke all on function public.review_baggage_offer(uuid,text) from public, anon, authenticated;
grant execute on function public.review_baggage_offer(uuid,text) to authenticated;

create or replace function public.withdraw_baggage_offer(p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Connexion requise'; end if;
  update public.baggage_offers set status = 'withdrawn', reviewed_at = now()
  where id = p_id and customer_id = auth.uid() and status = 'pending';
  if not found then raise exception 'Cette proposition ne peut plus être retirée'; end if;
end;
$$;
revoke all on function public.withdraw_baggage_offer(uuid) from public, anon, authenticated;
grant execute on function public.withdraw_baggage_offer(uuid) to authenticated;
commit;
