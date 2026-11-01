import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import type { PrismaClient } from "@prisma/client";
import type { FastifyInstance } from "fastify";
import { startTestDb, type TestDb } from "./helpers/testdb.js";
import { multipart, noisyJpeg } from "./helpers/market.js";
import { MemoryStorage } from "../src/common/storage.js";
import { hashPassword } from "../src/common/passwords.js";
import { signToken, SESSION_COOKIE } from "../src/common/tokens.js";
import { scrubPii } from "../src/common/care-scrub.js";
import { gratitudeBadge, pinVisible } from "../src/modules/care/care.rules.js";

vi.setConfig({ testTimeout: 60_000, hookTimeout: 240_000 });

const PASSWORD = "Correct-Horse-Battery-77";
const FORM = { category: "RAMADAN_IFTAR", householdSize: "SMALL_FAMILY", dietary: ["HALAL"], sector: "sa1  2", contactMode: "CHAT_RELAY", name: "Amina Khan", phone: "07700 900123", address: "12 Zebra Street Swansea", consent: true };
let t: TestDb;
let prisma: PrismaClient;
let app: FastifyInstance;
let storage: MemoryStorage;
const tok: Record<string, string> = {};
let ip = 0;
let n = 0;

beforeAll(async () => {
  process.env.JWT_SECRET = "test-secret-that-is-long-enough-for-hs256-signing";
  t = await startTestDb();
  process.env.DATABASE_URL = t.url;
  const { PrismaClient: Client } = await import("@prisma/client");
  prisma = new Client({ datasources: { db: { url: t.url } } });
  delete process.env.SEED_ADMIN_EMAIL;
  await (await import("../prisma/seed.js")).runSeed(prisma);
  const hash = await hashPassword(PASSWORD);
  for (const role of ["SAFEGUARDING_LEAD", "COORDINATOR"] as const) await prisma.adminUser.create({ data: { name: role, email: `cx-${role.toLowerCase()}@test.example`, role, passwordHash: hash } });
  const { buildApp } = await import("../src/server.js");
  storage = new MemoryStorage();
  app = buildApp({ storage });
  await app.ready();
  for (const role of ["SAFEGUARDING_LEAD", "COORDINATOR"]) {
    const r = await app.inject({ method: "POST", url: "/admin/login", payload: { email: `cx-${role.toLowerCase()}@test.example`, password: PASSWORD } });
    tok[role] = JSON.parse(r.body).accessToken;
  }
});
afterAll(async () => {
  await app?.close();
  await prisma?.$disconnect();
  await t?.stop();
});

const xff = () => `10.6.${Math.floor(++ip / 250)}.${ip % 250}`;
const call = async (method: "GET" | "POST" | "PUT", url: string, o: { cookie?: string; role?: string; body?: object } = {}) => {
  const r = await app.inject({ method, url, headers: { "x-forwarded-for": xff(), ...(o.cookie ? { cookie: o.cookie } : {}), ...(o.role ? { authorization: `Bearer ${tok[o.role]}` } : {}) }, ...(o.body ? { payload: o.body } : {}) });
  return { status: r.statusCode, body: r.body && String(r.headers["content-type"]).includes("json") ? JSON.parse(r.body) : null, raw: r.body, headers: r.headers };
};
async function user(volunteer = false) {
  n++;
  const u = await prisma.user.create({
    data: { name: `Care ${n}`, email: `cx${n}@test.example`, passwordHash: "x", postcode: "SA1 4PE", postcodeDistrict: "SA1", modules: { create: { module: "HUB" } }, ...(volunteer ? { badges: { create: { badge: "VOLUNTEER" } } } : {}) },
  });
  return { id: u.id, email: u.email, cookie: `${SESSION_COOKIE}=${signToken("session", u.id, u.tokenVersion)}` };
}

describe("care rules", () => {
  it("shows the pin only inside the window and never after expiry", () => {
    const start = new Date("2026-12-01T10:00:00Z");
    const end = new Date("2026-12-01T12:00:00Z");
    const j = { windowStart: start, windowEnd: end, pinExpiresAt: end, status: "ASSIGNED" };
    expect(pinVisible(j, new Date("2026-12-01T09:59:00Z"))).toBe(false);
    expect(pinVisible(j, new Date("2026-12-01T11:00:00Z"))).toBe(true);
    expect(pinVisible(j, new Date("2026-12-01T12:01:00Z"))).toBe(false);
    const delivered = { ...j, status: "DELIVERED", pinExpiresAt: new Date("2026-12-01T11:15:00Z") };
    expect(pinVisible(delivered, new Date("2026-12-01T11:10:00Z"))).toBe(true);
    expect(pinVisible(delivered, new Date("2026-12-01T11:16:00Z"))).toBe(false);
    expect(gratitudeBadge("STUDENT", "sa1")).toBe("Student in SA1");
  });
});

