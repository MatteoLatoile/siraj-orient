"use client";

import ProfileButton from "@/components/profile-button";
import CartButton from "@/components/cart-button";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, ArrowUpRight } from "lucide-react";

const links = [
  { href: "/", label: "Accueil" },
  { href: "/departures", label: "Nos départs" },
  { href: "/proposer", label: "Proposer mes kilos" },
  { href: "/comment-ca-marche", label: "Comment ça marche" },
  { href: "/tracking", label: "Suivre un envoi" },
  { href: "/faq", label: "FAQ" },
];

export default function SiteHeader() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <header className="header">
      <div className="container nav">
        <Link href="/" className="brand" onClick={() => setOpen(false)}>
          <Image src="/logo.png" width={48} height={48} alt="Siraj Orient" priority />
          <span>SIRAJ<span className="brand-accent">ORIENT</span></span>
        </Link>

        <nav className={open ? "nav-links open" : "nav-links"}>
          {links.map(link => (
            <Link
              key={link.href}
              href={link.href}
              className={pathname === link.href ? "active-link" : ""}
              onClick={() => setOpen(false)}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <CartButton /><ProfileButton /><Link href="/departures" className="button nav-cta">
          Réserver <ArrowUpRight size={17} />
        </Link>

        <button
          className="mobile-menu"
          aria-label="Menu"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  );
}


