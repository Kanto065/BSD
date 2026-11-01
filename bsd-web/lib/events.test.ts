import { describe, expect, it } from "vitest";
import {
  CATEGORIES, AMENITIES, FAQ, PARTNER_CATEGORIES, apiQuery, countdown, countdownLabel, emptyDraft, filterQuery, firstBadStep, parseScan, partnerHref, priceLabel, readFilters,
  scarcityLabel, ticketsPayload, validateStep, type EventDraft,
} from "./events";

describe("events wording", () => {
  it("has the 8 categories, 8 amenities and the 6 FAQ entries of the document", () => {
    expect(CATEGORIES).toHaveLength(8);
    expect(AMENITIES).toHaveLength(8);
    expect(FAQ).toHaveLength(6);
    expect(FAQ[5]!.a).toBe("Select the Family Bundle option to book up to 2 Adults and 3 Children under a single primary QR ticket.");
  });
  it("links the partner showcase to real Directory category addresses", () => {
    expect(PARTNER_CATEGORIES).toHaveLength(6);
    expect(partnerHref("restaurants-and-takeaways")).toMatch(/\/categories\/restaurants-and-takeaways$/);
  });
});

describe("cards", () => {
  it("scarcity and price labels come from the counts", () => {
    expect(scarcityLabel({ percent: 85, left: 8 })).toBe("85% Seats Claimed (Only 8 Left)");
    expect(scarcityLabel({ percent: 100, left: 0 })).toBe("Fully booked");
    expect(priceLabel({ free: true, fromPence: 0 })).toContain("Free Entry");
    expect(priceLabel({ free: false, fromPence: 500 })).toBe("From £5.00");
  });
  it("counts down to the start and stops at zero", () => {
    const start = "2026-12-01T12:00:00Z";
    const now = Date.parse("2026-11-29T07:48:00Z");
    expect(countdownLabel(countdown(start, now))).toBe("Starts in: 02 Days : 04 Hours : 12 Mins");
    expect(countdown(start, Date.parse(start) + 1).started).toBe(true);
  });
});

describe("filters", () => {
  it("round trips and drops anything the API would reject", () => {
    const f = readFilters({ q: " iftar ", chip: "free", category: "FAITH", near: "sa1", amenities: "prayerRoom,bogus,halalCatering", view: "list", page: "3" });
    expect(f).toMatchObject({ q: "iftar", chip: "free", category: "FAITH", near: "SA1", amenities: ["prayerRoom", "halalCatering"], view: "list", page: 3 });
    expect(filterQuery(f)).toBe("?q=iftar&category=FAITH&chip=free&near=SA1&amenities=prayerRoom%2ChalalCatering&view=list&page=3");
    expect(apiQuery(f)).not.toContain("view");
    expect(readFilters({ chip: "evil", category: "NOPE", near: "x", page: "-2" })).toMatchObject({ chip: undefined, category: undefined, near: undefined, page: 1 });
    expect(readFilters({ amenities: ["prayerRoom", "pramFriendly"] }).amenities).toEqual(["prayerRoom", "pramFriendly"]);
    expect(filterQuery({})).toBe("");
  });
});

describe("create wizard", () => {
  const good = (): EventDraft => {
    const d = emptyDraft();
    Object.assign(d, { title: "Eid Reunion Night", description: "An evening of food and neighbours.", category: "CULTURAL", organiserName: "Amina", organiserWhatsapp: "07700 900123", startsAt: "2030-01-01T18:00", venueName: "Hall", postcode: "SA1 3SN", capacity: "100", legal: true });
    return d;
  };
  it("accepts a good draft and flags each step", () => {
    expect(firstBadStep(good(), Date.parse("2029-01-01"))).toBe(-1);
    expect(Object.keys(validateStep(0, emptyDraft()))).toEqual(expect.arrayContaining(["title", "description", "category", "organiserName", "organiserWhatsapp"]));
    expect(validateStep(1, { ...good(), startsAt: "2020-01-01T10:00" }, Date.parse("2029-01-01")).startsAt).toBeTruthy();
    expect(validateStep(1, { ...good(), endsAt: "2030-01-01T17:00" }).endsAt).toBeTruthy();
    expect(validateStep(3, { ...good(), legal: false }).legal).toBeTruthy();
  });
  it("checks ticket rules and builds pence in the payload", () => {
    const d = good();
    d.tickets.PASS = { ...d.tickets.PASS, enabled: true, quota: "10", price: "10", discountPercent: "" };
    expect(validateStep(2, d)["PASS.discountPercent"]).toBeTruthy();
    d.tickets.PASS.discountPercent = "20";
    d.tickets.FAMILY = { ...d.tickets.FAMILY, enabled: true, quota: "500", price: "0", maxAdults: "2", maxChildren: "3" };
    expect(validateStep(2, d)["FAMILY.quota"]).toBeTruthy();
    d.tickets.FAMILY.quota = "20";
    expect(validateStep(2, d)).toEqual({});
    const p = ticketsPayload(d) as { kind: string; pricePence: number; quota: number; discountPercent?: number; maxAdults?: number }[];
    expect(p.find((x) => x.kind === "FREE")).toMatchObject({ pricePence: 0, quota: 100 });
    expect(p.find((x) => x.kind === "PASS")).toMatchObject({ pricePence: 1000, discountPercent: 20, quota: 10 });
    expect(p.find((x) => x.kind === "FAMILY")).toMatchObject({ maxAdults: 2, maxChildren: 3 });
    const none = good();
    none.tickets.FREE.enabled = false;
    expect(validateStep(2, none).tickets).toBeTruthy();
  });
});

describe("scanner input", () => {
  it("tells a rotating token from a ticket code", () => {
    expect(parseScan("Y2tleHl6MTIzNDU2Nzg5MDEyMzQ1.12345678.abcDEF_-123")).toEqual({ type: "qr", token: "Y2tleHl6MTIzNDU2Nzg5MDEyMzQ1.12345678.abcDEF_-123" });
    expect(parseScan(" ev 7k3qxp ")).toEqual({ type: "code", code: "EV-7K3QXP" });
    expect(parseScan("hello")).toBeNull();
    expect(parseScan("")).toBeNull();
  });
});
