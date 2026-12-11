"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserRound, Package, LogOut, LayoutDashboard } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";

export default function ProfileButton() {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState("customer");
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    const supabase = createClient();
    let active = true;

    async function refresh() {
      const { data } = await supabase.auth.getUser();
      if (!active) return;

      setUser(data.user);
      setReady(true);
      setRole("customer");

      if (data.user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", data.user.id)
          .maybeSingle();

        if (active && profile) setRole(profile.role);
      }
    }

    void refresh();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (!active) return;
        setUser(session?.user ?? null);
        setReady(true);
        if (!session) {
          setRole("customer");
          setOpen(false);
        } else {
          setTimeout(() => { if (active) void refresh(); }, 0);
        }
      }
    );

    function outside(e: MouseEvent) {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    }

    document.addEventListener("mousedown", outside);

    return () => {
      active = false;
      subscription.unsubscribe();
      document.removeEventListener("mousedown", outside);
    };
  }, []);

  async function logout() {
    const { error } = await createClient().auth.signOut();
    if (error) return;
    setUser(null);
    setOpen(false);
    router.replace("/");
    router.refresh();
  }

  const name = user?.user_metadata?.full_name || user?.email || "";

  return (
    <div className="profile-control" ref={root}>
      <button
        type="button"
        className="profile-trigger"
        aria-label="Mon compte"
        aria-expanded={open}
        disabled={!ready}
        onClick={() => user ? setOpen(!open) : router.push("/connexion")}
      >
        {user ? <span className="profile-initial">{name.charAt(0).toUpperCase()}</span> : <UserRound size={21}/>}
      </button>

      {open && user && (
        <div className="profile-dropdown">
          <div className="profile-identity">
            <strong>{name}</strong>
            <small>{user.email}</small>
          </div>

          <Link href="/mon-compte" onClick={() => setOpen(false)}>
            <UserRound size={17}/> Mon compte
          </Link>

          <Link href="/mon-compte#commandes" onClick={() => setOpen(false)}>
            <Package size={17}/> Mes commandes
          </Link>

          {(role === "carrier" || role === "admin") && (
            <Link href="/dashboard" onClick={() => setOpen(false)}>
              <LayoutDashboard size={17}/> Espace professionnel
            </Link>
          )}

          <button className="profile-logout" onClick={logout}>
            <LogOut size={17}/> Déconnexion
          </button>
        </div>
      )}
    </div>
  );
}