describe("blind delivery", () => {
  it("dispatches a sealed job, shows a volunteer only the ticket and a windowed pin, then closes it on delivery", async () => {
    const sub = await call("POST", "/hadiya/submit", { body: FORM });
    expect(sub.status).toBe(201);
    const ticketNo = Number(String(sub.body.ticket).slice(4));
    const request = await prisma.careRequest.findUniqueOrThrow({ where: { ticketNo } });
    const vol = await user(true);
    const plain = await user(false);
    const win = { windowStart: new Date(Date.now() - 60_000).toISOString(), windowEnd: new Date(Date.now() + 3_600_000).toISOString() };

    expect((await call("POST", `/admin/care/requests/${request.id}/dispatch`, { role: "COORDINATOR", body: { volunteerEmail: vol.email, ...win } })).status).toBe(403);
    expect((await call("POST", `/admin/care/requests/${request.id}/dispatch`, { role: "SAFEGUARDING_LEAD", body: { volunteerEmail: plain.email, ...win } })).status).toBe(400); // not a volunteer
    expect((await call("POST", `/admin/care/requests/${request.id}/dispatch`, { role: "SAFEGUARDING_LEAD", body: { volunteerEmail: vol.email, ...win, lat: 51.62 } })).status).toBe(400); // lat without lng
    const ok = await call("POST", `/admin/care/requests/${request.id}/dispatch`, { role: "SAFEGUARDING_LEAD", body: { volunteerEmail: vol.email, ...win, lat: 51.62, lng: -3.94 } });
    expect(ok.status).toBe(201);
    expect((await call("POST", `/admin/care/requests/${request.id}/dispatch`, { role: "SAFEGUARDING_LEAD", body: { volunteerEmail: vol.email, ...win } })).status).toBe(409);
    expect((await prisma.careRequest.findUniqueOrThrow({ where: { id: request.id } })).status).toBe("DISPATCHED");
    const job = await prisma.careJob.findUniqueOrThrow({ where: { requestId: request.id } });
    expect(JSON.stringify(job)).not.toContain("51.62");

    const coordList = await call("GET", "/admin/care/jobs", { role: "COORDINATOR" });
    expect(coordList.body.items[0]).toMatchObject({ ticket: `#HD-${ticketNo}`, sector: "SA1" });

    expect((await call("GET", "/volunteer/care-jobs", { cookie: plain.cookie })).status).toBe(403);
    const list = await call("GET", "/volunteer/care-jobs", { cookie: vol.cookie });
    const item = list.body.items[0];
    expect(item).toMatchObject({ ticket: `#HD-${ticketNo}`, category: "RAMADAN_IFTAR", recipient: `Protected Member (#HD-${ticketNo})`, pin: { lat: 51.62, lng: -3.94 } });
    for (const secret of ["Amina", "Zebra", "07700", "900123"]) expect(list.raw).not.toContain(secret);
    expect((await call("GET", `/volunteer/care-jobs/${job.id}`, { cookie: (await user(true)).cookie })).status).toBe(404);

    const form = multipart({}, [{ name: "door.jpg", type: "image/jpeg", body: await noisyJpeg(800, 600), field: "images" }]);
    const up = await app.inject({ method: "POST", url: `/volunteer/care-jobs/${job.id}/proof`, headers: { ...form.headers, cookie: vol.cookie, "x-forwarded-for": xff() }, payload: form.payload });
    expect(up.statusCode).toBe(201);
    const proof = await call("GET", `/admin/care/jobs/${job.id}/proof`, { role: "SAFEGUARDING_LEAD" });
    expect(proof.status).toBe(200);
    expect((await call("GET", `/admin/care/jobs/${job.id}/proof`, { role: "COORDINATOR" })).status).toBe(403);

    const done = await call("POST", `/volunteer/care-jobs/${job.id}/delivered`, { cookie: vol.cookie });
    expect(done.status).toBe(200);
    expect((await call("POST", `/volunteer/care-jobs/${job.id}/delivered`, { cookie: vol.cookie })).status).toBe(409);
    const closed = await prisma.careRequest.findUniqueOrThrow({ where: { id: request.id } });
    expect(closed.status).toBe("DELIVERED");
    expect(closed.scrubAt).toBeTruthy();
    expect(await prisma.impactCreditLedger.count({ where: { userId: vol.id, reason: "CARE_DELIVERY" } })).toBe(1);
    expect((await call("GET", `/volunteer/care-jobs/${job.id}`, { cookie: vol.cookie })).body.pin).not.toBeNull(); // still inside the 15 minutes
    await prisma.careJob.update({ where: { id: job.id }, data: { pinExpiresAt: new Date(Date.now() - 1000) } });
    expect((await call("GET", `/volunteer/care-jobs/${job.id}`, { cookie: vol.cookie })).body.pin).toBeNull();

    await prisma.careRequest.update({ where: { id: request.id }, data: { scrubAt: new Date(Date.now() - 1000) } });
    await scrubPii(prisma);
  });
});

