import { describe, it, expect } from "vitest";
import { capPreview, mergeDays, progressLine, readDays, searchTravel, writeDays } from "./travel";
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
