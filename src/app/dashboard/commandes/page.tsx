"use client";

import { useEffect, useState } from "react";
import {
  Search, Package, Plane, UserRound, Phone,
  Mail, X, Eye, LoaderCircle, ArrowRight,
  Clock3, MapPin, CreditCard, ChevronLeft, ChevronRight
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";

type Order = {
  id: string;
  order_number: string;
  sender_name: string;
  sender_email: string;
  sender_phone: string;
  total_cents: number;
  currency: string;
  status: string;
  created_at: string;
};

type TrackingEvent = {
  id: string;
  title: string;
  location: string | null;
  created_at: string;
};

type Shipment = {
  id: string;
  tracking_number: string;
  recipient_name: string;
  recipient_phone: string;
  contents_description: string;
  declared_value_cents: number;
  package_count: number;
  status: string;
  tracking_events: TrackingEvent[];
};

type Flight = {
  flight_number: string;
  airline: string;
  departure_airport: string;
  arrival_airport: string;
  departure_at: string;
  arrival_at: string;
};

type OrderItem = {
  id: string;
  quantity_kg: number;
  subtotal_cents: number;
  package_name: string | null;
  flights: Flight | Flight[] | null;
  shipments: Shipment | Shipment[] | null;
};

type Payment = {
  status: string;
  amount_cents: number;
  paid_at: string | null;
  currency: string;
};

const orderStatuses: Record<string, string> = {
  pending: "En attente",
  paid: "Payee",
  confirmed: "Colis receptionnes",
  in_transit: "En cours de transport",
  completed: "Terminee",
  cancelled: "Annulee",
  refunded: "Remboursee"
};

const shipmentStatuses: Record<string, string> = {
  awaiting_dropoff: "En attente de depot",
  received: "Colis receptionne",
  in_transit: "En cours de transport",
  landed: "Arrive a destination",
  ready_for_pickup: "Disponible au retrait",
  delivered: "Remis au destinataire",
  cancelled: "Annule"
};

const nextStatuses: Record<string, string> = {
  awaiting_dropoff: "received",
  received: "in_transit",
  in_transit: "landed",
  landed: "ready_for_pickup",
  ready_for_pickup: "delivered"
};

const nextLabels: Record<string, string> = {
  received: "Confirmer la reception",
  in_transit: "Marquer en transport",
  landed: "Confirmer l'arrivee",
  ready_for_pickup: "Autoriser le retrait",
  delivered: "Confirmer la remise"
};

function money(cents: number, currency = "EUR") {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency
  }).format(cents / 100);
}

function date(value: string) {
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Riyadh"
  }).format(new Date(value));
}

function asArray<T>(value: T | T[] | null): T[] {
  return Array.isArray(value) ? value : value ? [value] : [];
}

function Status({ status }: { status: string }) {
  return (
    <span className={`order-status order-status-${status}`}>
      {orderStatuses[status] || shipmentStatuses[status] || status}
    </span>
  );
}