describe("gratitude wall", () => {
  it("holds anonymous notes for a lead and shows only approved ones", async () => {
    const note = { message: "Getting the exam pack made me feel someone is beside me. Thank you for the privacy.", recipient: "STUDENT", sector: "sa1", category: "STUDENT_EXAM" };
    expect((await call("POST", "/care/gratitude", { body: { ...note, message: "too short" } })).status).toBe(400);
    expect((await call("POST", "/care/gratitude", { body: { ...note, message: "Call me on 07911 123456 to say thanks to the team" } })).status).toBe(400);
    expect((await call("POST", "/care/gratitude", { body: note })).status).toBe(201);
    expect((await call("GET", "/care/gratitude")).body.items).toHaveLength(0);
    const queue = await call("GET", "/admin/care/gratitude", { role: "SAFEGUARDING_LEAD" });
    expect(queue.body.items).toHaveLength(1);
    expect((await call("GET", "/admin/care/gratitude", { role: "COORDINATOR" })).status).toBe(403);
    expect((await call("POST", `/admin/care/gratitude/${queue.body.items[0].id}/approve`, { role: "SAFEGUARDING_LEAD" })).status).toBe(200);
    expect((await call("GET", "/care/gratitude")).body.items[0]).toMatchObject({ badge: "Student in SA1", packageName: "STUDENT_EXAM" });
  });
});

describe("sponsorship", () => {
  it("lists the seeded packs, takes a pledge and counts it only once a lead confirms", async () => {
    const packs = await call("GET", "/care/packs");
    expect(packs.body.items.map((p: { pricePence: number }) => p.pricePence)).toEqual([1500, 2000, 2500, 1000]);
    const m = await user();
    const id = packs.body.items[0].id as string;
    expect((await call("POST", "/care/pledges", { body: { packId: id, quantity: 2 } })).status).toBe(401);
    expect((await call("POST", "/care/pledges", { cookie: m.cookie, body: { packId: id, quantity: 0 } })).status).toBe(400);
    const p = await call("POST", "/care/pledges", { cookie: m.cookie, body: { packId: id, quantity: 2 } });
    expect(p.status).toBe(201);
    expect((await call("GET", "/care/packs")).body.items[0].funded).toBe(0);
    expect((await call("GET", "/care/pledges/mine", { cookie: m.cookie })).body.items[0]).toMatchObject({ quantity: 2, confirmed: false });
    expect((await call("POST", `/admin/care/pledges/${p.body.id}/confirm`, { role: "COORDINATOR" })).status).toBe(403);
    expect((await call("POST", `/admin/care/pledges/${p.body.id}/confirm`, { role: "SAFEGUARDING_LEAD" })).status).toBe(200);
    expect((await call("GET", "/care/packs")).body.items[0].funded).toBe(2);
    expect((await call("GET", "/care/counters")).body.packsFunded).toBe(2);
    expect((await call("PUT", `/admin/care/packs/${id}`, { role: "SAFEGUARDING_LEAD", body: { category: "RAMADAN_IFTAR", title: "Ramadan Iftar Pack", pricePence: 1600, target: 120 } })).status).toBe(200);
  });
});
