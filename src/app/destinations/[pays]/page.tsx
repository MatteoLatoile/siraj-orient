import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, CalendarDays, ChevronRight, Package, QrCode, ShieldCheck } from "lucide-react";
import { destinations } from "@/data/destinations";
import { absoluteUrl, jsonLd, publicMetadata } from "@/lib/seo";
import PublicFlights from "@/components/public-flights";
import styles from "../destinations.module.css";

type Props = { params: Promise<{ pays: string }> };

export function generateStaticParams() {
  return destinations.map(d => ({ pays: d.slug }));
}

export async function generateMetadata({ params }: Props) {
  const { pays } = await params;
  const d = destinations.find(item => item.slug === pays);
  if (!d) notFound();
  return publicMetadata(`/destinations/${d.slug}`,
    `Envoyer des bagages de Médine vers ${d.toward}`,
    `Réservez vos kilos de bagages depuis Médine vers ${d.toward}. Consultez les départs disponibles, les aéroports d’arrivée et les tarifs Siraj Orient.`);
}

export default async function CountryPage({ params }: Props) {
  const { pays } = await params;
  const d = destinations.find(item => item.slug === pays);
  if (!d) notFound();
  return <main>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html: jsonLd({
      "@context": "https://schema.org", "@type": "BreadcrumbList",
      itemListElement: [
        {"@type":"ListItem",position:1,name:"Accueil",item:absoluteUrl("/")},
        {"@type":"ListItem",position:2,name:"Destinations",item:absoluteUrl("/destinations")},
        {"@type":"ListItem",position:3,name:d.name,item:absoluteUrl(`/destinations/${d.slug}`)}
      ]
    })}}/>
    <section className="page-banner"><div className="container">
      <nav aria-label="Fil d’Ariane" className={styles.crumbs}><Link href="/">Accueil</Link><ChevronRight size={15}/><Link href="/destinations">Destinations</Link><ChevronRight size={15}/><span>{d.name}</span></nav>
      <h1>Envoyer des bagages de Médine vers {d.toward}</h1>
      <p className={styles.intro}>{d.introduction}</p>
      <div className={styles.actions}><a href="#departs" className="button">Voir les départs <ArrowUpRight size={17}/></a><Link href="/comment-ca-marche" className="outline-button">Comment ça marche</Link></div>
    </div></section>
    <section className="section container" id="departs">
      <div className="section-heading"><div><h2>Prochains départs vers {d.toward}</h2><p>Capacité et tarifs selon les offres publiées.</p></div></div>
      <PublicFlights country={d.code} origin="MED" requestedWeight={1}/>
    </section>
    <section className="section container">
      <h2 className={styles.sectionTitle}>Aéroports de destination</h2>
      <p className={styles.muted}>{d.preparation} Les aéroports ci-dessous sont proposés selon les disponibilités ; un départ n’est pas garanti.</p>
      <ul className={styles.airports}>{d.airports.map(a => <li key={a.code}><Link className={styles.airport} href={`/departures?country=${d.code}&airport=${a.code}`}><strong>{a.code}</strong><span>{a.city}</span><ArrowUpRight size={17}/></Link></li>)}</ul>
    </section>
    <section className="section container">
      <h2 className={styles.sectionTitle}>Comment préparer votre envoi ?</h2>
      <div className={styles.steps}>
        <article className={styles.step}><CalendarDays size={27}/><h3>Réservez vos kilos</h3><p>Choisissez un départ, le poids ou le forfait disponible et renseignez les coordonnées du destinataire.</p></article>
        <article className={styles.step}><Package size={27}/><h3>Remettez votre bagage</h3><p>Déclarez le contenu et respectez les modalités de rendez-vous communiquées avec votre réservation.</p></article>
        <article className={styles.step}><QrCode size={27}/><h3>Suivez et récupérez</h3><p>Consultez le suivi de l’envoi puis transmettez le bon de retrait uniquement au destinataire.</p></article>
      </div>
      <div className={styles.notice}><ShieldCheck size={30}/><div><h2>Avant de réserver</h2><p>Le contenu doit respecter les restrictions applicables au trajet. Consultez la politique de transport avant de préparer vos bagages.</p><Link href="/politique-transport">Politique de transport</Link></div></div>
      <div className={styles.actions}><Link href="/tracking" className="outline-button">Suivre un envoi</Link><Link href="/contact" className="outline-button">Nous contacter</Link></div>
    </section>
    <section className="section container"><h2 className={styles.sectionTitle}>Autres destinations</h2><div className={styles.other}>{destinations.filter(item=>item.code!==d.code).map(item=><Link key={item.code} href={`/destinations/${item.slug}`}>{item.name}</Link>)}<Link href="/destinations">Toutes les destinations</Link></div></section>
  </main>;
}
