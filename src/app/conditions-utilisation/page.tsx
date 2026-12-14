import type { Metadata } from "next";
import Link from "next/link";
import LegalPage from "@/components/legal-page";
import { legalInformation as legal } from "@/lib/legal-information";

export const metadata: Metadata = {
  title: "Conditions d’utilisation",
  description: "Règles d’utilisation du site, de votre compte, des réservations et du suivi Siraj Orient.",
  alternates: { canonical: "/conditions-utilisation" },
};

export default function TermsPage() {
  return (
    <LegalPage current="/conditions-utilisation" title="Conditions d’utilisation"
      description="Les règles applicables à l’utilisation de la plateforme Siraj Orient.">
      <section>
        <h2>Présentation du service</h2>
        <p>Siraj Orient est une plateforme exploitée par {legal.operator}, permettant de consulter des départs, réserver une capacité de transport de bagages, proposer des kilos disponibles et suivre des envois.</p>
        {legal.address && <p>Adresse : {legal.address}</p>}
        <p>Les présentes règles concernent l’utilisation du site. Les conditions particulières d’une prestation et les dispositions légales impératives applicables demeurent réservées.</p>
      </section>
      <section>
        <h2>Votre compte</h2>
        <p>Vous pouvez utiliser un compte créé par e-mail ou la connexion Google. Vous devez fournir des renseignements exacts, conserver vos identifiants confidentiels et signaler tout accès non autorisé à l’assistance.</p>
        <p>Une utilisation frauduleuse du site, l’usurpation d’identité ou les tentatives d’accès à des informations appartenant à d’autres utilisateurs sont interdites.</p>
      </section>
      <section>
        <h2>Réserver des kilos</h2>
        <p>La capacité, les horaires et les prix sont indiqués pour chaque départ. Un ajout au panier ne constitue pas une confirmation. La réservation est confirmée après validation de la disponibilité et du paiement. Consultez les informations affichées lors de votre réservation et dans votre espace client.</p>
        <p>Les horaires des vols peuvent évoluer. En cas de modification ou de question sur une réservation, contactez l’assistance. Les droits des clients en matière d’annulation ou de remboursement demeurent soumis aux dispositions légales applicables et aux conditions contractuelles convenues.</p>
      </section>
      <section>
        <h2>Déclaration des marchandises et conformité</h2>
        <p>L’expéditeur doit déclarer fidèlement le contenu, la quantité et la valeur des marchandises. Les marchandises interdites ou volontairement dissimulées ne doivent pas être confiées au transport. Le respect des règles aériennes, douanières et des obligations de chaque partie est indispensable.</p>
        <p>Les conditions de vérification, de refus de transport et de responsabilité sont précisées dans la <Link href="/politique-transport">politique de transport et marchandises interdites</Link>. Aucune disposition n’exclut une responsabilité que la loi impose à Siraj Orient.</p>
      </section>
      <section>
        <h2>Proposer des kilos disponibles</h2>
        <p>Les informations d’une proposition doivent être exactes, et la capacité réellement disponible. Une proposition ne constitue pas une acceptation automatique, un engagement de rémunération ni une publication immédiate d’un départ. Les conditions de réalisation sont convenues avant acceptation de la prestation.</p>
      </section>
      <section>
        <h2>Suivi et remise du colis</h2>
        <p>Le suivi présente les étapes enregistrées et, lorsqu’elle est affichée, une estimation de la progression du vol basée sur les horaires. Il ne constitue pas une géolocalisation GPS en direct du colis.</p>
        <p>Le QR code de retrait est confidentiel et ne doit être présenté qu’à la personne chargée de la remise ou transmis au destinataire autorisé. La confirmation doit intervenir uniquement après la remise physique du colis.</p>
      </section>
      <section>
        <h2>Utilisation loyale du site</h2>
        <p>Il est interdit d’abuser des fonctions de réservation, d’introduire de fausses informations, de perturber le fonctionnement du site ou de contourner les mesures de sécurité. En cas de manquement, une restriction proportionnée peut être appliquée dans le respect des droits des utilisateurs et de la réglementation applicable.</p>
      </section>
      <section>
        <h2>Protection des données</h2>
        <p>Les traitements liés à votre compte, aux paiements, aux envois et à la connexion Google sont décrits dans notre <Link href="/politique-confidentialite">politique de confidentialité</Link>.</p>
      </section>
      <section>
        <h2>Assistance et réclamations</h2>
        <p>Pour toute question relative au service ou à une commande, contactez <a href={`mailto:${legal.supportEmail}`}>{legal.supportEmail}</a> ou consultez la <Link href="/contact">page de contact</Link>.</p>
        <p>Ces conditions ne privent pas les utilisateurs des protections impératives accordées par la loi applicable.</p>
      </section>
    </LegalPage>
  );
}
