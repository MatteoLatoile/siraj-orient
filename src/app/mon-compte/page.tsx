import { redirect } from "next/navigation";
import Link from "next/link";
import { UserRound, Package, Plane } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

export default async function AccountPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/connexion");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, phone, role")
    .eq("id", user.id)
    .maybeSingle();

  const { data: orders, error: ordersError } = await supabase
    .from("orders")
    .select("id, order_number, status, total_cents, currency, created_at")
    .eq("customer_id", user.id)
    .order("created_at", { ascending: false });

  return (
    <main className="account-page container">
      <div className="account-heading">
        <h1>Mon compte</h1>
        <p>Bienvenue, {profile?.full_name || user.email}.</p>
      </div>

      <Link href="/mon-compte/retrait" className="button pickup-account-link">
  Mes bons de retrait
</Link>

<div className="account-grid">
        <section className="account-card">
          <UserRound size={25}/>
          <h2>Mes informations</h2>
          <p><strong>Nom :</strong> {profile?.full_name || "Non renseigné"}</p>
          <p><strong>E-mail :</strong> {user.email}</p>
          <p><strong>Téléphone :</strong> {profile?.phone || "Non renseigné"}</p>
        </section>

        <section className="account-card" id="commandes">
          <Package size={25}/>
          <h2>Mes commandes</h2>
          {ordersError ? <p>Impossible de charger vos commandes.</p> :
            orders?.length ? orders.map(order => (
              <div className="account-order" key={order.id}>
                <strong>{order.order_number}</strong>
                <p>{(order.total_cents / 100).toFixed(2)} {order.currency}</p>
              </div>
            )) : <p>Vous n'avez pas encore de commande.</p>}
          <Link href="/departures" className="auth-submit">
            <Plane size={18}/> Voir les prochains départs
          </Link>
        </section>
      </div>
    </main>
  );
}

