import Link from "next/link";
import { ArrowUpRight, ChevronRight } from "lucide-react";
import { destinations } from "@/data/destinations";
import { pageMetadata, absoluteUrl, jsonLd } from "@/lib/seo";
import styles from "./destinations.module.css";

export const metadata = pageMetadata("/destinations");

export default function DestinationsPage() {
  return <main>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html: jsonLd({
      "@context": "https://schema.org", "@type": "BreadcrumbList",
      itemListElement: [
        {"@type":"ListItem",position:1,name:"Accueil",item:absoluteUrl("/")},
        {"@type":"ListItem",position:2,name:"Destinations",item:absoluteUrl("/destinations")}
      ]
    })}}/>
    <section className="page-banner"><div className="container">
      <nav aria-label="Fil d’Ariane" className={styles.crumbs}><Link href="/">Accueil</Link><ChevronRight size={15}/><span>Destinations</span></nav>
      <h1>Nos destinations</h1><p className={styles.intro}>Découvrez où envoyer vos bagages depuis Médine. Consultez les départs publiés et les kilos disponibles par pays.</p>
    </div></section>
    <section className="section container">
      <div className={styles.grid}>{destinations.map(d => <Link className={styles.card} key={d.code} href={`/destinations/${d.slug}`}>
        <span className={styles.code}>{d.code}</span><h2>{d.name}</h2>
        <p>{d.airports.slice(0,3).map(a=>a.city).join(" · ")}{d.airports.length>3?" et autres aéroports":""}</p>
        <span>Voir les départs <ArrowUpRight size={17}/></span>
      </Link>)}</div>
      <div className={styles.actions}><Link href="/departures" className="button">Tous les départs <ArrowUpRight size={17}/></Link><Link href="/comment-ca-marche" className="outline-button">Comment ça marche</Link></div>
    </section>
  </main>;
}
