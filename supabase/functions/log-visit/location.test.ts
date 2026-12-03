import { describe, expect, it } from "vitest";
import { lookupLocation, visitorIP } from "./location";

describe("visitor location", () => {
  it("trusts only a public browser-resolved IP", () => {
    expect(visitorIP("8.8.8.8")).toBe("8.8.8.8");
    expect(visitorIP()).toBeNull();
    expect(visitorIP("not-an-ip")).toBeNull();
    expect(visitorIP("192.168.1.1")).toBeNull();
  });
  it("reads location from the first service", async () => {
    const mock = (async () => new Response(JSON.stringify({ success: true, country: "India", city: "Delhi" }))) as typeof fetch;
    expect(await lookupLocation("8.8.8.8", mock)).toEqual({ country: "India", city: "Delhi" });
  });
  it("falls back to the second service", async () => {
    let n = 0;
    const mock = (async () => ++n === 1 ? new Response("x", { status: 429 })
      : new Response(JSON.stringify({ country_name: "United States", city: "Mountain View" }))) as typeof fetch;
    expect(await lookupLocation("8.8.8.8", mock)).toEqual({ country: "United States", city: "Mountain View" });
  });
  it("returns empty when all fail", async () => {
    const mock = (async () => new Response("x", { status: 500 })) as typeof fetch;
    expect(await lookupLocation("8.8.8.8", mock)).toEqual({ country: null, city: null });
  });
});
