"use client";
import PublicFlights from "@/components/public-flights";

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
  {name:"France",code:"FR",airports:[
    {name:"Paris CDG",code:"CDG"},
    {name:"Paris Orly",code:"ORY"},
    {name:"Lyon",code:"LYS"},
    {name:"Marseille",code:"MRS"},
    {name:"Nice",code:"NCE"},
    {name:"Toulouse",code:"TLS"},
    {name:"Bordeaux",code:"BOD"},
    {name:"Nantes",code:"NTE"}
  ]},
  {name:"Belgique",code:"BE",airports:[
    {name:"Bruxelles",code:"BRU"},
    {name:"Charleroi",code:"CRL"}
  ]},
  {name:"Maroc",code:"MA",airports:[
    {name:"Casablanca",code:"CMN"},
    {name:"Marrakech",code:"RAK"},
    {name:"Rabat",code:"RBA"},
    {name:"Tanger",code:"TNG"},
    {name:"Fès",code:"FEZ"}
  ]},
  {name:"Algérie",code:"DZ",airports:[
    {name:"Alger",code:"ALG"},
    {name:"Oran",code:"ORN"},
    {name:"Constantine",code:"CZL"}
  ]},
  {name:"Égypte",code:"EG",airports:[
    {name:"Le Caire",code:"CAI"},
    {name:"Alexandrie",code:"HBE"}
  ]}
];



export default function Home() {

  const [country, setCountry] = useState("France");
  const [airport, setAirport] = useState("CDG");
  const [weight, setWeight] = useState(5);
  const [filter, setFilter] = useState("");
  const [menu, setMenu] = useState(false);
  const [tracking, setTracking] = useState("");
  const [trackingResult, setTrackingResult] = useState(false);


  const airports = destinations.find(d => d.name === country)?.airports || [];

  function searchFlights() {
    window.location.assign("/departures?country=" + encodeURIComponent(country) + "&airport=" + encodeURIComponent(airport) + "&weight=" + weight);
    
  }

  return (
    <>
      

      <main>
        <section className="hero">
          <div className="hero-art" aria-hidden="true">
  <svg viewBox="0 0 1440 850" preserveAspectRatio="xMidYMid slice">
    <path
      d="M-100 850 C420 780 570 130 1500 -80 L1500 900 Z"
      fill="#1746C7"
    />
    <path
      d="M-100 920 C530 750 760 260 1500 110"
      fill="none"
      stroke="#0088E8"
      strokeWidth="1.5"
      opacity=".65"
    />
    <path
      id="flight-path"
      d="M-80 650 C300 790 800 50 1500 280"
      fill="none"
      stroke="white"
      strokeWidth="1.5"
      strokeDasharray="5 12"
      opacity=".25"
    />
    <g className="route-plane">
      <path
        d="M-18 -2 L-5 -2 L3 -17 L7 -17 L4 -2 L18 0 L4 2 L7 17 L3 17 L-5 2 L-18 2 Z"
        fill="white"
      />
      <animateMotion
        dur="24s"
        repeatCount="indefinite"
        rotate="auto"
      >
        <mpath href="#flight-path" />
      </animateMotion>
    </g>
  </svg>
</div>
          

          <div className="container hero-inner">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7 }}
              className="hero-copy"
            >
              <div className="eyebrow">
                <span className="hero-index">SO.</span>
                Transport de bagages international
              </div>

              <h1>Envoyez vos bagages<br />depuis <span>Médine.</span></h1>

              <p>
                De Médine à votre destination, confiez-nous vos envois.
                Réservez vos kilos, suivez votre envoi et voyagez l'esprit tranquille.
              </p>

              <div className="hero-actions">
                <a href="#booking" className="button white-button">
                  Réserver mes kilos <ArrowRight size={19} />
                </a>
                <a href="/tracking" className="text-link">
                  Suivre un envoi <ArrowUpRight size={17} />
                </a>
              </div>

              <div className="hero-route-preview">
  <div className="route-preview-top">
    <span>Au départ de Médine</span>
    <span className="route-preview-tag">International</span>
  </div>

  <div className="preview-journey">
    <div className="preview-location">
      <span className="preview-flag">🇸🇦</span>
      <strong>MED</strong>
      <small>Médine</small>
    </div>

    <div className="preview-path">
      <div className="preview-path-line" />
      <div className="preview-airplane">
        <Plane size={22} />
      </div>
    </div>

    <div className="preview-location">
      <div className="preview-flags">
        <span>🇫🇷</span>
        <span>🇧🇪</span>
        <span>🇲🇦</span>
        <span>🇩🇿</span>
        <span>🇪🇬</span>
      </div>
      <strong>5 pays</strong>
      <small>Nos destinations</small>
    </div>
  </div>
