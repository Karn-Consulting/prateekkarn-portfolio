import { describe, expect, it } from "vitest";
import { lookupLocation, visitorIP } from "./location";

const ipquery = (body: unknown) => new Response(JSON.stringify(body));

describe("visitor location", () => {
  it("trusts only a public browser-resolved IP", () => {
    expect(visitorIP("8.8.8.8")).toBe("8.8.8.8");
    expect(visitorIP()).toBeNull();
    expect(visitorIP("not-an-ip")).toBeNull();
    expect(visitorIP("192.168.1.1")).toBeNull();
  });

  it("labels a residential address as human", async () => {
    const mock = (async () => ipquery({
      location: { country: "India", city: "Mumbai" },
      risk: { is_datacenter: false, is_vpn: false, is_proxy: false, is_tor: false },
    })) as typeof fetch;
    expect(await lookupLocation("2405:200:160b:1701::8", mock))
      .toEqual({ country: "India", city: "Mumbai", trafficType: "human" });
  });

  it("labels a datacentre address as datacenter", async () => {
    const mock = (async () => ipquery({
      location: { country: "United Kingdom", city: "London" },
      risk: { is_datacenter: true, is_vpn: false, is_proxy: false, is_tor: false },
    })) as typeof fetch;
    expect(await lookupLocation("85.210.240.79", mock))
      .toEqual({ country: "United Kingdom", city: "London", trafficType: "datacenter" });
  });

  it("labels a proxy or VPN address as vpn", async () => {
    const mock = (async () => ipquery({
      location: { country: "Germany", city: "Frankfurt" },
      risk: { is_datacenter: false, is_vpn: true, is_proxy: false, is_tor: false },
    })) as typeof fetch;
    expect(await lookupLocation("8.8.8.8", mock))
      .toEqual({ country: "Germany", city: "Frankfurt", trafficType: "vpn" });
  });

  it("falls back to a location-only service as unknown", async () => {
    let n = 0;
    const mock = (async () => ++n === 1
      ? new Response("x", { status: 429 })
      : new Response(JSON.stringify({ success: true, country: "India", city: "Delhi" }))) as typeof fetch;
    expect(await lookupLocation("8.8.8.8", mock))
      .toEqual({ country: "India", city: "Delhi", trafficType: "unknown" });
  });

  it("returns empty when all services fail", async () => {
    const mock = (async () => new Response("x", { status: 500 })) as typeof fetch;
    expect(await lookupLocation("8.8.8.8", mock))
      .toEqual({ country: null, city: null, trafficType: "unknown" });
  });
});
