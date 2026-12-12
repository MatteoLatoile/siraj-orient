"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { useRouter } from "next/navigation";
import {
  Plane, Package, CalendarDays, ArrowUpRight,
  X, Minus, Plus, ShoppingCart, LoaderCircle,
  RefreshCw, CheckCircle2
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";
import { useCart, usedWeight } from "@/store/cart";
import type { Flight, FlightPackage } from "@/store/cart";

type Airport = {
  code: string;
  city: string;
  country: string;
  country_code: string;
  timezone: string;
};

type PublicFlight = Flight & {
  id: string;
  country: string;
  countryCode: string;
  originCode: string;
  originCity: string;
  duration: string;
  mode: "per_kg" | "packages" | "both";
  packages: FlightPackage[];
};

const money = (value: number) =>
  new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR"
  }).format(value);

function time(value: string, timezone: string) {
  return new Intl.DateTimeFormat("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: timezone
  }).format(new Date(value));
}

const countries: Record<string,string> = {
  FR: "France",
  BE: "Belgique",
  MA: "Maroc",
  DZ: "Algérie",
  EG: "Égypte"
};

export default function PublicFlights({
  country = "",
  airport = "",
  origin = "MED",
  requestedWeight = 1,
  limit
}: {
  country?: string;
  airport?: string;
  origin?: string;
  requestedWeight?: number;
  limit?: number;
}) {
  const router = useRouter();
  const items = useCart(s => s.items);
  const addFlight = useCart(s => s.addFlight);
  const addPackage = useCart(s => s.addPackage);

  const [flights, setFlights] = useState<PublicFlight[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<PublicFlight | null>(null);
  const [offerId, setOfferId] = useState("kg");
  const [quantity, setQuantity] = useState(1);
  const [cartError, setCartError] = useState("");

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const supabase = createClient();
        const now = new Date().toISOString();

        const [a, f] = await Promise.all([
          supabase.from("airports")
            .select("code,city,country,country_code,timezone"),
          supabase.from("flights")
            .select("*,flight_packages(id,name,weight_kg,price_cents,active,sort_order)")
            .eq("status","scheduled")
            .gt("departure_at",now)
            .or(`booking_deadline.is.null,booking_deadline.gt.${now}`)
            .order("departure_at")
        ]);

        if (a.error || f.error) {
          throw new Error(a.error?.message || f.error?.message);
        }

        const airports = new Map<string,Airport>(
          (a.data || []).map(row => [row.code,row])
        );

        const result: PublicFlight[] = [];

        for (const row of f.data || []) {
          const from = airports.get(row.departure_airport);
          const to = airports.get(row.arrival_airport);

          if (!from || !to) continue;

          const available = row.capacity_kg - row.reserved_kg;
          if (available <= 0) continue;

          const packages = (row.flight_packages || [])
            .filter((p: FlightPackage & {active:boolean}) =>
              p.active && p.weight_kg <= available
            )
            .sort((a:{sort_order:number},b:{sort_order:number}) =>
              a.sort_order - b.sort_order
            );

          const mode = row.pricing_mode || "per_kg";

          if (mode === "packages" && !packages.length) continue;

          const minutes = Math.round(
            (Date.parse(row.arrival_at) - Date.parse(row.departure_at)) / 60000
          );

          result.push({
            id: row.id,
            city: to.city,
            code: to.code,
            country: countries[to.country_code] || to.country,
            countryCode: to.country_code,
            originCode: from.code,
            originCity: from.city,
            departure: time(row.departure_at,from.timezone),
            arrival: time(row.arrival_at,to.timezone),
            date: new Intl.DateTimeFormat("fr-FR", {
              day:"numeric",
              month:"long",
              year:"numeric",
              timeZone:from.timezone
            }).format(new Date(row.departure_at)),
            duration: `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2,"0")}`,
            airline: row.airline,
            flightNumber: row.flight_number,
            price: (row.price_per_kg_cents || 0) / 100,
            weight: available,
            mode,
            packages
          });
        }

        if (active) {
          setFlights(result);
          setError("");
        }
      } catch {
        if (active) setError("Impossible de charger les départs.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();

    const timer = window.setInterval(load,30000);

    window.addEventListener("focus",load);

    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("focus",load);
    };
  },[]);

  const filtered = flights.filter(f =>
    (!origin || f.originCode === origin) &&
    (!country || f.country === country || f.countryCode === country) &&
    (!airport || f.code === airport) &&
    f.weight >= requestedWeight
  );

  const visible = limit ? filtered.slice(0,limit) : filtered;

  function open(f: PublicFlight) {
    const remaining = Math.max(0,f.weight - usedWeight(items,f));

    const firstPackage = f.packages.find(p => p.weight_kg <= remaining);

    setSelected(f);
    setOfferId(f.mode === "packages" ? firstPackage?.id || "" : "kg");
    setQuantity(Math.max(1,Math.min(requestedWeight,remaining)));
    setCartError("");
  }

  const current = selected
    ? flights.find(f => f.id === selected.id)
    : undefined;

  const remaining = current
    ? Math.max(0,current.weight - usedWeight(items,current))
    : 0;

  const offer = current?.packages.find(p => p.id === offerId);

  const total = offerId === "kg"
    ? (current?.price || 0) * quantity
    : (offer?.price_cents || 0) / 100;

  const canAdd = Boolean(current && (
    offerId === "kg"
      ? current.mode !== "packages" && quantity <= remaining
      : offer && offer.weight_kg <= remaining
  ));

  function add() {
    if (!current || !canAdd) return;

    const success = offerId === "kg"
      ? addFlight(current,quantity)
      : offer ? addPackage(current,offer) : false;

    if (!success) {
      setCartError("La capacité restante est insuffisante.");
      return;
    }

    setSelected(null);
    router.push("/panier");
  }

  if (loading) return (
    <div className="public-flight-loading">
      <LoaderCircle size={26} className="public-flight-spin"/>
      Chargement des prochains départs...
    </div>
  );

  if (error) return (
    <div className="empty-state">
      <p>{error}</p>
      <button onClick={() => window.location.reload()}>
        <RefreshCw size={16}/> Réessayer
      </button>
    </div>
  );

  return (
    <>
      <div className="flight-grid">
        {visible.map((f,i) => (
          <motion.article
            key={f.id}
            initial={{opacity:0,y:18}}
            whileInView={{opacity:1,y:0}}
            viewport={{once:true}}
            transition={{delay:i*.06}}
            className="flight-card"
          >
            <div className="flight-top">
              <span className="available"><span/> Disponible</span>
              <Plane size={20}/>
            </div>

            <div className="flight-airline">
              <span>{f.airline}</span>
              <span>{f.flightNumber}</span>
            </div>

            <div className="flight-route">
              <div className="flight-origin">
                <strong className="flight-time">{f.departure}</strong>
                <b>{f.originCode}</b>
                <small>{f.originCity}</small>
              </div>

              <div className="flight-duration">
                <small>{f.duration}</small>
                <div className="route-line"><Plane size={17}/></div>
              </div>

              <div className="flight-arrival">
                <strong className="flight-time">{f.arrival}</strong>
                <b>{f.code}</b>
                <small>{f.city}</small>
              </div>
            </div>

            <div className="flight-local-time">Heures locales</div>

            <div className="flight-details">
              <span><CalendarDays size={16}/>{f.date}</span>
              <span className={`flight-stock ${
  Number(f.weight) <= 5
    ? "flight-stock-critical"
    : Number(f.weight) <= 15
      ? "flight-stock-low"
      : "flight-stock-available"
}`}>
  <Package size={19} />
  <strong>{f.weight} kg restants</strong>
</span>
            </div>

            {f.mode !== "per_kg" && f.packages.length > 0 && (
              <div className="flight-package-tags">
                {f.packages.map(p => (
                  <span key={p.id}>
                    {p.weight_kg} kg · {money(p.price_cents / 100)}
                  </span>
                ))}
              </div>
            )}

            <div className="flight-footer">
              <div>
                <small>{f.mode === "packages" ? "Forfaits à partir de" : "Tarif au kilo"}</small>
                <strong>
                  {f.mode === "packages"
                    ? money(Math.min(...f.packages.map(p => p.price_cents)) / 100)
                    : money(f.price)}
                  {f.mode !== "packages" && <span>/kg</span>}
                </strong>
              </div>

              <button aria-label={`Choisir une offre vers ${f.city}`} onClick={() => open(f)}>
                <ArrowUpRight size={22}/>
              </button>
            </div>
          </motion.article>
        ))}
      </div>

      {!visible.length && (
        <div className="empty-state">
          <Plane size={30}/>
          <h3>Aucun départ disponible</h3>
          <p>Revenez prochainement ou modifiez votre recherche.</p>
        </div>
      )}

      {selected && (
        <div className="modal-overlay" onClick={() => setSelected(null)}>
          <motion.div
            initial={{opacity:0,scale:.96}}
            animate={{opacity:1,scale:1}}
            className="modal public-offer-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Choisir une offre"
            onClick={e => e.stopPropagation()}
          >
            <button className="close-modal" aria-label="Fermer" onClick={() => setSelected(null)}>
              <X/>
            </button>

            <div className="booking-icon"><Plane/></div>

            <h2>{selected.originCity} - {selected.city}</h2>
            <p>{selected.date} · {selected.flightNumber}</p>

            {!current ? (
              <p>Ce départ n'est plus disponible.</p>
            ) : (
              <>
                <div className="offer-stock">
                  <Package size={18}/>
                  {remaining} kg encore disponibles pour votre panier
                </div>

                <h3>Choisissez votre offre</h3>

                <div className="public-offer-list">

                  {current.mode !== "packages" && (
                    <button
                      className={`public-offer ${offerId === "kg" ? "public-offer-active" : ""}`}
                      onClick={() => setOfferId("kg")}
                      disabled={remaining < 1}
                    >
                      <div>
                        <strong>Au kilo</strong>
                        <small>Choisissez votre poids</small>
                      </div>
                      <b>{money(current.price)}/kg</b>
                    </button>
                  )}

                  {current.mode !== "per_kg" && current.packages.map(p => (
                    <button
                      key={p.id}
                      disabled={p.weight_kg > remaining}
                      className={`public-offer ${offerId === p.id ? "public-offer-active" : ""}`}
                      onClick={() => setOfferId(p.id)}
                    >
                      <div>
                        <strong>{p.name}</strong>
                        <small>{p.weight_kg} kg inclus</small>
                      </div>
                      <b>{money(p.price_cents / 100)}</b>
                    </button>
                  ))}
                </div>

                {offerId === "kg" && (
                  <div className="offer-quantity">
                    <span>Poids souhaité</span>
                    <div className="cart-quantity">
                      <button disabled={quantity <= 1} onClick={() => setQuantity(q => q-1)}>
                        <Minus size={17}/>
                      </button>
                      <strong>{quantity} kg</strong>
                      <button disabled={quantity >= remaining} onClick={() => setQuantity(q => q+1)}>
                        <Plus size={17}/>
                      </button>
                    </div>
                  </div>
                )}

                <div className="modal-total">
                  <span>Total</span>
                  <strong>{money(total)}</strong>
                </div>

                {cartError && <p role="alert">{cartError}</p>}

                <button
                  className="button search-button"
                  disabled={!canAdd}
                  onClick={add}
                >
                  <ShoppingCart size={19}/> Ajouter au panier
                </button>

                <small className="offer-note">
                  <CheckCircle2 size={15}/>
                  Disponibilité confirmée lors de la réservation.
                </small>
              </>
            )}
          </motion.div>
        </div>
      )}
    </>
  );
}
