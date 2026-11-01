import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import type { PrismaClient } from "@prisma/client";
import type { FastifyInstance } from "fastify";
import sharp from "sharp";
import { startTestDb, type TestDb } from "./helpers/testdb.js";
import { MemoryStorage } from "../src/common/storage.js";
import { hashPassword } from "../src/common/passwords.js";
import { signToken, SESSION_COOKIE } from "../src/common/tokens.js";
import { call, multipart, noisyJpeg } from "./helpers/market.js";
import { epcRatingsUpTo, rentPcm, rentPw, tenureWhere, visibleBadges, watermarkText, femaleOnlyAllowed, whatsappDraft } from "../src/common/housing.js";
import { processMarketImage } from "../src/common/market-images.js";

vi.setConfig({ testTimeout: 90_000, hookTimeout: 240_000 });
process.env.JWT_SECRET = "test-secret-that-is-long-enough-for-hs256-signing";

describe("housing rules", () => {
  it("converts weekly and monthly rent", () => {
    expect(rentPcm(10000, "PW")).toBe(43333);
    expect(rentPcm(45000, "PCM")).toBe(45000);
    expect(rentPw(45000, "PCM")).toBe(10385);
    expect(rentPw(10000, "PW")).toBe(10000);
  });
  it("badges, epc, tenure, female only, texts", () => {
    expect(visibleBadges([])).toEqual(["RESIDENT_VERIFIED"]);
    expect(visibleBadges(["COMMUNITY_VERIFIED", "HOUSING_VERIFIED"])).toEqual(["RESIDENT_VERIFIED", "HOUSING_VERIFIED", "COMMUNITY_VERIFIED"]);
    expect(epcRatingsUpTo("C")).toEqual(["A", "B", "C"]);
    expect(tenureWhere("SUBLET")).toEqual({ term: "SHORT" });
    expect(tenureWhere("ROOM_SHARE")).toEqual({ kind: "ROOM_SHARE" });
    expect(femaleOnlyAllowed("WHOLE_PROPERTY")).toBe(false);
    expect(watermarkText("SA1")).toBe("Property of BayConnect SA1 - Anti-Scam Protected");
    expect(whatsappDraft("SA1")).toContain("(SA1)");
  });
  it("stamps a long watermark without failing", async () => {
    const out = await processMarketImage(await noisyJpeg(800, 600), watermarkText("SA14"));
    expect(out.master.length).toBeLessThanOrEqual(300 * 1024);
    expect((await sharp(out.master).metadata()).format).toBe("webp");
  });
});

let t: TestDb;
let prisma: PrismaClient;
let app: FastifyInstance;
let storage: MemoryStorage;
let n = 0;
let modToken = "";
let adminToken = "";

async function member(label: string, hub = true) {
  const u = await prisma.user.create({
    data: { name: `M ${label}`, email: `${label}@test.example`, passwordHash: "x", postcode: "SA1 4PE", postcodeDistrict: "SA1", ...(hub ? { modules: { create: { module: "HUB" } } } : {}) },
  });
  return { id: u.id, cookie: `${SESSION_COOKIE}=${signToken("session", u.id, u.tokenVersion)}` };
}
const FIELDS = {
  kind: "ROOM_SHARE", term: "LONG", title: "Double room near Singleton", description: "A bright double room in a friendly shared house.",
  rent: "450", rentPeriod: "PCM", postcode: "sa2 0bd", whatsapp: "07700 900123", legalAcknowledged: "true", epcRating: "C", billsIncluded: "true",
};
async function post(cookie: string | undefined, fields: Record<string, string>, files: Parameters<typeof multipart>[1] = []) {
  const m = multipart(fields, files);
  const res = await app.inject({ method: "POST", url: "/housing/listings", payload: m.payload, headers: { ...m.headers, ...(cookie ? { cookie } : {}) } });
  return { status: res.statusCode, body: res.body ? JSON.parse(res.body) : null, text: res.body };
}
async function live(ownerId: string, over: Record<string, unknown> = {}) {
  return prisma.housingListing.create({
    data: {
      slug: `h-${++n}-${Date.now()}`, ownerUserId: ownerId, kind: "ROOM_SHARE", term: "LONG", title: "Room", description: "x".repeat(30), rentPence: 45000, rentPeriod: "PCM",
      rentPcmPence: 45000, postcode: "SA1 4PE", postcodeDistrict: "SA1", whatsapp: "07700900123", phone: "01792 000000", status: "ACTIVE",
      expiresAt: new Date(Date.now() + 86400_000), ...over,
    } as never,
  });
}

