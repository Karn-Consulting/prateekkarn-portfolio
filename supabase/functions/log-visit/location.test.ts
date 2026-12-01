import { describe, expect, test } from "bun:test";
import { lookupLocation, visitorIP } from "./location";

describe("visitor location", () => {
  test("uses browser IP instead of Cloudflare proxy IP", () => {
    const headers = new Headers({ "cf-connecting-ip": "2a06:98c0:3600::103" });
    expect(visitorIP(headers, "8.8.8.8")).toBe("8.8.8.8");
    expect(visitorIP(headers)).toBeNull();
  });
  test("country and city are resolved without Cloudflare location headers", async () => {
    const mock = (async (url: string | URL | Request) => {
      expect(String(url)).toBe("https://ipapi.co/8.8.8.8/json/");
      return Response.json({ country_name: "United States", city: "Mountain View" });
    }) as typeof fetch;
    expect(await lookupLocation("8.8.8.8", mock)).toEqual({ country: "United States", city: "Mountain View" });
  });
  test("does not invent a location when the provider fails", async () => {
    const mock = (async () => Response.json({ error: true }, { status: 429 })) as typeof fetch;
    expect(await lookupLocation("8.8.8.8", mock)).toEqual({ country: null, city: null });
  });
  test("rejects malformed and private browser addresses", () => {
    expect(visitorIP(new Headers(), "not-an-ip")).toBeNull();
    expect(visitorIP(new Headers(), "192.168.1.1")).toBeNull();
  });
});