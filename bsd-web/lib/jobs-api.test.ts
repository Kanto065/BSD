import { describe, it, expect } from "vitest";
import { FAQ, LOCKED_LABEL, TRAINING_HEAD, UKVI_DISCLAIMER, feedHref, hoursLabel, pounds, trackerLine } from "./jobs-api";

describe("jobs wording", () => {
  it("keeps the client's disclaimer and signposting notice word for word", () => {
    expect(UKVI_DISCLAIMER).toBe(
      "Notice: This tool is a self-management aid for students. BayConnect does not independently verify off-platform employment. Users remain strictly responsible for maintaining their statutory UKVI visa limits.",
    );
    expect(TRAINING_HEAD.notice.startsWith("Signposting Notice: BayConnect strictly operates as a free community signposting and resource directory.")).toBe(true);
    expect(TRAINING_HEAD.notice).toContain("(e.g., Gower College Swansea, Swansea Council).");
  });
  it("never promises visa security and has no AI label", () => {
    const all = JSON.stringify({ FAQ, UKVI_DISCLAIMER, TRAINING_HEAD, a: trackerLine({ status: "SAFE", remaining: 6, termTime: true }) });
    expect(all).not.toMatch(/100% Secure/i);
    expect(all).not.toMatch(/\bAI\b/);
  });
  it("has the six FAQ items and marks the missing answer", () => {
    expect(FAQ.items).toHaveLength(6);
    expect(FAQ.items[1]!.a).toContain("CLIENT-REVIEW");
  });
});

describe("tracker line", () => {
  it("covers safe, amber, locked and vacation", () => {
    expect(trackerLine({ status: "SAFE", remaining: 6, termTime: true })).toBe("Status: Safe (6 Hours Remaining Until Sunday Midnight)");
    expect(trackerLine({ status: "AMBER", remaining: 2.5, termTime: true })).toMatch(/Approaching the limit \(2.5 Hours/);
    expect(trackerLine({ status: "LOCKED", remaining: 0, termTime: true })).toBe(`Status: ${LOCKED_LABEL}`);
    expect(trackerLine({ status: "SAFE", remaining: 20, termTime: false })).toMatch(/Vacation week/);
  });
});

describe("helpers", () => {
  it("formats money and hours", () => {
    expect(pounds(1271)).toBe("£12.71");
    expect(hoursLabel(12)).toBe("12 Hours/Week");
    expect(hoursLabel(12.5)).toBe("12.5 Hours/Week");
  });
  it("builds feed links with only the set filters", () => {
    expect(feedHref({ track: "FULL_TIME", q: "", page: "" })).toBe("/jobs?track=FULL_TIME#feed");
    expect(feedHref({})).toBe("/jobs#feed");
  });
});
