import { Suspense } from "react";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import MobileTableLabels from "./mobile-table-labels";
import { createClient } from "@/lib/supabase/server";
import DashboardNav from "./dashboard-nav";
import DashboardLoading from "./loading";
import "./dashboard.css";
import "./dashboard-native.css";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="dash-shell dash-auth-loading"><DashboardLoading/></div>}>
      <AuthorizedDashboard>{children}</AuthorizedDashboard>
    </Suspense>
  );
}

async function AuthorizedDashboard({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/connexion");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") redirect("/mon-compte");

  const native = (await headers()).get("user-agent")?.includes("SirajOrientAdmin/") ?? false;

  return (
    <div className={native ? "dash-shell dash-native" : "dash-shell"}>
      {native && <MobileTableLabels/>}
      <DashboardNav/>
      <div className="dash-main">
        <header className="dash-topbar">
          <span className="dash-topbar-label">Espace professionnel</span>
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
