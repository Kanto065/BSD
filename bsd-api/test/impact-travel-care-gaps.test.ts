import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import type { PrismaClient } from "@prisma/client";
import type { FastifyInstance } from "fastify";
import { startTestDb, type TestDb } from "./helpers/testdb.js";
import { MemoryStorage } from "../src/common/storage.js";
import { hashPassword } from "../src/common/passwords.js";
import { signToken, SESSION_COOKIE } from "../src/common/tokens.js";
import { badgesFor, metresBetween } from "../src/common/impact.js";

// The gaps of client documents 11 (Impact), 12 (Travel) and 13 (Care), migration 43.

vi.setConfig({ testTimeout: 60_000, hookTimeout: 240_000 });

const PASSWORD = "Correct-Horse-Battery-77";
let t: TestDb;
let prisma: PrismaClient;
let app: FastifyInstance;
let admin = "";
let n = 0;

beforeAll(async () => {
  process.env.JWT_SECRET = "test-secret-that-is-long-enough-for-hs256-signing";
  t = await startTestDb();
  process.env.DATABASE_URL = t.url;
  const { PrismaClient: Client } = await import("@prisma/client");
  prisma = new Client({ datasources: { db: { url: t.url } } });
  delete process.env.SEED_ADMIN_EMAIL;
  await (await import("../prisma/seed.js")).runSeed(prisma);
  await prisma.adminUser.create({ data: { name: "Lead", email: "lead43@test.example", role: "SUPER_ADMIN", passwordHash: await hashPassword(PASSWORD) } });
  const { buildApp } = await import("../src/server.js");
  app = buildApp({ storage: new MemoryStorage() });
  await app.ready();
  const r = await app.inject({ method: "POST", url: "/admin/login", payload: { email: "lead43@test.example", password: PASSWORD } });
  admin = JSON.parse(r.body).accessToken;
});
afterAll(async () => {
  await app?.close();
  await prisma?.$disconnect();
  await t?.stop();
});

const call = async (method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE", url: string, o: { cookie?: string; admin?: boolean; body?: object } = {}) => {
  const r = await app.inject({ method, url, ...(o.body ? { payload: o.body } : {}), headers: { ...(o.cookie ? { cookie: o.cookie } : {}), ...(o.admin ? { authorization: `Bearer ${admin}` } : {}) } });
  return { status: r.statusCode, body: r.body && String(r.headers["content-type"]).includes("json") ? JSON.parse(r.body) : null, text: r.body };
};
async function member(badge?: "STUDENT" | "MEMBER" | "VOLUNTEER") {
  n++;
  const u = await prisma.user.create({ data: { name: `Rahim Number${n}`, email: `g43x${n}@test.example`, passwordHash: "x", postcode: "SA1 4PE", postcodeDistrict: "SA1", modules: { create: { module: "HUB" } }, ...(badge ? { badges: { create: { badge } } } : {}) } });
  return { id: u.id, name: u.name, cookie: `${SESSION_COOKIE}=${signToken("session", u.id, u.tokenVersion)}` };
}
const HERE = { lat: 51.6267, lng: -3.9404 };
const task = async (over: object = {}) => {
  const r = await call("POST", "/admin/impact/opportunities", { admin: true, body: { title: "Food parcel delivery", pathway: "CARE", role: "logistics", zone: "SA1", organisation: "BayConnect", task: "Take parcels to the hub and hand them over.", creditMinutes: 60, fieldTask: true, ...over } });
  expect(r.status).toBe(201);
  return prisma.volOpportunity.findFirstOrThrow({ orderBy: { createdAt: "desc" } });
};
const backdate = (userId: string) => prisma.volLog.updateMany({ where: { userId, endedAt: null }, data: { startedAt: new Date(Date.now() - 60 * 60_000) } });