</div>
<div className="hero-trust">
                <span><ShieldCheck size={18} /> Prise en charge</span>
                <span><Globe2 size={18} /> 5 destinations</span><span><Package size={18} /> Kilos et forfaits</span>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, delay: 0.15 }}
              className="booking-card"
              id="booking"
            >
              <div className="booking-top">
                <div className="booking-icon"><Plane size={24} /></div>
                <span className="mini-label">SIRAJ ORIENT</span>
              </div>

              <h2>Organiser un envoi</h2>
              <p>Choisissez votre destination.</p>

              <label>Départ</label>
              <div className="input-field">
                <MapPin size={20} />
                <div>
                  <strong>Médine, Arabie saoudite</strong>
                  <small>Aéroport MED</small>
                </div>
              </div>

              <label>Pays de destination</label>
              <div className="select-field">
                <Globe2 size={19} />
                <select value={country} onChange={e => {
                  const value = e.target.value;
                  setCountry(value);
                  setAirport("");
                }}>
                  {destinations.map(d => <option key={d.code}>{d.name}</option>)}
                </select>
                <ChevronDown size={16} />
              </div>

              <label>Aéroport d'arrivée</label>
              <div className="select-field">
                <MapPin size={19} />
                <select value={airport} onChange={e => setAirport(e.target.value)}>
                  <option value="">Tous les aéroports</option>{airports.map(a => <option key={a.code} value={a.code}>{a.name}</option>)}
                </select>
                <ChevronDown size={16} />
              </div>

              <label>Poids souhaité</label>
              <div className="weight-control">
                <Weight size={20} />
                <button aria-label="Réduire" onClick={() => setWeight(Math.max(1, weight - 1))}>−</button>
                <strong>{weight} kg</strong>
                <button aria-label="Augmenter" onClick={() => setWeight(Math.min(100, weight + 1))}>+</button>
              </div>

              <button className="button search-button" onClick={searchFlights}>
                <Search size={19} /> Rechercher un départ
              </button>
              <small className="booking-note">Réservation sans engagement à cette étape.</small>
            </motion.div>
          </div>

          <div className="container hero-bottom">
            <span>Au départ de Médine, vers vos proches.</span>
            <a href="/departures"><ArrowDown size={18} /></a>
          </div>
        </section>

        <section className="destinations">
          <div className="container destination-inner">
            <span className="destination-label">NOS DESTINATIONS</span>
            {destinations.map(d => (
              <button key={d.code} onClick={() => {
                setCountry(d.name);
                setAirport("");
                window.location.assign("/departures?country=" + encodeURIComponent(d.name));
                
              }}>
                <span className="country-code">{d.code}</span>
                {d.name}
              </button>
            ))}
          </div>
        </section>

        <section className="section container" id="departures">
          <div className="section-heading">
            <div>
              
              <h2>Les prochains départs</h2>
              <p>Consultez les prochains transports et réservez vos kilos.</p>
            </div>
            <button className="outline-button" onClick={() => window.location.assign("/departures")}>
              Tous les départs <ArrowUpRight size={17} />
            </button>
          </div>

          <PublicFlights origin="MED" limit={4}/>
        </section>

        <section className="how-section" id="how">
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

        
      </main>

      

      
    </>
  );
}








