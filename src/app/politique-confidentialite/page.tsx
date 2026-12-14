import type { Metadata } from "next";
import Link from "next/link";
import LegalPage from "@/components/legal-page";
import { legalInformation as legal } from "@/lib/legal-information";

export const metadata: Metadata = {
  title: "Politique de confidentialité",
  description: "Découvrez comment Siraj Orient utilise et protège les données de ses utilisateurs, notamment lors de la connexion Google.",
  alternates: { canonical: "/politique-confidentialite" },
};

export default function PrivacyPolicyPage() {
  return (
    <LegalPage current="/politique-confidentialite" title="Politique de confidentialité"
      description="Comment nous utilisons vos données personnelles et comment exercer vos droits.">
      <section>
        <h2>Responsable du traitement</h2>
        <p>Le service Siraj Orient est exploité par {legal.operator}, responsable du traitement des données personnelles utilisées pour la gestion de la plateforme.</p>
        {legal.address && <p>Adresse : {legal.address}</p>}
        <p>Pour toute question relative à vos données, écrivez à <a href={`mailto:${legal.privacyEmail}`}>{legal.privacyEmail}</a>.</p>
      </section>
      <section>
        <h2>Les informations que nous traitons</h2>
        <ul>
          <li>Compte : nom, prénom, adresse e-mail, téléphone, identifiant de compte et données nécessaires à l’authentification.</li>
          <li>Réservation et envoi : coordonnées de l’expéditeur et du destinataire, itinéraire, poids, description et valeur déclarée des marchandises, références de commande et de suivi.</li>
          <li>Proposition de kilos : coordonnées, vol, dates, capacité disponible et renseignements que vous communiquez.</li>
          <li>Paiement : montant, devise, statut, identifiants de transaction, références de facturation. Le paiement par carte est traité par Stripe ; le site ne demande pas de communiquer les numéros complets de carte par e-mail ou formulaire de contact.</li>
          <li>Fonctionnement et sécurité : informations de session, adresse IP, données techniques et journaux d’activité nécessaires à la prévention des abus et à la résolution des incidents.</li>
          <li>Assistance : contenu des messages échangés avec notre équipe.</li>
        </ul>
        <p>Les informations sur un destinataire sont fournies par l’expéditeur afin d’organiser la remise. Les renseignements obligatoires sont nécessaires au traitement de la demande ; sans eux, certaines réservations ou fonctionnalités ne peuvent pas être utilisées.</p>
      </section>
      <section>
        <h2>Connexion avec Google</h2>
        <p>Si vous sélectionnez « Continuer avec Google », le service d’authentification reçoit les informations de base de votre profil autorisées par Google : votre identifiant Google, votre adresse e-mail, votre nom et, si disponible, votre photo de profil. Ces informations servent à établir votre identité, créer ou retrouver votre compte Siraj Orient et sécuriser votre connexion.</p>
        <p>Les informations sont traitées via Supabase Auth et associées à votre compte. Nous ne demandons pas l’accès au contenu de Gmail, de Google Drive ou à vos contacts Google. Les données Google ne sont pas utilisées pour la publicité personnalisée, revendues ni communiquées à des transporteurs en tant que données de profil Google. Les coordonnées nécessaires à votre commande peuvent être utilisées pour exécuter le service demandé.</p>
        <p>Vous pouvez choisir l’inscription par e-mail sans utiliser Google. Vous pouvez gérer et révoquer l’accès Google depuis <a href="https://myaccount.google.com/connections">les connexions de votre compte Google</a>. La révocation ne supprime pas automatiquement votre compte Siraj Orient ; vous pouvez demander sa suppression par e-mail.</p>
      </section>
      <section>
        <h2>Finalités et bases juridiques</h2>
        <ul>
          <li>Création et gestion du compte, demandes de réservation, suivi, remise des colis, propositions de capacité et assistance : exécution du service ou démarches précontractuelles.</li>
          <li>Facturation, obligations comptables et demandes des autorités : respect des obligations légales applicables.</li>
          <li>Sécurité, prévention des fraudes et résolution des incidents : intérêts légitimes, sous réserve des droits des personnes et des exigences locales.</li>
          <li>Lorsqu’un traitement optionnel nécessite votre consentement, celui-ci peut être retiré sans remettre en cause les traitements antérieurs licites.</li>
        </ul>
      </section>
      <section>
        <h2>Destinataires et prestataires</h2>
        <p>Les données nécessaires sont accessibles à l’équipe habilitée et aux prestataires intervenant pour les finalités ci-dessus :</p>
        <ul>
          <li><a href="https://supabase.com/privacy">Supabase</a> : base de données et authentification.</li>
          <li><a href="https://vercel.com/legal/privacy-policy">Vercel</a> : hébergement et fonctionnement du site.</li>
          <li><a href="https://policies.google.com/privacy?hl=fr">Google</a> : connexion Google, lorsque vous choisissez cette méthode.</li>
          <li><a href="https://stripe.com/fr/privacy">Stripe</a> : traitement des paiements.</li>
          <li><a href="https://resend.com/legal/privacy-policy">Resend</a> : e-mails de service, confirmations et notifications.</li>
          <li>Personnes chargées du transport et de la remise : informations utiles à l’identification du destinataire et à la réalisation de l’envoi.</li>
          <li>Autorités compétentes lorsque la réglementation l’exige ou le permet.</li>
        </ul>
        <p>Le bon de retrait est accessible à son détenteur. Ne transmettez son QR code qu’au destinataire autorisé ou à la personne chargée de la remise.</p>
      </section>
      <section>
        <h2>Transferts internationaux</h2>
        <p>Le service implique des trajets entre plusieurs pays et fait appel à des prestataires techniques internationaux. Certaines données peuvent donc être traitées en dehors de votre pays de résidence. Les transferts soumis à une réglementation de protection des données doivent respecter les conditions, autorisations et garanties prévues par celle-ci. Vous pouvez demander des informations sur les destinations et les garanties applicables à <a href={`mailto:${legal.privacyEmail}`}>{legal.privacyEmail}</a>.</p>
      </section>
      <section>
        <h2>Conservation et sécurité</h2>
        <p>La durée de conservation dépend de la finalité : gestion du compte pendant son utilisation, traitement des envois jusqu’à leur achèvement et conservation des pièces nécessaires pour les obligations comptables, la prévention des fraudes ou la résolution des litiges. Les durées de conservation des données techniques et d’assistance sont déterminées selon les besoins de sécurité, de résolution des demandes et les obligations applicables.</p>
        <p>La protection des données repose notamment sur la gestion des accès, les sessions authentifiées et des communications sécurisées. N’envoyez jamais votre mot de passe, vos données bancaires ou votre code de retrait par un canal non prévu à cet effet.</p>
      </section>
      <section>
        <h2>Cookies et stockage local</h2>
        <p>Les cookies et le stockage local permettent notamment de maintenir votre connexion, de sécuriser l’authentification et de conserver votre panier sur votre appareil. Les bloquer ou les effacer peut interrompre la session ou vider le panier. Lorsque vous choisissez un paiement ou une connexion externe, leurs prestataires peuvent utiliser les technologies nécessaires à leur fonctionnement.</p>
      </section>
      <section>
        <h2>Vos droits et la suppression du compte</h2>
        <p>Selon la loi applicable, vous pouvez demander l’accès à vos données, leur rectification, leur effacement, leur portabilité, la limitation du traitement, vous opposer à certains traitements ou retirer un consentement. Vous pouvez demander la suppression du compte et des informations Google associées en contactant <a href={`mailto:${legal.privacyEmail}?subject=Suppression%20de%20compte`}>{legal.privacyEmail}</a>. Certaines informations peuvent devoir être conservées en vertu d’une obligation légale ou pour la défense de droits.</p>
        <p>Nous pouvons vérifier votre identité afin d’éviter une divulgation à un tiers. Vous disposez également du droit de contacter l’autorité de protection des données compétente. Si le RGPD s’applique, vous pouvez notamment saisir l’autorité de votre lieu de résidence, de travail ou du lieu du manquement présumé, par exemple la <a href="https://www.cnil.fr/">CNIL</a> en France.</p>
      </section>
      <section>
        <h2>Nous contacter</h2>
        <p>Pour toute question concernant vos données et cette politique : <a href={`mailto:${legal.privacyEmail}`}>{legal.privacyEmail}</a>. Retrouvez aussi les modalités du service dans nos <Link href="/conditions-utilisation">conditions d’utilisation</Link>.</p>
      </section>
    </LegalPage>
  );
}
