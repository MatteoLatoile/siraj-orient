"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  Package, Search, Plane, MapPin, Download, Printer,
  Eye, X, LoaderCircle, ChevronLeft, ChevronRight, ArrowRight,
  RefreshCw
} from "lucide-react";

import styles from "../operations.module.css";

type Event = {
  id: string;
  title: string;
  location: string | null;
  created_at: string;
};

type Shipment = {
  id: string;
  tracking_number: string;
  order_number: string;
  recipient_name: string;
  recipient_phone: string;
  sender_name: string;
  sender_email: string;
  sender_phone: string;
  contents_description: string;
  declared_value_cents: number;
  package_count: number;
  quantity_kg: number;
  actual_weight_kg: number | null;
  status: string;
  order_status: string;
  flight_id: string;
  flight_number: string;
  airline: string;
  departure_airport: string;
  arrival_airport: string;
  departure_at: string;
  delivered_at: string | null;
  events: Event[];
};

type Flight = {
  id: string;
  flight_number: string;
  departure_airport: string;
  arrival_airport: string;
  departure_at: string;
};

const statuses: Record<string, string> = {
  awaiting_dropoff: "En attente de dépôt",
  received: "Réceptionné",
  in_transit: "En transport",
  landed: "Arrivé à destination",
  ready_for_pickup: "Disponible au retrait",
  delivered: "Remis au destinataire",
  cancelled: "Annulé"
};

const shipmentSteps = ["awaiting_dropoff", "received", "in_transit", "landed", "ready_for_pickup", "delivered"];

function allowedStatuses(status: string): string[] {
  const current = shipmentSteps.indexOf(status);
  return current < 0 ? [] : shipmentSteps.slice(current + 1, -1);
}

function date(value: string) {
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Riyadh"
  }).format(new Date(value));
}

function money(cents: number) {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR"
  }).format(cents / 100);
}

