import { describe, it, expect } from "vitest";
import { ZONES } from "./content";
import { localitySlug } from "./slug";
import { AREA_OPTIONS, cleanDistrict, districtLabel, districtOfArea } from "./areas";

describe("areas", () => {
  it("puts every area of the zones in a sector of the same zone", () => {
    for (const z of ZONES) for (const l of z.localities) expect(z.districts, l).toContain(districtOfArea(localitySlug(l)));
    expect(AREA_OPTIONS).toHaveLength(ZONES.flatMap((z) => z.localities).length);
  });
  it("labels and cleans", () => {
    expect(districtLabel("SA2")).toBe("SA2, Uplands");
    expect(districtLabel("SA32")).toBe("SA32");
    expect(cleanDistrict("sa5")).toBe("SA5");
    expect(cleanDistrict("CF10")).toBe("");
    expect(districtOfArea("nowhere")).toBe("");
  });
});
