import { describe, it, expect } from "vitest";
import { checkPay, currentRates, parseRates, rateFor, type NmwRate } from "../src/common/nmw.js";
import { isTermWeek, londonDate, londonWeek, weekStatus, workedAtForDate } from "../src/common/ukvi.js";

const at = (iso: string) => new Date(iso);
const e = (iso: string, hours: number) => ({ workedAt: at(iso), hours });
const terms = [{ startsOn: "2026-09-21", endsOn: "2026-12-18" }];
// Wed 14 Oct 2026, BST. Week is Mon 12 Oct to Sun 18 Oct.
const NOW = at("2026-10-14T10:00:00Z");
const student = (entries: ReturnType<typeof e>[], now = NOW, t = terms) => weekStatus({ now, entries, terms: t, isStudent: true });

describe("londonWeek", () => {
  it("runs Monday 00:00 to the next Monday 00:00 London time (BST week)", () => {
    const w = londonWeek(NOW);
    expect(w.mondayDate).toBe("2026-10-12");
    expect(w.sundayDate).toBe("2026-10-18");
    expect(w.start.toISOString()).toBe("2026-10-11T23:00:00.000Z");
    expect(w.end.toISOString()).toBe("2026-10-18T23:00:00.000Z");
  });
  it("puts Sunday 23:59 London in this week and Monday 00:00 in the next", () => {
    expect(londonWeek(at("2026-10-18T22:59:59Z")).mondayDate).toBe("2026-10-12");
    expect(londonWeek(at("2026-10-18T23:00:00Z")).mondayDate).toBe("2026-10-19");
    expect(londonWeek(at("2026-10-11T22:59:59Z")).mondayDate).toBe("2026-10-05");
    expect(londonWeek(at("2026-10-11T23:00:00Z")).mondayDate).toBe("2026-10-12");
  });
  it("is 167 hours long in the spring clock-change week", () => {
    const w = londonWeek(at("2026-03-26T12:00:00Z"));
    expect(w.mondayDate).toBe("2026-03-23");
    expect(w.start.toISOString()).toBe("2026-03-23T00:00:00.000Z");
    expect(w.end.toISOString()).toBe("2026-03-29T23:00:00.000Z");
    expect((w.end.getTime() - w.start.getTime()) / 3_600_000).toBe(167);
  });
  it("is 169 hours long in the autumn clock-change week", () => {
    const w = londonWeek(at("2026-10-22T12:00:00Z"));
    expect(w.mondayDate).toBe("2026-10-19");
    expect(w.start.toISOString()).toBe("2026-10-18T23:00:00.000Z");
    expect(w.end.toISOString()).toBe("2026-10-26T00:00:00.000Z");
    expect((w.end.getTime() - w.start.getTime()) / 3_600_000).toBe(169);
  });
  it("handles the Sunday of the clock change itself", () => {
    expect(londonWeek(at("2026-10-25T12:00:00Z")).mondayDate).toBe("2026-10-19");
    expect(londonWeek(at("2026-03-29T00:30:00Z")).mondayDate).toBe("2026-03-23");
    expect(londonWeek(at("2026-03-29T23:30:00Z")).mondayDate).toBe("2026-03-30"); // already Monday 00:30 BST
  });
  it("uses the London date, not the UTC date", () => {
    expect(londonDate(at("2026-07-01T23:30:00Z"))).toBe("2026-07-02");
    expect(londonDate(at("2026-01-01T23:30:00Z"))).toBe("2026-01-01");
  });
  it("stores a picked day at London midday", () => {
    expect(workedAtForDate("2026-07-01").toISOString()).toBe("2026-07-01T11:00:00.000Z");
    expect(workedAtForDate("2026-01-05").toISOString()).toBe("2026-01-05T12:00:00.000Z");
  });
});

