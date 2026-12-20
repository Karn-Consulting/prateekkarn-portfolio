// Sample data and calculations for the Executive Marketing Command Dashboard demo.
// Every figure here is synthetic; none of it is client data.

export type ChannelId = 'meta' | 'search' | 'display' | 'linkedin' | 'youtube';
export type ChannelFilter = ChannelId | 'all';
export type RangeDays = 7 | 30 | 90;
export type Status = 'on_track' | 'watch' | 'action';

interface ChannelConfig {
  id: ChannelId;
  name: string;
  /** Spend and leads over the latest 30 days. */
  spend30: number;
  leads30: number;
  targetCpl: number;
  roas: number;
  closeRate: number;
  pipelinePerLead: number;
  /** Growth across the 180-day history (0.2 = 20% higher now than at the start). */
  trend: number;
  /** Cost-per-lead multiplier applied to the latest three days. */
  recentCplSpike?: number;
}

export const CHANNELS: ChannelConfig[] = [
  { id: 'meta', name: 'Meta Ads', spend30: 52000, leads30: 487, targetCpl: 115, roas: 3.4, closeRate: 0.26, pipelinePerLead: 700, trend: 0.25 },
  { id: 'search', name: 'Google Search', spend30: 38000, leads30: 312, targetCpl: 125, roas: 4.1, closeRate: 0.34, pipelinePerLead: 950, trend: 0.15 },
  { id: 'display', name: 'Google Display', spend30: 12000, leads30: 89, targetCpl: 120, roas: 1.9, closeRate: 0.2, pipelinePerLead: 500, trend: 0.05 },
  { id: 'linkedin', name: 'LinkedIn', spend30: 18000, leads30: 156, targetCpl: 120, roas: 2.3, closeRate: 0.28, pipelinePerLead: 1200, trend: 0.3 },
  { id: 'youtube', name: 'YouTube', spend30: 7000, leads30: 43, targetCpl: 130, roas: 1.4, closeRate: 0.14, pipelinePerLead: 550, trend: 0.1, recentCplSpike: 1.25 },
];

export const HISTORY_DAYS = 180;
export const MONTHLY_BUDGET = 135000;
export const TARGET_CAC = 450;
export const TARGET_ROAS = 3.0;
/** A channel raises an alert when its 3-day cost per lead is this far above its prior 7-day average. */
export const ANOMALY_THRESHOLD = 0.15;

const WEEKDAY = [1, 1.05, 1.08, 1.05, 0.98, 0.8, 0.78];

