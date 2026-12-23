import { describe, it, expect } from "vitest";
import { NAV_KEYS, activeKey, navHref, navKeys, showBottomNav, showFloatingAdd } from "./bottom-nav";

describe("NAV_KEYS", () => {
  it("is in the client order", () => {
    expect(NAV_KEYS).toEqual(["home", "search", "pass", "market", "profile"]);
  });
});

describe("navKeys", () => {
  it("puts + in the middle on the hub and gives the Portal its own five", () => {
    expect(navKeys("bsd", "/")).toEqual(NAV_KEYS);
    expect(navKeys("hub", "/housing")).toEqual(["home", "search", "add", "market", "profile"]);
    expect(navKeys("hub", "/portal/mentor")).toEqual(["home", "checklist", "pass", "community", "profile"]);
    expect(activeKey("hub", "/portal/checklist")).toBe("checklist");
    expect(navKeys("hub", "/jobs/cv")).toEqual(["home", "search", "add", "jobs", "profile"]);
    expect([activeKey("hub", "/jobs"), navHref("hub", "jobs")]).toEqual(["jobs", "/jobs"]);
    expect([showFloatingAdd("market", "/"), showFloatingAdd("hub", "/"), showFloatingAdd("hub", "/portal")]).toEqual([true, false, true]);
  });
});

describe("navHref", () => {
  it.each([
    ["bsd", "home", "/"],
    ["bsd", "search", "/search"],
    ["bsd", "pass", "https://card.bsd.wales"],
    ["bsd", "market", "https://marketplace.bsd.wales"],
    ["bsd", "profile", "/account"],
    ["card", "home", "https://bsd.wales/"],
    ["card", "search", "https://bsd.wales/search"],
    ["card", "pass", "https://card.bsd.wales"],
    ["card", "market", "https://marketplace.bsd.wales"],
    ["card", "profile", "https://bsd.wales/account"],
    ["market", "home", "https://bsd.wales/"],
    ["market", "search", "https://bsd.wales/search"],
    ["market", "pass", "https://card.bsd.wales"],
    ["market", "market", "https://marketplace.bsd.wales"],
    ["market", "profile", "https://bsd.wales/account"],
    ["hub", "home", "/"],
    ["hub", "pass", "https://card.bsd.wales"],
    ["hub", "search", "/search"],
    ["hub", "profile", "/me"],
  ] as const)("%s %s", (site, key, href) => {
    expect(navHref(site, key)).toBe(href);
  });
});

describe("activeKey", () => {
  it.each([
    ["/", "home"],
    ["/search", "search"],
    ["/search/x", "search"],
    ["/account", "profile"],
    ["/categories", null],
    ["/faq", null],
    ["/submit", null],
    ["/searchable", null],
    ["/accounts", null],
    ["/admin", null],
  ] as const)("bsd %s", (path, key) => {
    expect(activeKey("bsd", path)).toBe(key);
  });

  it("card is always pass and market is always market", () => {
    expect(activeKey("card", "/")).toBe("pass");
    expect(activeKey("card", "/anything")).toBe("pass");
    expect(activeKey("market", "/")).toBe("market");
    expect(activeKey("market", "/x/y")).toBe("market");
  });
});

describe("showBottomNav", () => {
  it.each([
    ["/admin", false],
    ["/admin/queue", false],
    ["/administrator", true],
    ["/", true],
    ["/search", true],
  ] as const)("%s", (path, shown) => {
    expect(showBottomNav(path)).toBe(shown);
  });
});
