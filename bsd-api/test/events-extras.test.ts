import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import type { PrismaClient } from "@prisma/client";
import type { FastifyInstance } from "fastify";
import { startTestDb, type TestDb } from "./helpers/testdb.js";
import { hashPassword } from "../src/common/passwords.js";
import { signToken, SESSION_COOKIE } from "../src/common/tokens.js";
import { creditsForMinutes, normaliseVolunteerCode, onThisDay } from "../src/common/events.js";

vi.setConfig({ testTimeout: 60_000, hookTimeout: 240_000 });

let t: TestDb;
let prisma: PrismaClient;
let app: FastifyInstance;
let admin = "";
let n = 0;
let ip = 0;

beforeAll(async () => {
  process.env.JWT_SECRET = "test-secret-that-is-long-enough-for-hs256-signing";
  t = await startTestDb();
  process.env.DATABASE_URL = t.url;
  const { PrismaClient: Client } = await import("@prisma/client");
  prisma = new Client({ datasources: { db: { url: t.url } } });
  delete process.env.SEED_ADMIN_EMAIL;
  await (await import("../prisma/seed.js")).runSeed(prisma);
  await prisma.adminUser.create({ data: { name: "Mod", email: "evx-mod@test.example", role: "MODERATOR", passwordHash: await hashPassword("Correct-Horse-Battery-77") } });
  const { buildApp } = await import("../src/server.js");
  app = buildApp({ storage: null });
  await app.ready();
  const r = await app.inject({ method: "POST", url: "/admin/login", payload: { email: "evx-mod@test.example", password: "Correct-Horse-Battery-77" } });
  admin = JSON.parse(r.body).accessToken;
});
afterAll(async () => {
  await app?.close();
  await prisma?.$disconnect();
  await t?.stop();
});

async function member() {
  n++;
  const u = await prisma.user.create({ data: { name: `Vol ${n}`, email: `evx${n}@test.example`, passwordHash: "x", postcode: "SA1 4PE", postcodeDistrict: "SA1", modules: { create: { module: "HUB" } } } });
  return { id: u.id, cookie: `${SESSION_COOKIE}=${signToken("session", u.id, u.tokenVersion)}` };
}
const call = async (method: "GET" | "POST" | "DELETE", url: string, o: { cookie?: string; admin?: boolean; body?: object } = {}) => {
  const res = await app.inject({
    method, url, ...(o.body ? { payload: o.body } : {}),
    headers: { "x-forwarded-for": `10.9.${Math.floor(++ip / 250)}.${ip % 250}`, ...(o.cookie ? { cookie: o.cookie } : {}), ...(o.admin ? { authorization: `Bearer ${admin}` } : {}) },
  });
  return { status: res.statusCode, body: res.body ? JSON.parse(res.body) : null };
};

async function liveEvent(organiserId: string, ref: string) {
  return prisma.event.create({
    data: {
      ref, organiserId, title: "Cultural reunion", description: "A long enough description of the event.", category: "CULTURAL", startsAt: new Date(Date.now() + 5 * 86_400_000),
      venueName: "Library Hall", postcode: "SA1 3SN", postcodeDistrict: "SA1", capacity: 100, organiserName: "Org", organiserWhatsapp: "07911123456", status: "PUBLISHED",
    },
  });
}

describe("event volunteer rules", () => {
  it("credits 100 per hour and reads codes loosely", () => {
    expect(creditsForMinutes(90)).toBe(150);
    expect(normaliseVolunteerCode("vol 7k3qxp")).toBe("VOL-7K3QXP");
    const rows = [{ month: 3, day: 9 }, { month: 4, day: 1 }];
    expect(onThisDay(rows, new Date("2026-03-09T10:00:00Z"))).toEqual([rows[0]]);
  });
});

