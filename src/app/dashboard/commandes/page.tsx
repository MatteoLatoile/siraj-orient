"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  Search, Package, Plane, UserRound, Phone,
  Mail, X, LoaderCircle, ArrowRight, Check, MapPin, QrCode,
  CreditCard, ChevronLeft, ChevronRight
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";
import styles from "./shipment-status.module.css";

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
  status: string;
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
  paid: "Payée",
  confirmed: "Colis réceptionnés",
  in_transit: "En cours de transport",
  completed: "Terminée",
  cancelled: "Annulée",
  refunded: "Remboursée"
};

const shipmentStatuses: Record<string, string> = {
  awaiting_dropoff: "En attente de dépôt",
  received: "Colis réceptionné",
  in_transit: "En cours de transport",
  landed: "Arrivé à destination",
  ready_for_pickup: "Disponible au retrait",
  delivered: "Remis au destinataire",
  cancelled: "Annulé"
};

const shipmentSteps = [
  ["awaiting_dropoff", "En attente de dépôt"],
  ["received", "Réceptionné"],
  ["in_transit", "En transport"],
  ["landed", "Arrivé à destination"],
  ["ready_for_pickup", "Prêt au retrait"],
  ["delivered", "Remis"]
] as const;

function allowedStatuses(status: string): string[] {
  const current = shipmentSteps.findIndex(([value]) => value === status);
  return current < 0 ? [] : shipmentSteps.slice(current + 1, -1).map(([value]) => value);
}

const activeOrderStatuses = ["paid", "confirmed", "in_transit"];

