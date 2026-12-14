"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Menu, X } from "lucide-react";
import ProfileButton from "@/components/profile-button";
import CartButton from "@/components/cart-button";
import styles from "./site-header.module.css";

const links = [
  { href: "/", label: "Accueil" },
  { href: "/departures", label: "Nos départs" },
  { href: "/proposer", label: "Proposer mes kilos" },
  { href: "/comment-ca-marche", label: "Comment ça marche" },
  { href: "/tracking", label: "Suivre un envoi" },
  { href: "/faq", label: "FAQ" },
  { href: "/contact", label: "Contact" },
];

export default function SiteHeader() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const close = () => setOpen(false);

  return (
    <header className={`header ${styles.shell}`} onKeyDown={event => { if (event.key === "Escape") close(); }}>
      <div className={styles.inner}>
        <Link href="/" className={styles.logo} onClick={close} aria-label="Siraj Orient — Accueil">
          <Image src="/logo.png" width={48} height={48} alt="Siraj Orient" priority />
        </Link>

        <nav id="site-navigation" aria-label="Navigation principale" className={`${styles.navigation} ${open ? styles.open : ""}`}>
          {links.map(({href, label}) => {
            const active = pathname === href || (href !== "/" && pathname?.startsWith(`${href}/`));
            return <Link key={href} href={href} aria-current={active ? "page" : undefined} className={active ? styles.active : undefined} onClick={close}>{label}</Link>;
          })}
          <Link href="/departures" className={styles.mobileBooking} onClick={close}>Réserver <ArrowUpRight size={16}/></Link>
        </nav>

        <div className={styles.actions}>
          <CartButton />
          <ProfileButton />
          <Link href="/departures" className={`button ${styles.booking}`} onClick={close}>Réserver <ArrowUpRight size={17}/></Link>
          <button className={styles.menu} type="button" aria-label={open ? "Fermer le menu" : "Ouvrir le menu"} aria-expanded={open} aria-controls="site-navigation" onClick={() => setOpen(value => !value)}>
            {open ? <X size={23}/> : <Menu size={23}/>}
          </button>
        </div>
      </div>
    </header>
  );
}