export default function ShipmentDashboard() {
  const [rows, setRows] = useState<Shipment[]>([]);
  const [flights, setFlights] = useState<Flight[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [flight, setFlight] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [location, setLocation] = useState("");
  const [target, setTarget] = useState("");
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [printRows, setPrintRows] = useState<Shipment[] | null>(null);
  const [printTitle, setPrintTitle] = useState("");

  const selected = rows.find(row => row.id === selectedId);
  const currentFlight = flights.find(f => f.id === flight);

  useEffect(() => {
    let active = true;

    const params = new URLSearchParams(window.location.search);
    const initialFlight = params.get("vol");
    const initialTracking = params.get("suivi");
    const timer = window.setTimeout(() => {
      if (initialTracking) setSearch(initialTracking.slice(0, 200));
      if (initialFlight && /^[0-9a-f-]{36}$/i.test(initialFlight)) {
        setFlight(initialFlight);
      }
    }, 0);

    async function loadFlights() {
      const result = await createClient()
        .from("flights")
        .select("id,flight_number,departure_airport,arrival_airport,departure_at")
        .order("departure_at", { ascending: false });

      if (active && !result.error) {
        setFlights(result.data || []);
      }
    }

    void loadFlights();

    return () => { active = false; window.clearTimeout(timer); };
  }, []);

  useEffect(() => {
    let active = true;

    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError("");

      try {
        const { data, error } = await createClient().rpc(
          "admin_shipments_overview",
          {
            p_search: search,
            p_status: status,
            p_flight_id: flight || null,
            p_page: page,
            p_limit: 25
          }
        );

        if (error) throw error;

        if (active) {
          setRows(data?.shipments || []);
          setTotal(Number(data?.total || 0));
        }

      } catch {
        if (active) {
          setRows([]);
          setTotal(0);
          setError("Impossible de charger les envois.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }, 200);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [search, status, flight, page, revision]);

  useEffect(() => {
    if (!printRows) return;

    const finish = () => setPrintRows(null);

    window.addEventListener("afterprint", finish);

    const timer = window.setTimeout(() => window.print(), 150);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("afterprint", finish);
    };
  }, [printRows]);

  async function advance(shipment: Shipment) {
    const next = target;

    if (!allowedStatuses(shipment.status).includes(next) || saving || loading ||
        !["paid", "confirmed", "in_transit"].includes(shipment.order_status)) return;

    if (!window.confirm(`Confirmer : ${statuses[next]} ?`)) return;

    setSaving(true);
    setError("");

    try {
      const { error } = await createClient().rpc(
        "advance_shipment",
        {
          p_shipment_id: shipment.id,
          p_status: next,
          p_location: location.trim() || null
        }
      );

      if (error) throw error;

      setLocation("");
      setTarget("");
      setLoading(true);
      setRevision(value => value + 1);

    } catch {
      setError("Impossible de modifier le statut de cet envoi.");
    } finally {
      setSaving(false);
    }
  }

  async function exportManifest(format: "csv" | "print") {
    if (!flight || exporting) return;

    setExporting(true);
    setError("");

    try {
      const { data, error } = await createClient().rpc(
        "admin_shipments_overview",
        {
          p_search: "",
          p_status: "",
          p_flight_id: flight,
          p_page: 1,
          p_limit: 0
        }
      );

      if (error) throw error;

      const shipments: Shipment[] = data?.shipments || [];

      if (format === "print") {
        setPrintTitle(
          currentFlight
            ? `${currentFlight.flight_number} - ${currentFlight.departure_airport} / ${currentFlight.arrival_airport}`
            : "Liste des envois"
        );

        setPrintRows(shipments);
        return;
      }

      function escape(value: string | number | null) {
        let text = typeof value === "number"
          ? String(value).replace(".", ",")
          : String(value ?? "");

        if (typeof value !== "number" &&
            /^[\s\uFEFF]*[=+\-@]|^[\t\r\n]/.test(text)) {
          text = "'" + text;
        }

        return '"' + text.replace(/"/g, '""') + '"';
      }

      const csvRows = [
        [
          "Commande", "Suivi", "Vol", "Départ", "Arrivée",
          "Expéditeur", "Téléphone expéditeur",
          "Destinataire", "Téléphone destinataire",
          "Nombre de colis", "Poids réservé (kg)",
          "Poids réel (kg)", "Contenu déclaré",
          "Valeur déclarée (EUR)", "Statut"
        ],
        ...shipments.map(s => [
          s.order_number,
          s.tracking_number,
          s.flight_number,
          s.departure_airport,
          s.arrival_airport,
          s.sender_name,
          s.sender_phone,
          s.recipient_name,
          s.recipient_phone,
          s.package_count,
          s.quantity_kg,
          s.actual_weight_kg,
          s.contents_description,
          s.declared_value_cents / 100,
          statuses[s.status] || s.status
        ])
      ];

      const csv = csvRows
        .map(row => row.map(escape).join(";"))
        .join("\r\n");

      const url = URL.createObjectURL(
        new Blob(["\uFEFF", csv], {
          type: "text/csv;charset=utf-8"
        })
      );

      const link = document.createElement("a");
      link.href = url;
      link.download = `Siraj-Orient-Envois-${currentFlight?.flight_number || flight}.csv`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => URL.revokeObjectURL(url), 1000);

    } catch {
      setError("Impossible de générer la liste des envois.");
    } finally {
      setExporting(false);
    }
  }

  return (
    <main>
      <div className={styles.screen}>
        <div className="dash-heading">
          <div>
            <h1>Suivi des envois</h1>
            <p>Gérez le parcours de chaque colis.</p>
          </div>

          <button
            className="dash-secondary"
            disabled={loading}
            onClick={() => setRevision(r => r + 1)}
          >
            <RefreshCw size={18}/> Actualiser
          </button>
        </div>

        <section className={styles.panel}>
          <div className={styles.toolbar}>
            <div className="flight-admin-search">
              <Search size={18}/>
              <input
                value={search}
                aria-label="Rechercher un envoi"
                placeholder="Suivi, commande, nom..."
                onChange={e => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>

            <select
              aria-label="Statut de l’envoi"
              value={status}
              onChange={e => {
                setStatus(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Tous les statuts</option>
              {Object.entries(statuses).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>

            <select
              aria-label="Vol"
              value={flight}
              onChange={e => {
                setFlight(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Tous les vols</option>
              {flights.map(f => (
                <option key={f.id} value={f.id}>
                  {f.flight_number} · {f.departure_airport}-{f.arrival_airport}
                </option>
              ))}
            </select>
          </div>

          {flight && (
            <div className={styles.exportBar}>
              <div>
                <strong>Liste des envois du vol</strong>
                <small>Inclut tous les envois payés de ce départ.</small>
              </div>

              <button
                className="dash-secondary"
                disabled={exporting}
                onClick={() => void exportManifest("print")}
              >
                <Printer size={18}/> Imprimer
              </button>

              <button
                className="dash-primary"
                disabled={exporting}
                onClick={() => void exportManifest("csv")}
              >
                {exporting
                  ? <LoaderCircle className="dash-spin" size={18}/>
                  : <Download size={18}/>}
                Exporter CSV
              </button>
            </div>
          )}

          {error && <div role="alert" className="auth-error">{error}</div>}

          {loading ? (
            <div className="dash-empty">
              <LoaderCircle className="dash-spin" size={28}/>
            </div>
          ) : (
            <div className="dash-table-scroll">
              <table className="dash-table">
                <thead>
                  <tr>
                    <th>Numéro de suivi</th>
                    <th>Destinataire</th>
                    <th>Vol</th>
                    <th>Poids</th>
                    <th>Statut</th>
                    <th>Détails</th>
                  </tr>
                </thead>

                <tbody>
                  {rows.map(s => (
                    <tr key={s.id}>
                      <td>
                        <strong>{s.tracking_number}</strong>
                        <small>{s.order_number}</small>
                      </td>
                      <td>
                        <strong>{s.recipient_name}</strong>
                        <small>{s.recipient_phone}</small>
                      </td>
                      <td>
                        <strong>{s.departure_airport} - {s.arrival_airport}</strong>
                        <small>{s.flight_number}</small>
                      </td>
                      <td>{s.quantity_kg} kg</td>
                      <td>
                        <span className={`order-status order-status-${s.status}`}>
                          {statuses[s.status] || s.status}
                        </span>
                      </td>
                      <td>
                        <button
                          className="order-view-button"
                          aria-label="Consulter l'envoi"
                          onClick={() => {
                            setSelectedId(s.id);
                            setLocation("");
                            setTarget("");
                          }}
                        >
                          <Eye size={18}/>
                        </button>
                      </td>
                    </tr>
                  ))}

                  {!rows.length && (
                    <tr>
                      <td colSpan={6}>Aucun envoi trouvé.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          <div className="orders-pagination">
            <span>{total} envoi(s)</span>
            <div>
              <button disabled={page <= 1 || loading}
                onClick={() => setPage(p => p - 1)}
                aria-label="Page précédente">
                <ChevronLeft size={18}/>
              </button>

              <span>{page} / {Math.max(1, Math.ceil(total / 25))}</span>

              <button disabled={page * 25 >= total || loading}
                onClick={() => setPage(p => p + 1)}
                aria-label="Page suivante">
                <ChevronRight size={18}/>
              </button>
            </div>
          </div>
        </section>

        {selected && (
          <div className="flight-modal-overlay">
            <section className="flight-modal order-modal"
              role="dialog" aria-modal="true" aria-label="Détails de l'envoi">

              <div className="flight-modal-heading">
                <div>
                  <h2>{selected.tracking_number}</h2>
                  <p>{selected.order_number}</p>
                </div>
                <button
                  disabled={saving}
                  aria-label="Fermer"
                  onClick={() => setSelectedId("")}
                >
                  <X size={22}/>
                </button>
              </div>

              <div className={styles.detail}>

                <div className="order-flight-box">
                  <Plane size={22}/>
                  <div>
                    <strong>
                      {selected.departure_airport} - {selected.arrival_airport}
                    </strong>
                    <small>{selected.flight_number} · {selected.airline}</small>
                    <small>{date(selected.departure_at)}</small>
                  </div>
                </div>

                <h3>Expéditeur</h3>
                <p>{selected.sender_name} · {selected.sender_phone}</p>
                <p>{selected.sender_email}</p>

                <h3>Destinataire</h3>
                <p>{selected.recipient_name} · {selected.recipient_phone}</p>

                <h3><Package size={19}/> Colis</h3>
                <p>{selected.package_count} colis · {selected.quantity_kg} kg réservés</p>

                {selected.actual_weight_kg !== null && (
                  <p>Poids réel : {selected.actual_weight_kg} kg</p>
                )}

                <p>{selected.contents_description}</p>
                <p>Valeur déclarée : {money(selected.declared_value_cents)}</p>

                <h3><MapPin size={19}/> Historique</h3>
                <span className={`order-status order-status-${selected.status}`}>{statuses[selected.status] || selected.status}</span>

                <div className="order-timeline">
                  {!selected.events.length && <p>Aucun événement enregistré.</p>}
                  {selected.events.map(event => (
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

                {error && <div className="auth-error">{error}</div>}

                {allowedStatuses(selected.status).length > 0 &&
                 ["paid", "confirmed", "in_transit"].includes(selected.order_status) && (
                  <div className={styles.field}>
                    <label htmlFor="shipment-target">Nouveau statut</label>
                    <select id="shipment-target" value={target} disabled={saving || loading}
                      onChange={e => setTarget(e.target.value)}
                      style={{ border: "1px solid var(--dash-input-border)", borderRadius: 8, padding: "12px 14px", background: "white", color: "var(--dash-ink)", font: "inherit" }}>
                      <option value="">Sélectionner une étape</option>
                      {allowedStatuses(selected.status).map(value => <option key={value} value={value}>{statuses[value]}</option>)}
                    </select>
                    <label>Lieu (facultatif)</label>
                    <input
                      value={location}
                      maxLength={200}
                      onChange={e => setLocation(e.target.value)}
                      placeholder="Lieu du changement de statut"
                    />

                    <button
                      className="dash-primary"
                      disabled={saving || loading || !allowedStatuses(selected.status).includes(target)}
                      onClick={() => void advance(selected)}
                    >
                      {saving
                        ? <LoaderCircle className="dash-spin" size={18}/>
                        : <ArrowRight size={18}/>}
                      Enregistrer le statut
                    </button>
                  </div>
                )}

                {selected.status === "ready_for_pickup" && (
                  <p className={styles.notice}>
                    La remise finale est confirmée par le QR code de retrait.
                  </p>
                )}

              </div>
            </section>
          </div>
        )}
      </div>

      {printRows && (
        <section className={styles.printSheet} data-siraj-manifest>
          <h1>SIRAJ ORIENT</h1>
          <h2>Liste des envois — {printTitle}</h2>

          <p>
            {printRows.length} envoi(s) ·{" "}
            {printRows.reduce((sum, s) => sum + s.package_count, 0)} colis ·{" "}
            {printRows.reduce((sum, s) => sum + s.quantity_kg, 0)} kg réservés
          </p>

          <table>
            <thead>
              <tr>
                <th>Suivi</th>
                <th>Expéditeur</th>
                <th>Destinataire</th>
                <th>Colis / Poids</th>
                <th>Contenu et valeur</th>
                <th>Statut</th>
              </tr>
            </thead>

            <tbody>
              {printRows.map(s => (
                <tr key={s.id}>
                  <td>{s.tracking_number}<br/>{s.order_number}</td>
                  <td>{s.sender_name}<br/>{s.sender_phone}</td>
                  <td>{s.recipient_name}<br/>{s.recipient_phone}</td>
                  <td>{s.package_count} colis<br/>{s.quantity_kg} kg</td>
                  <td>
                    {s.contents_description}<br/>
                    {money(s.declared_value_cents)}
                  </td>
                  <td>{statuses[s.status] || s.status}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <p>Document opérationnel confidentiel.</p>
        </section>
      )}
    </main>
  );
}
