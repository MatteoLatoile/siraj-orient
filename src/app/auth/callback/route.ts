import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requestOrigin } from "@/lib/auth/request-origin";
import { setRecoveryCookie } from "@/lib/auth/recovery";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const requestedRecovery = url.searchParams.get("flow") === "recovery";
  if (code) {
    const supabase = await createClient();
    const {data, error} = await supabase.auth.exchangeCodeForSession(code);
    if (!error && data.user && data.session) {
      const recovery = "redirectType" in data && data.redirectType === "recovery";
      const response = NextResponse.redirect(new URL(recovery ? "/nouveau-mot-de-passe" : "/mon-compte", requestOrigin(request)));
      response.headers.set("Cache-Control", "no-store");
      response.headers.set("Referrer-Policy", "no-referrer");
      if(recovery) setRecoveryCookie(response, data.user.id);
      return response;
    }
  }
  const result = NextResponse.redirect(new URL(requestedRecovery ? "/mot-de-passe-oublie" : "/connexion",requestOrigin(request)));
  result.headers.set("Cache-Control","no-store");
  return result;
}
