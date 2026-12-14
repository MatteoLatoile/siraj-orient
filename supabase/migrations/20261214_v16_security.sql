begin;

-- Limiteur persistant par client, partagé par toutes les instances Vercel.
-- Une seule ligne par client, supprimée automatiquement avec le compte.
create table if not exists siraj_private.payment_request_limits (
  customer_id uuid primary key references auth.users(id) on delete cascade,
  window_started_at timestamptz not null,
  attempts integer not null check (attempts between 1 and 31)
);
alter table siraj_private.payment_request_limits enable row level security;
revoke all on table siraj_private.payment_request_limits from public, anon, authenticated;

create or replace function public.siraj_allow_payment_request(p_customer_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now timestamptz := clock_timestamp();
  v_attempts integer;
begin
  if p_customer_id is null then return false; end if;
  insert into siraj_private.payment_request_limits as limits
    (customer_id, window_started_at, attempts)
  values (p_customer_id, v_now, 1)
  on conflict (customer_id) do update set
    attempts = case when limits.window_started_at <= v_now - interval '5 minutes'
      then 1 else least(limits.attempts + 1, 31) end,
    window_started_at = case when limits.window_started_at <= v_now - interval '5 minutes'
      then v_now else limits.window_started_at end
  returning attempts into v_attempts;
  return v_attempts <= 30;
end;
$$;

revoke all on function public.siraj_allow_payment_request(uuid) from public, anon, authenticated;
grant execute on function public.siraj_allow_payment_request(uuid) to service_role;

-- Préserve les protections existantes, sans remplacer les politiques RLS.
revoke insert (role), update (role) on public.profiles from public, anon, authenticated;
revoke execute on function public.prepare_order_payment(uuid,uuid) from public, anon, authenticated;
revoke execute on function public.confirm_order_payment(uuid,text,bigint,text) from public, anon, authenticated;
grant execute on function public.prepare_order_payment(uuid,uuid) to service_role;
grant execute on function public.confirm_order_payment(uuid,text,bigint,text) to service_role;

commit;
