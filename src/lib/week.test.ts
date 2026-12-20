import { describe, expect, it } from "vitest";
import { addDays, formatWeek, mondayOf } from "./week";

describe("visit weeks", () => {
  it("groups Sunday with the previous Monday, not the next one", () => {
    expect(mondayOf("2026-12-20")).toBe("2026-12-14");
    expect(mondayOf("2026-12-14")).toBe("2026-12-14");
  });
  it("navigates seven days at a time and labels Monday to Sunday", () => {
    expect(addDays("2026-12-14", -7)).toBe("2026-12-07");
    expect(formatWeek("2026-12-14")).toBe("14 Dec – 20 Dec 2026");
  });
});