function ShipmentStatusControl({
  shipment, orderStatus, busy, onAdvance
}: {
  shipment: Shipment;
  orderStatus: string;
  busy: boolean;
  onAdvance: (shipment: Shipment, next: string, location: string) => Promise<void>;
}) {
  const options = allowedStatuses(shipment.status);
  const active = activeOrderStatuses.includes(orderStatus);
  const current = shipmentSteps.findIndex(([value]) => value === shipment.status);
  const [location, setLocation] = useState("");
  const [target, setTarget] = useState(options[0] || "");

  return (
    <section className={styles.control} aria-label="Modifier le statut du colis">
      <div className={styles.controlHeading}>
        <h4><MapPin size={17}/> Suivi et statut du colis</h4>
        <span className={`order-status order-status-${shipment.status}`}>
          {shipmentStatuses[shipment.status] || shipment.status}
        </span>
      </div>

      <div className={styles.identity}>
        <strong>{shipment.recipient_name}</strong>
        <span>{shipment.tracking_number}</span>
      </div>

      {current >= 0 && (
        <ol className={styles.steps} aria-label="Étapes du transport">
          {shipmentSteps.map(([value, label], index) => {
            const recorded = index < current && (shipment.tracking_events || []).some(event => event.status === value);
            const skipped = index < current && !recorded;
            return (
              <li key={value} className={index === current ? styles.current : recorded ? styles.done : skipped ? styles.skipped : styles.future}
                aria-current={index === current ? "step" : undefined}>
                <span className={styles.stepDot}>
                  {recorded ? <Check size={13} strokeWidth={3}/> : skipped ? "–" : index + 1}
                </span>
                <span>{label}{skipped && <small className={styles.skippedLabel}>Non enregistré</small>}</span>
              </li>
            );
          })}
        </ol>
      )}

      {active && options.length > 0 ? (
        <form className={styles.form} onSubmit={e => {
          e.preventDefault();
          if (options.includes(target) && !busy) void onAdvance(shipment, target, location);
        }}>
          <label>
            Nouveau statut
            <select value={target} disabled={busy} onChange={e => setTarget(e.target.value)}>
              <option value="">Sélectionner une étape</option>
              {options.map(value => (
                <option key={value} value={value}>
                  {shipmentStatuses[value]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Lieu (facultatif)
            <input value={location} disabled={busy} maxLength={200}
              onChange={e => setLocation(e.target.value)} placeholder="Ex. Aéroport de Médine"/>
          </label>
          <button className="dash-primary" type="submit" disabled={busy || !options.includes(target)}>
            <Check size={18}/> Enregistrer le statut
          </button>
          <small className={styles.hint}><Mail size={15}/> Seule l’étape sélectionnée est enregistrée et notifiée par e-mail.</small>
        </form>
      ) : shipment.status === "ready_for_pickup" && active ? (
        <div className={styles.notice}>
          <QrCode size={20}/>
          <div>
            <strong>En attente de remise au destinataire</strong>
            <small>Scannez le QR code du bon de retrait pour confirmer la remise finale.</small>
            <Link href="/dashboard/retrait" className={styles.pickupLink}>Remise des colis <ArrowRight size={16}/></Link>
          </div>
        </div>
      ) : current < 0 || shipment.status !== "delivered" ? (
        <small className={styles.hint}>Aucune modification disponible pour cette commande.</small>
      ) : (
        <div className={styles.notice}><Check size={20}/><strong>Remise confirmée au destinataire.</strong></div>
      )}
    </section>
  );
}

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
  const [error, setError] = useState("");
  const [detailError, setDetailError] = useState("");
  const [statusError, setStatusError] = useState("");
  const [statusSuccess, setStatusSuccess] = useState("");
  const [saving, setSaving] = useState(false);
  const savingLock = useRef(false);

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

    async function loadDétails() {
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
                tracking_events(id,status,title,location,created_at)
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

    void loadDétails();

    return () => { active = false; };
  }, [selectedId, revision]);

  async function advanceShipment(shipment: Shipment, next: string, location: string) {
    if (savingLock.current || detailLoading || detailError || !selected ||
        !activeOrderStatuses.includes(selected.status) ||
        !allowedStatuses(shipment.status).includes(next)) return;

    savingLock.current = true;
    setSaving(true);
    setStatusError("");
    setStatusSuccess("");

    try {
      const { error } = await createClient().rpc("advance_shipment", {
        p_shipment_id: shipment.id,
        p_status: next,
        p_location: location.trim() || null
      });
      if (error) throw error;
      setStatusSuccess(`${shipment.tracking_number} : ${shipmentStatuses[next]}. Statut enregistré.`);
      setDetailLoading(true);
      setRevision(r => r + 1);
    } catch {
      setStatusError("Impossible de modifier le statut. Actualisez la commande avant de réessayer.");
      setDetailLoading(true);
      setRevision(r => r + 1);
    } finally {
      savingLock.current = false;
      setSaving(false);
    }
  }

  function openOrder(order: Order) {
    setStatusSuccess("");
    setStatusError("");
    setItems([]);
    setPayment(null);
    setDetailError("");
    setDetailLoading(true);
    setSelected(order);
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
            <option value="order_number">Référence</option>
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
                  <th>Référence</th>
                  <th>Client</th>
                  <th>Date</th>
                  <th>Montant</th>
                  <th>Statut</th>
                  <th>Gestion des colis</th>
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
                        className={styles.manageButton}
                        onClick={() => openOrder(order)}
                      >
                        <Package size={17}/> Gérer les colis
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
            <strong>Aucune commande trouvée</strong>
          </div>
        )}

        <div className="orders-pagination">
          <span>{count} commande(s)</span>
          <div>
            <button
              disabled={page === 0}
              onClick={() => setPage(p => p - 1)}
              aria-label="Page précédente"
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
            aria-label="Détails de la commande"
          >
            <div className="flight-modal-heading">
              <div>
                <h2>{selected.order_number}</h2>
                <p>Gestion des colis · {date(selected.created_at)}</p>
              </div>
              <button
                onClick={() => setSelected(null)}
                disabled={saving}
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

              {detailError && <div className="auth-error" role="alert">{detailError}
                <button className="dash-secondary" disabled={detailLoading} onClick={() => setRevision(r => r + 1)}>Réessayer</button>
              </div>}
              {statusSuccess && <div role="status" className={styles.success}><Check size={18}/>{statusSuccess}</div>}
              {statusError && <div role="alert" className="auth-error">{statusError}</div>}

              {detailLoading ? (
                <div className="dash-empty">
                  <LoaderCircle className="dash-spin" size={26}/>
                </div>
              ) : detailError ? null : (
                <>
                  {!items.length && <p>Aucun colis associé à cette commande.</p>}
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
                              <small>Départ : {date(flight.departure_at)} (heure de Médine)</small>
                            </div>
                          </div>
                        )}

                        <div className="order-item-info">
                          <span>{item.package_name || "Au kilo"}</span>
                          <strong>{item.quantity_kg} kg</strong>
                          <strong>{money(item.subtotal_cents,selected.currency)}</strong>
                        </div>

                        {!asArray(item.shipments).length && <p>Aucun colis associé à cet envoi.</p>}
                        {asArray(item.shipments).map(shipment => (
                          <div className="shipment-details" key={shipment.id}>
                            <ShipmentStatusControl
                              key={shipment.id + ":" + shipment.status}
                              shipment={shipment}
                              orderStatus={selected.status}
                              busy={saving || detailLoading}
                              onAdvance={advanceShipment}
                            />
                            <h4>Destinataire</h4>
                            <p>{shipment.recipient_name}</p>
                            <p><Phone size={15}/>{shipment.recipient_phone}</p>

                            <h4>Informations du colis</h4>
                            <p>{shipment.package_count} colis</p>
                            <p>{shipment.contents_description}</p>
                            <p>
                              Valeur déclarée : {money(shipment.declared_value_cents || 0)}
                            </p>

                            <h4>Historique du colis</h4>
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
                          </div>
                        ))}
                      </section>
                    );
                  })}
                  <section className="order-detail-section">
                    <h3><UserRound size={19}/> Expéditeur</h3>
                    <p><strong>{selected.sender_name}</strong></p>
                    <p><Mail size={15}/>{selected.sender_email}</p>
                    <p><Phone size={15}/>{selected.sender_phone}</p>
                  </section>

                  <section className="order-detail-section">
                    <h3><CreditCard size={19}/> Paiement</h3>
                    <p>
                      {payment?.status === "succeeded"
                        ? `Paiement reçu : ${money(payment.amount_cents,payment.currency)}`
                        : payment?.status === "refunded"
                          ? "Paiement remboursé"
                          : "Paiement non confirmé"}
                    </p>
                    {payment?.paid_at && <p>{date(payment.paid_at)}</p>}
                  </section>

                </>
              )}
            </div>
          </section>
        </div>
      )}
    </>
  );
}

