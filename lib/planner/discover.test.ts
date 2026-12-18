import { describe, expect, it } from "vitest";
import { pickCandidates, selectorMatcher, distanceKm, toOverpass } from "./discover";
import { NEEDS } from "./market";
import { defaultBrief } from "./generate";

describe("selectorMatcher", () => {
  it("handles equality, regex and case-insensitive regex", () => {
    expect(selectorMatcher('nwr["shop"="florist"]')({ shop: "florist" })).toBe(true);
    expect(selectorMatcher('nwr["shop"~"^(wedding|bridal)$"]')({ shop: "bridal" })).toBe(true);
    expect(selectorMatcher('nwr["shop"~"^(wedding|bridal)$"]')({ shop: "bridalwear" })).toBe(false);
    const m = selectorMatcher('nwr["amenity"="restaurant"]["name"~"(?i)tiệc|wedding"]');
    expect(m({ amenity: "restaurant", name: "Sample WEDDING Hall" })).toBe(true);
    expect(m({ amenity: "restaurant", name: "Sample Noodle" })).toBe(false);
  });
});

describe("toOverpass", () => {
  it("rewrites case-insensitive regex for Overpass QL", () => {
    expect(toOverpass('nwr["amenity"="restaurant"]["name"~"(?i)tiệc|wedding"]')).toBe('nwr["amenity"="restaurant"]["name"~"tiệc|wedding",i]');
    expect(toOverpass('nwr["shop"~"^(wedding|bridal)$"]')).toBe('nwr["shop"~"^(wedding|bridal)$"]');
  });
});

describe("pickCandidates", () => {
  const center = { lat: 10, lon: 106 };
  const needs = NEEDS.filter((n) => ["vn-venue", "vn-decor", "vn-photo"].includes(n.key));
  const el = (id: number, tags: Record<string, string>, dLat = 0) => ({ type: "node", id, lat: 10 + dLat, lon: 106, tags });

  it("classifies, prefers contactable and nearby places, and caps per need", () => {
    const out = pickCandidates([
      el(1, { amenity: "events_venue", name: "Venue A" }, 0.01),
      el(2, { amenity: "events_venue", name: "Venue B", phone: "+84 000" }, 0.03),
      el(3, { amenity: "events_venue", name: "Venue C" }, 0.2),
      el(4, { amenity: "events_venue", name: "Venue D" }, 0.3),
      el(5, { shop: "florist", name: "Florist A", website: "example.org" }),
      el(6, { shop: "florist" }), // no name: skipped
      el(7, { craft: "photographer", name: "Studio A" }),
      el(8, { shop: "bakery", name: "Bakery" }), // not a need
    ], needs, center, 3);
    const venues = out.filter((v) => v.need === "vn-venue");
    expect(venues.map((v) => v.name)).toEqual(["Venue B", "Venue A", "Venue C"]);
    expect(out.find((v) => v.need === "vn-decor")?.website).toBe("example.org");
    expect(out.some((v) => v.name === "Bakery")).toBe(false);
    expect(out.every((v) => v.auto && v.source === "osm" && v.mapUrl?.startsWith("https://www.openstreetmap.org/node/"))).toBe(true);
  });

  it("adds a segment estimate when the brief is given (palace > plain)", () => {
    const b = { ...defaultBrief(), guestsBride: 50, guestsGroom: 50 };
    const out = pickCandidates([
      el(1, { amenity: "events_venue", name: "Sample Grand Palace", brand: "X" }, 0.01),
      el(2, { amenity: "events_venue", name: "Sample Hall" }, 0.08),
    ], needs, center, 10, b);
    const [palace, hall] = ["Sample Grand Palace", "Sample Hall"].map((n) => out.find((v) => v.name === n)!);
    expect(palace.segment).toBe("high");
    expect(palace.estimate!).toBeGreaterThan(hall.estimate!);
    expect(hall.estimate!).toBeGreaterThanOrEqual(350_000 * 100);
    expect(palace.estimate!).toBeLessThanOrEqual(900_000 * 100);
  });

  it("computes distance in km", () => {
    expect(Math.round(distanceKm({ lat: 0, lon: 0 }, { lat: 1, lon: 0 }))).toBe(111);
  });
});
