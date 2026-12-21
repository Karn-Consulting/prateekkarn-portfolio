import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { scheduleVisit } from "./visitLog";

const never = new Promise<string | undefined>(() => {});

describe("scheduleVisit", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("saves the visit with the address when it arrives in time", async () => {
    const send = vi.fn();
    scheduleVisit({ address: Promise.resolve("49.36.0.1"), waitMs: 2500, send });
    await vi.advanceTimersByTimeAsync(0);
    expect(send).toHaveBeenCalledExactlyOnceWith("49.36.0.1");
  });

  it("still saves the visit when the address lookup is slow", async () => {
    const send = vi.fn();
    scheduleVisit({ address: never, waitMs: 2500, send });
    await vi.advanceTimersByTimeAsync(2499);
    expect(send).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(send).toHaveBeenCalledExactlyOnceWith(undefined);
  });

  it("saves the visit at once when the visitor leaves early", () => {
    const send = vi.fn();
    const flush = scheduleVisit({ address: never, waitMs: 2500, send });
    flush();
    expect(send).toHaveBeenCalledExactlyOnceWith(undefined);
  });

  it("never saves the same visit twice", async () => {
    const send = vi.fn();
    let arrive: (ip: string) => void = () => {};
    const address = new Promise<string | undefined>((r) => { arrive = r; });
    const flush = scheduleVisit({ address, waitMs: 2500, send });
    await vi.advanceTimersByTimeAsync(2500);
    arrive("49.36.0.1");
    await vi.advanceTimersByTimeAsync(0);
    flush();
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("saves the visit when the address lookup fails", async () => {
    const send = vi.fn();
    scheduleVisit({ address: Promise.reject(new Error("blocked")), waitMs: 2500, send });
    await vi.advanceTimersByTimeAsync(0);
    expect(send).toHaveBeenCalledExactlyOnceWith(undefined);
  });
});
