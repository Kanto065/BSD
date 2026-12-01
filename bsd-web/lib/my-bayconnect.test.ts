import { describe, expect, it } from "vitest";
import {
  BELL, DASH, GROUPS, GROUP_LABEL, PREVIEW, TABS, TAB_LABEL, badgeText, directoryRows, groupNotifications, messageHref, postingHref, savedHref, statusLabel,
  tabFrom, tabHref, tabKey, type Notification,
} from "./my-bayconnect";

describe("tabs", () => {
  it("has the six doc tabs in order with the doc's labels", () => {
    expect(TABS).toEqual(["overview", "saved", "posts", "applications", "settings", "impact"]);
    expect(Object.values(TAB_LABEL.en)).toEqual([
      "Overview & Digital Pass", "Saved Items & Alerts (❤️)", "My Postings & Listings", "Applications & Messages", "Account & Postcode Settings", "Impact & Reference Vault",
    ]);
  });
  it("reads ?tab= safely and builds links", () => {
    expect(tabFrom("saved")).toBe("saved");
    expect(tabFrom(["impact"])).toBe("overview");
    expect(tabFrom("nope")).toBe("overview");
    expect(tabFrom(undefined)).toBe("overview");
    expect(tabHref("overview")).toBe("/me");
    expect(tabHref("settings")).toBe("/me?tab=settings");
  });
  it("moves with arrow keys, Home and End", () => {
    expect(tabKey("overview", "ArrowRight")).toBe("saved");
    expect(tabKey("overview", "ArrowLeft")).toBe("impact");
    expect(tabKey("impact", "ArrowRight")).toBe("overview");
    expect(tabKey("posts", "Home")).toBe("overview");
    expect(tabKey("posts", "End")).toBe("impact");
    expect(tabKey("posts", "a")).toBeNull();
  });
});

describe("links", () => {
  it("uses a stored link first, else builds one per module", () => {
    expect(savedHref({ module: "directory", refId: "x", href: "/own" })).toBe("/own");
    expect(savedHref({ module: "housing", refId: "flat-1", href: null })).toBe("/housing/listing/flat-1");
    expect(savedHref({ module: "jobs", refId: "j1", href: null })).toBe("/jobs/j1");
    expect(savedHref({ module: "voice", refId: "12", href: null })).toBe("/community-voice/q/12");
    expect(savedHref({ module: "petition", refId: "12", href: null })).toBe("/community-voice/petitions/12");
    expect(savedHref({ module: "market", refId: "a b", href: null })).toBe("https://marketplace.bsd.wales/listing/a%20b");
    expect(savedHref({ module: "other", refId: "x", href: null })).toBe("/me?tab=saved");
    expect(postingHref({ module: "housing" })).toBe("/housing/my");
    expect(postingHref({ module: "ride" })).toBe("/travel/rides/mine");
    expect(messageHref({ module: "market" })).toBe("https://marketplace.bsd.wales/messages");
  });
  it("turns device saves into account rows", () => {
    expect(directoryRows(["cafe"], { cafe: "Cafe" })).toEqual([{ module: "directory", refId: "cafe", title: "Cafe", href: expect.stringMatching(/\/businesses\/cafe$/) }]);
    expect(directoryRows(["shop"])[0]!.title).toBe("shop");
  });
});

describe("bell", () => {
  it("always shows the four groups in the doc order", () => {
    const n = (id: string, group: Notification["group"]): Notification => ({ id, group, title: id, body: "", href: null, readAt: null, createdAt: "" });
    const g = groupNotifications([n("a", "PASS_DEALS"), n("b", "CARE_SOS"), n("c", "PASS_DEALS")]);
    expect(g.map((x) => x.group)).toEqual(["CARE_SOS", "JOBS_VISAS", "HOUSING_MARKET", "PASS_DEALS"]);
    expect(g[3]!.items.map((x) => x.id)).toEqual(["a", "c"]);
    expect(g[1]!.items).toEqual([]);
  });
  it("caps the badge", () => {
    expect(badgeText(0)).toBe("");
    expect(badgeText(3)).toBe("3");
    expect(badgeText(12)).toBe("9+");
  });
  it("has the signed-out prompt", () => {
    expect(BELL.en.signIn).toBe("Sign in to see notifications");
  });
});

describe("words", () => {
  it("has Bangla for every English key", () => {
    for (const d of [BELL, DASH, PREVIEW, TAB_LABEL, GROUP_LABEL] as Record<"en" | "bn", Record<string, unknown>>[]) {
      expect(Object.keys(d.bn).sort()).toEqual(Object.keys(d.en).sort());
    }
    for (const g of GROUPS) expect(GROUP_LABEL.bn[g]).toBeTruthy();
  });
  it("uses the doc's preview wording", () => {
    expect(PREVIEW.en.go).toBe("👤 Go to My BayConnect Dashboard");
    expect(PREVIEW.en.apps(1)).toBe("Applications (1 Active)");
    expect(PREVIEW.en.msgs(2)).toBe("Messages (2 Unread)");
  });
  it("labels statuses and falls back to the raw value", () => {
    expect(statusLabel("SHORTLISTED", "en")).toBe("Shortlisted");
    expect(statusLabel("SHORTLISTED", "bn")).toBe("শর্টলিস্টেড");
    expect(statusLabel("ODD", "bn")).toBe("ODD");
  });
});
