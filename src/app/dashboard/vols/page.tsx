"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Trash2, Plus, Plane, Pencil, X, Search, CalendarDays, Weight, Euro, LoaderCircle } from "lucide-react";
import { Temporal } from "@js-temporal/polyfill";
import { createClient } from "@/lib/supabase/client";

type Airport = {
  code: string;
  city: string;
  country: string;
  timezone: string;
};

type PricingMode = "per_kg" | "packages" | "both";

type FlightPackage = {
  id?: string;
  name: string;
  weight_kg: number;
  price_cents: number;
  active: boolean;
};

type Flight = {
  pricing_mode: PricingMode;
  flight_packages?: FlightPackage[];
  id: string;
  flight_number: string;
  airline: string;
  departure_airport: string;
  arrival_airport: string;
  departure_at: string;
  arrival_at: string;
  capacity_kg: number;
  reserved_kg: number;
  sold_kg: number;
  pending_kg: number;
  revenue_cents: number;
  price_per_kg_cents: number | null;
  status: string;
};

const statuses: Record<string, string> = {
  draft: "Brouillon",
  scheduled: "Publié",
  boarding: "Embarquement",
  departed: "En vol",
  delayed: "Retardé",
  landed: "Atterri",
  completed: "Terminé",
  cancelled: "Annulé"
};

function localDate(value: string, timezone: string) {
  return Temporal.Instant.from(value)
    .toZonedDateTimeISO(timezone)
    .toPlainDateTime()
    .toString({ smallestUnit: "minute" });
}

function FlightOccupancy({ flight }: { flight: Flight }) {
  const capacity = Number(flight.capacity_kg);
  const reserved = Number(flight.reserved_kg);
  const sold = Number(flight.sold_kg);
  const pending = Number(flight.pending_kg);

  const remaining = Math.max(0, capacity - reserved);
  const other = Math.max(0, reserved - sold - pending);

  const percent = capacity > 0
    ? reserved / capacity * 100
    : 0;

  const progress = Math.min(100, Math.max(0, percent));

  const full = capacity > 0 && reserved >= capacity;

  const color = full
    ? "#dc2626"
    : percent >= 80
      ? "#ea580c"
      : percent >= 50
        ? "#1948c6"
        : "#16a34a";

  const label = full
    ? "Complet"
    : Math.floor(progress * 10) / 10 + " %";

  return (
    <div style={{ minWidth: 225, padding: "5px 0" }}>
      <div style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: 12,
        marginBottom: 9
      }}>
        <strong style={{ color }}>
          {label}
        </strong>

        <small style={{ margin: 0 }}>
          {reserved}/{capacity} kg
        </small>
      </div>

      <div
        role="progressbar"
        aria-label="Taux de remplissage"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
        style={{
          height: 8,
          background: "#e8edf4",
          borderRadius: 6,
          overflow: "hidden"
        }}
      >
        <div style={{
          width: `${progress}%`,
          height: "100%",
          background: color,
          borderRadius: 6,
          transition: "width .35s ease"
        }}/>
      </div>

      <div style={{
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: "5px 12px",
        marginTop: 12,
        fontSize: 12
      }}>
        <span style={{ color: "#64748b" }}>
          Payés
        </span>
        <strong style={{
          textAlign: "right",
          color: "#1948c6"
        }}>
          {sold} kg
        </strong>

        <span style={{ color: "#64748b" }}>
          En réservation
        </span>
        <strong style={{
          textAlign: "right",
          color: "#b45309"
        }}>
          {pending} kg
        </strong>

        {other > 0 && (
          <>
            <span style={{ color: "#64748b" }}>
              Autres kilos bloqués
            </span>
            <strong style={{ textAlign: "right" }}>
              {other} kg
            </strong>
          </>
        )}

        <span style={{ color: "#64748b" }}>
          Restants
        </span>
        <strong style={{
          textAlign: "right",
          color: remaining > 0 ? "#15803d" : "#dc2626"
        }}>
          {remaining} kg
        </strong>
      </div>

      {(sold + pending > reserved || reserved > capacity) && (
        <small style={{ color: "#b91c1c" }}>
          Écart de stock à vérifier
        </small>
      )}
    </div>
  );
}

function flightRevenue(cents: number) {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR"
  }).format(Number(cents) / 100);
}

