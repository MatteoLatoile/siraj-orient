import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Politique de transport | Siraj Orient",
  description: "Conditions de transport, marchandises interdites et obligations des expediteurs."
};

export default function TransportPolicyPage() {
  return (
    <main className="transport-policy-page">

      <section className="page-banner">
        <div className="container">
          <h1>Politique de transport</h1>
          <p>Conditions de sécurité et marchandises interdites.</p>
        </div>
      </section>

      <div className="container section transport-policy-content">

        <p className="transport-policy-version">
          Version 1.0 — 12 décembre 2026
        </p>

        <section>
          <h2>1. Obligations de l'expéditeur</h2>

          <p>
            L'expéditeur doit déclarer de manière exacte et complète
            la nature, la quantité et la valeur des marchandises
            confiées à Siraj Orient.
          </p>

          <p>
            Il doit disposer du droit de remettre ces marchandises
            au transport et respecter les réglementations applicables
            dans les pays de départ, de transit et de destination.
          </p>
        </section>

        <section>
          <h2>2. Marchandises interdites</h2>

          <p>
            Siraj Orient refuse notamment les marchandises suivantes :
          </p>

          <ul>
            <li>Stupéfiants et substances illicites.</li>
            <li>Armes, munitions et explosifs.</li>
            <li>Produits volés ou issus de la contrefaçon.</li>
            <li>Documents falsifiés et fausse monnaie.</li>
            <li>Matières radioactives, toxiques ou infectieuses.</li>
            <li>Produits corrosifs ou présentant un danger non maîtrisé.</li>
            <li>Animaux vivants.</li>
            <li>Marchandises interdites par les autorités compétentes.</li>
            <li>Colis dont le contenu est inconnu ou volontairement dissimulé.</li>
          </ul>

          <p>
            Cette liste n'est pas exhaustive.
          </p>
        </section>

        <section>
          <h2>3. Marchandises soumises à vérification</h2>

          <p>
            Les marchandises suivantes ne sont pas acceptées
            sans vérification préalable et validation de Siraj Orient :
          </p>

          <ul>
            <li>Médicaments et compléments alimentaires.</li>
            <li>Batteries, appareils électroniques et batteries externes.</li>
            <li>Parfums, aérosols, liquides et produits inflammables.</li>
            <li>Denrées alimentaires soumises à des restrictions sanitaires.</li>
            <li>Plantes, graines et produits d'origine animale.</li>
            <li>Bijoux, métaux précieux et objets de grande valeur.</li>
            <li>Marchandises en quantité commerciale.</li>
            <li>Produits nécessitant une autorisation ou une licence.</li>
          </ul>

          <p>
            Une validation interne ne remplace jamais les autorisations
            douanières, réglementaires ou aériennes nécessaires.
          </p>
        </section>

        <section>
          <h2>4. Contrôle du contenu des colis</h2>

          <p>
            L'expéditeur accepte de présenter son colis pour
            vérification avant sa prise en charge.
          </p>

          <p>
            Siraj Orient peut demander la présentation du contenu,
            un inventaire détaillé, des factures ou des justificatifs
            nécessaires dans le cadre des contrôles applicables.
          </p>

          <p>
            En cas de refus de vérification, de déclaration incomplète,
            de doute raisonnable ou de non-conformité, le transport
            peut être refusé ou suspendu.
          </p>
        </section>

        <section>
          <h2>5. Fausses déclarations</h2>

          <p>
            Toute dissimulation volontaire, fausse déclaration ou
            tentative de transport de marchandises interdites
            constitue un manquement aux conditions de transport.
          </p>

          <p>
            Siraj Orient pourra refuser la prise en charge,
            suspendre les réservations concernées et prendre les
            mesures nécessaires conformément à la réglementation.
          </p>

          <p>
            Lorsque la situation l'exige, les informations utiles
            pourront être communiquées aux autorités compétentes
            dans les conditions prévues par la loi.
          </p>
        </section>

        <section>
          <h2>6. Formalités douanières</h2>

          <p>
            Les marchandises doivent faire l'objet des déclarations,
            autorisations et formalités douanières applicables.
          </p>

          <p>
            L'expéditeur doit fournir des renseignements et
            justificatifs exacts permettant leur accomplissement.
          </p>

          <p>
            Les droits, taxes et obligations de chaque partie
            sont déterminés conformément à la réglementation
            et aux conditions contractuelles applicables.
          </p>
        </section>

        <section>
          <h2>7. Responsabilité et conséquences</h2>

          <p>
            L'expéditeur répond des conséquences de ses déclarations
            inexactes et des manquements qui lui sont imputables,
            dans les limites prévues par la législation applicable.
          </p>

          <p>
            Les conséquences financières d'un refus de transport,
            d'une interruption ou d'une saisie sont examinées
            selon les circonstances, les responsabilités établies
            et les droits de chaque partie.
          </p>

          <p>
            Aucune disposition de cette politique ne prive le client
            de ses droits légaux et n'exonère Siraj Orient de ses
            propres obligations.
          </p>
        </section>

        <section>
          <h2>8. Bon de retrait</h2>

          <p>
            Le bon de retrait contient un QR code individuel.
            L'expéditeur doit le transmettre uniquement
            au destinataire autorisé à récupérer le colis.
          </p>

          <p>
            Toute remise doit être confirmée uniquement après la
            remise physique du colis au destinataire.
          </p>
        </section>

        <section>
          <h2>9. Informations réglementaires</h2>

          <ul>
            <li>
              <a
                href="https://zatca.gov.sa/en/RulesRegulations/Taxes/Pages/customs-individual/Prohibited-goods.aspx"
                target="_blank"
                rel="noopener noreferrer"
              >
                Douanes saoudiennes — ZATCA
              </a>
            </li>

            <li>
              <a
                href="https://www.douane.gouv.fr/"
                target="_blank"
                rel="noopener noreferrer"
              >
                Douanes françaises
              </a>
            </li>

            <li>
              <a
                href="https://www.iata.org/en/programs/cargo/dangerous-goods/dgr-guidance-passengers/"
                target="_blank"
                rel="noopener noreferrer"
              >
                IATA — Marchandises dangereuses
              </a>
            </li>
          </ul>
        </section>

        <Link href="/" className="button">
          Retour à l'accueil
        </Link>

      </div>
    </main>
  );
}