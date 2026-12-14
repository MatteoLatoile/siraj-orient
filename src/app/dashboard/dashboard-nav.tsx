"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, Plane, Package, CalendarDays, MapPin, Wallet,
  Users, Settings, ArrowLeft, Menu, X, ScanLine, BriefcaseBusiness
} from "lucide-react";

const groups = [
  { label: "Pilotage", links: [
    { label: "Vue d'ensemble", href: "/dashboard", icon: LayoutDashboard },
    { label: "Supervision", href: "/dashboard/supervision", icon: ScanLine },
    { label: "Planning", href: "/dashboard/planning", icon: CalendarDays },
  ]},
  { label: "Opérations", links: [
    { label: "Propositions", href: "/dashboard/propositions", icon: BriefcaseBusiness },
    { label: "Vols", href: "/dashboard/vols", icon: Plane },
    { label: "Commandes", href: "/dashboard/commandes", icon: Package },
    { label: "Suivi des envois", href: "/dashboard/suivi", icon: MapPin },
    { label: "Remise des colis", href: "/dashboard/retrait", icon: ScanLine },
  ]},
  { label: "Gestion", links: [
    { label: "Finances", href: "/dashboard/finances", icon: Wallet },
    { label: "Clients", href: "/dashboard/clients", icon: Users },
    { label: "Paramètres", href: "/dashboard/parametres", icon: Settings },
  ]},
];

export default function DashboardNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <aside className="dash-sidebar">
      <div className="dash-sidebar-head">
        <Link href="/dashboard" className="dash-brand" onClick={() => setOpen(false)}>
          <Image src="/logo.png" width={42} height={42} alt="Siraj Orient"/>
          <div><strong>SIRAJ ORIENT</strong><small>Administration</small></div>
        </Link>
        <button className="dash-menu-toggle" type="button"
          aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
          aria-expanded={open} aria-controls="dashboard-navigation"
          onClick={() => setOpen(value => !value)}>
          {open ? <X size={22}/> : <Menu size={22}/>}
        </button>
      </div>
      <div id="dashboard-navigation" className={open ? "dash-nav-content is-open" : "dash-nav-content"}>
        <nav className="dash-nav" aria-label="Navigation administrateur">
          {groups.map(group => (
            <div className="dash-nav-group" key={group.label}>
              <div className="dash-nav-label">{group.label}</div>
              {group.links.map(({label, href, icon: Icon}) => {
                const active = pathname === href || (href !== "/dashboard" && pathname?.startsWith(href + "/"));
                return <Link key={href} href={href} className={active ? "dash-nav-link dash-nav-active" : "dash-nav-link"}
                  aria-current={active ? "page" : undefined} onClick={() => setOpen(false)}>
                  <Icon size={19} aria-hidden="true"/>{label}
                </Link>;
              })}
            </div>
          ))}
        </nav>
        <div className="dash-sidebar-bottom">
          <Link href="/"><ArrowLeft size={18}/> Retour au site</Link>
        </div>
      </div>
    </aside>
  );
}
