// Pure helpers for the weekly visit summary: no network, no imports, so they can be unit-tested.
export const MODEL = "openai/gpt-6-astra" as const;

const FIELDS = {
  headline: "One sentence, under 20 words, stating the week's most important takeaway.",
  human_traffic: "Two or three sentences on likely human traffic versus automated traffic, using the numbers given.",
  locations: "One or two sentences on where likely human visits came from.",
  referral_sources: "One or two sentences on how likely human visitors arrived.",
  caveats: "One sentence on what these numbers cannot prove.",
  next_step: "One practical marketing action for next week, grounded in this week's numbers.",
} as const;

export type SummaryField = keyof typeof FIELDS;
export type WeeklySummary = Record<SummaryField, string>;
export const SUMMARY_FIELDS = Object.keys(FIELDS) as SummaryField[];

export const summaryFormat = {
  type: "json_schema" as const,
  name: "weekly_visit_summary",
  strict: true,
  schema: {
    type: "object",
    additionalProperties: false,
    required: SUMMARY_FIELDS,
    properties: Object.fromEntries(
      SUMMARY_FIELDS.map((k) => [k, { type: "string", description: FIELDS[k] }]),
    ),
  },
};

export const instructions = `You write a short weekly website-traffic briefing for the owner of a personal consulting website (an AI and MarTech consultant who wants enquiries from business leaders).
You receive one week of aggregated visit numbers as JSON. Weeks run Monday to Sunday, India time.
Rules:
- Use only the numbers provided. Never invent visitors, companies, names or trends, and never compare with other weeks.
- "human" means the network looked residential or mobile; it is a signal, not proof of a real person. "automated" means data-centre traffic such as crawlers and scanners.
- "visitors" counts distinct network addresses, not confirmed people; one person can appear as several.
- "Within the site" as a source means the visitor moved between pages of this site. "Direct or unknown" means no referral was reported.
- Lead with likely human traffic, then locations, then referral sources. Mention automated traffic only as context.
- If a list is empty or the numbers are too small to conclude anything, say so plainly.
- Plain business English, no jargon, no markdown, no bullet characters.`;

export function hasVisits(stats: unknown): boolean {
  const n = (stats as { totals?: { page_views?: unknown } } | null)?.totals?.page_views;
  return typeof n === "number" && n > 0;
}

export function buildInput(stats: unknown): string {
  return `Weekly visit numbers (JSON):\n${JSON.stringify(stats)}`;
}

/** Returns the summary only when every expected section is present and non-empty. */
export function parseSummary(text: string): WeeklySummary | null {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  if (!raw || typeof raw !== "object") return null;
  const out = {} as WeeklySummary;
  for (const k of SUMMARY_FIELDS) {
    const v = (raw as Record<string, unknown>)[k];
    if (typeof v !== "string" || !v.trim()) return null;
    out[k] = v.trim().slice(0, 1200);
  }
  return out;
}
