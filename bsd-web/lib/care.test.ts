import { describe, expect, it } from "vitest";
import { FAQ, buildSearchItems, mapsLink, normaliseTicket, searchCare } from "@/lib/care";
import { isRetryable } from "@/lib/care-draft";

const hubs = [{ name: "Manselton Community Drop-In", location: "Manselton Area", district: "SA5", services: "Local warm space, free tea/coffee" }];

describe("care search", () => {
  const items = buildSearchItems(hubs);
  it("finds services by English and Banglish words", () => {
    expect(searchCare(items, "iftar")[0]?.href).toContain("RAMADAN_IFTAR");
    expect(searchCare(items, "roza pack")[0]?.href).toContain("RAMADAN_IFTAR");
    expect(searchCare(items, "blankets")[0]?.href).toContain("WINTER_WARMTH");
  });
  it("finds warm hubs and requires every word", () => {
    expect(searchCare(items, "manselton warm")[0]?.title).toMatch(/Manselton/);
    expect(searchCare(items, "iftar manselton")).toEqual([]);
  });
  it("returns nothing for empty input", () => expect(searchCare(items, "  ")).toEqual([]));
});

describe("ticket and links", () => {
  it("normalises ticket forms", () => {
    expect(normaliseTicket("hd-104")).toBe("#HD-104");
    expect(normaliseTicket("#HD-0104")).toBe("#HD-104");
    expect(normaliseTicket("104")).toBe("#HD-104");
    expect(normaliseTicket("abc")).toBeNull();
  });
  it("builds an encoded maps link", () => expect(mapsLink("A & B")).toBe("https://www.google.com/maps/search/?api=1&query=A%20%26%20B"));
  it("keeps the four FAQ items", () => expect(FAQ).toHaveLength(4));
  it("retries only when trying again can help", () => {
    expect([null, 429, 500, 503].every(isRetryable)).toBe(true);
    expect([400, 404].some(isRetryable)).toBe(false);
  });
});
