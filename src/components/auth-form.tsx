"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, ArrowRight, Mail, LockKeyhole, UserRound, Phone } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function AuthForm({ register = false }: { register?: boolean }) {
  const router = useRouter();
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function googleSignIn() {
    if(loading) return;
    setLoading(true); setError(""); setSuccess("");
    try {
      const {error} = await createClient().auth.signInWithOAuth({
        provider: "google",
        options: {redirectTo: window.location.origin + "/auth/callback"}
      });
      if(error) throw error;
    } catch {
      setError("La connexion Google est indisponible. Réessayez ou connectez-vous par e-mail.");
      setLoading(false);
    }
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    const form = new FormData(e.currentTarget);
    const email = String(form.get("email")).trim();
    const password = String(form.get("password"));
    const supabase = createClient();

    try {
      if (register) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback`,
            data: {
              full_name: `${form.get("firstName")} ${form.get("lastName")}`.trim(),
              phone: String(form.get("phone"))
            }
          }
        });

        if (error) throw error;

        if (data.session) {
          router.replace("/mon-compte");
          router.refresh();
        } else {
          setSuccess("Consultez votre boîte e-mail pour confirmer votre inscription.");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password
        });

        if (error) throw error;

        router.replace("/mon-compte");
        router.refresh();
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "";
      if (message.includes("Invalid login credentials")) {
        setError("Adresse e-mail ou mot de passe incorrect.");
      } else if (message.includes("Email not confirmed")) {
        setError("Veuillez confirmer votre adresse e-mail.");
      } else {
        setError("Impossible de poursuivre. Veuillez vérifier vos informations et réessayer.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-card">
        <div className="auth-heading">
          <h1>{register ? "Créer un compte" : "Bienvenue"}</h1>
          <p>{register
            ? "Rejoignez Siraj Orient et simplifiez vos envois."
            : "Connectez-vous à votre espace Siraj Orient."}</p>
        </div>

        <button type="button" className="google-button" disabled={loading} onClick={googleSignIn}>
          <svg width="20" height="20" viewBox="0 0 48 48">
            <path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.2h6.6c3.9-3.6 6.1-8.9 6.1-15.1z"/>
            <path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.4l-6.6-5.2c-1.8 1.2-4.2 1.9-6.9 1.9-5.3 0-9.8-3.6-11.4-8.4H5.8v5.3A20 20 0 0 0 24 44z"/>
            <path fill="#FBBC05" d="M12.6 27.9a12 12 0 0 1 0-7.8v-5.3H5.8a20 20 0 0 0 0 18.4z"/>
            <path fill="#EA4335" d="M24 11.7c3 0 5.7 1 7.8 3l5.8-5.8A19.2 19.2 0 0 0 24 4 20 20 0 0 0 5.8 14.8l6.8 5.3c1.6-4.8 6.1-8.4 11.4-8.4z"/>
          </svg>
          Continuer avec Google
        </button>

        <div className="auth-separator"><span>ou avec votre e-mail</span></div>

        <form onSubmit={submit} className="auth-form">
          {register && (
            <>
              <div className="auth-two-fields">
                <label>Prénom
                  <div className="auth-input">
                    <UserRound size={18}/>
                    <input name="firstName" autoComplete="given-name" placeholder="Prénom" required/>
                  </div>
                </label>
                <label>Nom
                  <div className="auth-input">
                    <input name="lastName" autoComplete="family-name" placeholder="Nom" required/>
                  </div>
                </label>
              </div>
              <label>Téléphone
                <div className="auth-input">
                  <Phone size={18}/>
                  <input name="phone" type="tel" autoComplete="tel" placeholder="+33 6 00 00 00 00" required/>
                </div>
              </label>
            </>
          )}

          <label>Adresse e-mail
            <div className="auth-input">
              <Mail size={18}/>
              <input name="email" type="email" autoComplete="email" placeholder="vous@exemple.fr" required/>
            </div>
          </label>

          <label>Mot de passe
            <div className="auth-input">
              <LockKeyhole size={18}/>
              <input name="password"
                type={visible ? "text" : "password"}
                autoComplete={register ? "new-password" : "current-password"}
                minLength={register ? 8 : undefined}
                placeholder="Votre mot de passe" required/>
              <button type="button"
                aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                onClick={() => setVisible(!visible)}>
                {visible ? <EyeOff size={18}/> : <Eye size={18}/>}
              </button>
            </div>
          </label>

          {register ? <small>8 caractères minimum.</small> : <Link href="/mot-de-passe-oublie" style={{alignSelf:"flex-end",color:"#1746c7",fontSize:13,fontWeight:600}}>Mot de passe oublié ?</Link>}

          {error && <div className="auth-error" role="alert">{error}</div>}
          {success && <div className="auth-success" role="status">{success}</div>}

          <button className="auth-submit" disabled={loading}>
            {loading ? "Veuillez patienter..." : register ? "Créer mon compte" : "Se connecter"}
            {!loading && <ArrowRight size={18}/>}
          </button>
        </form>

        <p className="auth-switch" style={{fontSize:12,lineHeight:1.6}}>Consultez notre <Link href="/politique-confidentialite">politique de confidentialité</Link> et nos <Link href="/conditions-utilisation">conditions d’utilisation</Link>.</p>
        <p className="auth-switch"><Link href="/renvoyer-confirmation">Renvoyer l’e-mail de confirmation</Link></p>
        <p className="auth-switch">
          {register ? "Vous avez déjà un compte ?" : "Vous n'avez pas encore de compte ?"}
          {" "}
          <Link href={register ? "/connexion" : "/inscription"}>
            {register ? "Se connecter" : "S'inscrire"}
          </Link>
        </p>
      </div>
    </main>
  );
}
