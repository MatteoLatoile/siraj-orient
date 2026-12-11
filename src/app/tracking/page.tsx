"use client";

import { useState } from "react";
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
  { city: "Paris", country: "France", code: "CDG", date: "18 décembre", weight: 23, price: 8 },
  { city: "Bruxelles", country: "Belgique", code: "BRU", date: "21 décembre", weight: 15, price: 9 },
  { city: "Casablanca", country: "Maroc", code: "CMN", date: "24 décembre", weight: 30, price: 7 },
  { city: "Alger", country: "Algérie", code: "ALG", date: "27 décembre", weight: 20, price: 8 },
];


export default function TrackingPage() {
  const [tracking, setTracking] = useState("");
  const [trackingResult, setTrackingResult] = useState(false);

  return (
    <main>
      <div className="page-banner">
        <div className="container">
          <a href="/" className="breadcrumb">Accueil / Suivi</a>
          <h1>Suivre votre envoi</h1>
          <p>Retrouvez les informations relatives à votre transport.</p>
        </div>
      </div><section className="container section" id="tracking">
          <div className="tracking-panel">
            <div>
              
              <h2>Suivre votre envoi</h2>
              <p>Retrouvez les étapes de votre envoi grâce à votre numéro de suivi.</p>
            </div>
            <form onSubmit={e => {
              e.preventDefault();
              setTrackingResult(true);
            }}>
              <label htmlFor="tracking-number">Numéro de suivi</label>
              <input id="tracking-number" required placeholder="Ex : SO-2026-001" value={tracking} onChange={e => {
                setTracking(e.target.value);
                setTrackingResult(false);
              }} />
              <button className="button" type="submit">Suivre mon envoi <ArrowRight size={18} /></button>
              {trackingResult && (
                <div className="tracking-result">
                  <Clock3 size={20} />
                  <span>Mode démonstration : le suivi réel n'est pas encore connecté.</span>
                </div>
              )}
            </form>
          </div>
        </section>
    </main>
  );
}
