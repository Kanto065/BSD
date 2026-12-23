import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { filterQuery, readFilters, rideHref } from "./events";
import { JOURNEY, JOURNEY_HREFS } from "./jobs-api";
import { JOB_GUIDES } from "./jobs-guides";
import { readTrip } from "./travel";
import { FEATURED_GUIDES, feedArea, guideLinks } from "./voice-api";

describe("documents 8 to 10", () => {
  it("carries an event's London time and place to the ride board and back", () => {
    const href = rideHref({ startsAt: "2026-07-01T17:30:00.000Z", venueName: "Brangwyn Hall", postcode: "SA1 4PE" });
    const sp = Object.fromEntries(new URLSearchParams(href.split("?")[1]));
    expect(readTrip(sp)).toEqual({ at: "2026-07-01T18:30", place: "Brangwyn Hall (SA1 4PE)" });
    expect(readTrip({ at: "tomorrow", place: "x" })).toBeUndefined();
    expect(readTrip({ at: ["a"], place: "x" })).toBeUndefined();
  });
  it("keeps the map view in the address", () => {
    expect(filterQuery(readFilters({ view: "map" }))).toBe("?view=map");
    expect(readFilters({ view: "globe" }).view).toBe("grid");
  });
  it("accepts one area or the Carmarthenshire range", () => {
    expect([feedArea("sa1"), feedArea("SA14-SA34"), feedArea("SA1-SA9"), feedArea(undefined)]).toEqual(["SA1", "SA14-SA34", undefined, undefined]);
  });
  it("opens the portal guide once one with the same title is published", () => {
    expect(guideLinks([])[0]!.href).toBe(FEATURED_GUIDES[0].href);
    expect(guideLinks([{ slug: "gp", title: FEATURED_GUIDES[0].title.toUpperCase() }])[0]!.href).toBe("/portal/guides/gp");
  });
  it("gives every journey step a link and every guide its own address", () => {
    expect(JOURNEY_HREFS).toHaveLength(JOURNEY.steps.length);
    expect(new Set(JOB_GUIDES.map((g) => g.slug)).size).toBe(JOB_GUIDES.length);
  });
  // React error 418: the server and the browser must render the same thing first.
  it("never reads window or the clock while rendering a Voice component", () => {
    for (const f of readdirSync("components/voice")) {
      const s = readFileSync(`components/voice/${f}`, "utf8");
      expect(s, f).not.toMatch(/typeof window|\{timeAgo\(/);
    }
  });
});
