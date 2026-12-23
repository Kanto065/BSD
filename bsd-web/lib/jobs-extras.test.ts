import { describe, expect, it } from "vitest";
import { coverLetter, cvText, emptyCv, letterErrors, lines } from "./jobs-extras";

describe("jobs extras", () => {
  it("splits lines and drops blanks", () => expect(lines(" a \n\n b\n")).toEqual(["a", "b"]));
  it("builds a plain CV with no photo or age and the volunteer line only when asked", () => {
    const cv = { ...emptyCv(), fullName: "Ari Khan", email: "a@b.co", skills: ["Till work"], experience: [{ role: "Waiter", employer: "Cafe", from: "2025", to: "2026", bullets: ["Served"] }] };
    const t = cvText(cv, 3);
    expect(t).toContain("ARI KHAN");
    expect(t).toContain("- Served");
    expect(t).not.toContain("VOLUNTEERING");
    expect(cvText({ ...cv, includeVolunteering: true }, 3)).toContain("3 verified community volunteering hours");
    expect(cvText({ ...cv, includeVolunteering: true }, 0)).not.toContain("VOLUNTEERING");
    expect(cvText({ ...cv, includeVolunteering: true }, 12, { badges: ["Field Captain"], references: [{ code: "BC-VOL-2026-1", tier: "BRONZE" }] })).toMatch(/Badges: Field Captain\nBronze reference BC-VOL-2026-1, check it at https?:.*\/verify\/BC-VOL-2026-1/);
  });
  it("builds a cover letter from the member's own words", () => {
    expect(letterErrors({ name: "", role: "", company: "", why: "", strengths: "", availability: "" })).toMatchObject({ name: expect.any(String), role: expect.any(String), company: expect.any(String) });
    const l = coverLetter({ name: "Ari Khan", role: "Waiter", company: "Bengal Spice", why: "I enjoy busy evenings.", strengths: "Reliable\nFriendly", availability: "Weekends" });
    expect(l).toContain("Dear Hiring Manager at Bengal Spice,");
    expect(l).toContain("- Reliable");
    expect(l.endsWith("Ari Khan")).toBe(true);
  });
});
