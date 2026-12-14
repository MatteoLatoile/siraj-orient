import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { OFFICIAL_ORIGIN } from "@/lib/app-origin";

export async function proxy(request: NextRequest) {
  if (
    request.nextUrl.hostname === "siraj-orient.vercel.app" &&
    (request.method === "GET" || request.method === "HEAD") &&
    !/^\/(?:api|auth|_next|paiement|checkout|panier|mon-compte|dashboard|reservation|nouveau-mot-de-passe)(?:\/|$)/.test(request.nextUrl.pathname) &&
    !request.nextUrl.pathname.includes(".")
  ) {
    const target = new URL(OFFICIAL_ORIGIN);
    target.pathname = request.nextUrl.pathname;
    target.search = request.nextUrl.search;
    return NextResponse.redirect(target, 307);
  }
  // Server-to-server endpoints authenticate with signatures/secrets, not cookies.
  if (/^\/api\/(?:stripe\/webhook|cron\/(?:expire-payments|notifications))$/.test(request.nextUrl.pathname)) {
    return NextResponse.next({ request });
  }
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        }
      }
    }
  );

  await supabase.auth.getUser();
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sitemap\\.xml|robots\\.txt|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"
  ]
};
