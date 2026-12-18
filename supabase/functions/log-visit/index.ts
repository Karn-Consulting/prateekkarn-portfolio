import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { lookupLocation, visitorIP, type VisitorSignal } from "./location.ts";

// Public, write-only analytics intake; no visitor identity or read access is granted.
const bodySchema = z.object({
  path: z.string().max(300).startsWith("/"),
  referrer: z.string().max(500).optional(),
  ip: z.string().ip().optional(),
  ua: z.string().max(500).optional(),
});
const locations = new Map<string, { expires: number; signal: VisitorSignal }>();
const respond = (body: object, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, "Content-Type": "application/json" },
});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return respond({ error: "Method not allowed" }, 405);
  try {
    const parsed = bodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return respond({ error: "Invalid visit data" }, 400);
    const body = parsed.data;
    const h = req.headers;
    // Only the browser-resolved address is trusted; request headers carry the hosting proxy IP.
    const ip = visitorIP(body.ip);
    const ua = (body.ua || h.get("user-agent") || "").slice(0, 500);
    if (/bot|crawl|spider|headless/i.test(ua)) return respond({});
    const url = Deno.env.get("SUPABASE_URL");
    const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !key) return respond({ error: "Logging unavailable" }, 503);
    const cached = ip ? locations.get(ip) : undefined;
    const signal = cached && cached.expires > Date.now() ? cached.signal : await lookupLocation(ip);
    if (ip && signal.country) {
      if (locations.size >= 500) locations.clear();
      locations.set(ip, { signal, expires: Date.now() + 3600000 });
    }
    const s = createClient(url, key);
    const { error } = await s.from("visits").insert({
      ip_address: ip || null,
      country: signal.country,
      city: signal.city,
      traffic_type: signal.trafficType,
      page_path: body.path,
      referrer: body.referrer || null,
      user_agent: ua,
    });
    if (error) return respond({ error: "Visit could not be saved" }, 500);
    return respond({});
  } catch (_e) {
    return respond({ error: "Visit could not be saved" }, 500);
  }
});
