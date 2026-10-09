import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { DATA_SAVER_KEY, FAB_ACTIONS, LEGAL_BLOCKS, LOCAL_MODULES, MEGA_MENU, MODULES, TIERS, readDataSaver, writeDataSaver } from "./hub";

const read = (p: string) => readFileSync(path.resolve(__dirname, "..", p), "utf8");
const store = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
};

describe("hub content", () => {
  it("has the 9 menu items in the spec order", () => {
    expect(MEGA_MENU.map((m) => m.label)).toEqual([
      "Home",
      "Newcomer & Students",
      "Housing & Sublet",
      "Jobs & Careers",
      "Directory (BSD)",
      "Privilege Pass",
      "Marketplace & Travel",
      "Community, Events & Voice",
      "Impact & Volunteer Hub",
    ]);
  });

  it("lists 12 modules in 4 tiers, 9 of them local with a page each", () => {
    expect(MODULES).toHaveLength(12);
    expect(new Set(MODULES.map((m) => m.tier))).toEqual(new Set(TIERS));
    expect(LOCAL_MODULES.map((m) => m.href)).toEqual(["/students", "/housing", "/jobs", "/community-voice", "/events", "/resources", "/travel", "/volunteer", "/legal"]);
    for (const m of LOCAL_MODULES) expect(read(`app/(hub)/hub-site${m.href}/page.tsx`)).toContain(`path="${m.href}"`);
  });

  it("has the five FAB actions and four legal blocks", () => {
    expect(FAB_ACTIONS.map((a) => a.label)).toEqual(["Post Job", "Post Housing", "Post Item", "Offer Ride", "Ask Community"]);
    expect(LEGAL_BLOCKS.map((b) => b.title)).toEqual(["OISC IMMIGRATION DISCLAIMER", "UKVI STUDENT VISA COMPLIANCE", "UK GDPR 24-HOUR DATA PURGE", "DVLA CARPOOLING COMPLIANCE"]);
  });

  it("uses no em dashes in hub copy", () => {
    expect(read("lib/hub.ts")).not.toContain("—");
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
});

describe("hub touch targets (48px)", () => {
  it("menu, utility bar, fab and sheet controls are min-h-12 / 48px", () => {
    expect(read("components/hub/MegaMenu.tsx").match(/min-h-12/g)!.length).toBeGreaterThanOrEqual(4);
    expect(read("components/hub/MegaMenu.tsx")).toContain("h-12 w-12");
    expect(read("components/hub/UtilityBar.tsx").match(/min-h-12/g)!.length).toBeGreaterThanOrEqual(3);
    expect(read("components/hub/HubFab.tsx").match(/min-h-12|h-12 w-12/g)!.length).toBeGreaterThanOrEqual(3);
  });
});
