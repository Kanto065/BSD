import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { boot, DEV, type Ctx } from "./helpers/pass.js";
import { openNow, parseHours } from "../src/common/hours.js";
import { isSecure, maskIfSecure } from "../src/common/shield.js";

vi.setConfig({ testTimeout: 90_000, hookTimeout: 240_000 });

describe("hours and open now", () => {
  const h = { mon: { open: "09:00", close: "17:30" }, tue: null, sat: { open: "10:00", close: "14:00" } };
  it("validates", () => {
    expect(parseHours(h)).toEqual(h);
    expect(parseHours({ mon: { open: "18:00", close: "09:00" } })).toBeNull();
    expect(parseHours({ mon: { open: "9am", close: "5pm" } })).toBeNull();
    expect(parseHours({ foo: 1 })).toBeNull();
    expect(parseHours({ mon: null })).toBeNull();
  });
  it("uses London time, closed days and null for unknown", () => {
    // Monday 2 Nov 2026 is GMT, Monday 13 Jul 2026 is BST (UTC+1)
    expect(openNow(h, new Date("2026-11-02T09:00:00Z"))).toBe(true);
    expect(openNow(h, new Date("2026-11-02T17:30:00Z"))).toBe(false);
    expect(openNow(h, new Date("2026-07-13T16:29:00Z"))).toBe(true); // 17:29 BST
    expect(openNow(h, new Date("2026-07-13T07:30:00Z"))).toBe(false); // 08:30 BST, before opening
    expect(openNow(h, new Date("2026-11-03T12:00:00Z"))).toBe(false); // Tuesday closed
    expect(openNow(null)).toBeNull();
  });
  it("secure mode masks", () => {
    expect(isSecure("PRIVACY_SECURE")).toBe(true);
    expect(maskIfSecure("PRIVACY_SECURE", "07700")).toBeNull();
    expect(maskIfSecure("COMMERCIAL_PUBLIC", "07700")).toBe("07700");
  });
});

let c: Ctx;
beforeAll(async () => {
  c = await boot();
});
afterAll(async () => {
  await c?.close();
});