describe("volunteer roles", () => {
  it("lets only the organiser add roles, caps places, and credits hours once on check-in", async () => {
    const org = await member();
    const v1 = await member();
    const v2 = await member();
    const stranger = await member();
    const ev = await liveEvent(org.id, "BC-EVT-2026-1111");

    expect((await call("POST", `/events/${ev.id}/volunteer-roles`, { cookie: stranger.cookie, body: { title: "Stewards", slots: 1, minutes: 120 } })).status).toBe(404);
    expect((await call("POST", `/events/${ev.id}/volunteer-roles`, { cookie: org.cookie, body: { title: "Stewards", slots: 1, minutes: 5 } })).status).toBe(400);
    const made = await call("POST", `/events/${ev.id}/volunteer-roles`, { cookie: org.cookie, body: { title: "Stewards", slots: 1, minutes: 120 } });
    expect(made.status).toBe(201);
    const roleId = made.body.id as string;

    const pub = await call("GET", `/events/${ev.ref}/volunteer-roles`);
    expect(pub.body.items[0]).toMatchObject({ title: "Stewards", slots: 1, left: 1 });
    expect((await call("GET", "/events/volunteer/roles")).body.items).toHaveLength(1);

    expect((await call("POST", `/events/volunteer-roles/${roleId}/signup`, { cookie: org.cookie })).status).toBe(400);
    const s1 = await call("POST", `/events/volunteer-roles/${roleId}/signup`, { cookie: v1.cookie });
    expect(s1.status).toBe(201);
    expect((await call("POST", `/events/volunteer-roles/${roleId}/signup`, { cookie: v1.cookie })).status).toBe(409);
    expect((await call("POST", `/events/volunteer-roles/${roleId}/signup`, { cookie: v2.cookie })).body.error).toMatch(/taken/);
    expect((await call("GET", "/events/volunteer/roles")).body.items).toHaveLength(0); // full roles are not offered

    expect((await call("DELETE", `/events/volunteer-roles/${roleId}`, { cookie: org.cookie })).status).toBe(409); // has a signup

    const roster = await call("GET", `/events/${ev.id}/volunteers`, { cookie: org.cookie });
    expect(roster.body.roles[0].signups).toEqual([expect.objectContaining({ checkedIn: false })]);
    expect(JSON.stringify(roster.body)).not.toContain(s1.body.code);

    expect((await call("POST", `/events/${ev.id}/volunteer-checkin`, { cookie: stranger.cookie, body: { code: s1.body.code } })).status).toBe(404);
    const other = await liveEvent(org.id, "BC-EVT-2026-2222");
    expect((await call("POST", `/events/${other.id}/volunteer-checkin`, { cookie: org.cookie, body: { code: s1.body.code } })).body.result).toBe("wrong_event");
    expect((await call("POST", `/events/${ev.id}/volunteer-checkin`, { cookie: org.cookie, body: { code: "VOL-NOPE" } })).body.result).toBe("invalid");
    const ok = await call("POST", `/events/${ev.id}/volunteer-checkin`, { cookie: org.cookie, body: { code: s1.body.code.toLowerCase() } });
    expect(ok.body).toMatchObject({ result: "checked_in", credits: 200 });
    expect((await call("POST", `/events/${ev.id}/volunteer-checkin`, { cookie: org.cookie, body: { code: s1.body.code } })).body.result).toBe("already");

    const mine = await call("GET", "/events/volunteer/mine", { cookie: v1.cookie });
    expect(mine.body).toMatchObject({ credits: 200, hours: 2 });
    expect(mine.body.items[0]).toMatchObject({ checkedIn: true, role: "Stewards" });
    expect(await prisma.impactCreditLedger.count({ where: { userId: v1.id, reason: "EVENT_VOLUNTEER" } })).toBe(1);
  });
});

describe("heritage, member voices and calendar", () => {
  it("shows the seeded calendar, moderates voices and matches on this day", async () => {
    const cal = await call("GET", "/events/milestones");
    expect(cal.body.items).toHaveLength(6);
    expect(cal.body.items[0].title).toBe("Ramadan & Eid Gatherings");

    const m = await member();
    expect((await call("POST", "/events/voices", { cookie: m.cookie, body: { message: "too short" } })).status).toBe(400);
    expect((await call("POST", "/events/voices", { cookie: m.cookie, body: { message: "Call me on 07911 123456 to hear my story please" } })).status).toBe(400);
    expect((await call("POST", "/events/voices", { cookie: m.cookie, body: { message: "Found my first flat and a student support group within 3 days of arriving in Wales" } })).status).toBe(201);
    expect((await call("GET", "/events/voices")).body.items).toHaveLength(0);
    const queue = await call("GET", "/admin/events/voices", { admin: true });
    expect(queue.body.items).toHaveLength(1);
    expect((await call("POST", `/admin/events/voices/${queue.body.items[0].id}/approve`, { admin: true })).status).toBe(200);
    expect((await call("GET", "/events/voices")).body.items[0]).toMatchObject({ sector: "SA1" });

    const now = new Date();
    const add = await call("POST", "/admin/events/heritage", { admin: true, body: { month: now.getUTCMonth() + 1, day: now.getUTCDate(), year: 1976, title: "First community hall opens", body: "The first hall for the diaspora opened in Swansea." } });
    expect(add.status).toBe(201);
    const h = await call("GET", "/events/heritage");
    expect(h.body).toMatchObject({ showingToday: true });
    expect(h.body.items[0].title).toBe("First community hall opens");
    expect((await call("POST", "/admin/events/heritage", { admin: true, body: { month: 13, day: 1, title: "x", body: "too short body" } })).status).toBe(400);
    expect((await call("DELETE", `/admin/events/heritage/${add.body.id}`, { admin: true })).status).toBe(200);
  });
});
