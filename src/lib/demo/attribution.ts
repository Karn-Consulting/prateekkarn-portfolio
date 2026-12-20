// Sample journeys and credit rules for the Attribution Simulator demo.
// Every figure here is synthetic; none of it is client data.

export type ChannelId =
  | 'youtube' | 'linkedin' | 'meta_prospecting' | 'nonbrand_search' | 'meta_retargeting' | 'brand_search';

export interface Channel {
  id: ChannelId;
  name: string;
  funnel: 'Upper funnel' | 'Mid funnel' | 'Lower funnel';
  spend: number;
}

export const CHANNELS: Channel[] = [
  { id: 'youtube', name: 'YouTube', funnel: 'Upper funnel', spend: 10000 },
  { id: 'linkedin', name: 'LinkedIn', funnel: 'Upper funnel', spend: 16000 },
  { id: 'meta_prospecting', name: 'Meta Prospecting', funnel: 'Upper funnel', spend: 38000 },
  { id: 'nonbrand_search', name: 'Non-Brand Search', funnel: 'Mid funnel', spend: 26000 },
  { id: 'meta_retargeting', name: 'Meta Retargeting', funnel: 'Lower funnel', spend: 16000 },
  { id: 'brand_search', name: 'Brand Search', funnel: 'Lower funnel', spend: 14000 },
];

export interface Touch {
  channel: ChannelId;
  /** Days between this touch and the conversion. */
  daysBefore: number;
}

export interface Journey {
  id: string;
  touches: Touch[];
  conversions: number;
}

const t = (channel: ChannelId, daysBefore: number): Touch => ({ channel, daysBefore });

export const JOURNEYS: Journey[] = [
  { id: 'j1', conversions: 210, touches: [t('meta_prospecting', 9), t('meta_retargeting', 1)] },
  { id: 'j2', conversions: 170, touches: [t('youtube', 21), t('meta_prospecting', 12), t('brand_search', 0)] },
  { id: 'j3', conversions: 130, touches: [t('nonbrand_search', 0)] },
  { id: 'j4', conversions: 120, touches: [t('meta_prospecting', 18), t('nonbrand_search', 10), t('meta_retargeting', 3), t('brand_search', 0)] },
  { id: 'j5', conversions: 90, touches: [t('linkedin', 25), t('nonbrand_search', 8), t('brand_search', 0)] },
  { id: 'j6', conversions: 80, touches: [t('youtube', 16), t('meta_retargeting', 4), t('brand_search', 1)] },
  { id: 'j7', conversions: 70, touches: [t('linkedin', 14), t('meta_retargeting', 2)] },
  { id: 'j8', conversions: 50, touches: [t('brand_search', 0)] },
  { id: 'j9', conversions: 40, touches: [t('meta_prospecting', 0)] },
  { id: 'j10', conversions: 40, touches: [t('linkedin', 6), t('linkedin', 0)] },
];

export const VALUE_PER_CONVERSION = 400;

export type ModelId = 'last_click' | 'first_click' | 'linear' | 'time_decay' | 'position_based';

export const MODELS: { id: ModelId; name: string; description: string }[] = [
  { id: 'last_click', name: 'Last click', description: 'All credit goes to the final touch before the conversion.' },
  { id: 'first_click', name: 'First click', description: 'All credit goes to the touch that started the journey.' },
  { id: 'linear', name: 'Linear', description: 'Every touch in the journey shares the credit equally.' },
  { id: 'time_decay', name: 'Time decay', description: 'Touches closer to the conversion earn more; credit halves every half-life.' },
  { id: 'position_based', name: 'Position-based', description: '40% to the first touch, 40% to the last, 20% shared by the middle.' },
];

export const DEFAULT_HALF_LIFE = 7;

/** Share of one conversion each touch earns under a model; the shares always add up to 1. */
export function creditWeights(touches: Touch[], model: ModelId, halfLife = DEFAULT_HALF_LIFE): number[] {
  const n = touches.length;
  if (n === 1) return [1];
  switch (model) {
    case 'last_click':
      return touches.map((_, i) => (i === n - 1 ? 1 : 0));
    case 'first_click':
      return touches.map((_, i) => (i === 0 ? 1 : 0));
    case 'linear':
      return touches.map(() => 1 / n);
    case 'time_decay': {
      const raw = touches.map((x) => Math.pow(2, -x.daysBefore / halfLife));
      const sum = raw.reduce((a, b) => a + b, 0);
      return raw.map((w) => w / sum);
    }
    case 'position_based':
      if (n === 2) return [0.5, 0.5];
      return touches.map((_, i) => (i === 0 || i === n - 1 ? 0.4 : 0.2 / (n - 2)));
  }
}

export interface ChannelResult extends Channel {
  conversions: number;
  revenue: number;
  roas: number;
  cac: number;
}

export function channelResults(model: ModelId, halfLife = DEFAULT_HALF_LIFE): ChannelResult[] {
  const credit = Object.fromEntries(CHANNELS.map((c) => [c.id, 0])) as Record<ChannelId, number>;
  for (const j of JOURNEYS) {
    const weights = creditWeights(j.touches, model, halfLife);
    j.touches.forEach((touch, i) => {
      credit[touch.channel] += weights[i] * j.conversions;
    });
  }
  return CHANNELS.map((c) => {
    const conversions = credit[c.id];
    const revenue = conversions * VALUE_PER_CONVERSION;
    return { ...c, conversions, revenue, roas: revenue / c.spend, cac: conversions ? c.spend / conversions : Infinity };
  });
}

export interface BudgetLine {
  id: ChannelId;
  name: string;
  current: number;
  suggested: number;
}

/**
 * Suggested budgets: each channel lands halfway between its share of today's spend
 * and its share of credited revenue, so the total stays the same.
 */
export function reallocate(results: ChannelResult[]): BudgetLine[] {
  const total = results.reduce((s, r) => s + r.spend, 0);
  const revenue = results.reduce((s, r) => s + r.revenue, 0);
  return results.map((r) => ({
    id: r.id,
    name: r.name,
    current: r.spend,
    suggested: total * (0.5 * (r.spend / total) + 0.5 * (r.revenue / revenue)),
  }));
}

/** Share of the total budget that sits in a different channel between two plans. */
export function budgetMoved(a: number[], b: number[]): number {
  const total = a.reduce((s, v) => s + v, 0);
  return a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0) / 2 / total;
}