describe("directory privacy shield", () => {
  it("hides numbers, relays a request and releases the number only after approval and the wait", async () => {
    const { biz } = await c.shop(null, { phone: "01792 555 111", whatsapp: "07700 900555", communicationMode: "PRIVACY_SECURE", languages: ["Bengali"], hoursJson: { mon: { open: "00:00", close: "23:59" } } });
    const open = await c.shop(null, { phone: "01792 777 222", whatsapp: "07700 900777" });

    const page = await c.call("GET", `/businesses/${biz.slug}`);
    expect(page.status).toBe(200);
    expect(page.body.communicationMode).toBe("PRIVACY_SECURE");
    expect(page.body.phone).toBeNull();
    expect(page.body.whatsapp).toBeNull();
    expect(page.raw).not.toContain("555 111");
    expect(page.raw).not.toContain("900555");
    expect(page.body.languages).toEqual(["Bengali"]);
    expect(page.body.hours.mon.open).toBe("00:00");
    const search = await c.call("GET", `/businesses/search?lang=Bengali`);
    expect(search.body.items.map((i: { slug: string }) => i.slug)).toContain(biz.slug);
    expect(search.raw).not.toContain("555 111");
    const commercial = await c.call("GET", `/businesses/${open.biz.slug}`);
    expect(commercial.body.phone).toBe("01792 777 222");
    expect(commercial.body.communicationMode).toBe("COMMERCIAL_PUBLIC");

    const seeker = await c.user("Seeker");
    const url = `/shield/directory/${biz.slug}/messages`;
    expect((await c.call("POST", url, { body: { kind: "MESSAGE", body: "Hello there" } })).status).toBe(401);
    expect((await c.call("POST", `/shield/directory/${open.biz.slug}/messages`, { cookie: seeker.cookie, body: { kind: "MESSAGE", body: "Hello there" } })).status).toBe(404); // not a secure listing
    const owner = await c.prisma.business.findUniqueOrThrow({ where: { id: biz.id }, select: { ownerUserId: true } });
    const ownerCookie = (await c.prisma.user.findUniqueOrThrow({ where: { id: owner.ownerUserId! } })).id;
    expect(ownerCookie).toBeTruthy();
    expect((await c.call("POST", url, { cookie: seeker.cookie, body: { kind: "MESSAGE", body: "hi" } })).status).toBe(400);
    expect((await c.call("POST", url, { cookie: seeker.cookie, body: { kind: "MESSAGE", body: "Do you cater for 40 people?" } })).status).toBe(201);
    const req = await c.call("POST", url, { cookie: seeker.cookie, body: { kind: "CONTACT_REQUEST", body: "May I have your contact details?" } });
    expect(req.status).toBe(201);
    expect(req.body.message.target).toBe("directory");
    expect((await c.call("POST", url, { cookie: seeker.cookie, body: { kind: "CONTACT_REQUEST", body: "Again please sir" } })).status).toBe(409);
    const id = req.body.message.id as string;

    // numbers stay hidden until approved
    expect((await c.call("GET", `/shield/messages/${id}/contact`, { cookie: seeker.cookie })).status).toBe(404);
    // only the owner decides
    expect((await c.call("POST", `/shield/messages/${id}/decide`, { cookie: seeker.cookie, body: { decision: "approve" } })).status).toBe(404);
    const { signToken, SESSION_COOKIE } = await import("../src/common/tokens.js");
    const ou = await c.prisma.user.findUniqueOrThrow({ where: { id: owner.ownerUserId! } });
    const oc = `${SESSION_COOKIE}=${signToken("session", ou.id, ou.tokenVersion)}`;
    const inbox = await c.call("GET", "/shield/messages/received", { cookie: oc });
    expect(inbox.body.items).toHaveLength(2);
    expect(inbox.body.pending).toBe(1);
    expect((await c.call("POST", `/shield/messages/${id}/decide`, { cookie: oc, body: { decision: "approve", reply: "Yes, call me." } })).body.message.status).toBe("APPROVED");
    const first = await c.call("GET", `/shield/messages/${id}/contact`, { cookie: seeker.cookie });
    expect(first.body.ready).toBe(false);
    expect(first.raw).not.toContain("900555");
    const soon = await c.call("GET", `/shield/messages/${id}/contact?token=${encodeURIComponent(first.body.token)}`, { cookie: seeker.cookie });
    expect(soon.status).toBe(425);
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(Date.now() + 11_000);
    const ok = await c.call("GET", `/shield/messages/${id}/contact?token=${encodeURIComponent(first.body.token)}`, { cookie: seeker.cookie });
    vi.useRealTimers();
    expect(ok.body.ready).toBe(true);
    expect(ok.body.whatsapp).toBe("07700 900555");
    // the owner cannot message their own listing
    expect((await c.call("POST", url, { cookie: oc, body: { kind: "MESSAGE", body: "Hello myself" } })).status).toBe(400);
  });

  it("a declined request never releases the number", async () => {
    const { biz } = await c.shop(null, { communicationMode: "PRIVACY_SECURE", whatsapp: "07700 900888" });
    const seeker = await c.user("Seeker");
    const req = await c.call("POST", `/shield/directory/${biz.slug}/messages`, { cookie: seeker.cookie, body: { kind: "CONTACT_REQUEST", body: "Contact details please" } });
    const { signToken, SESSION_COOKIE } = await import("../src/common/tokens.js");
    const ou = await c.prisma.user.findUniqueOrThrow({ where: { id: biz.ownerUserId! } });
    await c.call("POST", `/shield/messages/${req.body.message.id}/decide`, { cookie: `${SESSION_COOKIE}=${signToken("session", ou.id, ou.tokenVersion)}`, body: { decision: "decline" } });
    expect((await c.call("GET", `/shield/messages/${req.body.message.id}/contact`, { cookie: seeker.cookie })).status).toBe(404);
  });

  it("owner can switch mode and set hours and languages", async () => {
    const { owner, biz } = await c.shop(null);
    const bad = await c.call("PATCH", `/auth/listings/${biz.id}`, { cookie: owner.cookie, body: { hoursJson: { mon: { open: "18:00", close: "09:00" } } } });
    expect(bad.status).toBe(400);
    const r = await c.call("PATCH", `/auth/listings/${biz.id}`, { cookie: owner.cookie, body: { communicationMode: "PRIVACY_SECURE", structure: "CIC", languages: ["Welsh", "English"], hoursJson: { sat: { open: "10:00", close: "14:00" } } } });
    expect(r.status).toBe(200);
    const row = await c.prisma.business.findUniqueOrThrow({ where: { id: biz.id } });
    expect(row.communicationMode).toBe("PRIVACY_SECURE");
    expect(row.structure).toBe("CIC");
    expect(row.languages).toEqual(["Welsh", "English"]);
  });
});

