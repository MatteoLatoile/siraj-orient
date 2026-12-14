import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { OFFICIAL_ORIGIN } from "@/lib/app-origin";

const noStore = { "Cache-Control": "private, no-store" };
function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: noStore });
}

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return json({ error: "Connexion requise" }, 401);
  const profile = await supabase.from("profiles").select("role,full_name").eq("id", user.id).single();
  if (profile.error || profile.data?.role !== "admin") return json({ error: "Accès refusé" }, 403);

  const [flights, orders, clients] = await Promise.all([
    supabase.from("flights")
      .select("flight_number,airline,departure_airport,arrival_airport,departure_at,capacity_kg,reserved_kg,status")
      .in("status", ["scheduled", "boarding", "departed", "delayed"]).order("departure_at"),
    supabase.from("orders").select("order_number,sender_name,total_cents,currency,status", { count: "exact" })
      .order("created_at", { ascending: false }).limit(5),
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "customer"),
  ]);
  if (flights.error || orders.error || clients.error) return json({ error: "Chargement impossible" }, 503);

  const active = flights.data || [];
  const upcoming = active.filter(f => f.status === "scheduled" && Date.parse(f.departure_at) > Date.now());
  const capacity = upcoming.reduce((sum, f) => sum + Number(f.capacity_kg), 0);
  const reserved = upcoming.reduce((sum, f) => sum + Number(f.reserved_kg), 0);
  return json({
    name: profile.data.full_name || "Administrateur",
    orders_count: orders.count || 0,
    customers_count: clients.count || 0,
    active_flights: active.length,
    reserved_kg: active.reduce((sum, f) => sum + Number(f.reserved_kg), 0),
    available_kg: upcoming.reduce((sum, f) => sum + Math.max(0, Number(f.capacity_kg) - Number(f.reserved_kg)), 0),
    capacity_kg: capacity,
    fill_percent: capacity > 0 ? Math.min(100, Math.max(0, Math.round(reserved / capacity * 100))) : 0,
    upcoming: upcoming.slice(0, 5).map(f => ({
      ...f, available_kg: Math.max(0, Number(f.capacity_kg) - Number(f.reserved_kg)),
    })),
    recent_orders: orders.data || [],
  });
}

// Déconnexion locale uniquement, sans exposer de clé de service.
export async function POST(request: Request) {
  if (request.headers.get("origin") !== OFFICIAL_ORIGIN) return json({ error: "Accès refusé" }, 403);
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut({ scope: "local" });
  return json({ ok: !error }, error ? 400 : 200);
}
