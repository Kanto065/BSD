import { describe, expect, it } from "vitest";
import { depositCap, guarantorAdvance, highlightFlags, penceToPounds, pcmToPw, poundsToPence, pwToPcm, RED_FLAGS } from "./housing-tools";

describe("rent tools", () => {
  it("converts weekly to monthly as weekly * 52 / 12", () => {
    expect(pwToPcm(10000)).toBe(43333); // the 100 pounds a week example
    expect(pwToPcm(0)).toBe(0);
    expect(pcmToPw(45000)).toBe(10385);
  });
  it("caps the deposit at the weeks setting, default 5", () => {
    expect(depositCap(10000)).toBe(50000);
    expect(depositCap(10000, 6)).toBe(60000);
  });
  it("works out rent in advance without a guarantor", () => {
    expect(guarantorAdvance(45000, 6)).toBe(270000);
    expect(guarantorAdvance(45000, 12)).toBe(540000);
  });
  it("reads pounds safely and formats them", () => {
    expect(poundsToPence("£103.80")).toBe(10380);
    expect(poundsToPence("1,200")).toBe(120000);
    expect(poundsToPence("abc")).toBeNull();
    expect(poundsToPence("")).toBeNull();
    expect(penceToPounds(43333)).toBe("£433.33");
    expect(penceToPounds(50000)).toBe("£500");
  });
});

describe("contract highlighter", () => {
  it("highlights known phrases, keeps all text in order and lists the findings", () => {
    const text = "Tenant pays an Admin Fee of 150. The deposit is NON-REFUNDABLE. See clause 4.";
    const { segments, found } = highlightFlags(text);
    expect(segments.map((s) => s.text).join("")).toBe(text);
    expect(segments.filter((s) => s.flag).map((s) => s.text)).toEqual(["Admin Fee", "NON-REFUNDABLE"]);
    expect(found.map((f) => f.id)).toEqual(["fees", "nonrefundable"]);
  });
  it("finds nothing in clean text and handles empty input", () => {
    expect(highlightFlags("The tenant shall keep the garden tidy.").found).toEqual([]);
    expect(highlightFlags("")).toEqual({ segments: [], found: [] });
  });
  it("has no AI wording and no em dashes", () => {
    const all = RED_FLAGS.map((f) => f.title + f.why).join(" ");
    expect(all).not.toMatch(/\bAI\b|—/);
  });
});

import { consentErrors, consentText, heatingMonthly } from "./housing-tools";
describe("housing extras", () => {
  const base = { landlord: "A Landlord", tenant: "Tenant One", subtenant: "Sub Two", address: "12 Uplands Road", from: "2027-06-01", to: "2027-08-31", rentPcm: 45000, deposit: 0 };
  it("builds the consent form and checks dates", () => {
    expect(consentText(base)).toContain("£450");
    expect(consentErrors(base)).toEqual({});
    expect(consentErrors({ ...base, to: "2027-05-01" }).to).toBeTruthy();
    expect(consentErrors({ ...base, landlord: "" }).landlord).toBeTruthy();
  });
  it("estimates heating", () => {
    const s = { kwhPerM2: { C: 140 }, pencePerKwh: 7 };
    expect(heatingMonthly("c", 50, s)).toBe(Math.round((140 * 50 * 7) / 12));
    expect(heatingMonthly("Q", 50, s)).toBeNull();
  });
});
