import { describe, it, expect } from "vitest";
import {
  bookableUntil, buildIcs, claimedPercent, districtsNear, eligibility, eventRef, normaliseCode, partyFor, priceFor, ticketCode, whatsappLink,
} from "../src/common/events.js";

describe("event rules", () => {
  it("makes a public ref and a readable ticket code", () => {
    expect(eventRef(new Date("2026-11-01"))).toMatch(/^BC-EVT-2026-\d{4}$/);
    expect(ticketCode()).toMatch(/^EV-[A-HJ-NP-Z2-9]{6}$/);
    expect(normaliseCode(" ev 7k3qxp ")).toBe("EV-7K3QXP");
  });

  it("prices: free and volunteer are 0, pass takes a percent off", () => {
    expect(priceFor({ kind: "FREE", pricePence: 500, discountPercent: null })).toBe(0);
    expect(priceFor({ kind: "STANDARD", pricePence: 1250, discountPercent: null })).toBe(1250);
    expect(priceFor({ kind: "PASS", pricePence: 1250, discountPercent: 20 })).toBe(1000);
    expect(priceFor({ kind: "PASS", pricePence: 999, discountPercent: 15 })).toBe(849);
  });

  it("scarcity percent is capped and safe at zero capacity", () => {
    expect(claimedPercent(128, 150)).toBe(85);
    expect(claimedPercent(200, 150)).toBe(100);
    expect(claimedPercent(0, 0)).toBe(100);
  });

  it("family bundle defaults to 2 adults and 3 children and the organiser can only lower it", () => {
    const t = { kind: "FAMILY" as const, maxAdults: null, maxChildren: null };
    expect(partyFor(t, { adults: 2, children: 3 })).toEqual({ ok: true, party: { adults: 2, children: 3 } });
    expect(partyFor(t, { adults: 3, children: 0 }).ok).toBe(false);
    expect(partyFor(t, { adults: 1, children: 4 }).ok).toBe(false);
    expect(partyFor(t, { adults: 0, children: 1 }).ok).toBe(false);
    const lowered = { kind: "FAMILY" as const, maxAdults: 1, maxChildren: 2 };
    expect(partyFor(lowered, { adults: 2 }).ok).toBe(false);
    expect(partyFor(lowered, { adults: 1, children: 2 }).ok).toBe(true);
    // an organiser value above the platform limit is still capped
    expect(partyFor({ kind: "FAMILY", maxAdults: 9, maxChildren: 9 }, { adults: 3 }).ok).toBe(false);
    expect(partyFor({ kind: "FREE", maxAdults: null, maxChildren: null }, { adults: 5 })).toEqual({ ok: true, party: { adults: 1, children: 0 } });
  });

  it("student, pass and volunteer tickets need the matching status", () => {
    const none = { studentVerified: false, volunteer: false, passActive: false };
    expect(eligibility("FREE", none)).toBeNull();
    expect(eligibility("STANDARD", none)).toBeNull();
    expect(eligibility("STUDENT", none)).toMatch(/verified student/);
    expect(eligibility("STUDENT", { ...none, studentVerified: true })).toBeNull();
    expect(eligibility("PASS", none)).toMatch(/Privilege Pass/);
    expect(eligibility("PASS", { ...none, passActive: true })).toBeNull();
    expect(eligibility("VOLUNTEER", none)).not.toBeNull();
  });

  it("an event with no end time stays bookable for three hours", () => {
    const s = new Date("2026-12-01T18:00:00Z");
    expect(bookableUntil({ startsAt: s, endsAt: null }).toISOString()).toBe("2026-12-01T21:00:00.000Z");
    const e = new Date("2026-12-01T20:00:00Z");
    expect(bookableUntil({ startsAt: s, endsAt: e })).toEqual(e);
  });

  it("near me gives the district and its neighbours, not all of South Wales", () => {
    const near = districtsNear("SA1");
    expect(near).toContain("SA1");
    expect(near).toContain("SA2");
    expect(near).not.toContain("SA34");
    expect(districtsNear("ZZ9")).toEqual(["ZZ9"]);
  });

  it("builds an .ics with escaped text and CRLF lines", () => {
    const ics = buildIcs({ ref: "BC-EVT-2026-1234", title: "Eid, Reunion; 2026", description: "Line one\nline two", startsAt: new Date("2026-12-01T18:00:00Z"), endsAt: null, venueName: "Hall", postcode: "SA1 3SN" }, new Date("2026-11-01T00:00:00Z"));
    expect(ics).toContain("BEGIN:VCALENDAR\r\n");
    expect(ics).toContain("SUMMARY:Eid\\, Reunion\\; 2026");
    expect(ics).toContain("DTSTART:20261201T180000Z");
    expect(ics).toContain("DTEND:20261201T210000Z");
    expect(ics).toContain("UID:BC-EVT-2026-1234@bayconnect.uk");
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
  });

  it("builds the WhatsApp link with the server ref and a UK number", () => {
    const l = whatsappLink({ organiserName: "Amina", organiserWhatsapp: "07700 900123", title: "Eid Night", ref: "BC-EVT-2026-8842" })!;
    expect(l.startsWith("https://wa.me/447700900123?text=")).toBe(true);
    expect(decodeURIComponent(l)).toContain("Ref: #BC-EVT-2026-8842");
    expect(whatsappLink({ organiserName: "A", organiserWhatsapp: "abc", title: "t", ref: "r" })).toBeNull();
  });
});
