-- Lecture seule : toutes les lignes doivent retourner ok = true.
select 'RLS : ' || c.relname as verification, c.relrowsecurity as ok
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where c.relkind in ('r', 'p') and n.nspname = 'public'
union all
select 'Profil : role non modifiable', not has_column_privilege('authenticated', 'public.profiles', 'role', 'UPDATE')
union all
select 'Profil : role non insérable', not has_column_privilege('authenticated', 'public.profiles', 'role', 'INSERT')
union all
select 'Paiement : confirmation réservée au serveur',
  not has_function_privilege('anon', 'public.confirm_order_payment(uuid,text,bigint,text)', 'execute')
  and not has_function_privilege('authenticated', 'public.confirm_order_payment(uuid,text,bigint,text)', 'execute')
  and has_function_privilege('service_role', 'public.confirm_order_payment(uuid,text,bigint,text)', 'execute')
union all
select 'Paiement : préparation réservée au serveur',
  not has_function_privilege('anon', 'public.prepare_order_payment(uuid,uuid)', 'execute')
  and not has_function_privilege('authenticated', 'public.prepare_order_payment(uuid,uuid)', 'execute')
  and has_function_privilege('service_role', 'public.prepare_order_payment(uuid,uuid)', 'execute')
union all
select 'Paiement : limiteur réservé au serveur',
  not has_function_privilege('anon', 'public.siraj_allow_payment_request(uuid)', 'execute')
  and not has_function_privilege('authenticated', 'public.siraj_allow_payment_request(uuid)', 'execute')
  and has_function_privilege('service_role', 'public.siraj_allow_payment_request(uuid)', 'execute')
union all
select 'QR : accès public conservé', has_function_privilege('anon','public.public_pickup(uuid,boolean)','execute')
order by verification;
