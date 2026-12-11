"use client";
import { useCart } from "@/store/cart";

import { useState, useEffect } from "react";
import Image from "next/image";
import { motion } from "motion/react";
import {
  ArrowUpRight, ArrowRight, Plane, MapPin,
  Package, ShieldCheck, CalendarDays, Menu,
  X, Search, ChevronDown, Globe2, Clock3,
  CheckCircle2, Weight, ArrowDown
} from "lucide-react";

const destinations = [
  { name: "France", code: "FR", airports: ["Paris CDG", "Paris Orly", "Lyon", "Marseille"] },
  { name: "Belgique", code: "BE", airports: ["Bruxelles BRU", "Charleroi"] },
  { name: "Maroc", code: "MA", airports: ["Casablanca", "Marrakech", "Rabat"] },
  { name: "Algérie", code: "DZ", airports: ["Alger", "Oran", "Constantine"] },
  { name: "Égypte", code: "EG", airports: ["Le Caire", "Alexandrie"] },
];

const flights = [
  { city: "Paris", country: "France", code: "CDG", departure: "09:00", arrival: "13:30", duration: "6h 30", airline: "Saudia", flightNumber: "SV 127", date: "18 décembre", weight: 23, price: 8 },
  { city: "Bruxelles", country: "Belgique", code: "BRU", departure: "08:00", arrival: "12:00", duration: "6h 00", airline: "Saudia", flightNumber: "SV 201", date: "21 décembre", weight: 15, price: 9 },
  { city: "Casablanca", country: "Maroc", code: "CMN", departure: "10:00", arrival: "14:30", duration: "6h 30", airline: "Royal Air Maroc", flightNumber: "AT 249", date: "24 décembre", weight: 30, price: 7 },
  { city: "Alger", country: "Algérie", code: "ALG", departure: "14:00", arrival: "17:30", duration: "5h 30", airline: "Air Algerie", flightNumber: "AH 470", date: "27 décembre", weight: 20, price: 8 },
];


export default function DeparturesPage() {
  const addFlight = useCart(state => state.addFlight);
  const [filter, setFilter] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setFilter(params.get("country") || "");
    const requestedWeight = Number(params.get("weight"));
    if (requestedWeight > 0) setWeight(Math.min(100, requestedWeight));
  }, []);
  const [weight, setWeight] = useState(5);
  const [selected, setSelected] = useState<typeof flights[number] | null>(null);

  return (
    <main>
      <div className="page-banner">
        <div className="container">
          <a href="/" className="breadcrumb">Accueil / Nos départs</a>
          <h1>Nos prochains départs</h1>
          <p>Trouvez un transport adapté à votre destination.</p>
        </div>
      </div>

      <div className="container departure-filters">
        <div>
          <label>Destination</label>
          <select value={filter} onChange={e => setFilter(e.target.value)}>
            <option value="">Tous les pays</option>
            {destinations.map(d => <option key={d.code}>{d.name}</option>)}
          </select>
        </div>

        <div>
          <label>Poids souhaité</label>
          <input type="number" min={1} max={100} value={weight}
            onChange={e => setWeight(Math.max(1, Math.min(100, Number(e.target.value) || 1)))} />
        </div>
      </div>
<section className="section container" id="departures">
          <div className="section-heading">
            <div>
              
              <h2>Les prochains départs</h2>
              <p>Consultez les prochains transports et réservez vos kilos.</p>
            </div>
            <button className="outline-button" onClick={() => setFilter("")}>
              Tous les départs <ArrowUpRight size={17} />
            </button>
          </div>

          <div className="flight-grid">
            {flights.filter(f => (!filter || f.country === filter) && f.weight >= weight).map((f, i) => (
              <motion.article
                key={f.code}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="flight-card"
              >
                <div className="flight-top">
                  <span className="available"><span /> Démonstration</span>
                  <Plane size={20} />
                </div>

                <div className="flight-airline">
  <span>{f.airline}</span>
  <span>{f.flightNumber}</span>
</div>

<div className="flight-route">
  <div className="flight-origin">
    <strong className="flight-time">{f.departure}</strong>
    <b>MED</b>
    <small>Médine</small>
  </div>

  <div className="flight-duration">
    <small>{f.duration}</small>
    <div className="route-line">
      <Plane size={17} />
    </div>
    <small>Direct</small>
  </div>

  <div className="flight-arrival">
    <strong className="flight-time">{f.arrival}</strong>
    <b>{f.code}</b>
    <small>{f.city}</small>
  </div>
</div>

<div className="flight-local-time">
  Heures locales
</div>

                <div className="flight-details">
                  <span><CalendarDays size={16} /> {f.date}</span>
                  <span><Package size={16} /> {f.weight} kg disponibles</span>
                </div>

                <div className="flight-footer">
                  <div><small>À partir de</small><strong>{f.price} €<span>/kg</span></strong></div>
                  <button aria-label={"Réserver vers " + f.city} onClick={() => { addFlight(f, weight); window.location.assign("/panier"); }}>
                    <ArrowUpRight size={22} />
                  </button>
                </div>
              </motion.article>
            ))}
          </div>

          {!flights.some(f => (!filter || f.country === filter) && f.weight >= weight) && (
            <div className="empty-state">
              Aucun départ de démonstration pour cette destination.
              <button onClick={() => setFilter("")}>Voir les autres départs</button>
            </div>
          )}
          <p className="demo-note">Les dates, disponibilités et tarifs présentés sont fictifs.</p>
        </section>
      {selected && (
        <div className="modal-overlay" onClick={() => setSelected(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <button className="close-modal" aria-label="Fermer" onClick={() => setSelected(null)}><X /></button>
            <div className="booking-icon"><Plane /></div>
            <h2>Médine → {selected.city}</h2>
            <p>{selected.date} · {weight} kg</p>
            <div className="modal-total">
              <span>Estimation</span>
              <strong>{selected.price * weight} €</strong>
            </div>
            {weight <= selected.weight ? (
              <a className="button search-button"
                href={"/reservation?destination=" + encodeURIComponent(selected.city) + "&weight=" + weight}>
                Continuer la réservation
              </a>
            ) : (
              <p>Le poids demandé dépasse la capacité disponible.</p>
            )}
          </div>
        </div>
      )}
    </main>
  );
}




