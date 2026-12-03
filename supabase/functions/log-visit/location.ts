import { isIP } from "node:net";

// Analytics hints only: these addresses must never be used for authorization.
export function publicVisitorIP(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const ip = value.trim();
  if (!isIP(ip)) return null;
  if (/^(127\.|10\.|192\.168\.|169\.254\.|0\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip)) return null;
  if (/^(::|::1|fc|fd|fe80:)/i.test(ip)) return null;
  // Cloudflare's cross-zone proxy address is not the visitor's address.
  if (/^2a06:98c0:3600:/i.test(ip)) return null;
  return ip;
}

export function visitorIP(browserIP?: unknown): string | null {
  return publicVisitorIP(browserIP);
}

const text = (value: unknown) => typeof value === "string" && value.trim()
  ? value.trim().slice(0, 100) : null;

export async function lookupLocation(ip: string | null, request: typeof fetch = fetch) {
  if (!ip) return { country: null, city: null };
  const ipEnc = encodeURIComponent(ip);
  const sources: Array<[string, (d: any) => { country: string | null; city: string | null } | null]> = [
    [`https://ipwho.is/${ipEnc}`, (d) => d.success === false ? null : { country: text(d.country), city: text(d.city) }],
    [`https://ipapi.co/${ipEnc}/json/`, (d) => d.error ? null : { country: text(d.country_name), city: text(d.city) }],
  ];
  for (const [url, pick] of sources) {
    try {
      const response = await request(url, { signal: AbortSignal.timeout(4000) });
      if (!response.ok) continue;
      const loc = pick(await response.json());
      if (loc?.country) return loc;
    } catch { /* try next */ }
  }
  return { country: null, city: null };
}
