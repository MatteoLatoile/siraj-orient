"use client";

import PaymentReceiptButton from "@/components/payment-receipt-button";
import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  UserRound,
  Package,
  Plane,
  QrCode,
  ShoppingBag,
  PackageCheck,
  ChevronDown,
  ArrowUpRight,
  Mail,
  Phone,
  LogOut,
  Clock,
  LoaderCircle
} from "lucide-react";

import styles from "./account.module.css";

type Profile = {
  full_name: string | null;
  phone: string | null;
};

type Order = {
  id: string;
  order_number: string;
  status: string;
  total_cents: number;
  currency: string;
  created_at: string;
  expires_at: string | null;
};

type Item = {
  id: string;
  order_id: string;
  quantity_kg: number;
  flight_id: string;
  subtotal_cents: number;
};

type Shipment = {
  id: string;
  order_item_id: string;
  tracking_number: string;
  recipient_name: string;
  status: string;
  package_count: number;
};

type Flight = {
  id: string;
  departure_airport: string;
  arrival_airport: string;
  departure_at: string;
};

type Payment = {
  order_id: string;
  status: string;
};

const orderLabels: Record<string, string> = {
  pending: "En attente de paiement",
  paid: "Paiement confirme",
  confirmed: "Confirmee",
  in_transit: "En cours de transport",
  completed: "Terminee",
  cancelled: "Annulee",
  refunded: "Remboursee"
};

const shipmentLabels: Record<string, string> = {
  awaiting_dropoff: "En attente de depot",
  received: "Colis receptionne",
  in_transit: "En transit",
  landed: "Arrive a destination",
  ready_for_pickup: "Disponible au retrait",
  delivered: "Remis au destinataire",
  cancelled: "Annule"
};

function money(cents: number, currency = "EUR") {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: currency.toUpperCase()
  }).format(Number(cents) / 100);
}

function dateLabel(value: string) {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric"
  }).format(new Date(value));
}

