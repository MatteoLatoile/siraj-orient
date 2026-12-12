"use client";

import FinanceCountryChart from "@/components/finance-country-chart";
import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  Wallet,
  ShoppingBag,
  Package,
  TrendingUp,
  Download,
  RefreshCw,
  LoaderCircle,
  Clock3,
  Plane
} from "lucide-react";

import styles from "./finance.module.css";

type Point = {
  day: string;
  amount_cents: number;
  orders: number;
};

type Destination = {
  departure_airport: string;
  arrival_airport: string;
  amount_cents: number;
  kilos: number;
  orders: number;
};

type Flight = Destination & {
  flight_id: string;
  flight_number: string;
};

type Transaction = {
  order_number: string;
  amount_cents: number;
  currency: string;
  paid_at: string;
};

type Finance = {
  period: {
    from: string;
    to: string;
  };
  countries: {
    country: string;
    amount_cents: number;
    kilos: number;
    orders: number;
  }[];
  metrics: {
    revenue_cents: number;
    paid_orders: number;
    average_order_cents: number;
    kilos: number;
    pending_orders: number;
  };
  series: Point[];
  destinations: Destination[];
  flights: Flight[];
  transactions: Transaction[];
};

const money = (cents: number) =>
  new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR"
  }).format(cents / 100);

function dateLabel(value: string) {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "short",
    timeZone: "UTC"
  }).format(new Date(value));
}

function range(days: number) {
  const end = new Date();
  const start = new Date();

  start.setUTCDate(start.getUTCDate() - days + 1);

  return {
    from: start.toISOString().slice(0, 10),
    to: end.toISOString().slice(0, 10)
  };
}