describe("marketplace privacy shield", () => {
  it("a secure listing hides the whatsapp number and routes through the relay", async () => {
    const owner = await c.user("Seller");
    await c.prisma.userModule.create({ data: { userId: owner.id, module: "MARKETPLACE" } });
    const cat = await c.prisma.marketCategory.findFirstOrThrow({ where: { staged: false } });
    const mk = (over: object) => c.prisma.marketListing.create({
      data: { slug: `s-${Math.random().toString(16).slice(2)}`, ownerUserId: owner.id, kind: "SELL", title: "Bike", description: "x".repeat(30), pricePence: 1000, categoryId: cat.id, postcode: "SA1 4PE", postcodeDistrict: "SA1", whatsapp: "07700 900123", status: "ACTIVE", expiresAt: new Date(Date.now() + 86400_000), ...over } as never,
    });
    const secure = await mk({ contactMode: "PRIVACY_SECURE" });
    const plain = await mk({});
    const d = await c.call("GET", `/market/listings/${secure.slug}`);
    expect(d.body.whatsapp).toBeNull();
    expect(d.body.contactMode).toBe("PRIVACY_SECURE");
    expect(d.raw).not.toContain("900123");
    expect((await c.call("GET", `/market/listings/${plain.slug}`)).body.whatsapp).toBe("07700 900123");
    const mine = await c.call("GET", "/market/mine", { cookie: owner.cookie });
    expect(mine.body.items.find((i: { slug: string }) => i.slug === secure.slug).whatsapp).toBe("07700 900123");

    const buyer = await c.user("Buyer");
    const sent = await c.call("POST", `/shield/market/${secure.slug}/messages`, { cookie: buyer.cookie, body: { kind: "MESSAGE", body: "Is the bike still free?" } });
    expect(sent.status).toBe(201);
    expect(sent.body.message.target).toBe("market");
    expect((await c.call("POST", `/shield/market/${plain.slug}/messages`, { cookie: buyer.cookie, body: { kind: "MESSAGE", body: "Is the bike still free?" } })).status).toBe(404);
    expect((await c.call("GET", "/shield/messages/sent", { cookie: buyer.cookie })).body.items).toHaveLength(1);
  });
});

describe("pass student-only offers", () => {
  it("only a verified student can reveal a code or be accepted", async () => {
    const { owner, biz, offer } = await c.shop("ACTIVE");
    await c.prisma.privilegeOffer.update({ where: { id: offer!.id }, data: { studentOnly: true, studentExtra: "Free soft drink with meal" } });
    const pub = await c.call("GET", `/businesses/${biz.slug}`);
    expect(pub.body.offer.studentOnly).toBe(true);
    expect(pub.body.offer.studentExtra).toBe("Free soft drink with meal");

    const plain = await c.holder();
    const code = await c.call("POST", "/pass/code", { cookie: plain.cookie, device: DEV, body: { offerId: offer!.id } });
    expect(code.status).toBe(403);
    const scan = await c.call("POST", "/pass/verify", { cookie: owner.cookie, body: { businessId: biz.id, type: "qr", token: plain.token } });
    expect(scan.body.valid).toBe(false);
    expect(scan.body.reason).toBe("student_only");

    const student = await c.holder();
    await c.prisma.userBadge.create({ data: { userId: student.id, badge: "STUDENT" } });
    const tok = await c.call("GET", "/pass/token", { cookie: student.cookie, device: DEV });
    expect((await c.call("POST", "/pass/code", { cookie: student.cookie, device: DEV, body: { offerId: offer!.id } })).status).toBe(200);
    const ok = await c.call("POST", "/pass/verify", { cookie: owner.cookie, body: { businessId: biz.id, type: "qr", token: tok.body.token } });
    expect(ok.body.valid).toBe(true);
    expect(ok.body.member.badge).toBe("STUDENT");
    expect(ok.body.offer.studentExtra).toBe("Free soft drink with meal");
  });
});