export default function FlightsPage() {
  const [airports, setAirports] = useState<Airport[]>([]);
  const [flights, setFlights] = useState<Flight[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadedAt, setLoadedAt] = useState(0);
  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Flight | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [origin, setOrigin] = useState("MED");
  const [destination, setDestination] = useState("CDG");
  const [error, setError] = useState("");
  const [pricingMode, setPricingMode] = useState<PricingMode>("per_kg");
  const [packages, setPackages] = useState<FlightPackage[]>([]);
  const [capacityValue, setCapacityValue] = useState(23);
  const [unitPrice, setUnitPrice] = useState("");

  function addPackage() {
    setPackages(old => [
      ...old,
      { name: "", weight_kg: 1, price_cents: 0, active: true }
    ]);
  }

  function updatePackage(index: number, patch: Partial<FlightPackage>) {
    setPackages(old => old.map((p, i) =>
      i === index ? { ...p, ...patch } : p
    ));
  }

  function removePackage(index: number) {
    setPackages(old => old.filter((_, i) => i !== index));
  }

  async function load() {
    setLoading(true);
    setError("");
    const supabase = createClient();

    const [a, f] = await Promise.all([
      supabase.from("airports").select("code,city,country,timezone").order("country"),
      supabase.rpc("admin_flights_overview")
    ]);

    if (a.error || f.error) {
      setError("Impossible de charger les vols.");
    } else {
      setAirports(a.data || []);
      setFlights(f.data || []);
      setLoadedAt(Date.now());
    }

    setLoading(false);
  }

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, []);

  function showForm(flight: Flight | null = null) {
    setEditing(flight);
    setPricingMode(flight?.pricing_mode || "per_kg");
    setPackages(
      (flight?.flight_packages || [])
        .filter(p => p.active)
        .map(p => ({ ...p }))
    );
    setCapacityValue(flight?.capacity_kg || 23);
    setUnitPrice(
      flight?.price_per_kg_cents
        ? String(flight.price_per_kg_cents / 100)
        : ""
    );
    setOrigin(flight?.departure_airport || "MED");
    setDestination(flight?.arrival_airport || "CDG");
    setError("");
    setOpen(true);
  }

  function timezone(code: string) {
    return airports.find(a => a.code === code)?.timezone || "Asia/Riyadh";
  }

  function displayDate(value: string, code: string) {
    return new Intl.DateTimeFormat("fr-FR", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: timezone(code)
    }).format(new Date(value));
  }

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setError("");

    const form = new FormData(e.currentTarget);

    try {
      const departure = Temporal.PlainDateTime
        .from(String(form.get("departure")))
        .toZonedDateTime(timezone(origin), { disambiguation: "reject" })
        .toInstant().toString();

      const arrival = Temporal.PlainDateTime
        .from(String(form.get("arrival")))
        .toZonedDateTime(timezone(destination), { disambiguation: "reject" })
        .toInstant().toString();

      const capacity = Number(form.get("capacity"));
      const price = pricingMode === "packages" ? null : Math.round(Number(unitPrice) * 100);
      const status = String(form.get("status"));

      if (origin === destination) {
        throw new Error("Les deux aéroports doivent être différents.");
      }

      if (Date.parse(arrival) <= Date.parse(departure)) {
        throw new Error("L'arrivée doit être postérieure au départ.");
      }

      if (status === "scheduled" && Date.parse(departure) <= Date.now()) {
        throw new Error("Le départ doit être dans le futur.");
      }

      if (!Number.isInteger(capacity) || capacity < 1 ||
          capacity < (editing?.reserved_kg || 0)) {
        throw new Error("Capacité de bagages invalide.");
      }

      if (pricingMode !== "packages" &&
          (price === null || !Number.isSafeInteger(price) || price < 1)) {
        throw new Error("Le prix au kilo doit être positif.");
      }

      if (pricingMode !== "per_kg") {
        if (!packages.length) {
          throw new Error("Ajoutez au moins un forfait.");
        }

        for (const p of packages) {
          if (!p.name.trim()) {
            throw new Error("Chaque forfait doit avoir un nom.");
          }

          if (!Number.isInteger(p.weight_kg) ||
              p.weight_kg < 1 || p.weight_kg > capacity) {
            throw new Error("Le poids d'un forfait doit respecter la capacité du vol.");
          }

          if (!Number.isSafeInteger(p.price_cents) || p.price_cents < 1) {
            throw new Error("Chaque forfait doit avoir un prix positif.");
          }
        }
      }

      const payload = {
        flight_number: String(form.get("number")).trim().toUpperCase(),
        airline: String(form.get("airline")).trim(),
        departure_airport: origin,
        arrival_airport: destination,
        departure_at: departure,
        arrival_at: arrival,
        capacity_kg: capacity,
        pricing_mode: pricingMode,
        price_per_kg_cents: price,
        currency: "EUR",
        status,
        updated_at: new Date().toISOString()
      };

      const supabase = createClient();

      const result = await supabase.rpc("save_flight_with_packages", {
        p_flight_id: editing?.id || null,
        p_flight: payload,
        p_packages: pricingMode === "per_kg"
          ? []
          : packages.map((p, i) => ({
              name: p.name.trim(),
              weight_kg: p.weight_kg,
              price_cents: p.price_cents,
              sort_order: i
            }))
      });

      if (result.error) throw new Error(result.error.message);

      setOpen(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible d'enregistrer le vol.");
    } finally {
      setSaving(false);
    }
  }

  async function cancelFlight(flight: Flight) {
    if (flight.reserved_kg > 0) {
      setError("Ce vol contient des réservations. Traitez les commandes avant son annulation.");
      return;
    }

    if (!window.confirm(`Annuler le vol ${flight.flight_number} ?`)) return;

    const { error } = await createClient()
      .from("flights")
      .update({ status: "cancelled", updated_at: new Date().toISOString() })
      .eq("id", flight.id)
      .eq("reserved_kg", 0)
      .in("status", ["draft", "scheduled", "delayed"])
      .select("id")
      .single();

    if (error) {
      setError("Impossible d'annuler ce vol.");
    } else {
      await load();
    }
  }

  const filtered = flights.filter(f => {
    const text = `${f.flight_number} ${f.airline} ${f.departure_airport} ${f.arrival_airport}`.toLowerCase();
    return text.includes(search.toLowerCase()) &&
      (filter === "all" || f.status === filter);
  });

  return (
    <>
      <div className="dash-heading">
        <div>
          <h1>Gestion des vols</h1>
          <p>Organisez vos départs et vos capacités de transport.</p>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <button
          className="dash-secondary"
          onClick={() => void load()}
          disabled={loading || saving}
        >
          Actualiser
        </button>
        <button className="dash-primary" onClick={() => showForm()} disabled={loading || !airports.length}>
          <Plus size={19}/> Nouveau vol
        </button>
        </div>
      </div>

      <div className="dash-stats">
        {[
          ["Total des vols", flights.length],
          ["Vols publiés", flights.filter(f => f.status === "scheduled").length],
          ["Kilos disponibles", flights.filter(f => f.status === "scheduled" && Date.parse(f.departure_at) > loadedAt).reduce((s,f) => s + Math.max(0, f.capacity_kg - f.reserved_kg),0) + " kg"],
          ["Kilos réservés", flights.reduce((s,f) => s + f.reserved_kg,0) + " kg"]
        ].map(([label,value]) => (
          <article className="dash-stat" key={label}>
            <div className="dash-stat-top">{label}</div>
            <strong>{loading ? "-" : value}</strong>
          </article>
        ))}
      </div>

      <section className="dash-panel">
        <div className="flight-admin-toolbar">
          <div className="flight-admin-search">
            <Search size={18}/>
            <input aria-label="Rechercher un vol" value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher un vol..."/>
          </div>
          <select aria-label="Statut du vol" value={filter} onChange={e => setFilter(e.target.value)}>
            <option value="all">Tous les statuts</option>
            {Object.entries(statuses).map(([value,label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </div>

        {error && !open && <div className="auth-error" role="alert">{error}</div>}

        {loading ? (
          <div className="dash-empty"><LoaderCircle className="dash-spin" size={28}/></div>
        ) : filtered.length ? (
          <div className="dash-table-scroll">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Vol</th>
                  <th>Trajet</th>
                  <th>Départ</th>
                  <th>Arrivée</th>
                  <th>Remplissage</th><th>Encaissements</th>
                  <th>Tarification</th>
                  <th>Statut</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(f => (
                  <tr key={f.id}>
                    <td><strong>{f.flight_number}</strong><small>{f.airline}</small></td>
                    <td><strong>{f.departure_airport} - {f.arrival_airport}</strong></td>
                    <td>{displayDate(f.departure_at,f.departure_airport)}</td>
                    <td>{displayDate(f.arrival_at,f.arrival_airport)}</td>
                    <td>
                      <FlightOccupancy flight={f}/>
                    </td>
                    <td>
                      <strong style={{
                        color: "#1948c6",
                        whiteSpace: "nowrap"
                      }}>
                        {flightRevenue(f.revenue_cents)}
                      </strong>
                      <small>Encaissements bruts</small>
                    </td>
                    <td>
  {f.pricing_mode !== "packages" && f.price_per_kg_cents !== null && (
    <strong>{(f.price_per_kg_cents / 100).toFixed(2)} €/kg</strong>
  )}
  {f.pricing_mode !== "per_kg" && (
    <small>{(f.flight_packages || []).filter(p => p.active).length} forfait(s)</small>
  )}
</td>
                    <td><span className={`flight-status status-${f.status}`}>{statuses[f.status]}</span></td>
                    <td>
                      <div className="flight-actions">
                        <Link
                          href={`/dashboard/suivi?vol=${encodeURIComponent(f.id)}`}
                          title="Liste des envois"
                          style={{
                            color: "#1948c6",
                            fontSize: 12,
                            fontWeight: 600,
                            whiteSpace: "nowrap"
                          }}
                        >
                          Envois
                        </Link>
                        <button title="Modifier" aria-label="Modifier le vol"
                          disabled={f.reserved_kg > 0 || !["draft","scheduled","delayed"].includes(f.status)}
                          onClick={() => showForm(f)}><Pencil size={16}/></button>
                        {["draft","scheduled","delayed"].includes(f.status) && (
                          <button title="Annuler" aria-label="Annuler le vol" onClick={() => cancelFlight(f)}><X size={17}/></button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="dash-empty">
            <Plane size={34}/>
            <strong>Aucun vol trouvé</strong>
            <p>Créez votre prochain départ.</p>
            <button className="dash-primary" onClick={() => showForm()} disabled={!airports.length}><Plus size={18}/> Créer un vol</button>
          </div>
        )}
      </section>

      {open && (
        <div className="flight-modal-overlay">
          <section className="flight-modal" role="dialog" aria-modal="true" aria-label="Gestion du vol">
            <div className="flight-modal-heading">
              <div>
                <h2>{editing ? "Modifier le vol" : "Nouveau vol"}</h2>
                <p>Renseignez les informations de votre départ.</p>
              </div>
              <button aria-label="Fermer" disabled={saving} onClick={() => setOpen(false)}><X size={23}/></button>
            </div>

            <form className="flight-admin-form" onSubmit={save}>
              <div className="flight-form-grid">
                <label>Compagnie aérienne
                  <input name="airline" placeholder="Saudia" defaultValue={editing?.airline} required/>
                </label>
                <label>Numéro de vol
                  <input name="number" placeholder="SV123" defaultValue={editing?.flight_number} required/>
                </label>
              </div>

              <h3><Plane size={18}/> Itinéraire</h3>

              <div className="flight-form-grid">
                <label>Aéroport de départ
                  <select value={origin} onChange={e => setOrigin(e.target.value)} required>
                    {airports.map(a => <option key={a.code} value={a.code}>{a.city} ({a.code})</option>)}
                  </select>
                </label>
                <label>Aéroport d’arrivée
                  <select value={destination} onChange={e => setDestination(e.target.value)} required>
                    {airports.filter(a => a.code !== origin).map(a => <option key={a.code} value={a.code}>{a.city} ({a.code})</option>)}
                  </select>
                </label>
              </div>

              <h3><CalendarDays size={18}/> Horaires locaux</h3>

              <div className="flight-form-grid">
                <label>Date et heure de départ
                  <input type="datetime-local" name="departure"
                    defaultValue={editing ? localDate(editing.departure_at,timezone(editing.departure_airport)) : ""} required/>
                  <small>{timezone(origin)}</small>
                </label>
                <label>Date et heure d’arrivée
                  <input type="datetime-local" name="arrival"
                    defaultValue={editing ? localDate(editing.arrival_at,timezone(editing.arrival_airport)) : ""} required/>
                  <small>{timezone(destination)}</small>
                </label>
              </div>

              <h3><Weight size={18}/> Capacité et tarification</h3>

              <div className="flight-pricing-section">

  <label>Capacité totale du vol (kg)
    <input
      type="number"
      name="capacity"
      min={Math.max(1, editing?.reserved_kg || 0)}
      step="1"
      value={capacityValue || ""}
      onChange={e => setCapacityValue(Number(e.target.value))}
      required
    />
  </label>

  <label>Mode de tarification</label>

  <div className="pricing-mode-grid">
    {([
      ["per_kg", "Au kilo", "Prix libre par kilogramme"],
      ["packages", "Forfaits", "Offres personnalisées"],
      ["both", "Les deux", "Kilos et forfaits"]
    ] as const).map(([value, title, description]) => (
      <button
        key={value}
        type="button"
        className={`pricing-mode-option ${pricingMode === value ? "pricing-mode-active" : ""}`}
        onClick={() => setPricingMode(value)}
      >
        <span className="pricing-radio"/>
        <strong>{title}</strong>
        <small>{description}</small>
      </button>
    ))}
  </div>

  {pricingMode !== "packages" && (
    <label>Prix au kilo (€)
      <input
        type="number"
        min="0.01"
        step="0.01"
        value={unitPrice}
        onChange={e => setUnitPrice(e.target.value)}
        placeholder="8.00"
        required
      />
    </label>
  )}

  {pricingMode !== "per_kg" && (
    <div className="package-editor">
      <div className="package-editor-heading">
        <div>
          <strong>Forfaits personnalisés</strong>
          <p>Définissez librement vos offres.</p>
        </div>
        <span>{packages.length} forfait(s)</span>
      </div>

      {packages.map((p, i) => (
        <div className="package-edit-card" key={i}>
          <div className="package-edit-heading">
            <strong>Forfait {i + 1}</strong>
            <button
              type="button"
              aria-label="Supprimer le forfait"
              onClick={() => removePackage(i)}
            >
              <Trash2 size={17}/>
            </button>
          </div>

          <label>Nom du forfait
            <input
              value={p.name}
              placeholder="Ex. Valise complète"
              onChange={e => updatePackage(i, {name: e.target.value})}
              required
            />
          </label>

          <div className="flight-form-grid">
            <label>Poids inclus (kg)
              <input
                type="number"
                min="1"
                max={capacityValue}
                step="1"
                value={p.weight_kg || ""}
                onChange={e => updatePackage(i, {
                  weight_kg: Number(e.target.value)
                })}
                required
              />
            </label>

            <label>Prix total (€)
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={p.price_cents ? p.price_cents / 100 : ""}
                onChange={e => updatePackage(i, {
                  price_cents: Math.round(Number(e.target.value) * 100)
                })}
                required
              />
            </label>
          </div>

          {p.weight_kg > capacityValue ? (
            <small className="package-warning">
              Ce forfait dépasse la capacité totale du vol.
            </small>
          ) : p.weight_kg > 0 && p.price_cents > 0 ? (
            <div className="package-unit-price">
              Soit {(p.price_cents / 100 / p.weight_kg).toFixed(2)} €/kg
            </div>
          ) : null}
        </div>
      ))}

      <button
        type="button"
        className="package-add-button"
        onClick={addPackage}
      >
        <Plus size={18}/> Ajouter un forfait
      </button>
    </div>
  )}

  <div className="pricing-capacity-summary">
    <Weight size={22}/>
    <div>
      <strong>{capacityValue || 0} kg</strong>
      <small>Capacité commune à toutes les offres</small>
    </div>
  </div>
</div>
<label>Publication
                <select name="status" defaultValue={editing?.status || "draft"}>
                  <option value="draft">Enregistrer en brouillon</option>
                  <option value="scheduled">Publier le vol</option>
                  {editing?.status === "delayed" && <option value="delayed">Retardé</option>}
                </select>
              </label>

              {error && <div className="auth-error" role="alert">{error}</div>}

              <div className="flight-modal-footer">
                <button type="button" className="dash-secondary" disabled={saving} onClick={() => setOpen(false)}>Fermer</button>
                <button className="dash-primary" disabled={saving}>
                  {saving ? <LoaderCircle className="dash-spin" size={18}/> : <Plus size={18}/>}
                  {saving ? "Enregistrement..." : editing ? "Enregistrer" : "Créer le vol"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </>
  );
}


