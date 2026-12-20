import { describe, expect, it } from 'vitest';
import { JOURNEYS, MODELS, budgetMoved, channelResults, creditWeights, reallocate } from './attribution';

const three = [
  { channel: 'youtube' as const, daysBefore: 14 },
  { channel: 'meta_prospecting' as const, daysBefore: 7 },
  { channel: 'brand_search' as const, daysBefore: 0 },
];

describe('attribution credit rules', () => {
  it('last click gives everything to the final touch', () => {
    expect(creditWeights(three, 'last_click')).toEqual([0, 0, 1]);
  });

  it('first click gives everything to the first touch', () => {
    expect(creditWeights(three, 'first_click')).toEqual([1, 0, 0]);
  });

  it('linear splits credit equally', () => {
    expect(creditWeights(three, 'linear')).toEqual([1 / 3, 1 / 3, 1 / 3]);
  });

  it('position-based gives 40% first, 40% last, 20% to the middle', () => {
    expect(creditWeights(three, 'position_based')).toEqual([0.4, 0.2, 0.4]);
    expect(creditWeights(three.slice(0, 2), 'position_based')).toEqual([0.5, 0.5]);
  });

  it('time decay halves credit every half-life', () => {
    const w = creditWeights(three, 'time_decay', 7);
    expect(w[2] / w[1]).toBeCloseTo(2);
    expect(w[1] / w[0]).toBeCloseTo(2);
  });

  it('a single-touch journey always earns full credit', () => {
    for (const m of MODELS) expect(creditWeights(three.slice(0, 1), m.id)).toEqual([1]);
  });

  it('every model hands out exactly the conversions that happened', () => {
    const total = JOURNEYS.reduce((s, j) => s + j.conversions, 0);
    for (const m of MODELS) {
      const credited = channelResults(m.id).reduce((s, r) => s + r.conversions, 0);
      expect(credited).toBeCloseTo(total);
    }
  });
});

describe('budget suggestion', () => {
  it('keeps the total budget unchanged', () => {
    const results = channelResults('linear');
    const plan = reallocate(results);
    const total = results.reduce((s, r) => s + r.spend, 0);
    expect(plan.reduce((s, p) => s + p.suggested, 0)).toBeCloseTo(total);
  });

  it('puts each channel halfway between its spend share and its credited revenue share', () => {
    const plan = reallocate([
      { id: 'youtube', name: 'A', funnel: 'Upper funnel', spend: 50, conversions: 0, revenue: 300, roas: 6, cac: 0 },
      { id: 'linkedin', name: 'B', funnel: 'Upper funnel', spend: 50, conversions: 0, revenue: 100, roas: 2, cac: 0 },
    ]);
    expect(plan.map((p) => p.suggested)).toEqual([62.5, 37.5]);
  });

  it('measures how much budget differs between two plans', () => {
    expect(budgetMoved([50, 50], [50, 50])).toBe(0);
    expect(budgetMoved([60, 40], [40, 60])).toBeCloseTo(0.2);
  });
});
