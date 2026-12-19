import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { z } from "zod";

let visitorAddress: Promise<string | undefined> | undefined;
const addressSchema = z.string().ip();
// Several public-IP services, tried in order, so one being blocked or rate-limited doesn't lose the hint.
const ipSources: Array<[string, (d: any) => unknown]> = [
  ["https://api64.ipify.org?format=json", (d) => d.ip],
  ["https://ipwho.is/", (d) => d.ip],
  ["https://ipapi.co/json/", (d) => d.ip],
];
async function resolveAddress() {
  for (const [url, pick] of ipSources) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(4000), referrerPolicy: "no-referrer" });
      if (!r.ok) continue;
      const parsed = addressSchema.safeParse(pick(await r.json()));
      if (parsed.success) return parsed.data;
    } catch { /* try next */ }
  }
  return undefined;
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

const VisitLogger = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    const hostname = window.location.hostname;
    if (hostname === "localhost" || hostname === "127.0.0.1" || hostname.includes("lovableproject.com") || hostname.includes("id-preview")) return;
    // The owner's own dashboard and sign-in hops are not site visits.
    if (pathname.startsWith("/dashboard") || pathname.startsWith("/auth/")) return;
    const referrer = document.referrer.slice(0, 500);
    const ua = navigator.userAgent.slice(0, 500);
    void getVisitorAddress().then((ip) => supabase.functions.invoke("log-visit", {
      body: { path: pathname.slice(0, 300), referrer, ua, ...(ip ? { ip } : {}) },
    })).catch(() => {});
  }, [pathname]);
  return null;
};
export default VisitLogger;
