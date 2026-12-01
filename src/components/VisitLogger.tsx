import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { z } from "zod";

let visitorAddress: Promise<string | undefined> | undefined;
const addressSchema = z.string().ip();
function getVisitorAddress() {
  if (!visitorAddress) {
    // Resolve in the browser: the function can otherwise receive a proxy IP.
    visitorAddress = fetch("https://ipapi.co/json/", {
      signal: AbortSignal.timeout(5000), referrerPolicy: "no-referrer",
    }).then(async (response) => {
      const data = await response.json();
      const parsed = addressSchema.safeParse(data.ip);
      return response.ok && !data.error && parsed.success ? parsed.data : undefined;
    }).catch(() => undefined).then((ip) => {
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
    const referrer = document.referrer.slice(0, 500);
    void getVisitorAddress().then((ip) => supabase.functions.invoke("log-visit", {
      body: { path: pathname.slice(0, 300), referrer, ...(ip ? { ip } : {}) },
    })).catch(() => {});
  }, [pathname]);
  return null;
};
export default VisitLogger;
