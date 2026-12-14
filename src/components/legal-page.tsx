import Link from "next/link";
import type { ReactNode } from "react";
import styles from "./legal-page.module.css";

const links = [
  { href: "/politique-confidentialite", label: "Politique de confidentialité" },
  { href: "/conditions-utilisation", label: "Conditions d’utilisation" },
  { href: "/politique-transport", label: "Politique de transport" },
  { href: "/contact", label: "Nous contacter" },
];

export default function LegalPage({ title, description, current, children }: {
  title: string;
  description: string;
  current: string;
  children: ReactNode;
}) {
  return (
    <main className={styles.page}>
      <header className={styles.hero}>
        <div className="container">
          <Link href="/" className={styles.crumb}>← Accueil</Link>
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
      </header>
      <div className={`container ${styles.content}`}>
        <article className={styles.article}>{children}</article>
        <nav className={styles.aside} aria-label="Informations et conditions">
          <h2>Informations</h2>
          {links.map(({href,label}) => (
            <Link key={href} href={href} aria-current={href===current ? "page" : undefined}
              className={href===current ? styles.active : undefined}>{label}</Link>
          ))}
        </nav>
      </div>
    </main>
  );
}
