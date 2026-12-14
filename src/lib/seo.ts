import type { Metadata } from "next";
import { OFFICIAL_ORIGIN } from "@/lib/app-origin";

export const siteName = "Siraj Orient";
export const socialImage = {
  url: "/seo/partage.jpg", width: 1200, height: 630,
  alt: "Siraj Orient — Vos bagages depuis Médine"
};

export const publicPages = {
  "/": { title: "Transport de bagages depuis Médine", description: "Réservez des kilos pour envoyer vos bagages depuis Médine vers la France, la Belgique, le Maroc, l’Algérie et l’Égypte selon les départs disponibles." },
  "/departures": { title: "Nos départs et kilos disponibles", description: "Consultez les prochains départs, les destinations, les tarifs et les kilos disponibles pour organiser votre envoi de bagages avec Siraj Orient." },
  "/destinations": { title: "Destinations de transport de bagages", description: "Découvrez les destinations proposées par Siraj Orient au départ de Médine et consultez les départs disponibles par pays." },
  "/comment-ca-marche": { title: "Comment envoyer des bagages depuis Médine ?", description: "Découvrez comment réserver vos kilos, préparer votre bagage, organiser sa remise et le récupérer à destination avec Siraj Orient." },
  "/faq": { title: "FAQ : réservation, bagages et suivi", description: "Retrouvez les réponses aux questions sur le prix des kilos, les bagages autorisés, les réservations, le paiement et le suivi des envois." },
  "/proposer": { title: "Proposer des kilos de bagages disponibles", description: "Vous voyagez bientôt ? Proposez votre capacité de bagages disponible à Siraj Orient et suivez votre proposition depuis votre compte." },
  "/contact": { title: "Contacter Siraj Orient", description: "Contactez Siraj Orient pour vos réservations, envois, bons de retrait ou propositions de kilos de bagages." },
  "/politique-transport": { title: "Politique de transport et marchandises interdites", description: "Consultez les règles de transport, les obligations de déclaration et les restrictions applicables à vos envois." },
  "/politique-confidentialite": { title: "Politique de confidentialité", description: "Découvrez comment Siraj Orient traite vos données personnelles et comment exercer vos droits." },
  "/conditions-utilisation": { title: "Conditions d’utilisation", description: "Consultez les règles d’utilisation de Siraj Orient, de votre compte, des réservations et du suivi." }
} as const;

export function absoluteUrl(path: string) {
  return new URL(path, OFFICIAL_ORIGIN).href;
}

export function publicMetadata(path: string, title: string, description: string): Metadata {
  const fullTitle = `${title} | ${siteName}`;
  return {
    title, description,
    alternates: { canonical: absoluteUrl(path) },
    robots: { index: true, follow: true },
    openGraph: {
      type: "website", locale: "fr_FR", siteName,
      url: absoluteUrl(path), title: fullTitle, description,
      images: [socialImage]
    },
    twitter: { card: "summary_large_image", title: fullTitle, description, images: [socialImage.url] }
  };
}

export function pageMetadata(path: keyof typeof publicPages): Metadata {
  const { title, description } = publicPages[path];
  return publicMetadata(path, title, description);
}

export function jsonLd(data: object): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
