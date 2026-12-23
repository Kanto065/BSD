import { describe, it, expect } from "vitest";
import { FALLBACK_SETTINGS, capPreview, readRideFilters, rideEnds, routesFor, type TransitRoute, mergeDays, progressLine, readDays, searchTravel, writeDays } from "./travel";
import { LEGAL_HUB, TERMS_HUB, GOVERNANCE_HUB } from "./legal";

const mem = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
};

describe("travel helpers", () => {
  it("previews the cost cap the way the server does", () => {
    expect(capPreview(190, 0, 3, 45)).toBe(2850);
    expect(capPreview(190, 0, 4, 45)).toBe(2137);
    expect(capPreview(190, 0, 0, 45)).toBe(0);
  });
  it("finds guides by plain keyword, including Banglish words", () => {
    expect(searchTravel("Heathrow theke Swansea bus kothay pabo").map((r) => r.label)).toContain("Airport transit and coaches");
    expect(searchTravel("nvr form")[0]?.href).toBe("#bangladesh");
    expect(searchTravel("zzz")).toEqual([]);
  });
  it("limits hits to the chosen pill and counts open rides", () => {
    expect(searchTravel("heathrow", "ride", { LHR_T5: 2, LHR_T2_3: 1 }).map((h) => h.status)).toEqual(["3 Rides Available"]);
    expect(searchTravel("nvr", "wales")).toEqual([]);
  });
  it("reads ride filters from the address and drops what it does not know", () => {
    expect(readRideFilters({ to: "LHR_T5", zone: "zone-2", area: "uplands", dir: "in", verified: "true" })).toEqual({ to: "LHR_T5", zone: "SA2", region: "zone-2", dir: "in", verified: true });
    expect(readRideFilters({ to: "MARS", zone: "x", district: "CF10", dir: ["in"] })).toEqual({ to: "", zone: "", region: "", dir: "", verified: false });
    expect(rideEnds({ inbound: true, originZone: "SA1", destinationName: "Cardiff Central" })).toEqual(["Cardiff Central", "SA1"]);
  });
  it("matches timetables to the airport chips", () => {
    const r = (origin: string, destination: string) => ({ origin, destination }) as TransitRoute;
    const list = [r("Swansea Central (SA1)", "London Heathrow Airport (T2, T3, T5)"), r("Swansea (SA1)", "Bristol Airport")];
    expect(routesFor(list, 0, "LHR_T5")).toEqual([list[0]]);
    expect(routesFor(list, 0, "CWL")).toEqual([]);
    expect(routesFor(list, 0, "")).toHaveLength(2);
    expect(FALLBACK_SETTINGS.destinations.length).toBe(7);
  });
  it("keeps checklist ticks in storage and merges account ticks", () => {
    const s = mem();
    writeDays([3, 1], s);
    expect(readDays(s)).toEqual([1, 3]);
    expect(mergeDays([1, 3], [3, 7])).toEqual([1, 3, 7]);
    expect(readDays({ getItem: () => "not json" })).toEqual([]);
    expect(progressLine(2)).toBe("Your Onboarding Progress: 2 / 7 Days Completed (29%)");
  });
});

describe("policy hubs", () => {
  it("have the sections the document names and no em dashes", () => {
    expect(LEGAL_HUB.sections.map((s) => s.id)).toEqual(["terms", "gdpr", "cookies", "disclaimer"]);
    expect(TERMS_HUB.sections.map((s) => s.id)).toEqual(["marketplace", "housing", "ride", "pass", "events", "ticketing"]);
    expect(GOVERNANCE_HUB.sections.map((s) => s.id)).toContain("safeguarding");
    for (const h of [LEGAL_HUB, TERMS_HUB, GOVERNANCE_HUB]) expect(JSON.stringify(h)).not.toContain("\u2014");
  });
});