beforeAll(async () => {
  t = await startTestDb();
  process.env.DATABASE_URL = t.url;
  const { PrismaClient: Client } = await import("@prisma/client");
  prisma = new Client({ datasources: { db: { url: t.url } } });
  delete process.env.SEED_ADMIN_EMAIL;
  await (await import("../prisma/seed.js")).runSeed(prisma);
  const hash = await hashPassword("Correct-horse-9");
  for (const role of ["ADMIN", "MODERATOR"] as const) await prisma.adminUser.create({ data: { name: role, email: `${role.toLowerCase()}@test.example`, role, passwordHash: hash } });
  const { buildApp } = await import("../src/server.js");
  storage = new MemoryStorage();
  app = buildApp({ storage });
  await app.ready();
  const login = async (role: string) => JSON.parse((await app.inject({ method: "POST", url: "/admin/login", payload: { email: `${role}@test.example`, password: "Correct-horse-9" } })).body).accessToken;
  modToken = await login("moderator");
  adminToken = await login("admin");
});
afterAll(async () => {
  await app?.close();
  await prisma?.$disconnect();
  await t?.stop();
});

describe("housing listings", () => {
  it("creates, holds the first two, hides numbers and the street, watermarks photos", async () => {
    const m = await member(`own${++n}`);
    expect((await post(undefined, FIELDS)).status).toBe(401);
    expect((await post((await member(`nm${++n}`, false)).cookie, FIELDS)).status).toBe(403);
    expect((await post(m.cookie, { ...FIELDS, femaleOnly: "true", kind: "WHOLE_PROPERTY" })).body.fieldErrors.femaleOnly).toBeTruthy();
    expect((await post(m.cookie, { ...FIELDS, contactMode: "COMMERCIAL" })).body.fieldErrors.contactMode).toBeTruthy();
    const before = storage.objects.size;
    const r = await post(m.cookie, { ...FIELDS, femaleOnly: "true" }, [{ name: "a.jpg", type: "image/jpeg", body: await noisyJpeg() }]);
    expect(r.status).toBe(201);
    expect(r.body.held).toBe(true);
    expect(r.body.listing.contactMode).toBe("SECURE");
    expect(r.body.listing.rentPcmPence).toBe(45000);
    expect(storage.objects.size).toBe(before + 2);
    const key = [...storage.objects.keys()].at(-2)!;
    expect(key.startsWith("housing/")).toBe(true);
    // held listings are not public
    expect((await call(app, "GET", `/housing/listings/${r.body.listing.slug}`)).status).toBe(404);
  });

  it("public bodies never carry phone, whatsapp or the full postcode", async () => {
    const o = await member(`pub${++n}`);
    const l = await live(o.id);
    const list = await call(app, "GET", "/housing/listings");
    const detail = await call(app, "GET", `/housing/listings/${l.slug}`);
    for (const r of [list, detail]) {
      expect(r.text).not.toContain("07700900123");
      expect(r.text).not.toContain("01792 000000");
      expect(r.text).not.toContain("SA1 4PE");
      expect(r.text).not.toMatch(/"whatsapp"|"phone"/);
    }
    expect(detail.body.areaLabel).toBe("Location: SA1");
    expect(detail.body.badges).toEqual(["RESIDENT_VERIFIED"]);
    expect((await call(app, "GET", `/housing/listings/${l.slug}/contact`)).status).toBe(404); // SECURE has no public number
  });

  it("filters", async () => {
    const o = await member(`flt${++n}`);
    await live(o.id, { title: "Filter A", kind: "STUDENT_SUBLET", term: "SHORT", rentPence: 10000, rentPeriod: "PW", rentPcmPence: 43333, billsIncluded: true, epcRating: "B", postcodeDistrict: "SA1" });
    await live(o.id, { title: "Filter B", kind: "WHOLE_PROPERTY", term: "LONG", rentPence: 90000, rentPcmPence: 90000, epcRating: "F", femaleOnly: false, postcodeDistrict: "SA14", postcode: "SA14 8AA" });
    const titles = async (qs: string) => (await call(app, "GET", `/housing/listings?q=Filter&${qs}`)).body.items.map((i: { title: string }) => i.title).sort();
    expect(await titles("tenure=SUBLET")).toEqual(["Filter A"]);
    expect(await titles("tenure=WHOLE_PROPERTY")).toEqual(["Filter B"]);
    expect(await titles("bills=true")).toEqual(["Filter A"]);
    expect(await titles("epc=C")).toEqual(["Filter A"]);
    expect(await titles("minRent=500")).toEqual(["Filter B"]);
    expect(await titles("maxRent=500")).toEqual(["Filter A"]);
    expect(await titles("district=SA14")).toEqual(["Filter B"]);
    expect(await titles("zone=zone-1")).toBeDefined();
    expect((await call(app, "GET", "/housing/listings?epc=Z")).status).toBe(400);
  });

  it("three distinct reports send it back to review", async () => {
    const o = await member(`ro${++n}`);
    const l = await live(o.id);
    const url = `/housing/listings/${l.id}/report`;
    const body = { reason: "Scam or fraud" };
    expect((await call(app, "POST", url, { cookie: o.cookie, body })).status).toBe(400);
    for (let i = 0; i < 3; i++) expect((await call(app, "POST", url, { cookie: (await member(`rp${++n}`)).cookie, body })).status).toBe(201);
    expect((await prisma.housingListing.findUniqueOrThrow({ where: { id: l.id } })).status).toBe("PENDING");
  });
});

