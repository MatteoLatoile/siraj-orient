const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Current QR links use #token=. Accept legacy query parameters and a bare UUID.
export function pickupToken(hash: string, search: string): string | null {
  if (hash.length > 2048 || search.length > 2048) return null;
  const fragment = hash.replace(/^#/, "");
  if (uuid.test(fragment) && !search) return fragment.toLowerCase();
  if (!fragment && uuid.test(search.replace(/^\?/, ""))) return search.slice(1).toLowerCase();
  const values = [
    ...new URLSearchParams(fragment).getAll("token"),
    ...new URLSearchParams(fragment).getAll("code"),
    ...new URLSearchParams(search).getAll("token"),
    ...new URLSearchParams(search).getAll("code")
  ];
  if (!values.length || values.some(value => !uuid.test(value))) return null;
  const normalized = new Set(values.map(value => value.toLowerCase()));
  return normalized.size === 1 ? [...normalized][0] : null;
}
