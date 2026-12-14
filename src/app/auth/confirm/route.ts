import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requestOrigin, isSameOrigin } from "@/lib/auth/request-origin";
import { setRecoveryCookie } from "@/lib/auth/recovery";

const safeToken = /^[A-Za-z0-9_-]{20,512}$/;
const securityHeaders = {
  "Content-Type": "text/html; charset=utf-8",
  "Cache-Control": "no-store",
  "Referrer-Policy": "strict-origin",
  "X-Frame-Options": "DENY",
  "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
};

function screen(title: string, body: string, status = 200) {
  return new Response(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${title} | Siraj Orient</title><style>
  *{box-sizing:border-box}body{margin:0;background:#f2f6fd;font-family:Roboto,Arial,sans-serif;color:#0f2342;min-height:100vh;display:grid;place-items:center;padding:24px}main{width:100%;max-width:460px;background:white;border:1px solid #dce5f2;border-radius:16px;padding:36px;text-align:center;box-shadow:0 8px 35px #0f23420d}img{width:58px;height:58px;border-radius:12px}h1{font-size:27px;margin:22px 0 12px}p{color:#64748b;font-size:15px;line-height:1.6;margin:0 0 24px}button,.button{display:block;width:100%;padding:14px 16px;border-radius:8px;border:0;background:#1746c7;color:white;font-weight:700;font-size:15px;text-decoration:none;cursor:pointer}a.secondary{display:inline-block;margin-top:18px;color:#1746c7;font-size:14px}</style></head><body><main><img src="/logo.png" alt="Siraj Orient"><h1>${title}</h1>${body}</main></body></html>`, {status,headers:securityHeaders});
}

function invalid() {
  return screen("Lien invalide ou expirÃ©", '<p>Ce lien nâ€™est plus utilisable. Demandez un nouveau lien pour accÃ©der Ã  votre compte.</p><a class="button" href="/renvoyer-confirmation">Renvoyer lâ€™e-mail de confirmation</a><a class="secondary" href="/mot-de-passe-oublie">RÃ©initialiser mon mot de passe</a><br><a class="secondary" href="/connexion">Retour Ã  la connexion</a>', 400);
}

// A GET displays confirmation only; email-scanning robots cannot consume the token.
export async function GET(request: Request) {
  const url = new URL(request.url);
  const token = url.searchParams.get("token_hash") || "";
  const type = url.searchParams.get("type");
  if (!safeToken.test(token) || (type !== "email" && type !== "recovery")) return invalid();
  const recovery = type === "recovery";
  return screen(recovery ? "RÃ©initialiser votre mot de passe" : "Confirmer votre adresse e-mail",
    `<p>${recovery ? "Continuez pour dÃ©finir un nouveau mot de passe." : "Validez votre adresse pour accÃ©der Ã  votre espace personnel."}</p><form method="post" action="/auth/confirm"><input type="hidden" name="token_hash" value="${token}"><input type="hidden" name="type" value="${type}"><button type="submit">${recovery ? "Continuer" : "Confirmer mon adresse"}</button></form>`);
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return invalid();
  try {
    const form = await request.formData();
    const token = String(form.get("token_hash") || "");
    const type = form.get("type");
    if (!safeToken.test(token) || (type !== "email" && type !== "recovery")) return invalid();
    const supabase = await createClient();
    const { data, error } = await supabase.auth.verifyOtp({token_hash:token, type});
    if (error || !data.user || !data.session) return invalid();
    const response = NextResponse.redirect(new URL(type === "recovery" ? "/nouveau-mot-de-passe" : "/mon-compte", requestOrigin(request)), 303);
    response.headers.set("Cache-Control", "no-store");
    response.headers.set("Referrer-Policy", "no-referrer");
    if (type === "recovery") setRecoveryCookie(response, data.user.id);
    return response;
  } catch {
    return invalid();
  }
}

