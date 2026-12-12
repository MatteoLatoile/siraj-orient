"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Temporal } from "@js-temporal/polyfill";
import { createClient } from "@/lib/supabase/client";
import {
  CalendarDays, ChevronLeft, ChevronRight,
  Plane, LoaderCircle, RefreshCw
} from "lucide-react";
import styles from "./planning.module.css";

type Flight = {
  id: string;
  flight_number: string;
  airline: string;
  departure_airport: string;
  arrival_airport: string;
  departure_at: string;
  arrival_at: string;
  capacity_kg: number;
  reserved_kg: number;
  status: string;
};

type Event = {
  flight: Flight;
  type: "departure" | "arrival";
  date: string;
  time: string;
};

const zone = "Asia/Riyadh";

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

function eventDate(value: string) {
  return Temporal.Instant.from(value)
    .toZonedDateTimeISO(zone)
    .toPlainDate()
    .toString();
}

function eventTime(value: string) {
  return new Intl.DateTimeFormat("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: zone
  }).format(new Date(value));
}

export default function PlanningPage() {
  const [month, setMonth] = useState("");
  const [selected, setSelected] = useState("");
  const [flights, setFlights] = useState<Flight[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);

  function today() {
    const current = Temporal.Now.plainDateISO(zone).toString();
    setMonth(current.slice(0, 7));
    setSelected(current);
  }

  useEffect(() => {
    const timer = window.setTimeout(today, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!month) return;

    let active = true;

    async function load() {
      setLoading(true);
      setError("");
      setFlights([]);

      try {
        const start = Temporal.PlainDate.from(month + "-01");

        const from = start
          .toZonedDateTime(zone)
          .toInstant().toString();

        const to = start.add({ months: 1 })
          .toZonedDateTime(zone)
          .toInstant().toString();

        const supabase = createClient();

        const columns =
          "id,flight_number,airline,departure_airport,arrival_airport,departure_at,arrival_at,capacity_kg,reserved_kg,status";

        const [departures, arrivals] = await Promise.all([
          supabase.from("flights")
            .select(columns)
            .gte("departure_at", from)
            .lt("departure_at", to),
          supabase.from("flights")
            .select(columns)
            .gte("arrival_at", from)
            .lt("arrival_at", to)
        ]);

        if (departures.error || arrivals.error) {
          throw new Error("Impossible de charger le planning.");
        }

        const unique = new Map<string, Flight>();

        for (const flight of [
          ...(departures.data || []),
          ...(arrivals.data || [])
        ]) {
          unique.set(flight.id, flight);
        }

        if (active) setFlights([...unique.values()]);

      } catch {
        if (active) setError("Impossible de charger le planning.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();

    return () => { active = false; };
  }, [month, refresh]);

  function changeMonth(amount: number) {
    const next = Temporal.PlainDate
      .from(month + "-01")
      .add({ months: amount })
      .toString();

    setMonth(next.slice(0, 7));
    setSelected(next);
  }

  if (!month) {
    return (
      <div className="dash-empty">
        <LoaderCircle className="dash-spin" size={30}/>
      </div>
    );
  }

  const currentMonth = Temporal.PlainDate.from(month + "-01");

  const offset = currentMonth.dayOfWeek - 1;
  const count = currentMonth.daysInMonth;

  const cells = Array.from(
    { length: Math.ceil((offset + count) / 7) * 7 },
    (_, index) => index - offset + 1
  );

  const events: Event[] = flights.flatMap(flight => [
    {
      flight,
      type: "departure" as const,
      date: eventDate(flight.departure_at),
      time: eventTime(flight.departure_at)
    },
    {
      flight,
      type: "arrival" as const,
      date: eventDate(flight.arrival_at),
      time: eventTime(flight.arrival_at)
    }
  ]).sort((a, b) => a.time.localeCompare(b.time));

  const dailyEvents = events.filter(event => event.date === selected);

  const monthLabel = new Intl.DateTimeFormat("fr-FR", {
    month: "long",
    year: "numeric",
    timeZone: "UTC"
  }).format(new Date(month + "-01T12:00:00Z"));

  return (
    <main>
      <div className="dash-heading">
        <div>
          <h1>Planning des vols</h1>
          <p>Organisez les départs et les arrivées.</p>
        </div>

        <Link href="/dashboard/vols" className="dash-primary">
          <Plane size={18}/> Gérer les vols
        </Link>
      </div>

      <div className="dash-stats">
        {[
          ["Départs du mois", events.filter(e => e.type === "departure" && e.date.startsWith(month)).length],
          ["Arrivées du mois", events.filter(e => e.type === "arrival" && e.date.startsWith(month)).length],
          ["Vols programmés", flights.filter(f => f.status === "scheduled").length],
          ["Vols annulés", flights.filter(f => f.status === "cancelled").length]
        ].map(([label, value]) => (
          <article className="dash-stat" key={label}>
            <div className="dash-stat-top">{label}</div>
            <strong>{loading ? "-" : value}</strong>
          </article>
        ))}
      </div>

      <section className={styles.panel}>
        <div className={styles.toolbar}>
          <h2><CalendarDays size={21}/> {monthLabel}</h2>

          <div className={styles.actions}>
            <button onClick={() => changeMonth(-1)}
              aria-label="Mois précédent">
              <ChevronLeft size={20}/>
            </button>

            <button onClick={today}>Aujourd’hui</button>

            <button onClick={() => changeMonth(1)}
              aria-label="Mois suivant">
              <ChevronRight size={20}/>
            </button>

            <button onClick={() => setRefresh(v => v + 1)}
              disabled={loading} aria-label="Actualiser">
              <RefreshCw size={18}/>
            </button>
          </div>
        </div>

        <div className={styles.legend}>
          <span><i className={styles.blue}/> Départ</span>
          <span><i className={styles.green}/> Arrivée</span>
          <span>Horaires de Médine (UTC+3)</span>
        </div>

        {error && <div className="auth-error">{error}</div>}

        {loading ? (
          <div className="dash-empty">
            <LoaderCircle className="dash-spin" size={30}/>
          </div>
        ) : !error && (
          <div className={styles.calendarScroll}>
            <div className={styles.calendar}>
              {["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"].map(day => (
                <div key={day} className={styles.weekday}>{day}</div>
              ))}

              {cells.map((day, index) => {
                if (day < 1 || day > count) {
                  return <div key={index} className={styles.blank}/>;
                }

                const date = `${month}-${String(day).padStart(2, "0")}`;
                const dayEvents = events.filter(e => e.date === date);

                return (
                  <button
                    key={index}
                    className={`${styles.day} ${selected === date ? styles.selected : ""}`}
                    onClick={() => setSelected(date)}
                    aria-pressed={selected === date}
                  >
                    <strong>{day}</strong>

                    {dayEvents.slice(0, 3).map(event => (
                      <span
                        key={`${event.flight.id}-${event.type}`}
                        className={`${styles.event} ${
                          event.flight.status === "cancelled"
                            ? styles.cancelled
                            : event.type === "departure"
                              ? styles.departure
                              : styles.arrival
                        }`}
                      >
                        {event.time} · {event.flight.flight_number}
                      </span>
                    ))}

                    {dayEvents.length > 3 && (
                      <small>+{dayEvents.length - 3} autres</small>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {!loading && !error && (
        <section className={styles.panel}>
          <h2>
            {new Intl.DateTimeFormat("fr-FR", {
              dateStyle: "full",
              timeZone: "UTC"
            }).format(new Date(selected + "T12:00:00Z"))}
          </h2>

          {!dailyEvents.length && (
            <p className={styles.empty}>Aucun vol prévu ce jour.</p>
          )}

          {dailyEvents.map(event => (
            <article className={styles.flight}
              key={`${event.flight.id}-${event.type}`}>

              <div className={styles.time}>
                <strong>{event.time}</strong>
                <small>
                  {event.type === "departure" ? "Départ" : "Arrivée"}
                </small>
              </div>

              <Plane size={24}/>

              <div className={styles.route}>
                <strong>
                  {event.flight.departure_airport} - {event.flight.arrival_airport}
                </strong>
                <small>
                  {event.flight.airline} · {event.flight.flight_number}
                </small>
              </div>

              <div>
                <strong>
                  {Math.max(0, event.flight.capacity_kg - event.flight.reserved_kg)} kg
                </strong>
                <small>Restants</small>
              </div>

              <span className={`flight-status status-${event.flight.status}`}>
                {statuses[event.flight.status] || event.flight.status}
              </span>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
