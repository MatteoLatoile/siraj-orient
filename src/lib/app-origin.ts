export const OFFICIAL_ORIGIN = "https://www.siraj-orient.com";

const officialHosts = new Set([
  "siraj-orient.com", "www.siraj-orient.com", "siraj-orient.vercel.app"
]);

// Keep preview/local sessions on their own origin. Public production links use www.
export function publicOrigin(origin: string): string {
  try {
    const url = new URL(origin);
    return officialHosts.has(url.hostname) ? OFFICIAL_ORIGIN : url.origin;
  } catch {
    return OFFICIAL_ORIGIN;
  }
}
