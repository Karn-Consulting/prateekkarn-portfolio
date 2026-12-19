import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { GatewayError, streamResponse } from "npm:@lovable.dev/ai-gateway@0.3.8";
import type {} from "../_shared/ai-gateway/models.d.ts";
import { buildInput, hasVisits, instructions, MODEL, parseSummary, summaryFormat } from "./summary.ts";

// Admin-only: writes an AI summary of one week's aggregated visit numbers and saves it.
// Every database call uses the caller's own session, so row-level security decides access.
const bodySchema = z.object({ week: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) });
const respond = (body: object, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, "Content-Type": "application/json" },
});

async function writeSummary(stats: unknown) {
  const stream = await streamResponse({
    model: MODEL,
    instructions,
    input: buildInput(stats),
    text: { format: summaryFormat },
  });
  let text = "";
  for await (const event of stream) {
    if (event.type === "response.output_text.delta") text += event.delta;
    else if (event.type === "response.refusal.done") return { error: "The AI declined to summarise this week." };
    // Failed runs are thrown by the SDK as GatewayError; an incomplete one arrives as an event.
    else if (event.type === "response.incomplete") return { error: "The AI stopped before finishing the summary." };
  }
  const summary = parseSummary(text);
  return summary ? { summary } : { error: "The AI returned an incomplete summary." };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return respond({ error: "Method not allowed" }, 405);

  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return respond({ error: "Please sign in." }, 401);
  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: auth, error: authError } = await supabase.auth.getClaims(authHeader.replace("Bearer ", ""));
  const userId = auth?.claims?.sub;
  if (authError || !userId) return respond({ error: "Please sign in." }, 401);

  const { data: isAdmin, error: roleError } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (roleError || isAdmin !== true) return respond({ error: "This account cannot open the dashboard." }, 403);

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success || Number.isNaN(Date.parse(parsed.data.week))) {
    return respond({ error: "Choose a valid week." }, 400);
  }

  const { data: stats, error: statsError } = await supabase.rpc("weekly_visit_stats", { _week: parsed.data.week });
  if (statsError || !stats) return respond({ error: "The week's numbers could not be loaded." }, 500);
  if (!hasVisits(stats)) return respond({ error: "There are no visits in this week to summarise." }, 422);

  try {
    const result = await writeSummary(stats);
    if (!result.summary) return respond({ error: result.error }, 502);
    const { data: saved, error: saveError } = await supabase
      .from("weekly_visit_summaries")
      .upsert({
        week_start: (stats as { week_start: string }).week_start,
        summary: result.summary,
        stats,
        model: MODEL,
        generated_at: new Date().toISOString(),
      })
      .select()
      .single();
    if (saveError) return respond({ error: "The summary was written but could not be saved." }, 500);
    return respond(saved);
  } catch (error) {
    if (error instanceof GatewayError) {
      console.error("weekly-visit-summary gateway error", JSON.stringify(error.toJSON()));
      if (error.code === "payment_required") return respond({ error: "AI credits have run out. Add credits, then try again." }, 402);
      if (error.code === "rate_limited") return respond({ error: "The AI is busy right now. Try again in a few minutes." }, 429);
      return respond({ error: "The AI could not write the summary. Nothing was saved." }, 502);
    }
    console.error("weekly-visit-summary failed", error);
    return respond({ error: "The summary could not be written." }, 500);
  }
});
