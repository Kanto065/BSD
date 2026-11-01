import { describe, it, expect } from "vitest";
import { leadRef, offerReportMessage, parseSaved, toggleSavedSlug, whatsappGreeting, whatsappInquiryLink } from "./directory-actions";

describe("leadRef", () => {
  it("has the client's shape and never changes for the same listing", () => {
    const r = leadRef("bengal-spice-restaurant", "SA11");
    expect(r).toMatch(/^#BC-SA11-\d{4}$/);
    expect(leadRef("bengal-spice-restaurant", "SA11")).toBe(r);
  });
  it("differs between listings and is not the document's sample number", () => {
    const a = leadRef("a-shop", "SA1");
    const b = leadRef("another-shop", "SA1");
    expect(a).not.toBe(b);
    expect(leadRef("any-slug", "SA1")).not.toBe("#BC-SA1-8842");
  });
  it("tidies the district and falls back for odd input", () => {
    expect(leadRef("x", "sa5")).toMatch(/^#BC-SA5-/);
    expect(leadRef("x", "<script>")).toMatch(/^#BC-SA-/);
  });
});

describe("whatsapp enquiry", () => {
  it("uses the client's sentence exactly, then the reference", () => {
    expect(whatsappGreeting("Bengal Spice")).toBe("Hi Bengal Spice, I found your business on BSD Wales and would like to inquire about your services");
    const url = whatsappInquiryLink("https://wa.me/447700900123", "Bengal Spice", "bengal-spice", "SA11");
    const text = decodeURIComponent(url.split("?text=")[1]!);
    expect(text).toBe(`${whatsappGreeting("Bengal Spice")} ${leadRef("bengal-spice", "SA11")}`);
    expect(url.startsWith("https://wa.me/447700900123?text=")).toBe(true);
  });
});

describe("offer report", () => {
  it("names the offer and falls back when no details are given", () => {
    expect(offerReportMessage("10% off", "")).toContain('Offer: "10% off"');
    expect(offerReportMessage("10% off", "Ended last week")).toContain("Ended last week");
    expect(offerReportMessage("x", "y".repeat(5000)).length).toBe(2000);
    expect(offerReportMessage("10% off", "").length).toBeGreaterThanOrEqual(10); // the update queue needs at least 10 characters
  });
});

describe("saved businesses", () => {
  it("toggles and keeps the list short", () => {
    expect(toggleSavedSlug([], "a")).toEqual({ list: ["a"], saved: true });
    expect(toggleSavedSlug(["a", "b"], "a")).toEqual({ list: ["b"], saved: false });
    const big = Array.from({ length: 200 }, (_, i) => `s${i}`);
    expect(toggleSavedSlug(big, "new").list).toHaveLength(200);
  });
  it("ignores stored junk", () => {
    expect(parseSaved(null)).toEqual([]);
    expect(parseSaved("not json")).toEqual([]);
    expect(parseSaved('{"a":1}')).toEqual([]);
    expect(parseSaved('["a",1,"b"]')).toEqual(["a", "b"]);
  });
});
