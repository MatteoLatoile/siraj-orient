import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Mail, Headphones, PackageSearch, CircleHelp, ChevronRight } from "lucide-react";
import styles from "./contact.module.css";

export const metadata:Metadata={title:"Contact",description:"Contactez l’équipe Siraj Orient pour vos réservations, envois et propositions de bagages."};
export default function ContactPage(){
  return <main className={styles.page}>
    <div className={styles.intro}>
      <div className="container"><Link href="/" className={styles.back}>Accueil <ChevronRight size={14}/> Contact</Link>
      <h1>Nous contacter</h1><p>Une question sur vos envois ou nos prochains départs ? Notre équipe est à votre écoute.</p></div>
    </div>
    <div className="container">
      <div className={styles.grid}>
        <section className={styles.card}><span className={styles.icon}><Mail size={25}/></span><h2>Contact général</h2><p>Informations sur les destinations, les réservations et les propositions de kilos.</p><a className={styles.address} href="mailto:contact@siraj-orient.com">contact@siraj-orient.com</a><a className="button" href="mailto:contact@siraj-orient.com?subject=Demande%20d'information">Nous écrire <ArrowUpRight size={17}/></a></section>
        <section className={styles.card}><span className={styles.icon}><Headphones size={25}/></span><h2>Assistance client</h2><p>Pour une commande, un paiement, un bon de retrait ou un problème de livraison.</p><a className={styles.address} href="mailto:support@siraj-orient.com">support@siraj-orient.com</a><a className="button" href="mailto:support@siraj-orient.com?subject=Assistance%20Siraj%20Orient">Contacter l’assistance <ArrowUpRight size={17}/></a></section>
      </div>
      <section className={styles.shortcuts}><h2>Accéder rapidement à vos informations</h2><div className={styles.quickGrid}>
        <Link href="/tracking"><PackageSearch size={23}/><div><strong>Suivre un envoi</strong><span>Consultez son dernier statut enregistré.</span></div><ChevronRight size={18}/></Link>
        <Link href="/faq"><CircleHelp size={23}/><div><strong>Questions fréquentes</strong><span>Retrouvez les réponses à vos questions.</span></div><ChevronRight size={18}/></Link>
      </div><p className={styles.note}>Pour une demande concernant une commande, indiquez votre référence de commande ou numéro de suivi. Ne communiquez jamais votre mot de passe, vos données bancaires ou votre code de retrait par e-mail.</p></section>
    </div>
  </main>;
}
