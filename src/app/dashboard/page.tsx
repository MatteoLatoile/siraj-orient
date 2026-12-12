import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Package, Weight, Plane, Users, ArrowUpRight, CalendarDays, MapPin, ScanLine, Wallet } from "lucide-react";

const orderStatuses: Record<string, string> = {
  pending: "En attente", paid: "Payée", confirmed: "Réceptionnée",
  in_transit: "En transport", completed: "Terminée", cancelled: "Annulée",
  refunded: "Remboursée", expired: "Expirée", failed: "Échouée"
};

export default async function DashboardPage() {
  const supabase = await createClient();
  const [flightsResult, ordersResult, clientsResult] = await Promise.all([
    supabase.from("flights").select("id,flight_number,airline,departure_airport,arrival_airport,departure_at,capacity_kg,reserved_kg,status").in("status", ["scheduled", "boarding", "departed", "delayed"]).order("departure_at"),
    supabase.from("orders").select("id,order_number,sender_name,total_cents,currency,status", { count: "exact" }).order("created_at", { ascending: false }).limit(5),
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "customer")
  ]);

  if ([flightsResult, ordersResult, clientsResult].some(r => r.error)) {
    return <div className="dash-panel" role="alert">Impossible de charger les statistiques. Actualisez la page.</div>;
  }

  const flights = flightsResult.data || [];
  const orders = ordersResult.data || [];
  const now = new Date();
  const upcoming = flights.filter(f => f.status === "scheduled" && Date.parse(f.departure_at) > now.getTime());
  const capacity = upcoming.reduce((sum, f) => sum + Number(f.capacity_kg), 0);
  const reservedUpcoming = upcoming.reduce((sum, f) => sum + Number(f.reserved_kg), 0);
  const available = upcoming.reduce((sum, f) => sum + Math.max(0, f.capacity_kg - f.reserved_kg), 0);
  const reserved = flights.reduce((sum, f) => sum + Number(f.reserved_kg), 0);
  const fill = capacity > 0 ? Math.min(100, Math.max(0, reservedUpcoming / capacity * 100)) : 0;

  const stats = [
    {label: "Commandes enregistrées", value: ordersResult.count ?? 0, icon: Package},
    {label: "Kilos réservés · vols actifs", value: reserved + " kg", icon: Weight},
    {label: "Vols actifs", value: flights.length, icon: Plane},
    {label: "Clients inscrits", value: clientsResult.count ?? 0, icon: Users}
  ];

  return (
    <>
      <div className="dash-heading">
        <div><h1>Vue d’ensemble</h1><p>Retrouvez vos départs et vos opérations en cours.</p></div>
        <span className="dash-date"><CalendarDays size={16}/> {now.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Riyadh" })}</span>
      </div>

      <div className="dash-stats">
        {stats.map(({label, value, icon: Icon}) => (
          <article className="dash-stat" key={label}>
            <div className="dash-stat-top"><span>{label}</span><div className="dash-stat-icon"><Icon size={20}/></div></div>
            <strong>{value}</strong>
          </article>
        ))}
      </div>

      <div className="dash-grid">
        <section className="dash-panel">
          <div className="dash-panel-heading"><h2>Capacité disponible</h2><Link href="/dashboard/vols" className="dash-text-link">Voir les vols <ArrowUpRight size={16}/></Link></div>
          <p>{upcoming.length} prochain(s) départ(s) programmé(s)</p>
          <div className="dash-big-number">{available} <small>kg</small></div>
          <div className="dash-capacity-caption"><span>Remplissage global</span><strong>{Math.round(fill)} %</strong></div>
          <div className="dash-progress" role="progressbar" aria-label="Remplissage global" aria-valuenow={fill} aria-valuemin={0} aria-valuemax={100}><div style={{width: fill + "%"}}/></div>
          <p>{reservedUpcoming} kg réservés sur {capacity} kg</p>
        </section>
        <section className="dash-panel">
          <h2>Actions rapides</h2>
          <div className="dash-quick-actions">
            {[
              {href:"/dashboard/planning", label:"Consulter le planning", icon:CalendarDays},
              {href:"/dashboard/suivi", label:"Suivre les envois", icon:MapPin},
              {href:"/dashboard/retrait", label:"Vérifier un bon de retrait", icon:ScanLine},
              {href:"/dashboard/finances", label:"Consulter les encaissements", icon:Wallet}
            ].map(({href,label,icon:Icon}) => <Link key={href} href={href}><Icon size={19}/><span>{label}</span><ArrowUpRight size={15}/></Link>)}
          </div>
        </section>
      </div>

      <section className="dash-panel">
        <div className="dash-panel-heading"><h2>Prochains départs</h2><Link href="/dashboard/planning" className="dash-text-link">Planning <ArrowUpRight size={16}/></Link></div>
        {upcoming.length ? (
          <div className="dash-table-scroll"><table className="dash-table">
            <thead><tr><th>Vol</th><th>Trajet</th><th>Départ (Médine)</th><th>Disponibilité</th></tr></thead>
            <tbody>{upcoming.slice(0,5).map(f => (
              <tr key={f.id}>
                <td><strong>{f.flight_number}</strong><small>{f.airline}</small></td>
                <td>{f.departure_airport} – {f.arrival_airport}</td>
                <td>{new Date(f.departure_at).toLocaleString("fr-FR", {timeZone:"Asia/Riyadh"})}</td>
                <td><strong>{Math.max(0, f.capacity_kg - f.reserved_kg)} kg</strong></td>
              </tr>
            ))}</tbody>
          </table></div>
        ) : <div className="dash-empty"><Plane size={30}/><strong>Aucun départ programmé</strong><Link href="/dashboard/vols" className="dash-secondary">Gérer les vols</Link></div>}
      </section>

      <section className="dash-panel">
        <div className="dash-panel-heading"><h2>Dernières commandes</h2><Link href="/dashboard/commandes" className="dash-text-link">Toutes les commandes <ArrowUpRight size={16}/></Link></div>
        {orders.length ? (
          <div className="dash-table-scroll"><table className="dash-table">
            <thead><tr><th>Commande</th><th>Client</th><th>Montant</th><th>Statut</th></tr></thead>
            <tbody>{orders.map(o => (
              <tr key={o.id}><td><strong>{o.order_number}</strong></td><td>{o.sender_name}</td>
              <td>{new Intl.NumberFormat("fr-FR",{style:"currency",currency:o.currency}).format(o.total_cents/100)}</td>
              <td><span className={"order-status order-status-"+o.status}>{orderStatuses[o.status] || o.status}</span></td></tr>
            ))}</tbody>
          </table></div>
        ) : <div className="dash-empty"><Package size={30}/><strong>Aucune commande</strong></div>}
      </section>
    </>
  );
}
