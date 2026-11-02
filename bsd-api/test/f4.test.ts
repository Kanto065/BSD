import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { boot, type Ctx } from "./helpers/pass.js";

vi.setConfig({ testTimeout: 90_000, hookTimeout: 240_000 });

let c: Ctx;
beforeAll(async () => {
  c = await boot();
});
afterAll(async () => {
  await c?.close();
});

describe("Open Now filter", () => {
  it("lists only open listings and pages correctly", async () => {
    const allDay = { mon: { open: "00:00", close: "23:59" }, tue: { open: "00:00", close: "23:59" }, wed: { open: "00:00", close: "23:59" }, thu: { open: "00:00", close: "23:59" }, fri: { open: "00:00", close: "23:59" }, sat: { open: "00:00", close: "23:59" }, sun: { open: "00:00", close: "23:59" } };
    const a = await c.shop(null, { hoursJson: allDay, name: "Always Open A" });
    const b = await c.shop(null, { hoursJson: allDay, name: "Always Open B" });
    const closed = await c.shop(null, { hoursJson: { mon: null, tue: null, wed: null, thu: null, fri: null, sat: null, sun: null, ...{ mon: { open: "03:00", close: "03:01" } } }, name: "Never Open" });
    const none = await c.shop(null, { name: "No Hours" });
    const r = await c.call("GET", "/businesses/search?open=1&pageSize=1");
    expect(r.status).toBe(200);
    const slugs = async (page: number) => (await c.call("GET", `/businesses/search?open=1&pageSize=1&page=${page}`)).body.items.map((i: { slug: string }) => i.slug);
    const got = [...(await slugs(1)), ...(await slugs(2))];
    expect(r.body.total).toBe(2);
    expect(r.body.totalPages).toBe(2);
    expect(got.sort()).toEqual([a.biz.slug, b.biz.slug].sort());
    expect(got).not.toContain(closed.biz.slug);
    expect(got).not.toContain(none.biz.slug);
    expect((await c.call("GET", "/businesses/search")).body.total).toBeGreaterThanOrEqual(4);
  });
});

describe("admin shield screens", () => {
  it("edits business fields and overrides market contact mode, audited", async () => {
    const { biz } = await c.shop(null);
    expect((await c.call("PATCH", `/admin/shield/businesses/${biz.id}`, { body: {} })).status).toBe(401);
    expect((await c.call("PATCH", `/admin/shield/businesses/${biz.id}`, { admin: "VOLUNTEER", body: { structure: "CIC" } })).status).toBe(403);
    expect((await c.call("PATCH", `/admin/shield/businesses/${biz.id}`, { admin: "MODERATOR", body: { structure: "Nope" } })).status).toBe(400);
    const ok = await c.call("PATCH", `/admin/shield/businesses/${biz.id}`, { admin: "MODERATOR", body: { communicationMode: "PRIVACY_SECURE", structure: "CIC", languages: ["Welsh"], hoursJson: { mon: { open: "09:00", close: "17:00" } } } });
    expect(ok.body).toMatchObject({ ok: true, changed: true });
    const row = await c.prisma.business.findUniqueOrThrow({ where: { id: biz.id } });
    expect(row).toMatchObject({ communicationMode: "PRIVACY_SECURE", structure: "CIC", languages: ["Welsh"] });
    expect((await c.call("PATCH", `/admin/shield/businesses/${biz.id}`, { admin: "MODERATOR", body: { hoursJson: null } })).body.changed).toBe(true);
    expect((await c.prisma.business.findUniqueOrThrow({ where: { id: biz.id } })).hoursJson).toBeNull();
    const list = await c.call("GET", `/admin/shield/businesses?q=${encodeURIComponent(biz.name)}`, { admin: "MODERATOR" });
    expect(list.body.items[0]).toMatchObject({ id: biz.id, communicationMode: "PRIVACY_SECURE", hasOwner: true });

    const owner = await c.user("Seller");
    const cat = await c.prisma.marketCategory.findFirstOrThrow();
    const m = await c.prisma.marketListing.create({
      data: { slug: "f4-bike", ownerUserId: owner.id, kind: "SELL", title: "F4 Bike", description: "x".repeat(30), pricePence: 1000, categoryId: cat.id, postcode: "SA1 4PE", postcodeDistrict: "SA1", whatsapp: "07700 900123", status: "ACTIVE", expiresAt: new Date(Date.now() + 86400_000) } as never,
    });
    expect((await c.call("GET", "/admin/shield/market?mode=PRIVACY_SECURE", { admin: "MODERATOR" })).body.items.map((i: { id: string }) => i.id)).not.toContain(m.id);
    expect((await c.call("PATCH", `/admin/shield/market/${m.id}`, { admin: "MODERATOR", body: { contactMode: "PRIVACY_SECURE" } })).body.changed).toBe(true);
    expect((await c.prisma.marketListing.findUniqueOrThrow({ where: { id: m.id } })).contactMode).toBe("PRIVACY_SECURE");
    const logs = await c.prisma.auditLog.findMany({ where: { action: { in: ["SHIELD_BUSINESS_EDIT", "SHIELD_MARKET_OVERRIDE"] } } });
    expect(logs.map((l) => l.action).sort()).toEqual(["SHIELD_BUSINESS_EDIT", "SHIELD_BUSINESS_EDIT", "SHIELD_MARKET_OVERRIDE"]);
  });
});

describe("portal host meal and arrival buddy", () => {
  it("validates, allows one open request per kind, and shows a cohort count to staff", async () => {
    const mk = async () => {
      const m = await c.user("Newcomer");
      await c.prisma.userModule.create({ data: { userId: m.id, module: "HUB" } });
      return m;
    };
    const a = await mk();
    const b = await mk();
    const buddy = { kind: "ARRIVAL_BUDDY", area: "sa1", arrivalMonth: "2026-11" };
    expect((await c.call("POST", "/portal/extra-requests", { body: buddy })).status).toBe(401);
    expect((await c.call("POST", "/portal/extra-requests", { cookie: a.cookie, body: { kind: "ARRIVAL_BUDDY", area: "SA1" } })).status).toBe(400);
    expect((await c.call("POST", "/portal/extra-requests", { cookie: a.cookie, body: { ...buddy, area: "EC1" } })).status).toBe(400);
    expect((await c.call("POST", "/portal/extra-requests", { cookie: a.cookie, body: buddy })).status).toBe(201);
    expect((await c.call("POST", "/portal/extra-requests", { cookie: a.cookie, body: buddy })).status).toBe(409);
    expect((await c.call("POST", "/portal/extra-requests", { cookie: a.cookie, body: { kind: "HOST_MEAL", area: "SA1" } })).status).toBe(201);
    expect((await c.call("POST", "/portal/extra-requests", { cookie: b.cookie, body: buddy })).status).toBe(201);
    const q = await c.call("GET", "/admin/portal/extra-requests?kind=ARRIVAL_BUDDY", { admin: "MODERATOR" });
    expect(q.body.total).toBe(2);
    expect(q.body.items[0].cohort).toBe(1);
    const id = q.body.items[0].id as string;
    expect((await c.call("PATCH", `/admin/portal/extra-requests/${id}`, { admin: "MODERATOR", body: { status: "ASSIGNED" } })).body.status).toBe("ASSIGNED");
    expect((await c.call("GET", "/portal/extra-requests", { cookie: a.cookie })).body.items).toHaveLength(2);
    expect((await c.call("GET", "/admin/portal/counts", { admin: "MODERATOR" })).body.extra).toBeGreaterThanOrEqual(2);
  });
});
