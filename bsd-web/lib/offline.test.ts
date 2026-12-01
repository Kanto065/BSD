import { afterEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { bodyToInit, formToBody, isRetryable, replay } from "@/lib/outbox";
import { OFFLINE_TEXT, SOS_TEXT } from "@/lib/sos-i18n";
import { SOS } from "@/lib/hub";
import { isVolunteerCode } from "@/lib/events";

afterEach(() => vi.unstubAllGlobals());

describe("outbox", () => {
  it("retries only on no signal, 429 and 5xx", () => {
    expect([null, 429, 500, 503].every(isRetryable)).toBe(true);
    expect([200, 400, 401, 404, 422].some(isRetryable)).toBe(false);
  });

  it("keeps a multipart post, photos included, through the queue", () => {
    const f = new FormData();
    f.append("title", "Sofa");
    f.append("images", new File(["x"], "a.png", { type: "image/png" }));
    const back = bodyToInit(formToBody(f)).body as FormData;
    expect(back.get("title")).toBe("Sofa");
    expect((back.get("images") as File).name).toBe("a.png");
    expect(bodyToInit({ json: "{}" })).toEqual({ body: "{}", headers: { "content-type": "application/json" } });
  });

  it("replay: null to retry, the answer otherwise, and the draft back only when refused", async () => {
    const e = { kind: "care" as const, url: "https://api.test/hadiya/submit", body: { json: "{}" }, draft: { name: "A" }, at: 0 };
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));
    expect(await replay(e)).toBeNull();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("", { status: 503 })));
    expect(await replay(e)).toBeNull();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ ticket: "T1" })));
    expect(await replay(e)).toEqual({ ok: true, status: 200, data: { ticket: "T1" } });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ error: "bad" }, { status: 400 })));
    expect(await replay(e)).toEqual({ ok: false, status: 400, data: { error: "bad" }, draft: { name: "A" } });
  });

  it("the worker copy uses the same database, tag and retry rule", () => {
    const sw = readFileSync(path.resolve(__dirname, "../public/outbox-sw.js"), "utf8");
    expect(sw).toContain('indexedDB.open("bc-outbox", 1)');
    expect(sw).toContain('e.tag === "bc-outbox"');
    expect(sw).toContain("status === null || status === 429 || status >= 500");
    const hub = readFileSync(path.resolve(__dirname, "../public/hub-sw.js"), "utf8");
    for (const p of ["/offline", "/portal/newcomers", "/travel/cheat-sheet", "/travel"]) expect(hub).toContain(`"${p}"`);
    expect(hub).toContain('importScripts("/outbox-sw.js")');
  });
});

describe("SOS and offline text", () => {
  it("has the three options in the client's words, with every hotline inside, in both languages", () => {
    const en = SOS_TEXT.en;
    expect([en.nhs.label, en.food.label, en.help.label]).toEqual(["🏥 Urgent NHS / Medical Signpost", "🍲 Emergency Food & Warm Hub Locator", "🤝 Confidential Community Help"]);
    for (const lang of ["en", "bn"] as const) {
      const s = SOS_TEXT[lang];
      expect([...s.nhs.hotlines, ...s.help.hotlines].map((h) => h.tel).sort()).toEqual(SOS.hotlines.map((h) => h.tel).sort());
      expect(s.food.hubs.map((h) => h.name)).toEqual(SOS.hubs.map((h) => h.name));
    }
    expect(SOS_TEXT.bn.title).not.toBe(SOS_TEXT.en.title);
  });

  it("uses the client's offline headline", () => {
    expect(OFFLINE_TEXT.en.title).toBe("You're offline, but your cached Pass, 30-Day Guide & Emergency SOS are still active");
    expect(OFFLINE_TEXT.bn.links.map((l) => l.href)).toEqual(OFFLINE_TEXT.en.links.map((l) => l.href));
  });
});

describe("volunteer QR", () => {
  it("accepts a volunteer code and ignores tickets and links", () => {
    expect(isVolunteerCode("VOL-7K3QXP")).toBe(true);
    expect(isVolunteerCode(" vol7k3qxp ")).toBe(true);
    expect(isVolunteerCode("EV-7K3QXP")).toBe(false);
    expect(isVolunteerCode("https://bayconnect.uk")).toBe(false);
  });
});
