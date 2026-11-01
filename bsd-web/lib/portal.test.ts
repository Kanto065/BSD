import { describe, expect, it } from "vitest";
import { FAQ, HELP_CARDS, HERO, PILLS, groupByDay, journeyFor, progressPercent, visibleCounters, whatsappUrl } from "./portal";

describe("portal content and helpers", () => {
  it("keeps the client's hero strings", () => {
    expect(HERO.h1).toBe("Start Your New Life in South Wales with Confidence");
    expect(HERO.pill).toBe("BAYCONNECT STUDENT & NEWCOMER PORTAL | SA1-SA34");
    expect(HELP_CARDS).toHaveLength(6);
    expect(PILLS.map((p) => p.label)).toHaveLength(7);
  });
  it("answers only the bank account question", () => {
    expect(FAQ.items).toHaveLength(6);
    expect(FAQ.items.filter((i) => !i.a.startsWith("Answer to be added"))).toHaveLength(1);
  });
  it("picks the student journey for students only", () => {
    expect(journeyFor("STUDENT")[0]).toBe("🎓 Study");
    expect(journeyFor("gateway")[0]).toBe("✈️ Arrive");
  });
  it("hides counters below the floor but keeps the coverage tile", () => {
    expect(visibleCounters(null)).toEqual([{ label: "Full Area Coverage", value: "SA1 – SA34" }]);
    const t = visibleCounters({ guidesViewed: 1200, newcomersSupported: null, studentSettlements: null, mentorRequestsCompleted: 14 });
    expect(t.map((x) => x.label)).toEqual(["Settlement Guides Viewed", "Mentor Requests Completed", "Full Area Coverage"]);
  });
  it("groups by day and computes progress", () => {
    expect(groupByDay([{ day: 2 }, { day: 1 }, { day: 2 }]).map((g) => [g.day, g.items.length])).toEqual([[1, 1], [2, 2]]);
    expect(progressPercent(1, 3)).toBe(33);
    expect(progressPercent(0, 0)).toBe(0);
  });
  it("builds a wa.me link with the encoded text", () => {
    expect(whatsappUrl("Hi #1", "+44 7700 900123")).toBe("https://wa.me/447700900123?text=Hi%20%231");
  });
});