export default function FinancePage() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [data, setData] = useState<Finance | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [group, setGroup] = useState("day");
  const [preset, setPreset] = useState<number | null>(30);

  function applyRange(days: number) {
    const dates = range(days);

    setPreset(days);
    setFrom(dates.from);
    setTo(dates.to);
  }

  useEffect(() => {
    const timer = window.setTimeout(() => applyRange(30), 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!from || !to || from > to) {
      const timer = window.setTimeout(() => {
        setData(null);
        setLoading(false);
        setError("Sélectionnez une période valide.");
      }, 0);
      return () => window.clearTimeout(timer);
    }

    let active = true;

    async function load() {
      setLoading(true);
      setError("");
      setData(null);

      try {
        const supabase = createClient();

        const { data, error } = await supabase.rpc(
          "admin_finance_summary",
          {
            p_from: from,
            p_to: to
          }
        );

        if (error || !data) {
          throw new Error(
            "Impossible de charger les données financières."
          );
        }

        const {
          data: countries,
          error: countryError
        } = await supabase.rpc(
          "admin_finance_countries",
          {
            p_from: from,
            p_to: to
          }
        );

        if (countryError) {
          throw new Error("Impossible de charger les statistiques par pays.");
        }

        if (active) {
          setData({
            ...(data as Finance),
            countries: countries || [],
            period: { from, to }
          });
        }

      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Une erreur est survenue."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, [from, to, refresh]);

  const points = useMemo(() => {
    if (!data) return [];

    const groups = new Map<string, Point>();

    for (const point of data.series) {
      let key = point.day;

      if (group === "month") {
        key = point.day.slice(0, 7) + "-01";
      }

      if (group === "week") {
        const date = new Date(point.day + "T00:00:00Z");
        const offset = (date.getUTCDay() + 6) % 7;

        date.setUTCDate(date.getUTCDate() - offset);

        key = date.toISOString().slice(0, 10);
      }

      const current = groups.get(key) || {
        day: key,
        amount_cents: 0,
        orders: 0
      };

      current.amount_cents += Number(point.amount_cents);
      current.orders += Number(point.orders);

      groups.set(key, current);
    }

    return [...groups.values()];
  }, [data, group]);

  const max = Math.max(
    1,
    ...points.map(point => point.amount_cents)
  );

  function exportCsv() {
    if (
      !data ||
      loading ||
      data.period.from !== from ||
      data.period.to !== to
    ) return;

    type Cell = string | number;

    const eur = (cents: number) => Number(cents) / 100;

    function escape(value: Cell) {
      let text = typeof value === "number"
        ? String(value).replace(".", ",")
        : String(value ?? "");

      if (
        typeof value !== "number" &&
        /^[\s\uFEFF]*[=+\-@]|^[\t\r\n]/.test(text)
      ) {
        text = "'" + text;
      }

      return '"' + text.replace(/"/g, '""') + '"';
    }

    const rows: Cell[][] = [
      ["SIRAJ ORIENT"],
      ["Rapport financier"],
      ["Date de début", from],
      ["Date de fin", to],
      ["Devise", "EUR"],
      ["Fuseau horaire", "UTC"],
      [],
      ["INDICATEURS FINANCIERS"],
      ["Indicateur", "Valeur"],
      ["Encaissements (EUR)", eur(data.metrics.revenue_cents)],
      ["Commandes payées", Number(data.metrics.paid_orders)],
      ["Kilogrammes vendus", Number(data.metrics.kilos)],
      ["Panier moyen (EUR)", eur(data.metrics.average_order_cents)],
      ["Réservations en attente", Number(data.metrics.pending_orders)],
      [],
      ["REVENUS PAR PAYS"],
      ["Pays", "Encaissements (EUR)", "Kilogrammes", "Commandes"],
      ...data.countries.map(country => [
        country.country,
        eur(country.amount_cents),
        Number(country.kilos),
        Number(country.orders)
      ]),
      [],
      ["REVENUS PAR DESTINATION"],
      ["Départ", "Arrivée", "Encaissements (EUR)", "Kilogrammes", "Commandes"],
      ...data.destinations.map(destination => [
        destination.departure_airport,
        destination.arrival_airport,
        eur(destination.amount_cents),
        Number(destination.kilos),
        Number(destination.orders)
      ]),
      [],
      ["REVENUS PAR VOL"],
      ["Vol", "Départ", "Arrivée", "Encaissements (EUR)", "Kilogrammes", "Commandes"],
      ...data.flights.map(flight => [
        flight.flight_number,
        flight.departure_airport,
        flight.arrival_airport,
        eur(flight.amount_cents),
        Number(flight.kilos),
        Number(flight.orders)
      ]),
      [],
      ["ÉVOLUTION QUOTIDIENNE"],
      ["Date", "Encaissements (EUR)", "Commandes"],
      ...data.series.map(point => [
        point.day,
        eur(point.amount_cents),
        Number(point.orders)
      ]),
      [],
      ["HISTORIQUE DES PAIEMENTS"],
      ["Commande", "Date UTC", "Montant", "Devise", "Statut"],
      ...data.transactions.map(transaction => [
        transaction.order_number,
        transaction.paid_at,
        eur(transaction.amount_cents),
        transaction.currency.toUpperCase(),
        "Confirmé"
      ]),
      [],
      ["Montants bruts avant frais Stripe et fiscalité."]
    ];

    const csv = rows
      .map(row => row.map(escape).join(";"))
      .join("\r\n");

    const blob = new Blob(
      ["\uFEFF", csv],
      { type: "text/csv;charset=utf-8" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `Siraj-Orient-Finances-${from}-${to}.csv`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <main className={styles.page}>

      <header className="dash-heading">
        <div>
          <h1>Finances</h1>
          <p>Suivez les encaissements et les ventes de Siraj Orient.</p>
        </div>

        <button
          className="dash-primary"
          onClick={exportCsv}
          disabled={
            loading ||
            !data ||
            data.period.from !== from ||
            data.period.to !== to
          }
        >
          <Download size={18} />
          Exporter le rapport CSV
        </button>
      </header>

      <section className={styles.filters}>

        <div className={styles.presets}>
          <button aria-pressed={preset === 7} onClick={() => applyRange(7)}>7 jours</button>
          <button aria-pressed={preset === 30} onClick={() => applyRange(30)}>30 jours</button>
          <button aria-pressed={preset === 90} onClick={() => applyRange(90)}>90 jours</button>
          <button aria-pressed={preset === 365} onClick={() => applyRange(365)}>12 mois</button>
        </div>

        <div className={styles.dates}>
          <label>
            Du
            <input
              type="date"
              value={from}
              max={to || undefined}
              onChange={e => { setPreset(null); setFrom(e.target.value); }}
            />
          </label>

          <label>
            Au
            <input
              type="date"
              value={to}
              min={from || undefined}
              onChange={e => { setPreset(null); setTo(e.target.value); }}
            />
          </label>

          <button
            aria-label="Actualiser"
            onClick={() => setRefresh(value => value + 1)}
            disabled={loading}
          >
            <RefreshCw size={18} />
          </button>
        </div>

      </section>

      {loading && (
        <div className={styles.loading}>
          <LoaderCircle
            size={35}
            className={styles.spin}
          />
          Chargement des finances...
        </div>
      )}

      {error && (
        <div className={styles.error} role="alert">
          {error}
        </div>
      )}

      {data && !loading && (
        <>

          <section className={styles.metrics}>
            {[
              {
                label: "Encaissements",
                value: money(data.metrics.revenue_cents),
                icon: Wallet
              },
              {
                label: "Commandes payées",
                value: data.metrics.paid_orders,
                icon: ShoppingBag
              },
              {
                label: "Kilos vendus",
                value: `${data.metrics.kilos} kg`,
                icon: Package
              },
              {
                label: "Panier moyen",
                value: money(data.metrics.average_order_cents),
                icon: TrendingUp
              },
              {
                label: "Réservations en attente",
                value: data.metrics.pending_orders,
                icon: Clock3
              }
            ].map(item => {
              const Icon = item.icon;

              return (
                <article
                  className={styles.metric}
                  key={item.label}
                >
                  <div className={styles.metricIcon}>
                    <Icon size={22} />
                  </div>

                  <span>{item.label}</span>
                  <strong>{item.value}</strong>
                </article>
              );
            })}
          </section>

          <section className={styles.card}>

            <div className={styles.cardHeader}>
              <div>
                <h2>Évolution des encaissements</h2>
                <p>Montants confirmés, en euros.</p>
              </div>

              <select
                value={group}
                onChange={e => setGroup(e.target.value)}
                aria-label="Regroupement du graphique"
              >
                <option value="day">Par jour</option>
                <option value="week">Par semaine</option>
                <option value="month">Par mois</option>
              </select>
            </div>

            <div className={styles.chartScroll}>
              <div
                className={styles.chart}
                style={{
                  minWidth: Math.max(0, points.length * 25),
                  gridTemplateColumns: `repeat(${Math.max(1, points.length)}, minmax(12px, 1fr))`
                }}
              >
                {points.map((point, index) => (
                  <div
                    key={point.day}
                    className={styles.barColumn}
                  >
                    <div className={styles.barArea}>
                      <div
                        className={styles.bar}
                        title={`${dateLabel(point.day)} : ${money(point.amount_cents)}`}
                        aria-label={`${dateLabel(point.day)} : ${money(point.amount_cents)}`}
                        style={{
                          height: `${point.amount_cents / max * 100}%`,
                          minHeight: point.amount_cents > 0 ? 4 : 0
                        }}
                      />
                    </div>

                    <small>
                      {index % Math.max(1, Math.ceil(points.length / 12)) === 0
                        ? dateLabel(point.day)
                        : ""}
                    </small>
                  </div>
                ))}
              </div>
            </div>

          </section>

          <FinanceCountryChart countries={data.countries} />

          <div className={styles.grid}>

            <section className={styles.card}>
              <div className={styles.cardHeader}>
                <h2>Revenus par destination</h2>
                <Plane size={20} />
              </div>

              {data.destinations.length === 0 && (
                <p className={styles.empty}>
                  Aucun encaissement sur cette période.
                </p>
              )}

              {data.destinations.map(destination => (
                <div
                  className={styles.destination}
                  key={`${destination.departure_airport}-${destination.arrival_airport}`}
                >
                  <div>
                    <strong>
                      {destination.departure_airport}
                      {" - "}
                      {destination.arrival_airport}
                    </strong>

                    <small>
                      {destination.orders} commande(s)
                      {" - "}
                      {destination.kilos} kg
                    </small>
                  </div>

                  <strong>
                    {money(destination.amount_cents)}
                  </strong>
                </div>
              ))}
            </section>

            <section className={styles.card}>
              <div className={styles.cardHeader}>
                <h2>Revenus par vol</h2>
              </div>

              {data.flights.length === 0 && (
                <p className={styles.empty}>
                  Aucun vol avec paiement confirmé.
                </p>
              )}

              {data.flights.map(flight => (
                <div
                  className={styles.destination}
                  key={flight.flight_id}
                >
                  <div>
                    <strong>{flight.flight_number}</strong>

                    <small>
                      {flight.departure_airport}
                      {" - "}
                      {flight.arrival_airport}
                      {" / "}
                      {flight.kilos} kg
                    </small>
                  </div>

                  <strong>
                    {money(flight.amount_cents)}
                  </strong>
                </div>
              ))}
            </section>

          </div>

          <section className={styles.card}>

            <div className={styles.cardHeader}>
              <div>
                <h2>Historique des paiements</h2>
                <p>{data.transactions.length} transaction(s)</p>
              </div>
            </div>

            <div className={styles.tableScroll}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Commande</th>
                    <th>Date de paiement</th>
                    <th>Montant</th>
                    <th>Statut</th>
                  </tr>
                </thead>

                <tbody>
                  {data.transactions.map(transaction => (
                    <tr key={transaction.order_number}>
                      <td>{transaction.order_number}</td>

                      <td>
                        {new Date(transaction.paid_at).toLocaleString(
                          "fr-FR",
                          { timeZone: "UTC" }
                        )}
                      </td>

                      <td>
                        {money(transaction.amount_cents)}
                      </td>

                      <td>
                        <span className={styles.paid}>
                          Confirmé
                        </span>
                      </td>
                    </tr>
                  ))}

                  {data.transactions.length === 0 && (
                    <tr>
                      <td colSpan={4}>
                        Aucun paiement sur cette période.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

          </section>

          <p className={styles.notice}>
            Montants bruts en EUR, avant frais Stripe et fiscalité.
            Périodes et dates des paiements en UTC.
          </p>

        </>
      )}

    </main>
  );
}