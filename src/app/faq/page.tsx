"use client";

import { useState } from "react";
import { Search, Plus, Minus } from "lucide-react";

const categories = [
  "Toutes", "Réservation", "Bagages", "Paiement", "Suivi"
];

const questions = [
  {
    category: "Réservation",
    question: "Comment réserver des kilos ?",
    answer: "Sélectionnez votre destination, un départ disponible et le poids souhaité. Renseignez ensuite les informations nécessaires à votre réservation."
  },
  {
    category: "Réservation",
    question: "Quels pays sont desservis ?",
    answer: "Les destinations prévues sont la France, la Belgique, le Maroc, l'Algérie et l'Égypte, au départ de Médine."
  },
  {
    category: "Réservation",
    question: "Puis-je réserver plusieurs kilos ?",
    answer: "Oui, dans la limite de la capacité disponible sur le départ sélectionné."
  },
  {
    category: "Bagages",
    question: "Quels objets puis-je transporter ?",
    answer: "Les articles doivent respecter les restrictions de la compagnie aérienne ainsi que les réglementations douanières du pays de départ et d'arrivée."
  },
  {
    category: "Bagages",
    question: "Dois-je déclarer le contenu de mon bagage ?",
    answer: "Oui. Le contenu doit être déclaré précisément avant sa prise en charge."
  },
  {
    category: "Bagages",
    question: "Dois-je être présent au rendez-vous ?",
    answer: "La remise et la récupération doivent respecter les horaires convenus avec le transporteur."
  },
  {
    category: "Paiement",
    question: "Comment connaître le prix de mon envoi ?",
    answer: "Le prix dépend du départ sélectionné et du nombre de kilos réservés."
  },
  {
    category: "Paiement",
    question: "Quels moyens de paiement sont acceptés ?",
    answer: "Le paiement par carte bancaire est prévu. Il sera disponible après l'activation du service de paiement."
  },
  {
    category: "Paiement",
    question: "Puis-je annuler une réservation ?",
    answer: "Les conditions d'annulation et de remboursement seront précisées avant l'ouverture des réservations réelles."
  },
  {
    category: "Suivi",
    question: "Comment suivre mon envoi ?",
    answer: "Vous pourrez consulter les étapes de votre transport à l'aide de votre numéro de suivi."
  },
  {
    category: "Suivi",
    question: "La position de l'avion est-elle exacte ?",
    answer: "La position affichée pourra être une estimation calculée à partir des horaires prévus. Elle ne constituera pas une localisation GPS en temps réel."
  },
  {
    category: "Suivi",
    question: "Que se passe-t-il si le vol est retardé ?",
    answer: "Les informations de transport devront être actualisées après confirmation du retard par le transporteur."
  },
];

export default function FAQPage() {
  const [category, setCategory] = useState("Toutes");
  const [query, setQuery] = useState("");
  const [opened, setOpened] = useState<number | null>(null);

  const filtered = questions
    .map((q, index) => ({ ...q, index }))
    .filter(q =>
      (category === "Toutes" || q.category === category) &&
      (q.question + " " + q.answer).toLowerCase().includes(query.toLowerCase())
    );

  return (
    <main>
      <section className="page-banner">
        <div className="container">
          <a href="/" className="breadcrumb">Accueil / FAQ</a>
          <h1>Questions fréquentes</h1>
          <p>Retrouvez les réponses à vos questions sur Siraj Orient.</p>
        </div>
      </section>

      <section className="container faq-layout">
        <aside className="faq-sidebar">
          <h3>Catégories</h3>
          {categories.map(c => (
            <button key={c}
              className={category === c ? "faq-category active" : "faq-category"}
              onClick={() => {
                setCategory(c);
                setOpened(null);
              }}>
              {c}
            </button>
          ))}
        </aside>

        <div className="faq-main">
          <div className="faq-search">
            <Search size={20} />
            <input
              value={query}
              placeholder="Rechercher une question..."
              onChange={e => setQuery(e.target.value)}
            />
          </div>

          <p className="faq-count">{filtered.length} question(s)</p>

          {filtered.map(q => (
            <article className={opened === q.index ? "faq-item expanded" : "faq-item"} key={q.index}>
              <button
                aria-expanded={opened === q.index}
                aria-controls={"answer-" + q.index}
                onClick={() => setOpened(opened === q.index ? null : q.index)}
              >
                <span>{q.question}</span>
                {opened === q.index ? <Minus size={20} /> : <Plus size={20} />}
              </button>

              <div id={"answer-" + q.index} className="faq-answer" hidden={opened !== q.index}>
                <p>{q.answer}</p>
              </div>
            </article>
          ))}

          {!filtered.length && <p>Aucune question ne correspond à votre recherche.</p>}

          <div className="faq-help">
            <h3>Vous souhaitez organiser un envoi ?</h3>
            <p>Découvrez nos destinations et les prochains départs.</p>
            <a href="/departures" className="button">Voir les départs</a>
          </div>
        </div>
      </section>
    </main>
  );
}
