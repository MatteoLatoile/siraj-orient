// Next may expose an internal hostname in request.url behind a reverse proxy.
// Validate the actual request host and use the proxy's HTTP/HTTPS information.
export function requestOrigin(request: Request): string {
  const url = new URL(request.url);
  const host = request.headers.get("host");
  const forwarded = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  if (host && /^(?:[a-zA-Z0-9.-]+|\[[0-9a-fA-F:]+\])(?::\d{1,5})?$/.test(host)) {
    const scheme = forwarded === "https" || forwarded === "http" ? forwarded + ":" : url.protocol;
    if (scheme === "https:" || scheme === "http:") {
      try { return new URL(scheme + "//" + host).origin; } catch { /* fallback */ }
    }
  }
  return url.origin;
}

export function isSameOrigin(request: Request): boolean {
  return request.headers.get("origin") === requestOrigin(request);
}
