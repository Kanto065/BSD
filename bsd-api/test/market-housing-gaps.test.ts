import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import sharp from "sharp";
import { boot, type Ctx } from "./helpers/pass.js";
import { VALID, makeMember, multipart, post } from "./helpers/market.js";
import { videoUrl } from "../src/modules/housing/housing.listings.js";
import { sellerLevel } from "../src/modules/market/market.listings.js";

// Gaps of client documents 5, 6 and 7 (migration 41).
vi.setConfig({ testTimeout: 60_000, hookTimeout: 240_000 });

let c: Ctx;
beforeAll(async () => { c = await boot(); });
afterAll(async () => { await c?.app.close(); await c?.prisma.$disconnect(); await c?.t.stop(); });

const hub = (label: string) => makeMember(c.prisma, label, "HUB" as never);
async function listing(ownerUserId: string, over: Record<string, unknown> = {}) {
  const cat = await c.prisma.marketCategory.findFirstOrThrow({ where: { slug: "buy-and-sell" } });
  const n = Math.random().toString(16).slice(2);
  return c.prisma.marketListing.create({
    data: {
      slug: `gap-${n}`, ownerUserId, kind: "SELL", title: `Gap item ${n}`, description: "x".repeat(30), categoryId: cat.id, postcode: "SA1 4PE", postcodeDistrict: "SA1",
      whatsapp: "07700900123", status: "ACTIVE", expiresAt: new Date(Date.now() + 86400_000), ...over,
    } as never,
  });
}