describe("weekStatus thresholds (student, term time)", () => {
  it("is SAFE with no hours", () => {
    const s = student([]);
    expect(s).toMatchObject({ status: "SAFE", hours: 0, remaining: 20, termTime: true, tracked: true });
  });
  it("is SAFE just under 17 and AMBER at exactly 17", () => {
    expect(student([e("2026-10-13T10:00:00Z", 16.99)]).status).toBe("SAFE");
    expect(student([e("2026-10-13T10:00:00Z", 17)]).status).toBe("AMBER");
  });
  it("is AMBER just under 19.5 and LOCKED at exactly 19.5", () => {
    expect(student([e("2026-10-13T10:00:00Z", 19.49)]).status).toBe("AMBER");
    expect(student([e("2026-10-13T10:00:00Z", 19.5)])).toMatchObject({ status: "LOCKED", remaining: 0.5 });
  });
  it("stays LOCKED over 20 and never reports negative remaining", () => {
    expect(student([e("2026-10-13T10:00:00Z", 24)])).toMatchObject({ status: "LOCKED", remaining: 0 });
  });
  it("adds several entries (quarter hours)", () => {
    const s = student([e("2026-10-12T10:00:00Z", 8.25), e("2026-10-14T10:00:00Z", 8.25), e("2026-10-16T10:00:00Z", 3)]);
    expect(s).toMatchObject({ hours: 19.5, status: "LOCKED" });
  });
  it("counts Monday 00:00 London as this week and Sunday 23:59 London as this week", () => {
    expect(student([e("2026-10-11T23:00:00Z", 10)]).hours).toBe(10); // Mon 00:00 BST
    expect(student([e("2026-10-18T22:59:00Z", 5)]).hours).toBe(5); // Sun 23:59 BST
  });
  it("does not count the minute before Monday or the minute after Sunday", () => {
    expect(student([e("2026-10-11T22:59:00Z", 10)]).hours).toBe(0); // Sun 23:59 BST, previous week
    expect(student([e("2026-10-18T23:00:00Z", 10)]).hours).toBe(0); // next Monday 00:00 BST
  });
  it("ignores last week and next week entries", () => {
    expect(student([e("2026-10-06T10:00:00Z", 19.5), e("2026-10-20T10:00:00Z", 19.5)])).toMatchObject({ hours: 0, status: "SAFE" });
  });
});

describe("weekStatus who and when the rules apply", () => {
  const heavy = [e("2026-10-13T10:00:00Z", 20)];
  it("never limits a member without the STUDENT badge", () => {
    const s = weekStatus({ now: NOW, entries: heavy, terms, isStudent: false });
    expect(s).toMatchObject({ status: "SAFE", hours: 20, tracked: false });
  });
  it("does not limit a vacation week", () => {
    const vacation = at("2027-01-13T10:00:00Z");
    const s = student([e("2027-01-12T10:00:00Z", 30)], vacation);
    expect(s).toMatchObject({ status: "SAFE", termTime: false, hours: 30 });
  });
  it("limits a week that only partly overlaps term", () => {
    // Term ends Fri 18 Dec 2026, so the week of Mon 14 Dec is term time and the week of Mon 21 Dec is not.
    expect(isTermWeek({ mondayDate: "2026-12-14", sundayDate: "2026-12-20" }, terms)).toBe(true);
    expect(isTermWeek({ mondayDate: "2026-12-21", sundayDate: "2026-12-27" }, terms)).toBe(false);
    expect(isTermWeek({ mondayDate: "2026-09-14", sundayDate: "2026-09-20" }, terms)).toBe(false);
    expect(isTermWeek({ mondayDate: "2026-09-14", sundayDate: "2026-09-27" }, terms)).toBe(true);
  });
  it("treats every week as term time when no term dates are set (safe side)", () => {
    const s = student(heavy, at("2027-01-13T10:00:00Z"), []);
    expect(s.termTime).toBe(true);
    expect(student([e("2027-01-12T10:00:00Z", 20)], at("2027-01-13T10:00:00Z"), []).status).toBe("LOCKED");
  });
});

