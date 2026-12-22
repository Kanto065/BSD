import { describe, expect, it } from "vitest";
import { ALL_DISTRICTS, areaName, broaden, countLine, readFilters, searchHref } from "./search-filters";
import { activityText } from "./activity";
import { readFileSync } from "node:fs";
import path from "node:path";

describe("search filters", () => {
  it("keeps known values and drops the rest", () => {
    const f = readFilters({ q: " biryani ", district: "sa5", zone: "zone-9", payment: "Cash", sort: "drop table", open: ["1", "0"], locality: "uplands" });
    expect(f).toMatchObject({ q: "biryani", district: "SA5", zone: "", payment: "Cash", sort: "", open: "1", locality: "uplands" });
    expect(searchHref({ q: "a&b", district: "SA5" }, 2)).toBe("/search?q=a%26b&district=SA5&page=2");
    expect(searchHref({})).toBe("/search");
  });
  it("widens a postcode to its zone, then to everywhere, then stops", () => {
    const zone = broaden(readFilters({ district: "SA11", q: "x" }))!;
    expect(zone).toMatchObject({ district: "", zone: "zone-2", q: "x" });
    expect(broaden(readFilters({ locality: "uplands" }))!.zone).toBe("zone-1");
    const all = broaden(zone)!;
    expect(all.zone).toBe("");
    expect(broaden(all)).toBeNull();
  });
  it("says Verified only when the badge filter is on", () => {
    expect(countLine(24, readFilters({ zone: "zone-1", verified: "1" }))).toBe("Showing 24 Verified Listings in Greater Swansea & Gower (SA1–SA7)");
    expect(countLine(1, readFilters({ district: "SA1" }))).toBe("Showing 1 Listing in SA1");
    expect(areaName(readFilters({}))).toBe("South Wales");
  });
  it("puts every district on the tile map once", () => {
    const src = readFileSync(path.resolve(__dirname, "../components/DistrictMap.tsx"), "utf8");
    const cells = [...src.matchAll(/\["(SA\d+)", (\d), (\d)\]/g)];
    expect(cells.map((m) => m[1]).sort()).toEqual([...ALL_DISTRICTS].sort());
    expect(new Set(cells.map((m) => `${m[2]}-${m[3]}`)).size).toBe(cells.length);
  });
});

describe("activity line", () => {
  it("names a district only when the API gives one", () => {
    expect(activityText({ kind: "saving", shop: "Bengal Spice", pence: 850, area: "SA1" })).toBe("A resident in SA1 saved £8.50 at Bengal Spice");
    expect(activityText({ kind: "saving", shop: "Bengal Spice", pence: 850, area: null })).toContain("in South Wales");
    expect(activityText({ kind: "offer", shop: "Cafe", title: "10% off", student: true })).toBe("New Student Deal at Cafe, 10% off");
  });
});
