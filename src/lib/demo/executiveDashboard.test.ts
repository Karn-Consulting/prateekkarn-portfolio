import { describe, expect, it } from 'vitest';
import { detectAnomalies, statusFor, summarize } from './executiveDashboard';

describe('executive dashboard sample data', () => {
  it('matches the case study totals for the last 30 days', () => {
    const s = summarize(30, 'all');
    expect(Math.round(s.current.spend)).toBe(127000);
    expect(Math.round(s.current.leads)).toBe(1087);
    expect(Math.round(s.budgetUsed * 100)).toBe(94);
    expect(s.current.roas).toBeCloseTo(3.2, 1);
    expect(Math.round(s.current.cac)).toBe(423);
  });

  it('drills down to one channel', () => {
    const s = summarize(30, 'youtube');
    expect(Math.round(s.current.spend)).toBe(7000);
    expect(Math.round(s.current.leads)).toBe(43);
  });

  it('applies the traffic-light rule against the target cost per lead', () => {
    expect(statusFor(105, 100)).toBe('on_track');
    expect(statusFor(120, 100)).toBe('watch');
    expect(statusFor(121, 100)).toBe('action');
  });

  it('flags only the channel whose cost per lead spiked', () => {
    const alerts = detectAnomalies();
    expect(alerts.map((a) => a.channel)).toEqual(['youtube']);
    expect(alerts[0].change).toBeGreaterThan(0.15);
  });
});
