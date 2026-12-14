begin;

-- La fonction publique conserve son contrôle administrateur et interdit
-- toujours le statut delivered sans le bon de retrait.
-- Seule la règle de progression de la fonction privée est assouplie.
create or replace function siraj_private.advance_shipment(
    p_shipment_id uuid,
    p_status text,
    p_location text default null::text
)
returns boolean
language plpgsql
security definer
set search_path to ''
as $function$
declare
    v_order_id uuid;
    v_order public.orders%rowtype;
    v_shipment public.shipments%rowtype;
    v_current_rank integer;
    v_target_rank integer;
    v_steps constant text[] := array[
        'awaiting_dropoff', 'received', 'in_transit',
        'landed', 'ready_for_pickup', 'delivered'
    ];
    v_title text;
begin
    if not coalesce(public.is_admin(), false) then
        raise exception 'Accès refusé';
    end if;

    select oi.order_id
    into v_order_id
    from public.shipments s
    join public.order_items oi
        on oi.id = s.order_item_id
    where s.id = p_shipment_id;

    if not found then
        raise exception 'Envoi introuvable';
    end if;

    select *
    into v_order
    from public.orders
    where id = v_order_id
    for update;

    if not found
       or v_order.status not in (
           'paid', 'confirmed', 'in_transit'
       )
       or v_order.reservation_released_at is not null then
        raise exception 'La commande doit être payée';
    end if;

    select *
    into v_shipment
    from public.shipments
    where id = p_shipment_id
    for update;

    if not found then
        raise exception 'Envoi introuvable';
    end if;

    v_current_rank := array_position(v_steps, v_shipment.status::text);
    v_target_rank := array_position(v_steps, p_status);

    -- Toute progression vers une étape ultérieure est autorisée,
    -- sauf la remise finale qui conserve sa transition privée historique.
    if v_current_rank is null
       or v_target_rank is null
       or v_target_rank <= v_current_rank
       or (p_status = 'delivered' and v_shipment.status <> 'ready_for_pickup') then
        raise exception 'Transition de statut invalide';
    end if;

    v_title := case p_status
        when 'received' then 'Colis réceptionné'
        when 'in_transit' then 'En cours de transport'
        when 'landed' then 'Arrivé à destination'
        when 'ready_for_pickup' then 'Disponible au retrait'
        when 'delivered' then 'Remis au destinataire'
    end;

    update public.shipments
    set
        status = p_status,
        received_at = case
            when p_status = 'received'
            then now()
            else received_at
        end,
        delivered_at = case
            when p_status = 'delivered'
            then now()
            else delivered_at
        end
    where id = p_shipment_id;

    insert into public.tracking_events (
        shipment_id,
        status,
        title,
        location
    )
    values (
        p_shipment_id,
        p_status,
        v_title,
        left(nullif(trim(p_location), ''), 200)
    );

    update public.orders
    set
        status = case
            when not exists (
                select 1
                from public.shipments s
                join public.order_items oi
                    on oi.id = s.order_item_id
                where oi.order_id = v_order_id
                  and s.status <> 'delivered'
            ) then 'completed'

            when exists (
                select 1
                from public.shipments s
                join public.order_items oi
                    on oi.id = s.order_item_id
                where oi.order_id = v_order_id
                  and s.status in (
                    'in_transit',
                    'landed',
                    'ready_for_pickup',
                    'delivered'
                  )
            ) then 'in_transit'

            when not exists (
                select 1
                from public.shipments s
                join public.order_items oi
                    on oi.id = s.order_item_id
                where oi.order_id = v_order_id
                  and s.status <> 'received'
            ) then 'confirmed'

            else status
        end,
        updated_at = now()
    where id = v_order_id;

    return true;
end;
$function$;

commit;
