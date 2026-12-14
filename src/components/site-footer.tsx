import Image from "next/image";
import Link from "next/link";
import { destinations } from "@/data/destinations";

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div>
          <Link href="/" className="brand">
            <Image src="/logo.png" width={44} height={44} alt="Siraj Orient" />
            <span>SIRAJ<span className="brand-accent">ORIENT</span></span>
          </Link>
          <p className="footer-description">
            Transport international de bagages au départ de Médine.
          </p>
        </div>

        <div className="footer-column">
          <h3>Nos services</h3>
          <Link href="/departures">Réserver des kilos</Link>
          <Link href="/proposer">Proposer mes kilos</Link>
          <Link href="/tracking">Suivre un envoi</Link>
        </div>

        <div className="footer-column">
          <h3>Informations</h3>
          <Link href="/comment-ca-marche">Comment ça marche</Link>
          <Link href="/faq">Questions fréquentes</Link>
          <Link href="/contact">Nous contacter</Link>
          <Link href="/politique-confidentialite">Politique de confidentialité</Link>
          <Link href="/conditions-utilisation">Conditions d’utilisation</Link>
          <a href="mailto:contact@siraj-orient.com">contact@siraj-orient.com</a>
        </div>

        <div className="footer-column">
          <h3>Destinations</h3>
          <Link href="/destinations">Toutes les destinations</Link>
          {destinations.map(d => <Link key={d.code} href={`/destinations/${d.slug}`}>{d.name}</Link>)}
        </div>
      </div>

      <div className="container footer-bottom">
        <span>© 2026 Siraj Orient</span>
        <span>L'Orient à votre portée.</span>
      </div>
    <div className="container transport-footer-link">
  <a href="/politique-transport">
    Politique de transport et marchandises interdites
  </a>
</div>
</footer>
  );
}