describe("marketplace", () => {
  it("sorts by distance, name and trust, and filters by radius, badge and week", async () => {
    const a = await makeMember(c.prisma, "mg-a");
    const shop = await c.shop("ACTIVE");
    const biz = await c.prisma.business.findFirstOrThrow({ where: { ownerUserId: shop.owner.id } });
    await listing(a.id, { title: "Zebra lamp", postcodeDistrict: "SA1" });
    await listing(a.id, { title: "Mango crate", postcodeDistrict: "SA31", createdAt: new Date(Date.now() - 20 * 86400_000), bumpedAt: new Date(Date.now() - 20 * 86400_000) });
    await listing(shop.owner.id, { title: "Apple press", postcodeDistrict: "SA2", isB2B: true, directoryBusinessId: biz.id, bumpedAt: new Date(Date.now() - 5 * 86400_000) });
    const titles = async (qs: string) => (await c.call("GET", `/market/listings?${qs}`)).body.items.map((i: { title: string }) => i.title);
    expect(await titles("sort=az")).toEqual(["Apple press", "Mango crate", "Zebra lamp"]);
    expect(await titles("sort=nearest&from=SA31")).toEqual(["Mango crate", "Apple press", "Zebra lamp"]);
    expect((await titles("sort=recommended"))[0]).toBe("Apple press");
    expect((await titles("from=SA1&miles=5")).sort()).toEqual(["Apple press", "Zebra lamp"]);
    expect(await titles("verified=true")).toEqual(["Apple press"]);
    expect(await titles("recent=true")).not.toContain("Mango crate");
    const list = (await c.call("GET", "/market/listings?sort=az")).body.items;
    expect(list[0]).toMatchObject({ privilegePartner: true, whatsapp: "07700900123" });
    expect(list[2]).toMatchObject({ privilegePartner: false, whatsapp: null, sellerName: null }); // a private seller's number stays off the cards
    expect((await c.call("GET", "/market/suggest?q=zeb")).body.items).toHaveLength(1);
    expect((await c.call("GET", "/market/suggest?q=z")).status).toBe(400);
  });

  it("shows first name and level of the seller, and fulfilled requests on demand", async () => {
    const a = await makeMember(c.prisma, "mg-b");
    const open = await listing(a.id, { kind: "BUY", title: "Need a cot" });
    await listing(a.id, { kind: "BUY", title: "Needed a pram", status: "SOLD" });
    const d = (await c.call("GET", `/market/listings/${open.slug}`)).body;
    expect(d.seller).toMatchObject({ firstName: "Member", level: 0 });
    expect(d).not.toHaveProperty("owner");
    const done = (await c.call("GET", "/market/listings?kind=BUY&status=fulfilled")).body.items;
    expect(done.map((i: { title: string }) => i.title)).toEqual(["Needed a pram"]);
    expect(done[0].sellerName).toBe("Member");
    expect(sellerLevel({ badges: [], privilegeCard: { status: "ACTIVE", level: 1 } }, false)).toBe(1);
    expect(sellerLevel({ badges: [], privilegeCard: null }, true)).toBe(2);
  });

  it("stores the pickup mode and rejects an unknown one", async () => {
    const a = await makeMember(c.prisma, "mg-c");
    const ok = await post(c.app, a.cookie, { ...VALID, pickupMode: "LOCAL_PICKUP" });
    expect(ok.body.listing.pickupMode).toBe("LOCAL_PICKUP");
    expect((await post(c.app, a.cookie, { ...VALID, pickupMode: "DRONE" })).body.fieldErrors.pickupMode).toBeTruthy();
  });

  it("takes a ticket with a screenshot only staff can open", async () => {
    const a = await makeMember(c.prisma, "mg-d");
    const l = await listing(a.id);
    const png = await sharp({ create: { width: 200, height: 200, channels: 3, background: "#336699" } }).png().toBuffer();
    const m = multipart({ category: "Listing problem", message: "The photo will not load.", listingId: l.slug }, [{ name: "s.png", type: "image/png", body: png }]);
    const r = await c.app.inject({ method: "POST", url: "/market/tickets", payload: m.payload, headers: { ...m.headers, cookie: a.cookie } });
    expect(r.statusCode).toBe(201);
    const { ticket } = JSON.parse(r.body);
    expect(ticket.listingId).toBe(l.id);
    expect(r.body).not.toContain("tickets/");
    const seen = (await c.call("GET", "/admin/market/tickets", { admin: "MODERATOR" })).body.items.find((t: { id: string }) => t.id === ticket.id);
    expect(seen.hasScreenshot).toBe(true);
    expect((await c.app.inject({ method: "GET", url: `/admin/market/tickets/${ticket.id}/screenshot` })).statusCode).toBe(401);
    const img = await c.prisma.supportTicket.findUniqueOrThrow({ where: { id: ticket.id } });
    expect(img.screenshotKey).toMatch(/^tickets\//);
    expect((await c.app.storage!.get(img.screenshotKey!, { private: true }))?.contentType).toBe("image/webp");
    expect(await c.app.storage!.get(img.screenshotKey!)).toBeNull();
  });
});

describe("housing", () => {
  it("accepts YouTube and Vimeo walkthroughs only", () => {
    for (const ok of ["https://youtu.be/dQw4w9WgXcQ", "https://www.youtube.com/watch?v=dQw4w9WgXcQ", "https://vimeo.com/123456789"]) expect(videoUrl.safeParse(ok).success).toBe(true);
    for (const bad of ["http://youtu.be/dQw4w9WgXcQ", "https://evil.com/youtu.be/dQw4w9WgXcQ", "https://youtu.be.evil.com/abcdef", "javascript:alert(1)"]) expect(videoUrl.safeParse(bad).success).toBe(false);
  });

  const profile = { traits: ["QUIET_STUDY", "HALAL_FOOD"], district: "SA1", budgetPcm: 450, moveIn: "2027-01-10", about: "Masters student, tidy and quiet, home most evenings.", whatsapp: "07700 900123", active: true };
  it("matches roommates and shares numbers only after acceptance", async () => {
    const [a, b, x] = [await hub("rm-a"), await hub("rm-b"), await hub("rm-x")];
    expect((await c.call("GET", "/housing/roommates")).status).toBe(401);
    expect((await c.call("PUT", "/housing/roommates/me", { cookie: a.cookie, body: profile })).status).toBe(200);
    const seen = await c.call("GET", "/housing/roommates", { cookie: b.cookie });
    expect(seen.body).toMatchObject({ hasProfile: false, items: [{ firstName: "Member", district: "SA1" }] });
    expect(seen.raw).not.toContain("07700");
    const id = seen.body.items[0].id;
    expect((await c.call("POST", `/housing/roommates/${id}/requests`, { cookie: b.cookie, body: { body: "Hello there" } })).status).toBe(409); // no profile yet
    await c.call("PUT", "/housing/roommates/me", { cookie: b.cookie, body: { ...profile, whatsapp: "07700 900456", traits: ["HALAL_FOOD"] } });
    expect((await c.call("POST", `/housing/roommates/${id}/requests`, { cookie: b.cookie, body: { body: "Hello there" } })).status).toBe(201);
    expect((await c.call("POST", `/housing/roommates/${id}/requests`, { cookie: b.cookie, body: { body: "Hello again" } })).status).toBe(409);
    const got = (await c.call("GET", "/housing/roommates/me", { cookie: a.cookie })).body.received[0];
    expect(got.whatsapp).toBeNull();
    expect((await c.call("POST", `/housing/roommates/requests/${got.id}/decide`, { cookie: x.cookie, body: { decision: "approve" } })).status).toBe(404);
    expect((await c.call("POST", `/housing/roommates/requests/${got.id}/decide`, { cookie: a.cookie, body: { decision: "approve" } })).status).toBe(200);
    expect((await c.call("GET", "/housing/roommates/me", { cookie: b.cookie })).body.sent[0].whatsapp).toBeTruthy();
  });

  it("stores a sublet consent that each party confirms with their own link", async () => {
    const a = await hub("sc-a");
    const form = { landlord: "Mr Evans", tenant: "Ayesha Khan", subtenant: "Rahim Ali", address: "12 Uplands Road", from: "2027-02-01", to: "2027-05-01", rentPcm: 45000, deposit: 45000 };
    expect((await c.call("POST", "/housing/consents", { cookie: a.cookie, body: { ...form, to: "2027-01-01" } })).body.fieldErrors.to).toBeTruthy();
    const { consent } = (await c.call("POST", "/housing/consents", { cookie: a.cookie, body: form })).body;
    const link = `/housing/consent-links/${consent.landlordToken}`;
    const first = (await c.call("POST", `${link}/confirm`)).body;
    expect(first).toMatchObject({ role: "landlord", form: { subtenantConfirmedAt: null } });
    expect((await c.call("POST", `${link}/confirm`)).body.form.landlordConfirmedAt).toBe(first.form.landlordConfirmedAt);
    const open = await c.call("GET", `/housing/consent-links/${consent.subtenantToken}`);
    expect(open.body.role).toBe("subtenant");
    expect(open.raw).not.toContain(consent.landlordToken);
    expect(open.headers["cache-control"]).toBe("no-store");
    expect((await c.call("GET", `/housing/consent-links/${"0".repeat(48)}`)).status).toBe(404);
    const other = await hub("sc-b");
    expect((await c.call("DELETE", `/housing/consents/${consent.id}`, { cookie: other.cookie })).status).toBe(404);
  });
});

describe("portal", () => {
  it("gives a named helper points once, and suggests buddies from the same area and month", async () => {
    const [asker, helper, buddy] = [await hub("pt-a"), await hub("pt-h"), await hub("pt-b")];
    const m = await c.prisma.mentorRequest.create({ data: { userId: asker.id, help: ["GENERAL"], area: "SA1" } });
    const done = () => c.call("PATCH", `/admin/portal/mentor-requests/${m.id}`, { admin: "MODERATOR", body: { status: "COMPLETED", assignedTo: "PT-H@test.example" } });
    expect((await done()).body.pointsAwarded).toBe(10);
    expect((await done()).body.pointsAwarded).toBe(0);
    expect(await c.prisma.impactCreditLedger.count({ where: { userId: helper.id } })).toBe(1);
    for (const u of [asker, buddy]) await c.prisma.portalExtraRequest.create({ data: { userId: u.id, kind: "ARRIVAL_BUDDY", area: "SA2", arrivalMonth: "2027-01" } });
    const rows = (await c.call("GET", "/admin/portal/extra-requests?kind=ARRIVAL_BUDDY", { admin: "MODERATOR" })).body.items;
    expect(rows).toHaveLength(2);
    expect(rows[0].matches).toHaveLength(1);
  });
});