function seededRandom(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface DayPoint {
  spend: number;
  leads: number;
}

function buildSeries(c: ChannelConfig, seed: number): DayPoint[] {
  const rand = seededRandom(seed);
  const raw: DayPoint[] = [];
  for (let i = 0; i < HISTORY_DAYS; i++) {
    const growth = 1 + c.trend * (i / (HISTORY_DAYS - 1) - 1);
    const spend = growth * WEEKDAY[i % 7] * (0.9 + rand() * 0.2);
    let cpl = 0.95 + rand() * 0.1;
    if (c.recentCplSpike && i >= HISTORY_DAYS - 3) cpl *= c.recentCplSpike;
    raw.push({ spend, leads: spend / cpl });
  }
  const last30 = raw.slice(-30);
  const spendScale = c.spend30 / last30.reduce((s, d) => s + d.spend, 0);
  const leadScale = c.leads30 / last30.reduce((s, d) => s + d.leads, 0);
  return raw.map((d) => ({ spend: d.spend * spendScale, leads: d.leads * leadScale }));
}

/** Daily history per channel; index 0 is the oldest day, the last index is today. */
export const SERIES: Record<ChannelId, DayPoint[]> = Object.fromEntries(
  CHANNELS.map((c, i) => [c.id, buildSeries(c, 1000 + i * 77)]),
) as Record<ChannelId, DayPoint[]>;

export interface Totals {
  spend: number;
  leads: number;
  pipeline: number;
  revenue: number;
  customers: number;
  cpl: number;
  cac: number;
  roas: number;
}

function selected(filter: ChannelFilter) {
  return filter === 'all' ? CHANNELS : CHANNELS.filter((c) => c.id === filter);
}

/** Totals for the days in [from, to) of the history, for one channel or all. */
export function totalsFor(filter: ChannelFilter, from: number, to: number): Totals {
  let spend = 0, leads = 0, pipeline = 0, revenue = 0, customers = 0;
  for (const c of selected(filter)) {
    for (const d of SERIES[c.id].slice(from, to)) {
      spend += d.spend;
      leads += d.leads;
      pipeline += d.leads * c.pipelinePerLead;
      revenue += d.spend * c.roas;
      customers += d.leads * c.closeRate;
    }
  }
  return {
    spend, leads, pipeline, revenue, customers,
    cpl: leads ? spend / leads : 0,
    cac: customers ? spend / customers : 0,
    roas: spend ? revenue / spend : 0,
  };
}

/** Traffic-light rule: within 5% of the target cost per lead is on track, within 20% is watch, beyond is action. */
export function statusFor(cpl: number, targetCpl: number): Status {
  const ratio = cpl / targetCpl;
  if (ratio <= 1.05) return 'on_track';
  if (ratio <= 1.2) return 'watch';
  return 'action';
}

export interface ChannelRow {
  id: ChannelId;
  name: string;
  spend: number;
  leads: number;
  cpl: number;
  targetCpl: number;
  roas: number;
  status: Status;
}

export interface Alert {
  channel: ChannelId;
  name: string;
  /** 0.23 means cost per lead is 23% above the prior 7-day average. */
  change: number;
}

/** Channels whose latest 3-day cost per lead is well above their prior 7-day average. */
export function detectAnomalies(): Alert[] {
  const end = HISTORY_DAYS;
  return CHANNELS.flatMap((c) => {
    const recent = totalsFor(c.id, end - 3, end).cpl;
    const baseline = totalsFor(c.id, end - 10, end - 3).cpl;
    const change = recent / baseline - 1;
    return change > ANOMALY_THRESHOLD ? [{ channel: c.id, name: c.name, change }] : [];
  });
}

export interface DailyPoint extends Totals {
  /** Days before today; 0 is today. */
  daysAgo: number;
}

export interface Summary {
  range: RangeDays;
  current: Totals;
  previous: Totals;
  budget: number;
  budgetUsed: number;
  daily: DailyPoint[];
  channels: ChannelRow[];
}

export function summarize(range: RangeDays, filter: ChannelFilter): Summary {
  const end = HISTORY_DAYS;
  const current = totalsFor(filter, end - range, end);
  const previous = totalsFor(filter, end - 2 * range, end - range);
  const share = selected(filter).reduce((s, c) => s + c.spend30, 0) / CHANNELS.reduce((s, c) => s + c.spend30, 0);
  const budget = MONTHLY_BUDGET * share * (range / 30);
  const daily: DailyPoint[] = [];
  for (let i = end - range; i < end; i++) {
    daily.push({ daysAgo: end - 1 - i, ...totalsFor(filter, i, i + 1) });
  }
  const channels = CHANNELS.map((c) => {
    const t = totalsFor(c.id, end - range, end);
    return {
      id: c.id, name: c.name, spend: t.spend, leads: t.leads, cpl: t.cpl,
      targetCpl: c.targetCpl, roas: t.roas, status: statusFor(t.cpl, c.targetCpl),
    };
  });
  return { range, current, previous, budget, budgetUsed: current.spend / budget, daily, channels };
}

export function formatMoney(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1_000_000) return `$${(value / 1_000_000).toFixed(2)}M`;
  if (abs >= 10_000) return `$${Math.round(value / 1000)}K`;
  if (abs >= 1000) return `$${(value / 1000).toFixed(1)}K`;
  return `$${Math.round(value)}`;
}

export function formatPercent(value: number): string {
  return `${value >= 0 ? '+' : '−'}${Math.abs(value * 100).toFixed(0)}%`;
}

/** Plain-text summary a leader can paste into a meeting note. */
export function meetingSummary(s: Summary, scope: string, alerts: Alert[]): string {
  const change = (now: number, before: number) => formatPercent(now / before - 1);
  const lines = [
    `Marketing snapshot — ${scope}, last ${s.range} days (sample data)`,
    `• Spend ${formatMoney(s.current.spend)} (${Math.round(s.budgetUsed * 100)}% of budget)`,
    `• Leads ${Math.round(s.current.leads).toLocaleString('en-US')} (${change(s.current.leads, s.previous.leads)} vs previous ${s.range} days)`,
    `• Pipeline ${formatMoney(s.current.pipeline)} (${change(s.current.pipeline, s.previous.pipeline)})`,
    `• Blended CAC ${formatMoney(s.current.cac)} (target ${formatMoney(TARGET_CAC)})`,
    `• Blended ROAS ${s.current.roas.toFixed(1)}x (target ${TARGET_ROAS.toFixed(1)}x)`,
  ];
  for (const a of alerts) {
    lines.push(`• Alert: ${a.name} cost per lead is ${formatPercent(a.change)} vs its 7-day average`);
  }
  if (!alerts.length) lines.push('• No anomalies flagged');
  return lines.join('\n');
}
