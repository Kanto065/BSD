import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import {
  CREDIT_STRIP, NONPROFIT_LINE, DATA_SAVER_KEY, EXTRA_PAGES, FAB_ACTIONS, FAB_WHATSAPP, fabActions, FOOTER, HEADER_ACTIONS, LEGAL_BLOCKS, LEGAL_NOTICES,
  LOCAL_MODULES, MEGA_MENU, MODULES, SOS, TIERS, UTILITY, applyDataSaver, readDataSaver, writeDataSaver,
} from "./hub";

const read = (p: string) => readFileSync(path.resolve(__dirname, "..", p), "utf8");
const store = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
};

describe("hub menu (Revision 2)", () => {
  it("has Home, Services, Community, About, Support with the document's item names", () => {
    expect(MEGA_MENU.map((m) => m.label)).toEqual(["Home", "Services", "Community", "About", "Support"]);
    const names = (l: string) => MEGA_MENU.find((m) => m.label === l)!.sub.map((s) => s.label);
    expect(names("Services")).toEqual([
      "BSD Wales Directory", "Privilege Pass & Deals", "Community Marketplace", "Housing & Sublet Shield", "Jobs, Skills & Career", "Travel & Mobility Guide",
    ]);
    expect(names("Community")).toEqual([
      "Student Portal", "Newcomer Portal", "Events & Culture", "Community Voice & Q&A", "Community Care & Support Hub", "Resources & Heritage", "Impact & Volunteer Hub",
    ]);
    expect(names("About")).toEqual(["Mission", "Vision", "Strategic Pillars & CIC Roadmap"]);
    expect(names("Support")).toEqual(["Helpdesk", "Direct Support & Inquiries"]);
    expect(HEADER_ACTIONS.map((a) => a.label)).toEqual(["Search", "Saved Items", "My BayConnect"]);
  });

  it("points the portal items at the /portal paths and every local link (levels 2 and 3) at a real page", () => {
    const subs = MEGA_MENU.flatMap((m) => m.sub);
    const hrefs = [...subs.map((s) => s.href), ...subs.flatMap((s) => (s.sub ?? []).map((d) => d.href)), ...FOOTER.utilities.map((u) => u.href)];
    expect(hrefs).toContain("/portal/students");
    expect(hrefs).toContain("/portal/newcomers");
    expect(hrefs).not.toContain("/students");
    for (const h of hrefs.filter((x) => x.startsWith("/"))) {
      const p = h.split(/[?#]/)[0]!;
      expect(existsSync(path.resolve(__dirname, "..", `app/(hub)/hub-site${p}/page.tsx`)), h).toBe(true);
    }
  });

  it("gives every hub of Services and Community its third level of the document, and About its /about anchors", () => {
    const deep = (l: string) => Object.fromEntries(MEGA_MENU.find((m) => m.label === l)!.sub.map((s) => [s.label, (s.sub ?? []).map((d) => d.label)]));
    expect(deep("Services")["Housing & Sublet Shield"]).toEqual(["Anti-Scam Shield", "Verified Rooms", "Deposit Calculator"]);
    expect(deep("Community")["Newcomer Portal"]).toHaveLength(9);
    for (const l of ["Services", "Community"]) for (const [k, v] of Object.entries(deep(l))) expect(v.length, k).toBeGreaterThan(1);
    expect(MEGA_MENU.find((m) => m.label === "About")!.sub.map((s) => s.href)).toEqual(["/about#mission", "/about#vision", "/about#pillars"]);
    const about = read("app/(hub)/hub-site/about/page.tsx");
    for (const id of ["mission", "vision", "pillars", "roadmap"]) expect(about).toContain(`id="${id}"`);
  });
});

describe("hub modules and stub routes", () => {
  it("lists 12 hubs in 4 tiers, 9 of them local with a page each", () => {
    expect(MODULES).toHaveLength(12);
    expect(new Set(MODULES.map((m) => m.tier))).toEqual(new Set(TIERS));
    expect(LOCAL_MODULES.map((m) => m.href)).toEqual(["/portal", "/housing", "/jobs", "/community-voice", "/events", "/resources", "/travel", "/volunteer", "/care"]);
    // Modules with a real page no longer have a ComingSoon stub.
    const REAL = new Set(["/care", "/portal", "/housing", "/jobs", "/community-voice", "/events", "/resources", "/travel", "/volunteer"]);
    for (const m of LOCAL_MODULES.filter((x) => !REAL.has(x.href))) expect(read(`app/(hub)/hub-site${m.href}/page.tsx`)).toContain(`path="${m.href}"`);
  });

  it("has a stub page for the portal sub pages and the three policy hubs, and none for the old /students", () => {
    expect(EXTRA_PAGES.map((p) => p.href)).toEqual(["/portal/students", "/portal/newcomers", "/legal", "/terms", "/governance"]);
    for (const p of EXTRA_PAGES.filter((x) => !x.href.startsWith("/portal") && !["/legal", "/terms", "/governance"].includes(x.href))) expect(read(`app/(hub)/hub-site${p.href}/page.tsx`)).toContain(`path="${p.href}"`);
    expect(() => read("app/(hub)/hub-site/students/page.tsx")).toThrow();
  });
});

describe("FAB sheet", () => {
  it("has the six actions of the document and WhatsApp Support only inside the sheet", () => {
    expect(FAB_ACTIONS.map((a) => a.label)).toEqual(["Post Business", "Post Item", "Post Housing", "Post Job", "Ask Community", "Request Care / Hadiya", "Submit Story / Blog"]);
    expect(FAB_WHATSAPP.label).toBe("WhatsApp Support");
    expect(fabActions("/events/new")[0]!.label).toBe("Host an Event");
    expect(fabActions("/community-voice")).toHaveLength(6);
    expect(fabActions("/jobs").map((a) => a.label)).toEqual(["Post Vacancy", "Post Housing", "Post Item", "Ask Community"]);
    expect(fabActions("/housing")).toBe(FAB_ACTIONS);
    const fab = read("components/hub/HubFab.tsx");
    expect(fab).toContain("bottom-[calc(80px+env(safe-area-inset-bottom))] right-5");
    expect(fab.match(/<dialog/g)).toHaveLength(1);
    expect(read("app/(hub)/hub-site/layout.tsx")).not.toMatch(/whatsapp/i);
  });

  it("keeps the 64px bottom nav", () => {
    expect(read("components/BottomNav.tsx")).toContain("h-[calc(4rem+env(safe-area-inset-bottom))]");
  });
});

describe("footer and legal banner", () => {
  it("has 12 hubs in the document order, the utilities and the governance links", () => {
    const hubs = FOOTER.hubCodes.map((c) => MODULES.find((m) => m.code === c)?.name);
    expect(hubs).toEqual([
      "Newcomer & Student Portal", "BSD Wales Directory", "Privilege Pass & Deals", "Community Marketplace", "Housing & Sublet Shield", "Jobs, Skills & Career",
      "Travel & Mobility Guide", "Events & Culture", "Community Voice & Q&A", "Community Care & Support Hub", "Resources & Heritage", "Impact & Volunteer Hub",
    ]);
    expect(FOOTER.utilities.map((u) => u.label)).toEqual(["Smart Bin Day", "DVLA Ride Share", "Privilege Pass & Local Deals", "30-Day Newcomer Guide", "NVR Helper", "Print Book Order", "CV Builder"]);
    expect(FOOTER.governance.map((g) => g.href.replace(/^https?:\/\/[^/]+/, ""))).toEqual(["/legal", "/terms", "/governance", "/terms#events", "/governance#standards", "/governance#safeguarding", "/contact"]);
    expect(FOOTER.socials).toHaveLength(8);
    expect(FOOTER.about).toContain("(SA1-SA7)");
  });

  it("has five short notices, the exact credit strip and the long text kept verbatim for /legal", () => {
    expect(LEGAL_NOTICES.map((n) => n.title)).toEqual(["OISC", "UKVI", "GDPR", "DVLA", "Hadiya"]);
    expect(CREDIT_STRIP).toBe("© 2026 BayConnect Ecosystem. All Rights Reserved. | Creative Partner: CREOVA Studio.");
    expect(NONPROFIT_LINE).toBe("A Non-Profit Community Initiative | CIC Incorporation in Progress");
    expect(read("components/hub/LegalBanner.tsx")).toContain("NONPROFIT_LINE");
    expect(LEGAL_BLOCKS.map((b) => b.title)).toEqual(["OISC IMMIGRATION DISCLAIMER", "UKVI STUDENT VISA COMPLIANCE", "UK GDPR 24-HOUR DATA PURGE", "DVLA CARPOOLING COMPLIANCE"]);
    expect(LEGAL_BLOCKS[3].text).toContain("non-commercial,fuel");
  });
});

describe("utility bar", () => {
  it("is 36px, static, English only, with four notification groups and SOS dial links", () => {
    expect(UTILITY.place).toBe("Swansea SA1");
    expect(UTILITY.languages).toEqual(["EN", "বাংলা", "Cymraeg"]);
    expect(UTILITY.notifications).toEqual(["Care & SOS", "Jobs & Visas", "Housing & Market", "Pass & Deals"]);
    expect(read("components/hub/UtilityBar.tsx")).toContain("h-9 bg-top-bar");
    expect(SOS.hotlines.map((h) => h.tel)).toEqual(["tel:111", "tel:116123", "tel:999", "tel:+442075840081"]);
    expect(SOS.hubs).toHaveLength(4);
  });
});

describe("hub copy", () => {
  it("uses no em dashes", () => {
    for (const f of ["lib/hub.ts", "components/hub/HubFab.tsx", "components/hub/UtilityBar.tsx", "components/hub/SosModal.tsx", "components/hub/Footer.tsx", "components/hub/LegalBanner.tsx"])
      expect(read(f), f).not.toContain("—");
  });
});

describe("data saver", () => {
  it("defaults to off and remembers the choice", () => {
    const s = store();
    expect(readDataSaver(s)).toBe(false);
    writeDataSaver(true, s);
    expect(readDataSaver(s)).toBe(true);
    expect(s.getItem(DATA_SAVER_KEY)).toBe("on");
    writeDataSaver(false, s);
    expect(readDataSaver(s)).toBe(false);
  });

  it("survives storage that throws", () => {
    const bad = { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); } };
    expect(readDataSaver(bad)).toBe(false);
    expect(() => writeDataSaver(true, bad)).not.toThrow();
  });

  it("sets and clears the data-saver class, and the stylesheet hides images under it", () => {
    const set = new Set<string>();
    const root = { classList: { toggle: (c: string, on?: boolean) => { if (on) set.add(c); else set.delete(c); return !!on; } } };
    applyDataSaver(true, root);
    expect(set.has("data-saver")).toBe(true);
    applyDataSaver(false, root);
    expect(set.has("data-saver")).toBe(false);
    expect(read("app/globals.css")).toMatch(/\.data-saver img:not\(\[data-essential\]\)/);
  });
});

describe("hub touch targets (48px)", () => {
  it("menu, utility bar, fab, sos and footer controls keep a 48px target", () => {
    expect(read("components/hub/MegaMenu.tsx").match(/min-h-12/g)!.length).toBeGreaterThanOrEqual(3);
    expect(read("components/hub/MegaMenu.tsx")).toContain("h-12 w-12");
    expect(read("components/hub/UtilityBar.tsx")).toContain("before:-inset-y-1.5"); // 36px + 12px = 48px
    expect(read("components/hub/HubFab.tsx").match(/min-h-12|h-12 w-12/g)!.length).toBeGreaterThanOrEqual(2);
    expect(read("components/hub/SosModal.tsx").match(/min-h-12|h-12 w-12/g)!.length).toBeGreaterThanOrEqual(3);
    expect(read("components/hub/Footer.tsx")).toContain("min-h-12"); // links
    expect(read("components/hub/FooterCol.tsx")).toContain("min-h-12"); // fold headings
  });
});
