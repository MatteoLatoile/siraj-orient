import { Suspense } from "react";
import { cookies } from "next/headers";
import Link from "next/link";
import type { Metadata } from "next";
import { RECOVERY_COOKIE } from "@/lib/auth/recovery";
import PasswordRecoveryForm from "@/components/password-recovery-form";
export const metadata:Metadata={title:"Nouveau mot de passe",robots:{index:false,follow:false}};
async function Reset(){
  const jar=await cookies();
  if(!jar.has(RECOVERY_COOKIE))return <main className="auth-page"><div className="auth-card"><div className="auth-heading"><h1>Lien de réinitialisation requis</h1><p>Ouvrez le lien reçu par e-mail pour choisir un nouveau mot de passe.</p></div><Link className="auth-submit" href="/mot-de-passe-oublie">Demander un lien</Link></div></main>;
  return <PasswordRecoveryForm reset/>;
}
export default function Page(){return <Suspense fallback={<main className="auth-page"><div className="auth-card"><div className="skeleton" style={{height:180}}/></div></main>}><Reset/></Suspense>;}
