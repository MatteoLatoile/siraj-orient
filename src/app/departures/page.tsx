"use client";

import { useEffect, useState } from "react";
import PublicFlights from "@/components/public-flights";
import { createClient } from "@/lib/supabase/client";

type Airport = {
  code: string;
  city: string;
  country_code: string;
};

const countries = [
  ["FR","France"],
  ["BE","Belgique"],
  ["MA","Maroc"],
  ["DZ","Algérie"],
  ["EG","Égypte"]
];

export default function DeparturesPage() {
  const [country,setCountry] = useState("");
  const [airport,setAirport] = useState("");
  const [origin,setOrigin] = useState("MED");
  const [weight,setWeight] = useState(1);
  const [airports,setAirports] = useState<Airport[]>([]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const value = params.get("country") || "";

    setCountry(countries.find(c => c.includes(value))?.[0] || "");
    setAirport(params.get("airport") || "");

    const requested = Number(params.get("weight"));
    if (Number.isFinite(requested) && requested > 0) {
      setWeight(Math.max(1,Math.floor(requested)));
    }

    void createClient().from("airports")
      .select("code,city,country_code")
      .order("city")
      .then(({data}) => setAirports(data || []));
  },[]);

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
          <label>Départ</label>
          <select value={origin} onChange={e => setOrigin(e.target.value)}>
            <option value="">Tous les départs</option>
            <option value="MED">Médine (MED)</option>
            <option value="JED">Djeddah (JED)</option>
          </select>
        </div>

        <div>
          <label>Pays de destination</label>
          <select value={country} onChange={e => {
            setCountry(e.target.value);
            setAirport("");
          }}>
            <option value="">Tous les pays</option>
            {countries.map(([code,name]) => (
              <option key={code} value={code}>{name}</option>
            ))}
          </select>
        </div>

        <div>
          <label>Aéroport d'arrivée</label>
          <select value={airport} onChange={e => setAirport(e.target.value)}>
            <option value="">Tous les aéroports</option>
            {airports.filter(a =>
              countries.some(c => c[0] === a.country_code) &&
              (!country || a.country_code === country)
            ).map(a => (
              <option key={a.code} value={a.code}>
                {a.city} ({a.code})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label>Poids souhaité (kg)</label>
          <input
            type="number"
            min={1}
            step={1}
            value={weight}
            onChange={e => setWeight(Math.max(1,Math.floor(Number(e.target.value)||1)))}
          />
        </div>
      </div>

      <section className="section container">
        <div className="section-heading">
          <div>
            <h2>Départs disponibles</h2>
            <p>Choisissez vos kilos ou un forfait.</p>
          </div>
          <button className="outline-button" onClick={() => {
            setCountry("");
            setAirport("");
            setOrigin("");
            setWeight(1);
          }}>Réinitialiser</button>
        </div>

        <PublicFlights
          country={country}
          airport={airport}
          origin={origin}
          requestedWeight={weight}
        />
      </section>
    </main>
  );
}