describe("secure contact", () => {
  it("message, request, approve, then number only after the wait", async () => {
    const owner = await member(`so${++n}`);
    const seeker = await member(`ss${++n}`);
    const l = await live(owner.id);
    const url = `/housing/listings/${l.id}/messages`;
    expect((await call(app, "POST", url, { cookie: owner.cookie, body: { kind: "MESSAGE", body: "hello there" } })).status).toBe(400);
    expect((await call(app, "POST", url, { cookie: seeker.cookie, body: { kind: "MESSAGE", body: "hi" } })).status).toBe(400);
    const msg = await call(app, "POST", url, { cookie: seeker.cookie, body: { kind: "MESSAGE", body: "Is the room still free?" } });
    expect(msg.status).toBe(201);
    expect(msg.body.banner).toBe("Never transfer money before seeing the room or item in person.");
    const req = await call(app, "POST", url, { cookie: seeker.cookie, body: { kind: "CONTACT_REQUEST", body: "May I have your contact details?" } });
    expect(req.status).toBe(201);
    expect((await call(app, "POST", url, { cookie: seeker.cookie, body: { kind: "CONTACT_REQUEST", body: "Again please sir" } })).status).toBe(409);
    const id = req.body.message.id as string;
    // not approved yet
    expect((await call(app, "GET", `/housing/messages/${id}/contact`, { cookie: seeker.cookie })).status).toBe(404);
    // only the owner decides
    expect((await call(app, "POST", `/housing/messages/${id}/decide`, { cookie: seeker.cookie, body: { decision: "approve" } })).status).toBe(404);
    expect((await call(app, "GET", "/housing/messages/received", { cookie: owner.cookie })).body.items).toHaveLength(2);
    expect((await call(app, "POST", `/housing/messages/${id}/decide`, { cookie: owner.cookie, body: { decision: "approve", reply: "Yes, call me." } })).body.message.status).toBe("APPROVED");
    const first = await call(app, "GET", `/housing/messages/${id}/contact`, { cookie: seeker.cookie });
    expect(first.body.ready).toBe(false);
    expect(first.text).not.toContain("07700900123");
    const tooSoon = await call(app, "GET", `/housing/messages/${id}/contact?token=${encodeURIComponent(first.body.token)}`, { cookie: seeker.cookie });
    expect(tooSoon.status).toBe(425);
    expect(tooSoon.text).not.toContain("07700900123");
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(Date.now() + 11_000);
    const ok = await call(app, "GET", `/housing/messages/${id}/contact?token=${encodeURIComponent(first.body.token)}`, { cookie: seeker.cookie });
    vi.useRealTimers();
    expect(ok.body.ready).toBe(true);
    expect(ok.body.whatsapp).toBe("07700900123");
    expect(ok.body.draft).toContain("(SA1)");
  });

  it("a declined request never releases the number", async () => {
    const owner = await member(`do${++n}`);
    const seeker = await member(`ds${++n}`);
    const l = await live(owner.id);
    const req = await call(app, "POST", `/housing/listings/${l.id}/messages`, { cookie: seeker.cookie, body: { kind: "CONTACT_REQUEST", body: "Contact details please" } });
    await call(app, "POST", `/housing/messages/${req.body.message.id}/decide`, { cookie: owner.cookie, body: { decision: "decline" } });
    expect((await call(app, "GET", `/housing/messages/${req.body.message.id}/contact`, { cookie: seeker.cookie })).status).toBe(404);
  });
});

