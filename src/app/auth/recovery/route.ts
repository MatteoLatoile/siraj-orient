import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { isSameOrigin } from "@/lib/auth/request-origin";
import { readLimitedJson } from "@/lib/security/request-body";
import { RECOVERY_COOKIE } from "@/lib/auth/recovery";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({error:"Requête non autorisée."},{status:403});
  }
  try {
    const body = await readLimitedJson(request) as {password?: unknown; confirm?: unknown} | null;
    const password = body?.password;
    if(typeof password !== "string" || password.length < 8 || password.length > 128 || body?.confirm !== password) {
      return NextResponse.json({error:"Les mots de passe doivent correspondre (8 caractères minimum)."},{status:400});
    }
    const jar = await cookies();
    const supabase = await createClient();
    const {data:{user},error:authError} = await supabase.auth.getUser();
    if(authError || !user || jar.get(RECOVERY_COOKIE)?.value !== user.id) {
      return NextResponse.json({error:"Votre lien a expiré. Demandez un nouveau lien."},{status:401});
    }
    const {error} = await supabase.auth.updateUser({password});
    if(error) return NextResponse.json({error:"Ce mot de passe n’a pas pu être enregistré. Choisissez un nouveau mot de passe et réessayez."},{status:400});
    const signedOut = await supabase.auth.signOut({scope:"global"});
    if (signedOut.error) await supabase.auth.signOut({scope:"local"}).catch(()=>null);
    const response = NextResponse.json({ok:true},{headers:{"Cache-Control":"no-store"}});
    response.cookies.delete(RECOVERY_COOKIE);
    return response;
  } catch {
    return NextResponse.json({error:"Impossible de modifier le mot de passe. Réessayez."},{status:400});
  }
}
