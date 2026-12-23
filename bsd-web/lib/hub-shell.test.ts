import { describe, expect, it } from "vitest";
import { CREDIT_STRIP, FAB_ACTIONS, FAB_WHATSAPP, FOOTER, HEADER_ACTIONS, MODULE_FAB, PORTAL_FAB_ACTIONS, PORTAL_FAB_WHATSAPP, LEGAL_NOTICES, MEGA_MENU, MODULES, NONPROFIT_LINE, UTILITY } from "./hub";
import { BN, SHELL, tl } from "./hub-shell-i18n";
import { activeKey } from "./bottom-nav";
import { resolveRoute } from "./site";
import { DEFAULT_CONFIG, hiddenModuleLinks, isHiddenHref, moduleKeysFor } from "./sections";

describe("hub shell Bangla", () => {
  it("has Bangla for every menu, footer, sheet, notice and notification label", () => {
    const labels = [
      ...MEGA_MENU.flatMap((m) => [m.label, ...m.sub.flatMap((s) => [s.label, ...(s.sub ?? []).map((d) => d.label)])]),
      ...HEADER_ACTIONS.map((a) => a.label),
      ...FAB_ACTIONS.map((a) => a.label),
      ...Object.values(MODULE_FAB).flat().map((a) => a.label),
      FAB_WHATSAPP.label,
      ...PORTAL_FAB_ACTIONS.map((a) => a.label),
      PORTAL_FAB_WHATSAPP.label,
      ...MODULES.map((m) => m.name),
      FOOTER.about,
      FOOTER.pwa,
      ...FOOTER.utilities.map((u) => u.label),
      ...FOOTER.governance.flatMap((g) => [g.label, g.note]),
      ...LEGAL_NOTICES.map((n) => n.text),
      CREDIT_STRIP,
      NONPROFIT_LINE,
      ...UTILITY.notifications,
    ];
    const missing = labels.filter((l) => !(l in BN));
    expect(missing).toEqual([]);
    expect(tl("Home", "en")).toBe("Home");
    expect(tl("Home", "bn")).toBe("হোম");
  });

  it("has the same fixed strings in both languages", () => {
    expect(Object.keys(SHELL.bn).sort()).toEqual(Object.keys(SHELL.en).sort());
    expect(SHELL.en.slogan).toBe("Connect. Celebrate. Empower.");
  });
});

describe("hub bottom nav", () => {
  it("marks My BayConnect as Profile on the hub only", () => {
    expect(activeKey("hub", "/me")).toBe("profile");
    expect(activeKey("hub", "/me/tickets")).toBe("profile");
    expect(activeKey("bsd", "/me")).toBeNull();
  });
});

describe("secondary redirects", () => {
  it.each([
    ["/pass", "https://card.bsd.wales"],
    ["/directory", "https://bsd.wales"],
    ["/market", "https://marketplace.bsd.wales"],
    ["/support-hub", "/care"],
  ])("bayconnect.uk%s goes to %s", (from, to) => {
    expect(resolveRoute("hub", from)).toEqual({ action: "redirect", to });
  });

  it.each([
    ["/housing", "/housing"],
    ["/jobs", "/jobs"],
    ["/voice", "/community-voice"],
    ["/events", "/events"],
    ["/resources", "/resources"],
    ["/travel", "/travel"],
    ["/volunteer", "/volunteer"],
  ])("bsd.wales%s goes to bayconnect.uk%s", (from, to) => {
    expect(resolveRoute("bsd", from)).toEqual({ action: "redirect", to: "https://bayconnect.uk" + to });
  });

  it("leaves bsd.wales/legal and the hub's own module pages alone", () => {
    expect(resolveRoute("bsd", "/legal")).toEqual({ action: "next" });
    expect(resolveRoute("hub", "/housing")).toEqual({ action: "rewrite", to: "/hub-site/housing" });
  });
});

describe("module switches", () => {
  const off = (...keys: string[]) => ({ ...DEFAULT_CONFIG, sections: Object.fromEntries(keys.map((k) => [k, { visible: false, title: null, body: null }])) });

  it("covers a hub module and everything under it, and the whole market host", () => {
    expect(moduleKeysFor("hub", "/housing")).toEqual(["hub-housing"]);
    expect(moduleKeysFor("hub", "/housing/search")).toEqual(["hub-housing"]);
    expect(moduleKeysFor("hub", "/housingx")).toEqual([]);
    expect(moduleKeysFor("hub", "/")).toEqual([]);
    expect(moduleKeysFor("market", "/")).toEqual(["market"]);
    expect(moduleKeysFor("market", "/search")).toEqual(["market"]);
    expect(moduleKeysFor("bsd", "/housing")).toEqual([]);
  });

  it("drops menu links into switched-off modules", () => {
    const hidden = hiddenModuleLinks(off("hub-housing", "market"));
    expect(hidden).toEqual(["/housing", "https://marketplace.bsd.wales"]);
    expect(isHiddenHref("/housing/tools#rc-h", hidden)).toBe(true);
    expect(isHiddenHref("/portal/newcomers", hidden)).toBe(false);
    expect(isHiddenHref("https://marketplace.bsd.wales/search?free=true", hidden)).toBe(true);
    expect(isHiddenHref("/", hidden)).toBe(false);
    expect(hiddenModuleLinks(DEFAULT_CONFIG)).toEqual([]);
  });
});
