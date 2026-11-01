import { describe, expect, it } from "vitest";
import { applyFloor, binLink, refCode, whatsappText } from "../src/common/portal.js";

describe("portal rules", () => {
  it("hides small counters", () => {
    expect(applyFloor(9)).toBeNull();
    expect(applyFloor(10)).toBe(10);
  });
  it("formats the reference", () => {
    expect(refCode(7)).toBe("#BC-PORTAL-0007");
    expect(whatsappText("GP", "#BC-PORTAL-0007")).toBe("Hi, I am contacting you via BayConnect Student & Newcomer Portal regarding GP. Ref: #BC-PORTAL-0007");
  });
  it("maps a postcode to its council and rejects the rest", () => {
    expect(binLink("sa1 4pe")).toMatchObject({ ok: true, council: "Swansea Council", postcode: "SA1 4PE" });
    expect(binLink("SA10 6AA")).toMatchObject({ ok: true, council: "Neath Port Talbot Council" });
    expect(binLink("SA31 1AA")).toMatchObject({ ok: true, council: "Carmarthenshire County Council" });
    expect(binLink("CF10 1AA").ok).toBe(false);
    expect(binLink("SA1").ok).toBe(false);
  });
});
