import { OFFICIAL_ORIGIN } from "@/lib/app-origin";

const productionHosts = new Set([
  "siraj-orient.com",
  "www.siraj-orient.com",
  "siraj-orient.vercel.app"
]);

function trustedOrigin(url: URL): boolean {
  if (url.username || url.password) return false;
  if (url.protocol === "https:" && !url.port &&
      (productionHosts.has(url.hostname) ||
        url.hostname === process.env.VERCEL_URL ||
        url.hostname === process.env.VERCEL_BRANCH_URL)) return true;
  return process.env.NODE_ENV !== "production" &&
    ["http:", "https:"].includes(url.protocol) &&
    ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
}

function resolveTrustedOrigin(request: Request): string | null {
  const url = new URL(request.url);
  const host = request.headers.get("host");
  const forwarded = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  if (host) {
    if (!/^(?:[a-zA-Z0-9.-]+|\[[0-9a-fA-F:]+\])(?::\d{1,5})?$/.test(host)) return null;
    try {
      // All deployments are HTTPS. The proxy may use HTTP internally.
      const hostname = new URL("https://" + host).hostname;
      const local = ["localhost", "127.0.0.1", "[::1]"].includes(hostname);
      const scheme = local ? (forwarded === "https" ? "https:" : url.protocol) : "https:";
      const candidate = new URL(scheme + "//" + host);
      return trustedOrigin(candidate) ? candidate.origin : null;
    } catch { return null; }
  }
  return trustedOrigin(url) ? url.origin : null;
}

export function requestOrigin(request: Request): string {
  return resolveTrustedOrigin(request) ?? OFFICIAL_ORIGIN;
}

export function isSameOrigin(request: Request): boolean {
  const trusted = resolveTrustedOrigin(request);
  return trusted !== null && request.headers.get("origin") === trusted;
}
