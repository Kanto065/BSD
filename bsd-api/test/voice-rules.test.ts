import { describe, it, expect } from "vitest";
import { badgesFor, bannersFor, creditsToHours, initialStatus, petitionProgress, shortName } from "../src/common/voice.js";

describe("voice rules", () => {
  it("holds lost, found and petitions, and the first two questions", () => {
    expect(initialStatus("PETITION", 9)).toBe("PENDING");
    expect(initialStatus("LOST", 9)).toBe("PENDING");
    expect(initialStatus("QUESTION", 0)).toBe("PENDING");
    expect(initialStatus("QUESTION", 1)).toBe("PENDING");
    expect(initialStatus("QUESTION", 2)).toBe("ACTIVE");
  });
  it("smart banners follow the keywords", () => {
    expect(bannersFor("My Landlord keeps the deposit").map((b) => b.key)).toEqual(["housing"]);
    expect(bannersFor("Can I work on a student visa?").map((b) => b.key)).toEqual(["jobs"]);
    expect(bannersFor("Where is the best chippy").length).toBe(0);
    expect(bannersFor("landlord and visa").length).toBe(2);
  });
  it("petition milestones and progress to the next one", () => {
    expect(petitionProgress(0)).toMatchObject({ next: 100, progress: 0, spotlight: false });
    expect(petitionProgress(50)).toMatchObject({ next: 100, progress: 50, remaining: 50 });
    expect(petitionProgress(100)).toMatchObject({ next: 500, spotlight: true, eligibleForSubmission: false });
    expect(petitionProgress(500)).toMatchObject({ next: 1000, eligibleForSubmission: true, briefing: false });
    expect(petitionProgress(1000)).toMatchObject({ next: null, progress: 100, briefing: true });
  });
  it("credits convert at 100 per hour", () => {
    expect(creditsToHours(50)).toBe(0.5);
    expect(creditsToHours(1250)).toBe(12.5);
  });
  it("short names and badges", () => {
    expect(shortName("Ariful Islam")).toBe("Ariful I.");
    expect(badgesFor({ studentVerified: true, volunteer: false, bestByCategory: { HOUSING: 1 }, topRank: true })).toEqual(["Student Mentor", "Housing Contributor", "Top Contributor"]);
  });
});

import { checkChallenge, hashChallenge, helpLink, sensitiveFindings } from "../src/common/voice.js";

describe("voice lost and found rules", () => {
  it("finds personal numbers in free text", () => {
    expect(sensitiveFindings("Black wallet with card 4111 1111 1111 1111")).toContain("a bank card number");
    expect(sensitiveFindings("BRP number ZU1234567")).toContain("a BRP or passport number");
    expect(sensitiveFindings("call 07911 123456")).toContain("a phone number");
    expect(sensitiveFindings("me@example.com")).toContain("an email address");
    expect(sensitiveFindings("Blue umbrella left on the 4 bus near the library")).toEqual([]);
  });
  it("checks the secret answer ignoring case and spaces, with a salt", () => {
    const h = hashChallenge("Red  Silk");
    expect(checkChallenge(h, "red silk")).toBe(true);
    expect(checkChallenge(h, "blue")).toBe(false);
    expect(hashChallenge("red silk")).not.toBe(h);
  });
  it("points help requests at the right hub", () => {
    expect(helpLink("secondhand student desk")?.href).toBe("/market");
    expect(helpLink("proofreading buddy for my essay")?.label).toBe("Time-Bank");
    expect(helpLink("how do I get to Neath")).toBeNull();
  });
  it("holds ideas for review", () => expect(initialStatus("IDEA", 9)).toBe("PENDING"));
});
