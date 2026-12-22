import { describe, expect, it } from "vitest";
import { sectorPins } from "@/components/housing/ListingResults";
import { videoEmbed } from "./housing-api";

describe("housing helpers", () => {
  it("plays only YouTube and Vimeo links", () => {
    expect(videoEmbed("https://youtu.be/dQw4w9WgXcQ?t=3")).toBe("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ");
    expect(videoEmbed("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBe("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ");
    expect(videoEmbed("https://vimeo.com/123456789")).toBe("https://player.vimeo.com/video/123456789");
    expect(videoEmbed("https://evil.example/watch?v=dQw4w9WgXcQ")).toBeNull();
    expect(videoEmbed(null)).toBeNull();
  });
  it("puts homes on the map by sector, never by address", () => {
    const pins = sectorPins([{ postcodeDistrict: "SA1" }, { postcodeDistrict: "SA1" }, { postcodeDistrict: "CF10" }]);
    expect(pins).toHaveLength(1);
    expect(pins[0]!.properties.categoryName).toBe("2 homes");
  });
});
