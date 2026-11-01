import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { FAQ_PASS, OFFLINE_NOTE, PASS_CHIPS, PASS_HERO, PUBLIC_LABELS, SITE_NAV, THREE_STEPS, TRUST_RIBBON, WHERE_TO_USE } from "./pass-site-labels";
import { CardFrame } from "@/components/card/CardFrame";

// The page names are the client's. Do not edit them to make the test pass, ask the PM first.
describe("Pass public site wording", () => {
  it("keeps the client page names", () => {
    expect(SITE_NAV).toEqual({
      howItWorks: "How It Works",
      partners: "Partner Shops",
      calculator: "Savings Calculator",
      merchants: "Merchant Hub",
      faq: "FAQ",
      contact: "Contact",
    });
  });

  it("has the client's seven FAQ questions, verbatim", () => {
    expect(FAQ_PASS.map((f) => f.question)).toEqual([
      "Is the BayConnect Privilege Pass completely free for residents?",
      "How does a local shop verify my digital pass?",
      "Can I use the pass offline without internet connection?",
      "How do I add my digital pass to Apple Wallet or Google Wallet?",
      "What should I do if a shop refuses to accept the discount?",
      "What is the difference between Resident, Volunteer and Student Pass?",
      "How can local business owners join as a Merchant Partner?",
    ]);
  });

  it("keeps the Master Document v1.1 hero, steps, pills and ribbon verbatim", () => {
    expect(PASS_HERO).toEqual({
      tagline: "Your Community. Your Opportunities. Connected.",
      title: "Unlock Exclusive Local Discounts Across South Wales",
      sub: "100% Free Digital Pass for SA1–SA34 Residents, Students & Volunteers.",
    });
    expect(WHERE_TO_USE.pills).toEqual(["Dining & Takeaways", "Groceries & Halal", "Student Deals", "Travel & Transport", "Services & Trades"]);
    expect(THREE_STEPS.title).toBe("Get Your Free Pass in 3 Steps");
    expect(THREE_STEPS.cta).toBe("Claim Your Digital Pass Now");
    expect(TRUST_RIBBON.title).toBe("Why Trust the BayConnect Privilege Pass?");
    expect(TRUST_RIBBON.pills).toHaveLength(6);
    expect(PASS_CHIPS).toEqual(["Single Device Locked", "Offline PWA Cached", "Encrypted Token"]);
  });

  it("does not claim the QR works offline", () => {
    expect(OFFLINE_NOTE).toMatch(/needs a connection/);
    for (const f of FAQ_PASS) expect(f.answer).not.toMatch(/work(s)? offline/i);
  });

  it("has no dash, connector colon or unsourced savings claim", () => {
    const all = [...Object.values(SITE_NAV), ...Object.values(PUBLIC_LABELS).flat(), ...FAQ_PASS.flatMap((f) => [f.question, f.answer])];
    for (const s of all) {
      expect(s).not.toMatch(/[–—]/);
      expect(s).not.toContain(":");
      expect(s).not.toMatch(/520/);
    }
  });

  it("frames every page with the ecosystem footer and credit line", () => {
    const html = renderToStaticMarkup(createElement(CardFrame, null, "x"));
    expect(html).toContain("https://bsd.wales");
    expect(html).toContain("https://marketplace.bsd.wales");
    expect(html).toContain("Creative Partner:");
    expect(html).toContain("CREOVA Studio");
    for (const href of ["/how-it-works", "/partners", "/calculator", "/merchants", "/faq", "/contact", "/verify"]) expect(html).toContain(`href="${href}"`);
  });
});
