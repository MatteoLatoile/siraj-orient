"use client";

import { useState, useEffect } from "react";
import { Package, ArrowRight, CheckCircle2 } from "lucide-react";

export default function ReservationPage() {
  const [destination, setDestination] = useState("Paris");
  const [weight, setWeight] = useState(5);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const city = params.get("destination");
    const kilos = Number(params.get("weight"));
    if (city) setDestination(city);
    if (kilos > 0) setWeight(Math.min(100, kilos));
  }, []);

  return (
    <main>
      <div className="page-banner">
        <div className="container">
          <a href="/" className="breadcrumb">Accueil / Réservation</a>
          <h1>Réserver votre transport</h1>
          <p>Renseignez les informations relatives à votre envoi.</p>
        </div>
      </div>

      <div className="container reservation-layout">
        <form className="reservation-form" onSubmit={e => {
          e.preventDefault();
          setSubmitted(true);
        }}>

          <h2>Informations du transport</h2>

          <label>Ville de destination</label>
          <select value={destination} onChange={e => setDestination(e.target.value)}>
            {Array.from(new Set([destination, "Paris", "Bruxelles", "Casablanca", "Alger", "Le Caire"])).map(city => (
              <option key={city}>{city}</option>
            ))}
          </select>

          <label>Poids en kilogrammes</label>
          <input type="number" min={1} max={100} value={weight}
            onChange={e => setWeight(Number(e.target.value))} required />

          <h2>Expéditeur</h2>
          <label>Nom complet</label>
          <input required placeholder="Nom et prénom" />

          <label>Téléphone</label>
          <input type="tel" required placeholder="+966..." />

          <label>Adresse e-mail</label>
          <input type="email" required placeholder="Votre adresse e-mail" />

          <h2>Destinataire</h2>
          <label>Nom complet</label>
          <input required placeholder="Nom et prénom" />

          <label>Téléphone</label>
          <input type="tel" required placeholder="Numéro de téléphone" />

          <h2>Contenu du bagage</h2>
          <label>Description des articles</label>
          <textarea required rows={5} placeholder="Décrivez précisément les articles transportés." />

          <label className="reservation-check">
            <input type="checkbox" required />
            <span>Je confirme avoir déclaré le contenu de mon bagage et avoir pris connaissance de l'obligation de respecter les restrictions de transport.</span>
          </label>

          <button className="button search-button" type="submit">
            Vérifier ma demande <ArrowRight size={18} />
          </button>

          {submitted && (
            <div className="reservation-success">
              <CheckCircle2 size={22} />
              Formulaire de démonstration validé. Aucune réservation réelle ni aucun paiement n'a été effectué.
            </div>
          )}
        </form>

        <aside className="reservation-summary">
          <div className="booking-icon"><Package /></div>
          <h2>Votre envoi</h2>
          <div className="summary-line"><span>Départ</span><strong>Médine</strong></div>
          <div className="summary-line"><span>Destination</span><strong>{destination}</strong></div>
          <div className="summary-line"><span>Poids</span><strong>{weight} kg</strong></div>
          <div className="summary-line"><span>Tarif</span><strong>À confirmer</strong></div>
          <p>Le tarif définitif dépendra du départ et de la disponibilité.</p>
        </aside>
      </div>
    </main>
  );
}