describe("impact", () => {
  it("measures distance and names badges", () => {
    expect(metresBetween(HERE, HERE)).toBe(0);
    expect(metresBetween(HERE, { ...HERE, lat: HERE.lat + 0.001 })).toBeCloseTo(111.2, 0);
    expect(badgesFor(["dropin", "dropin", "care", "nothing"])).toEqual(["Field Captain", "Hadiya Dispatcher"]);
  });

  it("checks in by location near an accepted task, and leaves the time for an admin", async () => {
    expect((await call("POST", "/admin/impact/opportunities", { admin: true, body: { title: "Half a point", pathway: "CARE", role: "care", zone: "SA1", organisation: "BayConnect", task: "Only a latitude here, no longitude.", creditMinutes: 60, lat: 51.6 } })).status).toBe(400);
    const before = (await call("GET", "/impact/metrics")).body.openFieldTasks;
    const opp = await task(HERE);
    expect((await call("GET", "/impact/metrics")).body.openFieldTasks).toBe(before + 1);
    const pub = await call("GET", "/impact/opportunities");
    expect(pub.body.items.find((o: { id: string }) => o.id === opp.id).geo).toBe(true);
    expect(pub.text).not.toContain("51.6267");
    const m = await member();
    await call("POST", "/impact/join", { cookie: m.cookie, body: {} });
    const at = (p: object) => call("POST", "/impact/checkin/location", { cookie: m.cookie, body: { opportunityId: opp.id, ...HERE, ...p } });
    expect((await at({})).status).toBe(404); // not accepted yet
    await call("POST", `/impact/opportunities/${opp.id}/accept`, { cookie: m.cookie });
    expect((await at({ lat: 51.64 })).status).toBe(409); // too far
    expect((await at({})).body.action).toBe("IN");
    await backdate(m.id);
    // A QR scan at the end does not turn a visit that began by location into a verified one.
    expect((await call("POST", "/impact/checkin", { cookie: m.cookie, body: { token: opp.qrToken } })).body).toMatchObject({ action: "OUT", pending: true });
    const me = await call("GET", "/impact/me", { cookie: m.cookie });
    expect(me.body.minutes).toBe(0);
    expect(me.text).not.toContain("51.6267");
    expect(await prisma.volLog.count({ where: { userId: m.id, status: "PENDING", source: "MANUAL" } })).toBe(1);
  });

  it("gives badges and a private rank, and shows the full name on the verify page only when asked", async () => {
    const opp = await task({ role: "dropin", fieldTask: false });
    const m = await member();
    await call("POST", "/impact/join", { cookie: m.cookie, body: {} });
    for (let i = 0; i < 2; i++) {
      await call("POST", "/impact/checkin", { cookie: m.cookie, body: { token: opp.qrToken } });
      await prisma.volLog.updateMany({ where: { userId: m.id, endedAt: null }, data: { startedAt: new Date(Date.now() - (6 + i) * 3_600_000) } });
      expect((await call("POST", "/impact/checkin", { cookie: m.cookie, body: { token: opp.qrToken } })).body.pending).toBe(false);
    }
    const me = await call("GET", "/impact/me", { cookie: m.cookie });
    expect(me.body).toMatchObject({ badges: ["Field Captain"], month: { rank: 1 }, publicName: false });
    const code = me.body.references[0].code;
    expect((await call("GET", `/impact/verify/${code}`)).body).toMatchObject({ badges: ["Field Captain"], name: null });
    await call("PATCH", "/impact/me", { cookie: m.cookie, body: { publicName: true, leaderboard: true } });
    expect((await call("GET", `/impact/verify/${code}`)).body.name).toBe(m.name);
    expect((await call("GET", "/impact/leaderboard")).body.top[0].badges).toEqual(["Field Captain"]);
  });
});

describe("travel", () => {
  const ride = (over: object = {}) => ({ originZone: "SA1", destinationKey: "LHR_T5", departureAt: new Date(Date.now() + 5 * 86_400_000).toISOString(), totalSeats: 3, luggage: "LARGE_SUITCASE", askedPence: 1500, consent: true, whatsapp: "07700900123", ...over });
  it("takes a ride back to South Wales and filters by direction, zone and verified driver", async () => {
    const plain = await member();
    const resident = await member("MEMBER");
    const out = await call("POST", "/travel/rides", { cookie: plain.cookie, body: ride() });
    expect(out.status, out.text).toBe(201);
    const inn = await call("POST", "/travel/rides", { cookie: resident.cookie, body: ride({ inbound: true, originZone: "SA11" }) });
    expect(inn.status, inn.text).toBe(201);
    const refs = async (q: string) => (await call("GET", `/travel/rides?${q}`)).body.items.map((r: { ref: string }) => r.ref);
    expect(await refs("dir=in")).toEqual([inn.body.ref]);
    expect(await refs("dir=out")).toEqual([out.body.ref]);
    expect(await refs("verified=true")).toEqual([inn.body.ref]);
    expect(await refs("region=zone-1")).toContain(out.body.ref);
    expect(await refs("region=zone-1&dir=in")).toEqual([]);
    const link = await call("GET", `/travel/rides/${inn.body.ref}/contact`, { cookie: plain.cookie });
    expect(decodeURIComponent(link.body.link)).toMatch(/\(.*Heathrow.* to SA11\)/);
    expect((await call("GET", "/travel/summary")).body.byDestination.LHR_T5).toBe(2);
  });
});

