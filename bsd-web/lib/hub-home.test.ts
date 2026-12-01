import { describe, expect, it } from "vitest";
import { COMMUNITY, ESSENTIALS, FAQ, HOME, ONBOARD, SEARCH, TABS, MAIN_TABS, apiSearchPath, daysUntil, fill, hitHref, orderCards, recommended } from "./hub-home";
import { nearestDistrict } from "./near-api";

// Every { en, bn } pair in a value, however deep.
function pairs(v: unknown, out: { en: string; bn: string }[] = []) {
  if (v && typeof v === "object") {
    if ("en" in v && "bn" in v) out.push(v as { en: string; bn: string });
    else for (const x of Object.values(v)) pairs(x, out);
  }
  return out;
}

describe("homepage copy", () => {
  it("uses the document's wording", () => {
    expect(HOME.headline.en).toBe("South Wales’ Digital Community Information, Support & Opportunity Ecosystem");
    expect(HOME.statement.en.startsWith("One Account. One Verification. One Dashboard.")).toBe(true);
    expect(HOME.s3Title.en).toBe("Your Daily Essentials in South Wales");
    expect(HOME.s4Title.en).toBe("Connect, Support & Thrive Together");
    expect(ESSENTIALS.map((c) => c.name.en)).toEqual(["BSD Wales Directory", "Privilege Pass & Deals", "Community Marketplace", "Housing & Sublet Shield", "Jobs, Skills & Career", "Travel & Mobility Guide"]);
    expect(COMMUNITY).toHaveLength(6);
    expect(FAQ.map((f) => f.q.en)).toEqual(["How do I register with a GP?", "How do I find housing?", "Where is the nearest Mosque?"]);
    expect(TABS.slice(0, MAIN_TABS).map((t) => t.label.en)).toEqual(["All", "Directory", "Marketplace", "Housing", "Jobs", "Travel", "Student", "Community"]);
    expect(TABS.slice(MAIN_TABS).map((t) => t.label.en)).toEqual(["Pass", "Events", "Newcomer", "Resources"]);
  });

  it("has Bangla for every string", () => {
    const all = pairs([HOME, FAQ, ESSENTIALS, COMMUNITY, ONBOARD, SEARCH, TABS]);
    expect(all.length).toBeGreaterThan(150);
    for (const p of all) {
      expect(p.bn.trim(), p.en).not.toBe("");
      expect(/[ঀ-৿]/.test(p.bn) || /^[A-Z][\w&' ]+$/.test(p.bn) || p.bn === p.en, p.en).toBe(true);
    }
  });
});

describe("onboarding order", () => {
  it("brings the need first, then the role, and keeps the rest in order", () => {
    expect(recommended(null)).toEqual([]);
    const keys = recommended({ role: "STUDENT", need: "HOUSING" });
    expect(keys.slice(0, 3)).toEqual(["housing", "jobs", "portal"]);
    expect(orderCards(ESSENTIALS, keys).map((c) => c.key)).toEqual(["housing", "jobs", "travel", "directory", "pass", "market"]);
    expect(orderCards(ESSENTIALS, []).map((c) => c.key)).toEqual(ESSENTIALS.map((c) => c.key));
  });
});

describe("search helpers", () => {
  it("builds the API path from the form", () => {
    expect(apiSearchPath({ q: "halal food", tab: "directory", zone: "zone-1", verified: true }, 20)).toBe("/hub/search?q=halal+food&modules=directory&zone=zone-1&verified=1&limit=20");
    expect(apiSearchPath({ tab: "student", near: "SA2", miles: "10" }, 5)).toBe("/hub/search?modules=guides%2Cjobs%2Chousing&near=SA2&miles=10&student=1&limit=5");
    expect(apiSearchPath({ q: "x", tab: "nope" }, 5)).toBe("/hub/search?q=x&limit=5");
  });

  it("links each result to its module", () => {
    expect(hitHref({ module: "housing", id: "nice-room" })).toBe("/housing/listing/nice-room");
    expect(hitHref({ module: "market", id: "rice-cooker" })).toBe("https://marketplace.bsd.wales/listing/rice-cooker");
    expect(hitHref({ module: "voice", id: "12" })).toBe("/community-voice/q/12");
  });

  it("counts days to an event in London time and fills placeholders", () => {
    const now = new Date("2026-12-01T23:30:00Z");
    expect(daysUntil("2026-12-02T09:00:00Z", now)).toBe(1);
    expect(daysUntil("2026-12-05T09:00:00Z", now)).toBe(4);
    expect(fill("Welcome Back, {name}", { name: "Rina" })).toBe("Welcome Back, Rina");
  });

  it("turns a GPS point into the nearest district", () => {
    expect(nearestDistrict({ lat: 51.627, lng: -3.94 })).toBe("SA1");
    expect(nearestDistrict({ lat: 51.68, lng: -3.765 })).toBe("SA11");
  });
});
