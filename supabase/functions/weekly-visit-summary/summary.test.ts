import { describe, expect, it } from "vitest";
import { buildInput, hasVisits, parseSummary, SUMMARY_FIELDS } from "./summary";

const full = Object.fromEntries(SUMMARY_FIELDS.map((k) => [k, `${k} text`]));

describe("weekly visit summary", () => {
  it("is only written for a week that has visits", () => {
    expect(hasVisits({ totals: { page_views: 45 } })).toBe(true);
    expect(hasVisits({ totals: { page_views: 0 } })).toBe(false);
    expect(hasVisits(null)).toBe(false);
  });

  it("accepts a summary only when every section is filled in", () => {
    expect(parseSummary(JSON.stringify(full))).toEqual(full);
    expect(parseSummary(JSON.stringify({ ...full, locations: "  " }))).toBeNull();
    const { referral_sources: _dropped, ...partial } = full;
    expect(parseSummary(JSON.stringify(partial))).toBeNull();
    expect(parseSummary("not json")).toBeNull();
  });

  it("sends the model only the aggregated numbers it is given", () => {
    const stats = { totals: { page_views: 3 }, human_locations: [{ label: "Hyderabad, India", page_views: 3, visitors: 1 }] };
    expect(buildInput(stats)).toBe(`Weekly visit numbers (JSON):\n${JSON.stringify(stats)}`);
  });
});
