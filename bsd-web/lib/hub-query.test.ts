import { describe, expect, it } from "vitest";
import { parseQuery } from "./hub-query";

describe("parseQuery", () => {
  it("maps Banglish and Bangla words to English", () => {
    expect(parseQuery("bari").text).toBe("room");
    expect(parseQuery("বাসা ভাড়া").text).toBe("room rent");
    expect(parseQuery("chakri").text).toBe("job");
    expect(parseQuery("চাকরি").text).toBe("job");
    expect(parseQuery("khabar").text).toBe("halal food");
    expect(parseQuery("halal").text).toBe("halal food");
    expect(parseQuery("daktar").text).toBe("GP");
    expect(parseQuery("ডাক্তার").text).toBe("GP");
    expect(parseQuery("masjid").text).toBe("mosque");
    expect(parseQuery("মসজিদ কোথায়?").text).toBe("mosque");
    expect(parseQuery("kom dam basha").text).toBe("cheap room");
  });

  it("drops filler words of a spoken question", () => {
    expect(parseQuery("GP registration kivabe korbo").text).toBe("gp registration");
    expect(parseQuery("Where is the nearest mosque?").text).toBe("nearest mosque");
  });

  it("finds near me, a postcode, student, free and a module", () => {
    const a = parseQuery("chakri near me");
    expect(a).toMatchObject({ text: "job", near: true, tab: "jobs", district: null });
    const b = parseQuery("student basha SA2 1AB");
    expect(b).toMatchObject({ district: "SA2", student: true, tab: "housing" });
    expect(b.text).toBe("student room");
    const c = parseQuery("free sofa sa11");
    expect(c).toMatchObject({ free: true, district: "SA11", text: "sofa", tab: null });
    expect(parseQuery("কাছে মসজিদ").near).toBe(true);
    expect(parseQuery("Eid mela").tab).toBe("events");
  });

  it("leaves plain English alone", () => {
    expect(parseQuery("Mental Health Support")).toEqual({ text: "mental health support", near: false, district: null, tab: null, student: false, free: false });
    expect(parseQuery("   ").text).toBe("");
  });
});
