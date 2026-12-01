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

export function visitorIP(headers: Headers, browserIP?: unknown): string | null {
  const candidates = [browserIP, headers.get("cf-connecting-ip"),
    ... (headers.get("x-forwarded-for")?.split(",") ?? []), headers.get("x-real-ip")];
  for (const candidate of candidates) {
    const ip = publicVisitorIP(candidate);
    if (ip) return ip;
  }
  return null;
}

export async function lookupLocation(ip: string | null, request: typeof fetch = fetch) {
  if (!ip) return { country: null, city: null };
  try {
    const response = await request(`https://ipapi.co/${encodeURIComponent(ip)}/json/`, {
      signal: AbortSignal.timeout(5000),
    });
    const data = await response.json();
    if (!response.ok || data.error) return { country: null, city: null };
    const text = (value: unknown) => typeof value === "string" && value.trim()
      ? value.trim().slice(0, 100) : null;
    return { country: text(data.country_name), city: text(data.city) };
  } catch {
    return { country: null, city: null };
  }
}