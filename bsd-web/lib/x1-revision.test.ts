import { describe, it, expect } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import path from "node:path";
import { FAQ, FINAL_CTA, HUBS, PASS_CODE, TRUST, WHY, normalisePassCode, passCodeProblem } from "./market-home";
import { isStudentScan, overlayFor, type VerifyReply } from "./scan";
import { SCAN_SCREENS, TERMINAL } from "./card-labels";
import { COPYRIGHT } from "./content";
import FreeGiftBadge from "@/components/market/FreeGiftBadge";
import ListingCard from "@/components/market/ListingCard";
import ShimmerImage from "@/components/market/ShimmerImage";
import { BuyerDemand, FinalCta, HubLinks, MarketFaq, TrustRibbon, WhyChoose } from "@/components/market/HomeSections";
import { MarketFrame } from "@/components/market/MarketFrame";
import { CardFrame } from "@/components/card/CardFrame";
import LegalBanner from "@/components/hub/LegalBanner";
import type { MarketListItem } from "./market-api";

// X1: Master Document v1.1 deltas for the Marketplace, the Pass scanner and the shared credit strip.

const html = (el: React.ReactElement) => renderToStaticMarkup(el);
const STRIP = "© 2026 BayConnect Ecosystem. All Rights Reserved. | Creative Partner: CREOVA Studio.";

const item = (o: Partial<MarketListItem> = {}): MarketListItem => ({
  id: "1", status: "ACTIVE", spot: null, whatsapp: null, contactMode: "PRIVACY_SECURE",
  slug: "x", title: "Rice cooker", kind: "GIVEAWAY", isB2B: false, free: true, pricePence: null, negotiable: false, condition: null,
  category: { name: "Give Away", slug: "give-away" }, postcodeDistrict: "SA5", postcode: null, areaLabel: "Location: SA5", hideFullAddress: true,
  verifiedBusiness: null, bumpedAt: "", createdAt: "", image: { url: "/u/a.webp", thumbUrl: "/u/a-t.webp", width: 400, height: 300 }, ...o,
});

describe("credit strip on all three sites", () => {
  it("uses the client's wording exactly", () => {
    expect(COPYRIGHT).toBe("© 2026 BayConnect Ecosystem. All Rights Reserved.");
    expect(html(createElement(CardFrame, null, "x"))).toContain(STRIP);
    // The Marketplace gets it from the legal strip in its layout, like bsd.wales.
    expect(readFileSync(path.resolve(__dirname, "../app/(market)/market-site/layout.tsx"), "utf8")).toContain("<LegalBanner external />");
    // bsd.wales shows it in the legal strip that its layout puts under every page.
    expect(html(createElement(LegalBanner, { external: true }))).toContain(STRIP);
    expect(readFileSync(path.resolve(__dirname, "../app/(bsd)/layout.tsx"), "utf8")).toContain("<LegalBanner external />");
  });
});

describe("Marketplace home sections", () => {
  it("cross links go to bayconnect.uk with the document's copy", () => {
    expect(HUBS.items.map((h) => h.href)).toEqual(["https://bayconnect.uk/housing", "https://bayconnect.uk/jobs"]);
    const out = html(createElement(HubLinks));
    expect(out).toContain("Connect with Other BayConnect Hubs");
    expect(out).toContain("Looking for accommodation? Explore verified rooms in the Housing &amp; Sublet Shield Hub.");
    expect(out).toContain("Need part-time or student-safe work? Visit the Jobs, Skills &amp; Career Hub.");
    expect(out).toContain('href="https://bayconnect.uk/jobs"');
  });
  it("has three pillars, four FAQ items with the document's answers, a five pill ribbon and the final call to action", () => {
    expect(WHY.pillars).toHaveLength(3);
    expect(FAQ.items.map((f) => f.answer)).toEqual([
      "Yes, 100% free with zero commission model.",
      "Use our designated Safe Public Exchange Spots across SA1-SA34 and meet during daytime.",
      "For local merchants and businesses to trade commercial equipment and supplies directly.",
      "Home-based sellers can hide full addresses, displaying only postcode sectors like SA5.",
    ]);
    expect(TRUST.pills).toHaveLength(5);
    expect(FINAL_CTA.title).toBe("Ready to Start Trading?");
    const all = [BuyerDemand, WhyChoose, MarketFaq, TrustRibbon, FinalCta].map((c) => html(createElement(c))).join("");
    for (const s of ["Buyer Requests &amp; Opportunity Board", "Why Choose BayConnect Marketplace?", "Why Trust BayConnect Marketplace?", "Ready to Start Trading?", "+ Post a Buyer Request / Gig Needed", "+ Post Free Listing"]) {
      expect(all).toContain(s);
    }
  });
});

