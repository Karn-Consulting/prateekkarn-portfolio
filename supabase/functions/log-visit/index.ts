import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  try {
    const body = await req.json().catch(() => ({}));
    const h = req.headers;
    const ip = (h.get("cf-connecting-ip") || h.get("x-forwarded-for")?.split(",")[0] || h.get("x-real-ip") || "").trim().slice(0, 64);
    const ua = (h.get("user-agent") || "").slice(0, 500);
    if (/bot|crawl|spider|headless/i.test(ua)) return new Response("{}", { headers: cors });
    const s = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    await s.from("visitor_logs").insert({
      ip_address: ip || null,
      country: h.get("cf-ipcountry"),
      city: h.get("cf-ipcity"),
      page_path: String(body.path ?? "").slice(0, 300),
      referrer: String(body.referrer ?? "").slice(0, 500) || null,
      user_agent: ua,
    });
    return new Response("{}", { headers: { ...cors, "Content-Type": "application/json" } });
  } catch (_e) {
    return new Response("{}", { status: 200, headers: cors });
  }
});
