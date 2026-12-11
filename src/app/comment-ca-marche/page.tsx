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


export default function HowPage() {
  return (
    <main>
      <div className="page-banner">
        <div className="container">
          <a href="/" className="breadcrumb">Accueil / Fonctionnement</a>
          <h1>Comment ça marche ?</h1>
          <p>Organisez votre transport en quelques étapes.</p>
        </div>
      </div><section className="how-section" id="how">
          <div className="container section">
            
            <h2>Comment ça marche ?</h2>

            <div className="steps-grid">
              {[
                { icon: CalendarDays, title: "Réservez vos kilos", text: "Choisissez votre destination, votre départ et le poids de votre envoi." },
                { icon: Package, title: "Déposez vos affaires", text: "Remettez votre bagage au transporteur au rendez-vous convenu." },
                { icon: CheckCircle2, title: "Récupérez à destination", text: "Suivez votre transport et retrouvez les informations de récupération." },
              ].map((s, i) => (
                <article className="step-card" key={s.title}>
                  <div className="step-top">
                    <s.icon size={30} />
                    <span>0{i + 1}</span>
                  </div>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      <section className="container section">
        <div className="information-panel">
          <h2>Préparez votre envoi</h2>
          <p>Vérifiez le contenu de votre bagage, son poids et les restrictions applicables à votre destination.</p>
          <p>Le rendez-vous de remise et de récupération devra être respecté.</p>
          <a href="/faq" className="button">Consulter la FAQ</a>
        </div>
      </section>
    </main>
  );
}