describe("FREE GIFT badge and card extras", () => {
  it("animates only when motion is allowed", () => {
    const out = html(createElement(FreeGiftBadge));
    expect(out).toContain("FREE GIFT");
    expect(out).toContain("motion-safe:animate-gift-shift");
    expect(out).not.toMatch(/(?<!motion-safe:)animate-gift-shift/);
  });
  it("a free private listing shows the badge, the shimmer and Secure Privacy Mode", () => {
    const out = html(createElement("ul", null, createElement(ListingCard, { item: item() })));
    expect(out).toContain("FREE GIFT");
    expect(out).toContain("Secure Privacy Mode");
    expect(out).toContain("motion-safe:animate-shimmer");
  });
  it("a business listing is not labelled as private", () => {
    expect(html(createElement("ul", null, createElement(ListingCard, { item: item({ isB2B: true, free: false, kind: "SELL", pricePence: 4500 }) })))).not.toContain("Secure Privacy Mode");
  });
  it("shimmer is a still grey box with no motion for reduced motion users", () => {
    const out = html(createElement(ShimmerImage, { src: "/a.webp" }));
    expect(out).not.toMatch(/(?<!motion-safe:)animate-shimmer/);
  });
});

describe("Apply Privilege Pass Code", () => {
  it("accepts the pass code shape and tidies it", () => {
    expect(normalisePassCode("BC-9821-SA11")).toBe("BC-9821-SA11");
    expect(normalisePassCode(" bc 9821 sa1 ")).toBe("BC-9821-SA1");
    expect(passCodeProblem("BC-0042-SA34")).toBeNull();
  });
  it("rejects anything else with a plain message", () => {
    for (const bad of ["", "hello", "BC-12-SA1", "BC-9821-SA35", "BC-9821-SA0", "BC-9821-NP4", "<script>"]) expect(passCodeProblem(bad)).toBeTruthy();
    expect(passCodeProblem("")).toContain(PASS_CODE.shape);
  });
  it("never claims the code was checked with the seller", () => {
    expect(PASS_CODE.ok).toMatch(/seller confirms/);
    expect(PASS_CODE.ok).not.toMatch(/valid|verified/i);
  });
});

describe("scanner screens", () => {
  const member = { memberId: "BC-2026-123456", name: "Gwen Jones", postcodeDistrict: "SA1" };
  const offer = { title: "10% off", percent: 10, terms: "t" };
  const good = (badge?: "STUDENT" | "MEMBER"): VerifyReply => ({ valid: true, member: { ...member, ...(badge ? { badge } : {}) }, offer, redemptionId: "r" });
  it("blue only for a verified student", () => {
    expect(isStudentScan(good("STUDENT"))).toBe(true);
    expect(isStudentScan(good("MEMBER"))).toBe(false);
    expect(isStudentScan(good())).toBe(false);
    expect(isStudentScan({ valid: false, reason: "invalid" })).toBe(false);
    expect(isStudentScan({ valid: true, duplicate: true, secondsAgo: 3 })).toBe(false);
    expect(overlayFor(good("STUDENT"))).toBe("valid"); // still waits for the cashier like the green screen
  });
  it("uses the client's titles", () => {
    expect(SCAN_SCREENS.student).toBe("VERIFIED STUDENT");
    expect(SCAN_SCREENS.rejected).toBe("INVALID / EXPIRED PASS");
    expect(TERMINAL).toEqual({ title: "Terminal: Active POS", status: "Live & Ready" });
  });
});

describe("new controls are 48px tall", () => {
  const read = (p: string) => readFileSync(path.resolve(__dirname, "..", p), "utf8");
  it.each([
    "components/BusinessActions.tsx",
    "components/OfferCard.tsx",
    "components/OfferReport.tsx",
    "components/market/PassCodeBox.tsx",
    "components/market/HomeSections.tsx",
    "components/card/VisitorHero.tsx",
  ])("%s has no 44px control", (file) => {
    const src = read(file);
    expect(src).not.toMatch(/min-h-11\b/);
    expect(src).not.toMatch(/min-h-\[44px\]/);
  });
});