const PAGE_SIZE = 20;

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [items, setItems] = useState<OrderItem[]>([]);
  const [payment, setPayment] = useState<Payment | null>(null);
  const [selected, setSelected] = useState<Order | null>(null);
  const [search, setSearch] = useState("");
  const [searchField, setSearchField] = useState("order_number");
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(0);
  const [count, setCount] = useState(0);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [saving, setSaving] = useState("");
  const [error, setError] = useState("");
  const [detailError, setDetailError] = useState("");
  const [locations, setLocations] = useState<Record<string,string>>({});

  const selectedId = selected?.id;

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError("");

      try {
        const supabase = createClient();

        let query = supabase
          .from("orders")
          .select("*", { count: "exact" })
          .order("created_at", { ascending: false });

        if (filter !== "all") {
          query = query.eq("status", filter);
        }

        if (search.trim()) {
          query = query.ilike(searchField, `%${search.trim()}%`);
        }

        const { data, error, count } = await query.range(
          page * PAGE_SIZE,
          (page + 1) * PAGE_SIZE - 1
        );

        if (error) throw error;
        if (!active) return;

        setOrders(data || []);
        setCount(count || 0);
      } catch {
        if (active) setError("Impossible de charger les commandes.");
      } finally {
        if (active) setLoading(false);
      }
    }

    const timer = window.setTimeout(() => void load(), 250);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [search, searchField, filter, page, revision]);

  useEffect(() => {
    if (!selectedId) return;

    let active = true;

    async function loadDetails() {
      setDetailLoading(true);
      setDetailError("");

      try {
        const supabase = createClient();

        const [orderResult, itemResult, paymentResult] = await Promise.all([
          supabase.from("orders")
            .select("*")
            .eq("id", selectedId)
            .single(),

          supabase.from("order_items")
            .select(`
              id,quantity_kg,subtotal_cents,package_name,
              flights(
                flight_number,airline,
                departure_airport,arrival_airport,
                departure_at,arrival_at
              ),
              shipments(
                id,tracking_number,recipient_name,
                recipient_phone,contents_description,
                declared_value_cents,package_count,status,
                tracking_events(id,title,location,created_at)
              )
            `)
            .eq("order_id", selectedId),

          supabase.from("payments")
            .select("status,amount_cents,paid_at,currency")
            .eq("order_id", selectedId)
            .maybeSingle()
        ]);

        if (orderResult.error || itemResult.error || paymentResult.error) {
          throw new Error("Chargement impossible");
        }

        if (!active) return;

        setSelected(orderResult.data);
        setItems((itemResult.data || []) as unknown as OrderItem[]);
        setPayment(paymentResult.data);
      } catch {
        if (active) setDetailError("Impossible de charger cette commande.");
      } finally {
        if (active) setDetailLoading(false);
      }
    }

    void loadDetails();

    return () => { active = false; };
  }, [selectedId, revision]);

  function openOrder(order: Order) {
    setItems([]);
    setPayment(null);
    setDetailError("");
    setDetailLoading(true);
    setLocations({});
    setSelected(order);
  }

  async function advanceShipment(shipment: Shipment) {
    const next = nextStatuses[shipment.status];

    if (!next || saving) return;

    if (!window.confirm(`${nextLabels[next]} ?`)) return;

    setSaving(shipment.id);
    setDetailError("");

    try {
      const { error } = await createClient().rpc(
        "advance_shipment",
        {
          p_shipment_id: shipment.id,
          p_status: next,
          p_location: locations[shipment.id] || null
        }
      );

      if (error) throw error;

      setRevision(value => value + 1);
    } catch (err) {
      setDetailError(
        typeof err === "object" && err !== null && "message" in err
          ? String(err.message)
          : "Impossible de modifier le statut."
      );
    } finally {
      setSaving("");
    }
  }

  return (
    <>
      <div className="dash-heading">
        <div>
          <h1>Commandes</h1>
          <p>Gérez les réservations et les envois de vos clients.</p>
        </div>
        <button
          className="dash-secondary"
          onClick={() => setRevision(r => r + 1)}
        >
          Actualiser
        </button>
      </div>

      <section className="dash-panel">
        <div className="orders-toolbar">
          <select
            value={searchField}
            onChange={e => {
              setSearchField(e.target.value);
              setPage(0);
            }}
          >
            <option value="order_number">Reference</option>
            <option value="sender_name">Nom du client</option>
          </select>

          <div className="flight-admin-search">
            <Search size={18}/>
            <input
              value={search}
              placeholder="Rechercher..."
              onChange={e => {
                setSearch(e.target.value);
                setPage(0);
              }}
            />
          </div>

          <select
            value={filter}
            onChange={e => {
              setFilter(e.target.value);
              setPage(0);
            }}
          >
            <option value="all">Tous les statuts</option>
            {Object.entries(orderStatuses).map(([value,label]) => (
              <option value={value} key={value}>{label}</option>
            ))}
          </select>
        </div>

        {error && <div className="auth-error">{error}</div>}

        {loading ? (
          <div className="dash-empty">
            <LoaderCircle className="dash-spin" size={28}/>
          </div>
        ) : orders.length ? (
          <div className="dash-table-scroll">
            <table className="dash-table orders-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Client</th>
                  <th>Date</th>
                  <th>Montant</th>
                  <th>Statut</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {orders.map(order => (
                  <tr key={order.id}>
                    <td><strong>{order.order_number}</strong></td>
                    <td>
                      <strong>{order.sender_name}</strong>
                      <small>{order.sender_email}</small>
                    </td>
                    <td>{date(order.created_at)}</td>
                    <td>
                      <strong>{money(order.total_cents,order.currency)}</strong>
                    </td>
                    <td><Status status={order.status}/></td>
                    <td>
                      <button
                        className="order-view-button"
                        onClick={() => openOrder(order)}
                        aria-label="Voir la commande"
                      >
                        <Eye size={18}/>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="dash-empty">
            <Package size={34}/>
            <strong>Aucune commande trouvee</strong>
          </div>
        )}

        <div className="orders-pagination">
          <span>{count} commande(s)</span>
          <div>
            <button
              disabled={page === 0}
              onClick={() => setPage(p => p - 1)}
              aria-label="Page precedente"
            ><ChevronLeft size={18}/></button>

            <span>{page + 1} / {Math.max(1,Math.ceil(count/PAGE_SIZE))}</span>

            <button
              disabled={(page+1)*PAGE_SIZE >= count}
              onClick={() => setPage(p => p+1)}
              aria-label="Page suivante"
            ><ChevronRight size={18}/></button>
          </div>
        </div>
      </section>

      {selected && (
        <div className="flight-modal-overlay">
          <section
            className="flight-modal order-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Details de la commande"
          >
            <div className="flight-modal-heading">
              <div>
                <h2>{selected.order_number}</h2>
                <p>{date(selected.created_at)}</p>
              </div>
              <button
                disabled={Boolean(saving)}
                onClick={() => setSelected(null)}
                aria-label="Fermer"
              >
                <X size={24}/>
              </button>
            </div>

            <div className="order-detail-body">
              <div className="order-detail-summary">
                <div>
                  <small>Montant de la commande</small>
                  <strong>{money(selected.total_cents,selected.currency)}</strong>
                </div>
                <Status status={selected.status}/>
              </div>

              <section className="order-detail-section">
                <h3><UserRound size={19}/> Expediteur</h3>
                <p><strong>{selected.sender_name}</strong></p>
                <p><Mail size={15}/>{selected.sender_email}</p>
                <p><Phone size={15}/>{selected.sender_phone}</p>
              </section>

              {detailError && <div className="auth-error">{detailError}</div>}

              {detailLoading ? (
                <div className="dash-empty">
                  <LoaderCircle className="dash-spin" size={26}/>
                </div>
              ) : (
                <>
                  <section className="order-detail-section">
                    <h3><CreditCard size={19}/> Paiement</h3>
                    <p>
                      {payment?.status === "succeeded"
                        ? `Paiement recu : ${money(payment.amount_cents,payment.currency)}`
                        : payment?.status === "refunded"
                          ? "Paiement rembourse"
                          : "Paiement non confirme"}
                    </p>
                    {payment?.paid_at && <p>{date(payment.paid_at)}</p>}
                  </section>

                  {items.map((item,index) => {
                    const flight = asArray(item.flights)[0];

                    return (
                      <section className="order-shipment-card" key={item.id}>
                        <h3><Package size={20}/> Envoi {index+1}</h3>

                        {flight && (
                          <div className="order-flight-box">
                            <Plane size={22}/>
                            <div>
                              <strong>
                                {flight.departure_airport} - {flight.arrival_airport}
                              </strong>
                              <small>{flight.airline} · {flight.flight_number}</small>
                              <small>Depart : {date(flight.departure_at)} (heure de Medine)</small>
                            </div>
                          </div>
                        )}

                        <div className="order-item-info">
                          <span>{item.package_name || "Au kilo"}</span>
                          <strong>{item.quantity_kg} kg</strong>
                          <strong>{money(item.subtotal_cents,selected.currency)}</strong>
                        </div>

                        {asArray(item.shipments).map(shipment => (
                          <div className="shipment-details" key={shipment.id}>
                            <h4>Destinataire</h4>
                            <p>{shipment.recipient_name}</p>
                            <p><Phone size={15}/>{shipment.recipient_phone}</p>

                            <h4>Informations du colis</h4>
                            <p>{shipment.package_count} colis</p>
                            <p>{shipment.contents_description}</p>
                            <p>
                              Valeur declaree : {money(shipment.declared_value_cents || 0)}
                            </p>

                            <h4>Numero de suivi</h4>
                            <div className="tracking-reference">
                              {shipment.tracking_number}
                            </div>

                            <h4>Statut de l'envoi</h4>
                            <span className={`order-status order-status-${shipment.status}`}>
                              {shipmentStatuses[shipment.status]}
                            </span>

                            <div className="order-timeline">
                              {[...(shipment.tracking_events || [])]
                                .sort((a,b) => Date.parse(a.created_at)-Date.parse(b.created_at))
                                .map(event => (
                                  <div className="order-timeline-item" key={event.id}>
                                    <span className="timeline-dot"/>
                                    <div>
                                      <strong>{event.title}</strong>
                                      <small>{date(event.created_at)}</small>
                                      {event.location && <small>{event.location}</small>}
                                    </div>
                                  </div>
                                ))}
                            </div>

                            {["paid","confirmed","in_transit"].includes(selected.status)
                              && shipment.status !== "ready_for_pickup" && nextStatuses[shipment.status] && (
                              <div className="shipment-action">
                                <label>Lieu (facultatif)</label>
                                <input
                                  value={locations[shipment.id] || ""}
                                  maxLength={200}
                                  placeholder="Ex. Aeroport CDG"
                                  onChange={e => setLocations(old => ({
                                    ...old,
                                    [shipment.id]:e.target.value
                                  }))}
                                />
                                <button
                                  className="dash-primary"
                                  disabled={Boolean(saving)}
                                  onClick={() => advanceShipment(shipment)}
                                >
                                  {saving === shipment.id
                                    ? <LoaderCircle className="dash-spin" size={18}/>
                                    : <ArrowRight size={18}/>}
                                  {nextLabels[nextStatuses[shipment.status]]}
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                      </section>
                    );
                  })}
                </>
              )}
            </div>
          </section>
        </div>
      )}
    </>
  );
}