export default function AccountPage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [email, setEmail] = useState("");
  const [orders, setOrders] = useState<Order[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [flights, setFlights] = useState<Flight[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [loginRequired, setLoginRequired] = useState(false);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [now, setNow] = useState(0);

  useEffect(() => {
    let active = true;

    async function load() {
      const supabase = createClient();

      try {
        const { data: auth } = await supabase.auth.getUser();

        if (!active) return;

        if (!auth.user) {
          setLoginRequired(true);
          return;
        }

        setEmail(auth.user.email || "");
        setNow(Date.now());

        const [profileResult, orderResult] = await Promise.all([
          supabase
            .from("profiles")
            .select("full_name, phone")
            .eq("id", auth.user.id)
            .maybeSingle(),

          supabase
            .from("orders")
            .select("id, order_number, status, total_cents, currency, created_at, expires_at")
            .eq("customer_id", auth.user.id)
            .order("created_at", { ascending: false })
        ]);

        if (!active) return;

        if (orderResult.error) throw orderResult.error;

        if (!profileResult.error) {
          setProfile(profileResult.data as Profile | null);
        }

        const rows = (orderResult.data || []) as Order[];

        setOrders(rows);

        if (!rows.length) return;

        const ids = rows.map(order => order.id);

        const [itemResult, paymentResult] = await Promise.all([
          supabase
            .from("order_items")
            .select("id, order_id, quantity_kg, flight_id, subtotal_cents")
            .in("order_id", ids),

          supabase
            .from("payments")
            .select("order_id, status")
            .in("order_id", ids)
        ]);

        if (!active) return;

        if (itemResult.error || paymentResult.error) {
          setError("Certains details des commandes sont indisponibles.");
        }

        const orderItems = (itemResult.data || []) as Item[];

        setItems(orderItems);
        setPayments((paymentResult.data || []) as Payment[]);

        if (!orderItems.length) return;

        const [shipmentResult, flightResult] = await Promise.all([
          supabase
            .from("shipments")
            .select("id, order_item_id, tracking_number, recipient_name, status, package_count")
            .in("order_item_id", orderItems.map(item => item.id)),

          supabase
            .from("flights")
            .select("id, departure_airport, arrival_airport, departure_at")
            .in("id", [...new Set(orderItems.map(item => item.flight_id))])
        ]);

        if (!active) return;

        setShipments((shipmentResult.data || []) as Shipment[]);
        setFlights((flightResult.data || []) as Flight[]);

        if (shipmentResult.error || flightResult.error) {
          setError("Certains details des envois sont indisponibles.");
        }

      } catch {
        if (active) {
          setError("Impossible de charger toutes vos informations.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, []);

  async function logout() {
    const supabase = createClient();

    const { error } = await supabase.auth.signOut();

    if (error) {
      setError("Impossible de vous deconnecter.");
      return;
    }

    window.location.assign("/connexion");
  }

  const ongoing = orders.filter(order =>
    ["paid", "confirmed", "in_transit"].includes(order.status)
  );

  const completed = orders.filter(order =>
    order.status === "completed"
  );

  const visibleOrders = orders.filter(order => {
    if (filter === "ongoing") {
      return ["paid", "confirmed", "in_transit"].includes(order.status);
    }

    if (filter === "completed") {
      return order.status === "completed";
    }

    if (filter === "pending") {
      return order.status === "pending";
    }

    return true;
  });

  if (loading) {
    return (
      <main className={styles.loading}>
        <LoaderCircle size={38} className={styles.spin} />
        <p>Chargement de votre espace...</p>
      </main>
    );
  }

  if (loginRequired) {
    return (
      <main className={styles.loading}>
        <UserRound size={44} />
        <h1>Connectez-vous</h1>
        <Link href="/connexion" className={styles.primary}>
          Se connecter
        </Link>
      </main>
    );
  }

  const name = profile?.full_name?.trim();
  const initial = (name || email || "S").charAt(0).toUpperCase();

  return (
    <main className={styles.page}>
      <div className="container">

        <header className={styles.heading}>
          <div className={styles.identity}>
            <div className={styles.avatar}>{initial}</div>

            <div>
              <p>Votre espace personnel</p>
              <h1>Bonjour{name ? `, ${name.split(" ")[0]}` : ""}</h1>
              <span>{email}</span>
            </div>
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link href="/proposer" className={styles.secondary}><Plane size={17}/> Mes propositions</Link>
          <button className={styles.secondary} onClick={logout}>
            <LogOut size={17} />
            Deconnexion
          </button>
          </div>
        </header>

        {error && (
          <div className={styles.warning} role="alert">
            {error}
          </div>
        )}

        <section className={styles.stats}>
          <article className={styles.stat}>
            <div className={styles.statIcon}>
              <ShoppingBag size={24} />
            </div>
            <strong>{orders.length}</strong>
            <span>Commandes</span>
          </article>

          <article className={styles.stat}>
            <div className={styles.statIcon}>
              <Plane size={24} />
            </div>
            <strong>{ongoing.length}</strong>
            <span>En cours</span>
          </article>

          <article className={styles.stat}>
            <div className={styles.greenIcon}>
              <PackageCheck size={24} />
            </div>
            <strong>{completed.length}</strong>
            <span>Commandes livrees</span>
          </article>
        </section>

        <div className={styles.layout}>

          <section className={styles.ordersPanel}>

            <div className={styles.panelHeader}>
              <div>
                <h2>Mes commandes</h2>
                <p>Historique et informations de vos envois.</p>
              </div>
              <Package size={24} />
            </div>

            <div className={styles.filters}>
              {[
                ["all", "Toutes"],
                ["ongoing", "En cours"],
                ["completed", "Terminees"],
                ["pending", "En attente"]
              ].map(([value, label]) => (
                <button
                  key={value}
                  className={
                    filter === value ? styles.activeFilter : ""
                  }
                  onClick={() => setFilter(value)}
                >
                  {label}
                </button>
              ))}
            </div>

            {!visibleOrders.length && (
              <div className={styles.empty}>
                <Package size={42} />
                <h3>Aucune commande</h3>
                <p>Vos commandes apparaitront ici.</p>

                <Link href="/departures" className={styles.primary}>
                  Voir les prochains departs
                  <ArrowUpRight size={17} />
                </Link>
              </div>
            )}

            <div className={styles.orderList}>
              {visibleOrders.map(order => {
                const payment = payments.find(
                  p => p.order_id === order.id
                );

                const expired =
                  order.status === "pending" &&
                  !!order.expires_at &&
                  now > new Date(order.expires_at).getTime();

                const status = expired
                  ? "Reservation expiree"
                  : orderLabels[order.status] || order.status;

                const orderItems = items.filter(
                  item => item.order_id === order.id
                );

                const paid = payment?.status === "succeeded";

                return (
                  <details className={styles.order} key={order.id}>

                    <summary className={styles.orderSummary}>
                      <div className={styles.orderIcon}>
                        <Package size={22} />
                      </div>

                      <div className={styles.orderIdentity}>
                        <strong>{order.order_number}</strong>
                        <span>{dateLabel(order.created_at)}</span>

                        <span className={
                          order.status === "completed"
                            ? styles.badgeGreen
                            : order.status === "pending"
                              ? styles.badgeAmber
                              : styles.badge
                        }>
                          {status}
                        </span>
                      </div>

                      <strong className={styles.price}>
                        {money(order.total_cents, order.currency)}
                      </strong>

                      <ChevronDown
                        size={18}
                        className={styles.chevron}
                      />
                    </summary>

                    <div className={styles.orderDetails}>

  {paid && (
    <PaymentReceiptButton orderId={order.id} />
  )}


                      <div className={styles.paymentLine}>
                        <span>Paiement</span>
                        <strong>
                          {paid
                            ? "Confirme"
                            : payment?.status === "refunded"
                              ? "Rembourse"
                              : "Non confirme"}
                        </strong>
                      </div>

                      {orderItems.map(item => {
                        const flight = flights.find(
                          f => f.id === item.flight_id
                        );

                        const shipment = shipments.find(
                          s => s.order_item_id === item.id
                        );

                        return (
                          <article
                            key={item.id}
                            className={styles.shipment}
                          >

                            <div className={styles.route}>
                              <Plane size={20} />

                              <strong>
                                {flight
                                  ? `${flight.departure_airport} - ${flight.arrival_airport}`
                                  : "Votre envoi"}
                              </strong>

                              <span>{item.quantity_kg} kg</span>
                            </div>

                            {flight && (
                              <p>
                                Depart : {dateLabel(flight.departure_at)}
                              </p>
                            )}

                            {shipment && (
                              <>
                                <p>
                                  Destinataire : {shipment.recipient_name}
                                </p>

                                <p>
                                  {shipment.package_count} colis
                                </p>

                                <div className={styles.tracking}>
                                  <small>Numero de suivi</small>
                                  <strong>
                                    {shipment.tracking_number}
                                  </strong>
                                </div>

                                <span className={styles.badge}>
                                  {shipmentLabels[shipment.status]
                                    || shipment.status}
                                </span>
                              </>
                            )}

                          </article>
                        );
                      })}

                      {paid &&
                        ["paid", "confirmed", "in_transit"].includes(order.status) && (
                        <Link
                          href="/mon-compte/retrait"
                          className={styles.secondary}
                        >
                          <QrCode size={18} />
                          Voir mes bons de retrait
                        </Link>
                      )}

                    </div>
                  </details>
                );
              })}
            </div>
          </section>

          <aside className={styles.sidebar}>

            <article className={styles.pickupCard}>
              <QrCode size={35} />

              <h2>Mes bons de retrait</h2>

              <p>
                Retrouvez les QR codes a presenter lors de la
                recuperation de vos colis.
              </p>

              <Link href="/mon-compte/retrait">
                Acceder a mes QR codes
                <ArrowUpRight size={18} />
              </Link>
            </article>

            <article className={styles.infoCard}>
              <h2>Mes informations</h2>

              <div className={styles.infoLine}>
                <UserRound size={20} />
                <div>
                  <small>Nom complet</small>
                  <strong>{name || "Non renseigne"}</strong>
                </div>
              </div>

              <div className={styles.infoLine}>
                <Mail size={20} />
                <div>
                  <small>Adresse e-mail</small>
                  <strong>{email}</strong>
                </div>
              </div>

              <div className={styles.infoLine}>
                <Phone size={20} />
                <div>
                  <small>Telephone</small>
                  <strong>{profile?.phone || "Non renseigne"}</strong>
                </div>
              </div>
            </article>

            <article className={styles.infoCard}>
              <Clock size={24} />

              <h2>Prochain envoi ?</h2>

              <p>Consultez les prochains vols disponibles.</p>

              <Link href="/departures" className={styles.primary}>
                Reserver un envoi
                <ArrowUpRight size={17} />
              </Link>
            </article>

          </aside>
        </div>
      </div>
    </main>
  );
}