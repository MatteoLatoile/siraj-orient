import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export async function GET() {
  const headers = { 'Cache-Control': 'private, no-store' };
  const auth = await createClient();
  const { data: { user } } = await auth.auth.getUser();
  if (!user) return NextResponse.json({}, { status: 401, headers });
  const { data: profile } = await auth.from('profiles').select('role').eq('id', user.id).single();
  if (profile?.role !== 'admin') return NextResponse.json({}, { status: 403, headers });
  try {
    const db = createAdminClient();
    const now = new Date().toISOString();
    const ago = (hours: number) => new Date(Date.now() - hours * 3600000).toISOString();
    const soon = new Date(Date.now() + 24 * 3600000).toISOString();
    const queries = [
      db.from('orders').select('order_number', { count: 'exact' }).eq('status','pending').is('reservation_released_at',null).lt('expires_at',now).limit(10),
      db.from('payments').select('id,orders(order_number)', { count: 'exact' }).eq('status','processing').lt('created_at',ago(1)).limit(10),
      db.from('shipments').select('tracking_number,order_items!inner(orders!inner(status),flights!inner(departure_at,status))', { count: 'exact' }).eq('status','awaiting_dropoff').in('order_items.orders.status',['paid','confirmed','in_transit']).in('order_items.flights.status',['scheduled','boarding','delayed','departed','landed']).lte('order_items.flights.departure_at',soon).limit(10),
      db.from('shipments').select('tracking_number,order_items!inner(flights!inner(arrival_at))', { count: 'exact' }).eq('status','ready_for_pickup').lt('order_items.flights.arrival_at',ago(48)).limit(10),
      db.from('flights').select('flight_number', { count: 'exact' }).in('status',['scheduled','boarding','delayed']).lt('departure_at',now).limit(10),
      db.from('flights').select('flight_number', { count: 'exact' }).eq('status','departed').lt('arrival_at',now).limit(10),
      db.from('email_outbox').select('id,kind', { count: 'exact' }).eq('status','failed').neq('last_error','Reminder no longer relevant').limit(10),
    ];
    const results = await Promise.all(queries);
    return NextResponse.json({ checkedAt: now, groups: results.map(r => ({ count: r.error ? null : r.count, rows: r.error ? [] : r.data, unavailable: !!r.error })) }, { headers });
  } catch { return NextResponse.json({}, { status: 503, headers }); }
}