describe("housing admin", () => {
  const adm = (token: string, method: "GET" | "POST" | "PUT" | "DELETE", url: string, body?: object) =>
    app.inject({ method, url, headers: { authorization: `Bearer ${token}` }, ...(body ? { payload: body } : {}) }).then((r) => ({ status: r.statusCode, body: r.body ? JSON.parse(r.body) : null }));

  it("approves from the queue and awards badges that show publicly and count as verified", async () => {
    const o = await member(`ao${++n}`);
    const l = await live(o.id, { status: "PENDING", title: "Badge me" });
    expect((await adm(modToken, "GET", "/admin/housing/queue?filter=pending")).body.items.some((i: { id: string }) => i.id === l.id)).toBe(true);
    expect((await adm(modToken, "POST", `/admin/housing/listings/${l.id}/approve`)).status).toBe(200);
    expect((await adm(modToken, "POST", `/admin/housing/listings/${l.id}/badges`, { badge: "RESIDENT_VERIFIED", on: true })).status).toBe(400);
    expect((await adm(modToken, "POST", `/admin/housing/listings/${l.id}/badges`, { badge: "HOUSING_VERIFIED", on: true })).status).toBe(200);
    const d = await call(app, "GET", `/housing/listings/${l.slug}`);
    expect(d.body.badges).toEqual(["RESIDENT_VERIFIED", "HOUSING_VERIFIED"]);
    expect((await call(app, "GET", "/housing/listings?verified=true&q=Badge")).body.total).toBe(1);
    expect((await call(app, "GET", "/housing/stats")).body.verifiedHosts).toBeGreaterThanOrEqual(1);
    expect((await adm(modToken, "POST", `/admin/housing/listings/${l.id}/remove`, { reason: "Scam" })).status).toBe(200);
    expect((await call(app, "GET", `/housing/listings/${l.slug}`)).status).toBe(404);
  });

  it("deposit cap weeks default to 5 and can be changed by an admin only; council tax is editable", async () => {
    expect((await call(app, "GET", "/housing/settings")).body.depositCapWeeks).toBe(5);
    expect((await adm(modToken, "PUT", "/admin/housing/settings", { depositCapWeeks: 6 })).status).toBe(403);
    expect((await adm(adminToken, "PUT", "/admin/housing/settings", { depositCapWeeks: 0 })).status).toBe(400);
    expect((await adm(adminToken, "PUT", "/admin/housing/settings", { depositCapWeeks: 6 })).status).toBe(200);
    expect((await call(app, "GET", "/housing/settings")).body.depositCapWeeks).toBe(6);
    expect((await adm(adminToken, "PUT", "/admin/housing/council-tax/sa1", { authority: "Swansea Council", band: "b", monthlyPounds: 120 })).status).toBe(200);
    const o = await member(`ct${++n}`);
    const l = await live(o.id);
    expect((await call(app, "GET", `/housing/listings/${l.slug}`)).body.councilTax).toMatchObject({ band: "B", monthlyPence: 12000 });
    expect((await adm(adminToken, "DELETE", "/admin/housing/council-tax/SA1")).status).toBe(200);
    expect((await call(app, "GET", `/housing/listings/${l.slug}`)).body.councilTax).toBeNull();
  });
});