describe("weekStatus in clock-change weeks", () => {
  it("counts Monday 00:00 GMT and Sunday 23:59 BST in the spring week (167 hours)", () => {
    const now = at("2026-03-26T12:00:00Z");
    const open = [{ startsOn: "2026-01-01", endsOn: "2026-06-30" }];
    const s = weekStatus({
      now, terms: open, isStudent: true,
      entries: [e("2026-03-23T00:00:00Z", 10), e("2026-03-29T22:59:00Z", 9.5), e("2026-03-29T23:00:00Z", 5)],
    });
    expect(s).toMatchObject({ hours: 19.5, status: "LOCKED" }); // the 23:00Z entry is Monday 00:00 BST, next week
  });
  it("counts the whole 169 hour autumn week and excludes the Monday after", () => {
    const now = at("2026-10-22T12:00:00Z");
    const s = weekStatus({
      now, terms, isStudent: true,
      entries: [e("2026-10-18T23:00:00Z", 8), e("2026-10-25T23:59:00Z", 8), e("2026-10-26T00:00:00Z", 4)],
    });
    expect(s.hours).toBe(16); // 25 Oct 23:59Z is Sunday 23:59 GMT, inside; 26 Oct 00:00Z is Monday 00:00 GMT, outside
    expect(s.status).toBe("SAFE");
  });
  it("keeps a day logged through workedAtForDate in the right week across the change", () => {
    const now = at("2026-10-22T12:00:00Z");
    const s = weekStatus({ now, terms, isStudent: true, entries: [{ workedAt: workedAtForDate("2026-10-25"), hours: 6 }, { workedAt: workedAtForDate("2026-10-26"), hours: 6 }] });
    expect(s.hours).toBe(6);
  });
});

const RATES: NmwRate[] = [
  { band: "21_PLUS", label: "21 and over", minAge: 21, maxAge: null, pence: 1000, effectiveFrom: "2025-04-01" },
  { band: "21_PLUS", label: "21 and over", minAge: 21, maxAge: null, pence: 1100, effectiveFrom: "2026-04-01" },
  { band: "18_20", label: "18 to 20", minAge: 18, maxAge: 20, pence: 800, effectiveFrom: "2026-04-01" },
];

describe("minimum wage check", () => {
  it("uses the latest rate that is already in force", () => {
    expect(rateFor(RATES, "21_PLUS", "2026-03-31")?.pence).toBe(1000);
    expect(rateFor(RATES, "21_PLUS", "2026-04-01")?.pence).toBe(1100);
    expect(rateFor(RATES, "18_20", "2026-03-31")).toBeNull();
  });
  it("accepts pay equal to or above and rejects pay below", () => {
    expect(checkPay(RATES, "21_PLUS", 1100, "2026-11-01")).toEqual({ ok: true, minimumPence: 1100 });
    const low = checkPay(RATES, "21_PLUS", 1099, "2026-11-01");
    expect(low.ok).toBe(false);
    expect(low.ok === false && low.message).toMatch(/below the National Minimum Wage/);
  });
  it("rejects when the band has no rate yet", () => {
    expect(checkPay(RATES, "18_20", 5000, "2026-03-01")).toMatchObject({ ok: false, minimumPence: null });
    expect(checkPay(RATES, "NOPE", 5000, "2026-11-01")).toMatchObject({ ok: false, minimumPence: null });
  });
  it("lists one current rate per band and ignores malformed stored rows", () => {
    expect(currentRates(RATES, "2026-11-01").map((r) => r.pence).sort((a, b) => a - b)).toEqual([800, 1100]);
    expect(parseRates({ rates: [...RATES, { band: "x", pence: -1 }, null, "junk"] })).toHaveLength(3);
    expect(parseRates(null)).toEqual([]);
  });
});