describe("care", () => {
  const FORM = { category: "STUDENT_EXAM", householdSize: "SINGLE", dietary: ["HALAL"], sector: "SA1 2", contactMode: "CHAT_RELAY", name: "Amina Khan", phone: "07700 900123", address: "12 Zebra Street Swansea", consent: true };
  it("tells the sponsor once per delivered pack, up to the packs pledged", async () => {
    const s = await member();
    const packId = (await call("GET", "/care/packs")).body.items.find((p: { category: string }) => p.category === "STUDENT_EXAM").id;
    const pledge = await call("POST", "/care/pledges", { cookie: s.cookie, body: { packId, quantity: 1 } });
    await call("POST", `/admin/care/pledges/${pledge.body.id}/confirm`, { admin: true });
    expect((await call("GET", "/care/counters")).body.sponsors).toBe(1);
    for (let i = 0; i < 2; i++) expect((await call("POST", "/hadiya/submit", { body: FORM })).status).toBe(201);
    const rows = await prisma.careRequest.findMany({ orderBy: { ticketNo: "asc" } });
    const c0 = (await call("GET", "/admin/care/counts", { admin: true })).body;
    expect(c0).toMatchObject({ pending: 2, deliveredMonth: 0 });
    for (const r of rows) for (let i = 0; i < 2; i++) expect((await call("PATCH", `/admin/care/requests/${r.id}/status`, { admin: true, body: { status: "DELIVERED" } })).status).toBe(200);
    const told = await prisma.notification.findMany({ where: { userId: s.id, title: "Your sponsored pack was delivered" } });
    expect(told.map((x) => x.body)).toEqual([`Your sponsored Hadiya Pack #HD-${rows[0]!.ticketNo} was safely delivered in SA1 Zone.`]);
    expect((await call("GET", "/admin/care/counts", { admin: true })).body).toMatchObject({ pending: 0, deliveredMonth: 2 });
    expect((await call("GET", "/care/counters")).body.householdsSupported).toBe(2);
    for (const q of [`%23HD-${rows[1]!.ticketNo}`, String(rows[1]!.ticketNo)]) expect((await call("GET", `/admin/care/requests?q=${q}`, { admin: true })).body.items.map((x: { id: string }) => x.id)).toEqual([rows[1]!.id]);
    expect((await call("GET", "/admin/care/requests?q=SA1", { admin: true })).body.items).toHaveLength(2);
  });

  it("queues a listening chat without a reason and forgets it once done", async () => {
    expect((await call("POST", "/care/listening", { body: { language: "Bangla", bestTime: "Evening" } })).status).toBe(401);
    const m = await member();
    expect((await call("POST", "/care/listening", { cookie: m.cookie, body: { language: "Bangla", bestTime: "Evening", reason: "x" } })).status).toBe(400);
    for (let i = 0; i < 2; i++) expect((await call("POST", "/care/listening", { cookie: m.cookie, body: { language: "Bangla", bestTime: "Evening" } })).status).toBe(201);
    expect((await call("GET", "/care/listening", { cookie: m.cookie })).body.open).toBe(true);
    const q = await call("GET", "/admin/care/listening", { admin: true });
    expect(q.body.items).toHaveLength(1);
    expect((await call("POST", `/admin/care/listening/${q.body.items[0].id}/done`, { admin: true })).status).toBe(200);
    expect(await prisma.listeningRequest.count()).toBe(0);
  });

  it("shows on the wall only what happened, a day later, never a name", async () => {
    const v = await member("VOLUNTEER");
    const req = await prisma.careRequest.findFirstOrThrow();
    await prisma.careRequest.update({ where: { id: req.id }, data: { category: "NEWCOMER_KITCHEN" } });
    const job = await prisma.careJob.create({ data: { requestId: req.id, volunteerId: v.id, status: "DELIVERED", deliveredAt: new Date() } as never });
    expect((await call("GET", "/impact/wall")).body.items).toEqual([]);
    await prisma.careJob.update({ where: { id: job.id }, data: { deliveredAt: new Date(Date.now() - 2 * 86_400_000) } });
    expect((await call("GET", "/impact/wall")).body.items).toEqual(["Welcome Pack Delivered to SA1 Newcomer"]);
  });
});
