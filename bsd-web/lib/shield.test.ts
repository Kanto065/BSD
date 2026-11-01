import { describe, it, expect } from "vitest";
import { hoursPayload, hoursRows } from "./directory-actions";
import { PRIVACY_MODE_B, kindLabel, waUrl } from "./shield-api";
import { listingView, whatsappLink, type MarketDetail } from "./market-api";
import { overlayFor } from "./scan";

describe("directory hours", () => {
  it("lists every day and marks closed days", () => {
    const rows = hoursRows({ mon: { open: "09:00", close: "17:30" } });
    expect(rows).toHaveLength(7);
    expect(rows[0]).toEqual({ day: "Monday", text: "09:00 to 17:30" });
    expect(rows[1]?.text).toBe("Closed");
  });
  it("keeps only complete spans and returns null when empty", () => {
    expect(hoursPayload({ mon: { open: "09:00", close: "" }, tue: { open: "10:00", close: "16:00" } })).toEqual({ tue: { open: "10:00", close: "16:00" } });
    expect(hoursPayload({})).toBeNull();
  });
});

describe("privacy shield", () => {
  it("keeps the client's option text and labels", () => {
    expect(PRIVACY_MODE_B.startsWith("Privacy First / Secure Mode")).toBe(true);
    expect(kindLabel("CONTACT_REQUEST")).toBe("Contact request");
    expect(waUrl("07700 900123", "hi")).toBe("https://wa.me/447700900123?text=hi");
    expect(waUrl("123", "hi")).toBeNull();
  });
  it("a secure marketplace listing has no contact buttons and no whatsapp link", () => {
    const l = { status: "ACTIVE", contactMode: "PRIVACY_SECURE", whatsapp: null, title: "Bike", kind: "SELL", isB2B: false, free: false, negotiable: false, condition: null, hideFullAddress: true, verifiedBusiness: null, vatInvoice: false, bulkTerms: null, pricePence: 1000 } as unknown as MarketDetail;
    const v = listingView(l);
    expect(v.secure).toBe(true);
    expect(v.contactOpen).toBe(false);
    expect(whatsappLink(l)).toBeNull();
    expect(listingView({ ...l, contactMode: "COMMERCIAL_PUBLIC", whatsapp: "07700900123" }).contactOpen).toBe(true);
  });
  it("a student-only rejection shows the red screen", () => {
    expect(overlayFor({ valid: false, reason: "student_only" })).toBe("invalid");
  });
});
