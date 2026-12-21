import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { z } from "zod";
import { scheduleVisit } from "@/lib/visitLog";

const ENDPOINT = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/log-visit`;
// Longest a visit waits for the visitor's address before it is saved without one.
const ADDRESS_WAIT_MS = 2500;

let visitorAddress: Promise<string | undefined> | undefined;
const addressSchema = z.string().ip();
// Several public-IP services, asked together, so one being slow or blocked doesn't hold up the visit.
const ipSources: Array<[string, (d: any) => unknown]> = [
  ["https://api64.ipify.org?format=json", (d) => d.ip],
  ["https://ipwho.is/", (d) => d.ip],
  ["https://ipapi.co/json/", (d) => d.ip],
];
async function lookup(url: string, pick: (d: any) => unknown) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(4000), referrerPolicy: "no-referrer" });
    if (!r.ok) return undefined;
    const parsed = addressSchema.safeParse(pick(await r.json()));
    return parsed.success ? parsed.data : undefined;
  } catch {
    return undefined;
  }
}
function resolveAddress() {
  return new Promise<string | undefined>((resolve) => {
    let left = ipSources.length;
    for (const [url, pick] of ipSources) {
      void lookup(url, pick).then((ip) => {
        if (ip) resolve(ip);
        else if (--left === 0) resolve(undefined);
      });
    }
  });
}
function getVisitorAddress() {
  if (!visitorAddress) {
    visitorAddress = resolveAddress().then((ip) => {
      if (!ip) visitorAddress = undefined;
      return ip;
    });
  }
  return visitorAddress;
}

// Visits still waiting for an address; saved at once if the visitor leaves first.
const waiting = new Set<() => void>();
const flushWaiting = () => waiting.forEach((flush) => flush());
if (typeof window !== "undefined") {
  window.addEventListener("pagehide", flushWaiting);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flushWaiting();
  });
}

const VisitLogger = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    const hostname = window.location.hostname;
    if (hostname === "localhost" || hostname === "127.0.0.1" || hostname.includes("lovableproject.com") || hostname.includes("id-preview")) return;
    // The owner's own dashboard and sign-in hops are not site visits.
    if (pathname.startsWith("/dashboard") || pathname.startsWith("/auth/")) return;
    const visit = {
      path: pathname.slice(0, 300),
      referrer: document.referrer.slice(0, 500),
      ua: navigator.userAgent.slice(0, 500),
    };
    const flush = scheduleVisit({
      address: getVisitorAddress(),
      waitMs: ADDRESS_WAIT_MS,
      send: (ip) => {
        waiting.delete(flush);
        // keepalive lets the request finish after the tab closes; text/plain avoids a preflight round trip.
        void fetch(ENDPOINT, {
          method: "POST",
          keepalive: true,
          headers: { "Content-Type": "text/plain" },
          body: JSON.stringify({ ...visit, ...(ip ? { ip } : {}) }),
        }).catch(() => {});
      },
    });
    waiting.add(flush);
  }, [pathname]);
  return null;
};
export default VisitLogger;
