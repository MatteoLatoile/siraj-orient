"use client";

import Image from "next/image";
import { useState, useRef } from "react";
import { Eye, EyeOff, LockKeyhole, Mail, ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function AdminAppLogin() {
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current) return;
    lock.current = true;
    setLoading(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const supabase = createClient();
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: String(form.get("email")).trim(),
        password: String(form.get("password")),
      });
      if (error || !data.user) {
        setError("Adresse e-mail ou mot de passe incorrect.");
        return;
      }
      const { data: profile, error: profileError } = await supabase.from("profiles")
        .select("role").eq("id", data.user.id).single();
      if (profileError || profile?.role !== "admin") {
        await supabase.auth.signOut({ scope: "local" });
        setError("Ce compte n’a pas accès à l’administration.");
        return;
      }
      window.location.replace("/dashboard");
    } catch {
      setError("Connexion impossible. Vérifiez votre réseau et réessayez.");
    } finally {
      setLoading(false);
      lock.current = false;
    }
  }

  return (
    <main className="admin-app-login">
      <div className="admin-app-brand">
        <Image src="/logo.png" alt="Siraj Orient" width={64} height={64} priority/>
        <div><strong>SIRAJ ORIENT</strong><span>Administration</span></div>
      </div>
      <section className="admin-app-auth">
        <h1>Bonjour.</h1>
        <p>Connectez-vous à votre espace professionnel.</p>
        <form onSubmit={submit}>
          <label>Adresse e-mail
            <span className="admin-app-input"><Mail size={19}/><input name="email" type="email" autoComplete="username" required disabled={loading}/></span>
          </label>
          <label>Mot de passe
            <span className="admin-app-input"><LockKeyhole size={19}/><input name="password" type={show ? "text" : "password"} autoComplete="current-password" required disabled={loading}/>
              <button type="button" aria-label={show ? "Masquer le mot de passe" : "Afficher le mot de passe"} onClick={() => setShow(v => !v)}>{show ? <EyeOff size={20}/> : <Eye size={20}/>}</button>
            </span>
          </label>
          <a className="admin-app-recovery" href="/mot-de-passe-oublie">Mot de passe oublié ?</a>
          {error && <div className="admin-app-error" role="alert">{error}</div>}
          <button className="admin-app-submit" disabled={loading}>{loading ? "Connexion…" : "Se connecter"}<ArrowRight size={19}/></button>
        </form>
      </section>
      <footer><LockKeyhole size={15}/> Réservé aux administrateurs autorisés</footer>
    </main>
  );
}
