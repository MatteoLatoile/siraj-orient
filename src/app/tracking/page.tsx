"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { createClient } from "@supabase/supabase-js";
import {
  Search,
  Package,
  Plane,
  CheckCircle2,
  RefreshCw,
  LoaderCircle,
  Clock,
  MapPin
} from "lucide-react";

import styles from "./tracking.module.css";
import FlightMap from "@/components/flight-map";

type TrackingEvent = {
  status: string;
  created_at: string;
};

type TrackingResult = {
  tracking_number: string;
  status: string;
  created_at: string;
  delivered_at: string | null;
  departure_airport: string;
  arrival_airport: string;
  departure_at: string;
  arrival_at: string;
  events: TrackingEvent[];
};

const labels: Record<string, string> = {
  awaiting_dropoff: "En attente de depot",
  received: "Colis receptionne",
  in_transit: "Colis en transit",
  landed: "Arrive a destination",
  ready_for_pickup: "Disponible au retrait",
  delivered: "Colis remis au destinataire",
  cancelled: "Envoi annule"
};

function dateLabel(value: string) {
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "long",
    timeStyle: "short"
  }).format(new Date(value));
}

function getClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false
      }
    }
  );
}

export default function TrackingPage() {
  const [input, setInput] = useState("");
  const [activeCode, setActiveCode] = useState("");
  const [result, setResult] = useState<TrackingResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    const code = (
      window.location.hash + window.location.search
    ).match(/SIR-[0-9A-F]{12,32}/i)?.[0];

    if (code) {
      setInput(code.toUpperCase());
      setActiveCode(code.toUpperCase());
      setLoading(true);
    }
  }, []);

  useEffect(() => {
    if (!activeCode) return;

    let active = true;
    let running = false;

    const supabase = getClient();

    async function load() {
      if (running) return;
      running = true;

      try {
        const { data, error } = await supabase.rpc(
          "siraj_track_shipment",
          {
            p_tracking_number: activeCode
          }
        );

        if (!active) return;

        if (error) {
          setError("Le suivi est temporairement indisponible.");
          return;
        }

        setResult(data as TrackingResult | null);

        setError(
          data ? "" : "Aucun envoi trouve avec ce numero."
        );

      } catch {
        if (active) {
          setError("Impossible de recuperer le suivi.");
        }
      } finally {
        running = false;
        if (active) setLoading(false);
      }
    }

    void load();

    const timer = window.setInterval(() => {
      void load();
    }, 30000);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [activeCode, refresh]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const code = input.trim().toUpperCase();

    setResult(null);
    setError("");

    if (!/^SIR-[0-9A-F]{12,32}$/.test(code)) {
      setActiveCode("");
      setLoading(false);
      setError("Veuillez saisir un numero de suivi valide.");
      return;
    }

    setLoading(true);
    setActiveCode(code);
    setRefresh(value => value + 1);
  }

  const delivered = result?.status === "delivered";

  return (
    <main className={styles.page}>

      <section className={styles.hero}>
        <div className="container">
          <div className={styles.heroIcon}>
            <Package size={34} />
          </div>

          <h1>Suivre mon envoi</h1>

          <p>
            Retrouvez la derniere position et les etapes
            enregistrees de votre colis.
          </p>

          <form className={styles.search} onSubmit={submit}>
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Votre numero de suivi SIR-..."
              aria-label="Numero de suivi"
              required
            />

            <button disabled={loading}>
              {loading
                ? <LoaderCircle className={styles.spin} size={20} />
                : <Search size={20} />}
              Suivre
            </button>
          </form>
        </div>
      </section>

      <section className={styles.content}>

        {error && (
          <div className={styles.error} role="alert">
            {error}
          </div>
        )}

        {loading && (
          <div className={styles.loading}>
            <LoaderCircle size={34} className={styles.spin} />
            Recherche de votre envoi...
          </div>
        )}

        {result && !loading && (
          <>
            <article className={styles.card}>

              <div className={styles.statusHeader}>
                <div className={
                  delivered ? styles.greenIcon : styles.blueIcon
                }>
                  {delivered
                    ? <CheckCircle2 size={30} />
                    : <Package size={30} />}
                </div>

                <div className={styles.statusText}>
                  <small>Statut actuel</small>
                  <h2>
                    {labels[result.status] || result.status}
                  </h2>
                </div>

                <button
                  className={styles.refresh}
                  aria-label="Actualiser le suivi"
                  onClick={() => {
                    setLoading(true);
                    setRefresh(value => value + 1);
                  }}
                >
                  <RefreshCw size={19} />
                </button>
              </div>

              <div className={styles.reference}>
                <small>Numero de suivi</small>
                <strong>{result.tracking_number}</strong>
              </div>

              <div className={styles.route}>
                <div>
                  <small>Depart</small>
                  <strong>{result.departure_airport}</strong>
                </div>

                <div className={styles.routeLine}>
                  <Plane size={26} />
                </div>

                <div>
                  <small>Arrivee</small>
                  <strong>{result.arrival_airport}</strong>
                </div>
              </div>

              {delivered && result.delivered_at && (
                <div className={styles.delivered}>
                  <CheckCircle2 size={18} />
                  Remis le {dateLabel(result.delivered_at)}
                </div>
              )}

            </article>

            <FlightMap
  departureAirport={result.departure_airport}
  arrivalAirport={result.arrival_airport}
  departureAt={result.departure_at}
  arrivalAt={result.arrival_at}
/>

<article className={styles.card}>
              <h2>Historique de votre envoi</h2>

              <div className={styles.timeline}>

                {result.events.map((event, index) => (
                  <div
                    className={styles.event}
                    key={`${event.created_at}-${index}`}
                  >
                    <div className={styles.dot}>
                      {event.status === "delivered"
                        ? <CheckCircle2 size={19} />
                        : <MapPin size={17} />}
                    </div>

                    <div>
                      <strong>
                        {labels[event.status] || event.status}
                      </strong>
                      <p>{dateLabel(event.created_at)}</p>
                    </div>
                  </div>
                ))}

                <div className={styles.event}>
                  <div className={styles.dot}>
                    <Package size={18} />
                  </div>

                  <div>
                    <strong>Envoi enregistre</strong>
                    <p>{dateLabel(result.created_at)}</p>
                  </div>
                </div>

              </div>

              <div className={styles.notice}>
                <Clock size={16} />
                Actualisation automatique toutes les 30 secondes.
                Dates affichees dans votre fuseau horaire.
              </div>
            </article>
          </>
        )}

      </section>
    </main>
  );
}