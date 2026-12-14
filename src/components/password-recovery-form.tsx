"use client";

import { useState } from "react";
import Link from "next/link";
import { Mail, LockKeyhole, ArrowRight, CheckCircle2, Eye, EyeOff } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function PasswordRecoveryForm({reset = false, confirmation = false}: {reset?: boolean; confirmation?: boolean}) {
  const [busy,setBusy] = useState(false);
  const [success,setSuccess] = useState(false);
  const [error,setError] = useState("");
  const [visible,setVisible] = useState(false);

  async function submit(event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(busy) return;
    setBusy(true); setError("");
    const form=new FormData(event.currentTarget);
    try {
      if(reset){
        const password=String(form.get("password")||"");
        const confirm=String(form.get("confirm")||"");
        if(password!==confirm) throw new Error("Les deux mots de passe ne correspondent pas.");
        const response=await fetch("/auth/recovery", {method:"POST", headers:{"Content-Type":"application/json"},body:JSON.stringify({password,confirm})});
        const result=await response.json();
        if(!response.ok) throw new Error(result.error||"Impossible de modifier le mot de passe.");
      } else {
        // Same message irrespective of whether an account exists.
        const auth = createClient().auth;
        const email = String(form.get("email")||"").trim();
        const {error} = confirmation
          ? await auth.resend({type:"signup", email, options:{emailRedirectTo:window.location.origin+"/auth/callback"}})
          : await auth.resetPasswordForEmail(email, {redirectTo:window.location.origin+"/auth/callback?flow=recovery"});
        if(error && error.status===429) throw new Error("Veuillez patienter avant de demander un nouveau lien.");
        if(error && (error.status ?? 0)>=500) throw new Error("Le service est temporairement indisponible. Réessayez plus tard.");
      }
      setSuccess(true);
    }catch(err){setError(err instanceof Error?err.message:"Une erreur est survenue. Réessayez.");}
    finally{setBusy(false);}
  }

  return <main className="auth-page"><div className="auth-card">
    <div className="auth-heading">
      {success && <CheckCircle2 size={38} color="#16804a" style={{marginBottom:12}}/>}
      <h1>{success?(reset?"Mot de passe modifié":"Vérifiez votre boîte e-mail"):reset?"Nouveau mot de passe":confirmation?"Confirmer mon adresse e-mail":"Mot de passe oublié ?"}</h1>
      <p>{success?(reset?"Vous pouvez maintenant vous reconnecter." :confirmation?"Si votre inscription attend une confirmation, vous recevrez un nouveau lien. Vérifiez aussi vos courriers indésirables.":"Si un compte correspond à cette adresse, un lien de réinitialisation vous sera envoyé. Vérifiez également vos courriers indésirables."):reset?"Choisissez un mot de passe d’au moins 8 caractères.":"Indiquez l’adresse e-mail associée à votre compte."}</p>
    </div>
    {!success && <form className="auth-form" onSubmit={submit}>
      {reset ? <>
        <label>Nouveau mot de passe<div className="auth-input"><LockKeyhole size={18}/><input name="password" type={visible?"text":"password"} autoComplete="new-password" minLength={8} maxLength={128} required/><button type="button" aria-label={visible?"Masquer":"Afficher"} onClick={()=>setVisible(v=>!v)}>{visible?<EyeOff size={18}/>:<Eye size={18}/>}</button></div></label>
        <label>Confirmer le mot de passe<div className="auth-input"><LockKeyhole size={18}/><input name="confirm" type={visible?"text":"password"} autoComplete="new-password" minLength={8} maxLength={128} required/></div></label>
      </>:<label>Adresse e-mail<div className="auth-input"><Mail size={18}/><input name="email" type="email" autoComplete="email" required placeholder="vous@exemple.fr"/></div></label>}
      {error && <div role="alert" className="auth-error">{error}</div>}
      <button className="auth-submit" disabled={busy}>{busy?"Veuillez patienter…":reset?"Enregistrer mon mot de passe":"M’envoyer un lien"}{!busy&&<ArrowRight size={18}/>}</button>
    </form>}
    <p className="auth-switch"><Link href="/connexion">Retour à la connexion</Link>{reset&&<> · <Link href="/mot-de-passe-oublie">Demander un nouveau lien</Link></>}</p>
  </div></main>;
}
