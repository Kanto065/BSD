import { describe, it, expect } from "vitest";
import { COACHCARD_FACTOR, compareOptions, costCapPence, milesFor, whatsappRideLink } from "../src/common/travel.js";
import { dropInState } from "../src/common/resources.js";
import { creditBalance, guardStatus, initials, nextTier, teamOf, tiersEarned, topTier } from "../src/common/impact.js";
import { shortName } from "../src/modules/travel/travel.routes.js";

describe("travel cost cap", () => {
  it("is (miles x 45p + tolls) / seats, rounded down", () => {
    expect(costCapPence(190, 0, 3)).toBe(2850); // 8550 / 3
    expect(costCapPence(190, 0, 4)).toBe(2137); // 2137.5 rounds down, never up
    expect(costCapPence(100, 700, 3)).toBe(1733);
    expect(costCapPence(190, 0, 0)).toBe(0);
    expect(costCapPence(50, 0, 1, 50)).toBe(2500); // admin-set rate
  });
  it("uses the table miles except for an other destination", () => {
    expect(milesFor("CWL", 999)).toBe(50);
    expect(milesFor("OTHER", 999)).toBe(600);
    expect(milesFor("OTHER", null)).toBe(0);
  });
  it("builds a masked WhatsApp link and refuses a short number", () => {
    const r = { whatsapp: "07700 900123", ref: "BC-RIDE-2026-1234", originZone: "SA1", destinationName: "London Heathrow T5" };
    expect(whatsappRideLink(r, "Amina")).toMatch(/^https:\/\/wa\.me\/447700900123\?text=/);
    expect(whatsappRideLink({ ...r, whatsapp: "123" }, "Amina")).toBeNull();
  });
  it("compares coach, train and ride share cheapest first with the card discounts", () => {
    const out = compareOptions(
      [{ mode: "COACH", operator: "NX", service: "508", farePence: 3000 }, { mode: "TRAIN", operator: "GWR", service: "P", farePence: null }],
      2850,
    );
    expect(out.map((o) => o.mode)).toEqual(["COACH", "RIDE_SHARE"]);
    expect(out[0]!.pence).toBe(Math.round(3000 * COACHCARD_FACTOR));
  });
  it("shortens a name", () => {
    expect(shortName("Md Alamgir Hossain")).toBe("Md Alamgir H.");
    expect(shortName("Amina")).toBe("Amina");
  });
});

describe("drop-in state in London time", () => {
  const s = { weekday: 2, opensAt: "10:00", closesAt: "12:00" }; // Wednesday
  it("is open inside the window", () => expect(dropInState(s, new Date("2026-11-04T10:30:00Z"))).toBe("OPEN_NOW"));
  it("is today but closed outside it", () => expect(dropInState(s, new Date("2026-11-04T13:00:00Z"))).toBe("TODAY"));
  it("is later on another day", () => expect(dropInState(s, new Date("2026-11-05T10:30:00Z"))).toBe("LATER"));
  it("follows the clock change in summer", () => expect(dropInState(s, new Date("2026-07-01T09:30:00Z"))).toBe("OPEN_NOW")); // 10:30 BST
  it("is to be confirmed without times", () => expect(dropInState({ weekday: null, opensAt: null, closesAt: null })).toBe("TBC"));
});

describe("impact rules", () => {
  it("earns tiers at 10, 25 and 50 hours", () => {
    expect(tiersEarned(599)).toEqual([]);
    expect(tiersEarned(600)).toEqual(["BRONZE"]);
    expect(tiersEarned(1500)).toEqual(["BRONZE", "SILVER"]);
    expect(topTier(3000)).toBe("GOLD");
    expect(nextTier(600)).toEqual({ tier: "SILVER", remainingMinutes: 900 });
    expect(nextTier(3000)).toBeNull();
  });
  it("UKVI guard: amber from 17, locked from 19.5, students only", () => {
    expect(guardStatus(true, 10, 6.5).status).toBe("SAFE");
    expect(guardStatus(true, 10, 7).status).toBe("AMBER");
    expect(guardStatus(true, 12, 7.5).status).toBe("LOCKED");
    expect(guardStatus(false, 30, 5).status).toBe("SAFE");
  });
  it("shows initials only", () => expect(initials("Md Alamgir Hossain")).toBe("M. A. H."));
  it("time bank balance and teams", () => {
    expect(creditBalance(1, 2, 1)).toBe(2);
    expect(teamOf("SA5")).toBe("SA1");
    expect(teamOf("SA11")).toBe("SA8");
    expect(teamOf("SA20")).toBe("SA14");
    expect(teamOf("CF10")).toBeNull();
  });
});
