import { createClient } from "@/lib/supabase/server";
import { Wallet, Package, Weight, Plane, ArrowUpRight } from "lucide-react";



export default async function DashboardPage() {
  const supabase = await createClient();

  const [flightsResult, ordersResult, paymentsResult, clientsResult] =
    await Promise.all([
      supabase.from("flights").select("*").order("departure_at"),
      supabase.from("orders").select("*", { count: "exact" }).order("created_at", { ascending: false }).limit(5),
      supabase.from("payments").select("amount_cents").eq("status", "succeeded").eq("currency", "EUR"),
      supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "customer")
    ]);

  if ([flightsResult, ordersResult, paymentsResult, clientsResult].some(r => r.error)) {
    return <div className="dash-panel">Impossible de charger les statistiques. Veuillez réessayer.</div>;
  }

  const flights = flightsResult.data || [];
  const orders = ordersResult.data || [];
  const revenue = (paymentsResult.data || []).reduce(
    (sum, payment) => sum + payment.amount_cents, 0
  ) / 100;

  const activeFlights = flights.filter(f =>
    ["scheduled", "boarding", "departed", "delayed"].includes(f.status)
  );

  const upcoming = flights.filter(f =>
    f.status === "scheduled" &&
    new Date(f.departure_at).getTime() > Date.now()
  );

  const reserved = activeFlights.reduce(
    (sum, f) => sum + f.reserved_kg, 0
  );

  const available = upcoming.reduce(
    (sum, f) => sum + f.capacity_kg - f.reserved_kg, 0
  );

  const money = new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR"
  });

  const stats = [
    { label: "Paiements encaissés", value: money.format(revenue), icon: Wallet },
    { label: "Commandes", value: ordersResult.count ?? 0, icon: Package },
    { label: "Kilos réservés", value: `${reserved} kg`, icon: Weight },
    { label: "Vols actifs", value: activeFlights.length, icon: Plane }
  ];

  return (
    <>
      <div className="dash-heading">
        <div>
          <h1>Vue d'ensemble</h1>
<a href="/dashboard/finances" className="button">
  Voir les finances
</a>

          <p>Retrouvez toute votre activité en un seul endroit.</p>
        </div>
        <span className="dash-date">
          {new Date().toLocaleDateString("fr-FR", {
            day: "numeric", month: "long", year: "numeric",
            timeZone: "Asia/Riyadh"
          })}
        </span>
      </div>

      <div className="dash-stats">
        {stats.map(({label, value, icon: Icon}) => (
          <article className="dash-stat" key={label}>
            <div className="dash-stat-top">
              <span>{label}</span>
              <div className="dash-stat-icon"><Icon size={20}/></div>
            </div>
            <strong>{value}</strong>
          </article>
        ))}
      </div>

      <div className="dash-grid">
        <section className="dash-panel">
          <h2>Capacité disponible</h2>
          <p>Sur les prochains vols programmés</p>
          <div className="dash-big-number">{available} <small>kg</small></div>
          <div className="dash-progress">
            <div style={{
              width: `${Math.min(100, 100 * upcoming.reduce((s,f) => s + f.reserved_kg, 0) / Math.max(1, upcoming.reduce((s,f) => s + f.capacity_kg, 0)))}%`
            }}/>
          </div>
          <p>{upcoming.length} prochain(s) départ(s)</p>
        </section>

        <section className="dash-panel">
          <h2>Clients inscrits</h2>
          <p>Comptes clients enregistrés</p>
          <div className="dash-big-number">{clientsResult.count ?? 0}</div>
        </section>
      </div>

      <section className="dash-panel">
        <div className="dash-panel-heading">
          <h2>Prochains départs</h2>
          <ArrowUpRight size={20}/>
        </div>

        {upcoming.length ? (
          <div className="dash-table-scroll">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Vol</th><th>Trajet</th><th>Départ</th><th>Disponibilité</th>
                </tr>
              </thead>
              <tbody>
                {upcoming.slice(0, 5).map(f => (
                  <tr key={f.id}>
                    <td>{f.flight_number}</td>
                    <td>{f.departure_airport} - {f.arrival_airport}</td>
                    <td>{new Date(f.departure_at).toLocaleString("fr-FR", {timeZone:"Asia/Riyadh"})}</td>
                    <td>{f.capacity_kg - f.reserved_kg} kg</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="dash-empty">
            <Plane size={30}/>
            <strong>Aucun départ programmé</strong>
            <p>Vos prochains vols apparaîtront ici.</p>
          </div>
        )}
      </section>

      <section className="dash-panel">
        <h2>Dernières commandes</h2>
        {orders.length ? (
          <div className="dash-table-scroll">
            <table className="dash-table">
              <thead>
                <tr><th>Commande</th><th>Client</th><th>Montant</th><th>Statut</th></tr>
              </thead>
              <tbody>
                {orders.map(o => (
                  <tr key={o.id}>
                    <td>{o.order_number}</td>
                    <td>{o.sender_name}</td>
                    <td>{new Intl.NumberFormat("fr-FR", {style:"currency", currency:o.currency}).format(o.total_cents / 100)}</td>
                    <td>{o.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="dash-empty">
            <Package size={30}/>
            <strong>Aucune commande</strong>
            <p>Les nouvelles commandes apparaîtront ici.</p>
          </div>
        )}
      </section>
    </>
  );
}

