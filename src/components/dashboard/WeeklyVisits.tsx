import { useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { addDays, formatDay, formatWeek, isIsoDate, mondayOf, todayInIndia } from "@/lib/week";

type Row = { label: string; page_views: number; visitors: number };
type WeeklyStats = {
  week_start: string;
  week_end: string;
  totals: {
    page_views: number;
    human_page_views: number;
    human_visitors: number;
    automated_page_views: number;
    vpn_page_views: number;
    unknown_page_views: number;
  };
  daily: { date: string; human: number; automated: number; other: number }[];
  human_locations: Row[];
  human_sources: Row[];
  human_pages: Row[];
  automated_locations: Row[];
};
type Summary = Record<"headline" | "human_traffic" | "locations" | "referral_sources" | "caveats" | "next_step", string>;
type SavedSummary = { week_start: string; summary: Summary; stats: WeeklyStats; generated_at: string };

const card = "rounded-md border border-border bg-card p-5 sm:p-6";
const eyebrow = "text-xs uppercase tracking-[0.18em] text-muted-foreground";

function Stat({ label, value, note, strong }: { label: string; value: number; note: string; strong?: boolean }) {
  return (
    <div className={`${card} ${strong ? "border-accent" : ""}`}>
      <p className={eyebrow}>{label}</p>
      <p className="mt-2 font-heading text-4xl text-foreground">{value}</p>
      <p className="mt-1 text-sm text-muted-foreground">{note}</p>
    </div>
  );
}

function RankList({ title, rows, empty }: { title: string; rows: Row[]; empty: string }) {
  const max = Math.max(1, ...rows.map((r) => r.page_views));
  return (
    <section className={card} aria-label={title}>
      <h2 className="font-heading text-2xl text-foreground">{title}</h2>
      {rows.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {rows.map((r) => (
            <li key={r.label}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="min-w-0 truncate text-foreground" title={r.label}>{r.label}</span>
                <span className="shrink-0 text-muted-foreground">
                  {r.page_views} {r.page_views === 1 ? "view" : "views"} · {r.visitors} {r.visitors === 1 ? "address" : "addresses"}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 rounded-full bg-muted">
                <div className="h-full rounded-full bg-accent" style={{ width: `${(r.page_views / max) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function WeeklyVisits({ email }: { email: string }) {
  const [params, setParams] = useSearchParams();
  const thisWeek = mondayOf(todayInIndia());
  const requested = params.get("week");
  const week = isIsoDate(requested) && mondayOf(requested) <= thisWeek ? mondayOf(requested) : thisWeek;
  const goTo = (monday: string) =>
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      if (monday === thisWeek) next.delete("week");
      else next.set("week", monday);
      return next;
    });

  const queryClient = useQueryClient();
  const stats = useQuery({
    queryKey: ["weekly-visit-stats", week],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("weekly_visit_stats", { _week: week });
      if (error) throw error;
      return data as unknown as WeeklyStats;
    },
  });
  const saved = useQuery({
    queryKey: ["weekly-visit-summary", week],
    queryFn: async () => {
      const { data, error } = await supabase.from("weekly_visit_summaries").select("*").eq("week_start", week).maybeSingle();
      if (error) throw error;
      return data as unknown as SavedSummary | null;
    },
  });
  const write = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke("weekly-visit-summary", { body: { week } });
      if (error) {
        let message = "The summary could not be written. Please try again.";
        if (error instanceof FunctionsHttpError) {
          const body = await error.context.json().catch(() => null);
          if (typeof body?.error === "string") message = body.error;
        }
        throw new Error(message);
      }
      return data as SavedSummary;
    },
    onSuccess: (data) => queryClient.setQueryData(["weekly-visit-summary", week], data),
  });

  const t = stats.data?.totals;
  const summary = saved.data;
  const outdated = !!summary && !!t && summary.stats?.totals?.page_views !== t.page_views;
  const chart = (stats.data?.daily ?? []).map((d) => ({ ...d, day: formatDay(d.date) }));

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border">
        <div className="container mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div>
            <p className={eyebrow}>Private · {email}</p>
            <h1 className="font-heading text-3xl text-foreground">Weekly visits</h1>
          </div>
          <Button variant="outline" size="sm" onClick={() => supabase.auth.signOut()}>Sign out</Button>
        </div>
      </header>

      <main className="container mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" aria-label="Previous week" onClick={() => goTo(addDays(week, -7))}>
              <ChevronLeft />
            </Button>
            <p className="min-w-[13rem] text-center font-medium text-foreground" aria-live="polite">{formatWeek(week)}</p>
            <Button variant="outline" size="icon" aria-label="Next week" disabled={week >= thisWeek} onClick={() => goTo(addDays(week, 7))}>
              <ChevronRight />
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">Monday to Sunday, India time{week === thisWeek ? " · week in progress" : ""}</p>
        </div>

        {stats.isPending ? (
          <p role="status" className="text-muted-foreground">Loading this week's visits…</p>
        ) : stats.isError || !t ? (
          <div className={card}>
            <p role="alert" className="mb-4 text-sm text-destructive">This week's visits could not be loaded.</p>
            <Button variant="outline" onClick={() => stats.refetch()}>Try again</Button>
          </div>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Stat strong label="Likely human visitors" value={t.human_visitors} note={`${t.human_page_views} page views from home or mobile networks`} />
              <Stat label="Automated views" value={t.automated_page_views} note="Crawlers and scanners on data-centre networks" />
              <Stat label="Unclear views" value={t.vpn_page_views + t.unknown_page_views} note="VPNs, or the network could not be checked" />
              <Stat label="All page views" value={t.page_views} note="Everything recorded this week" />
            </div>

            <section className={`${card} border-accent`} aria-label="AI summary">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className={eyebrow}>AI summary</p>
                  <h2 className="mt-1 font-heading text-2xl text-foreground">
                    {summary ? summary.summary.headline : "No summary written for this week yet"}
                  </h2>
                </div>
                <Button variant="cta" disabled={write.isPending || t.page_views === 0} onClick={() => write.mutate()}>
                  <Sparkles />
                  {write.isPending ? "Writing summary…" : summary ? "Refresh summary" : "Write summary"}
                </Button>
              </div>
              {write.isPending && <p role="status" className="mt-3 text-sm text-muted-foreground">This usually takes under a minute.</p>}
              {write.isError && <p role="alert" className="mt-3 text-sm text-destructive">{write.error.message}</p>}
              {saved.isError && <p role="alert" className="mt-3 text-sm text-destructive">The saved summary could not be loaded.</p>}
              {t.page_views === 0 && <p className="mt-3 text-sm text-muted-foreground">No visits were recorded this week, so there is nothing to summarise.</p>}
              {summary && (
                <>
                  <dl className="mt-5 grid gap-5 md:grid-cols-2">
                    {([
                      ["Likely human traffic", summary.summary.human_traffic],
                      ["Locations", summary.summary.locations],
                      ["Referral sources", summary.summary.referral_sources],
                      ["Suggested next step", summary.summary.next_step],
                    ] as const).map(([title, text]) => (
                      <div key={title}>
                        <dt className={eyebrow}>{title}</dt>
                        <dd className="mt-1.5 text-sm leading-relaxed text-foreground">{text}</dd>
                      </div>
                    ))}
                  </dl>
                  <p className="mt-5 border-t border-border pt-4 text-sm text-muted-foreground">
                    {summary.summary.caveats} Written {new Date(summary.generated_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}.
                    {outdated && " New visits have arrived since then — refresh to include them."}
                  </p>
                </>
              )}
            </section>

            <section className={card} aria-label="Visits by day">
              <h2 className="font-heading text-2xl text-foreground">Visits by day</h2>
              <div className="mt-4 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chart} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
                    <XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
                    <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
                    <Tooltip
                      cursor={{ fill: "hsl(var(--muted))" }}
                      contentStyle={{ background: "hsl(var(--popover))", border: "1px solid hsl(var(--border))", borderRadius: 6, fontSize: 13 }}
                    />
                    <Legend wrapperStyle={{ fontSize: 13 }} />
                    <Bar isAnimationActive={false} dataKey="human" name="Likely human" stackId="views" fill="hsl(var(--accent))" />
                    <Bar isAnimationActive={false} dataKey="automated" name="Automated" stackId="views" fill="hsl(var(--foreground) / 0.75)" />
                    <Bar isAnimationActive={false} dataKey="other" name="Unclear" stackId="views" fill="hsl(var(--foreground) / 0.25)" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <div className="grid gap-4 lg:grid-cols-3">
              <RankList title="Locations" rows={stats.data.human_locations} empty="No likely human visits this week." />
              <RankList title="Referral sources" rows={stats.data.human_sources} empty="No likely human visits this week." />
              <RankList title="Pages viewed" rows={stats.data.human_pages} empty="No likely human visits this week." />
            </div>
            <p className="text-sm text-muted-foreground">
              Locations, sources and pages count likely human visits only. An address is a network address, not a confirmed person; no names or identities are recorded.
            </p>
          </>
        )}
      </main>
    </div>
  );
}
