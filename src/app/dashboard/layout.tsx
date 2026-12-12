import { redirect } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  LayoutDashboard, Plane, Package, CalendarDays,
  MapPin, Wallet, Users, Settings, ArrowLeft
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import "./dashboard.css";

export default async function DashboardLayout({
  children
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/connexion");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") redirect("/mon-compte");

  const links = [
    { label: "Vue d'ensemble", href: "/dashboard", icon: LayoutDashboard },
    { label: "Vols", href: "/dashboard/vols", icon: Plane },
    { label: "Commandes", href: "/dashboard/commandes", icon: Package },
    { label: "Remise des colis", href: "/dashboard/retrait", icon: Package },
    { label: "Planning", href: "/dashboard/planning", icon: CalendarDays },
    { label: "Suivi", href: "/dashboard/suivi", icon: MapPin },
    { label: "Finances", href: "/dashboard/finances", icon: Wallet },
    { label: "Clients", href: "/dashboard/clients", icon: Users },
    { label: "Paramètres", href: "/dashboard/parametres", icon: Settings }
  ];

  return (
    <div className="dash-shell">
      <aside className="dash-sidebar">
        <Link href="/dashboard" className="dash-brand">
          <Image src="/logo.png" width={42} height={42} alt="Siraj Orient"/>
          <div>
            <strong>SIRAJ ORIENT</strong>
            <small>Administration</small>
          </div>
        </Link>

        <div className="dash-nav-label">ESPACE PROFESSIONNEL</div>

        <nav className="dash-nav">
          {links.map(({label, href, icon: Icon}) => (
            ["/dashboard", "/dashboard/vols", "/dashboard/commandes", "/dashboard/retrait", "/dashboard/planning", "/dashboard/suivi", "/dashboard/finances", "/dashboard/clients", "/dashboard/parametres"].includes(href) ? (
              <Link key={href} href={href} className="dash-nav-link">
                <Icon size={19}/>{label}
              </Link>
            ) : (
              <span key={href} className="dash-nav-disabled">
                <Icon size={19}/>{label}
              </span>
            )
          ))}
        </nav>

        <div className="dash-sidebar-bottom">
          <Link href="/"><ArrowLeft size={18}/> Retour au site</Link>
        </div>
      </aside>

      <div className="dash-main">
        <header className="dash-topbar">
          <span>Espace administrateur</span>
          <div className="dash-user">
            <span className="dash-avatar">
              {(profile.full_name || user.email || "A").charAt(0).toUpperCase()}
            </span>
            <div>
              <strong>{profile.full_name || user.email}</strong>
              <small>Administrateur</small>
            </div>
          </div>
        </header>

        <div className="dash-content">{children}</div>
      </div>
    </div>
  );
}






