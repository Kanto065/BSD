import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import type { PrismaClient } from "@prisma/client";
import type { FastifyInstance } from "fastify";
import { startTestDb, type TestDb } from "./helpers/testdb.js";
import { MemoryStorage } from "../src/common/storage.js";
import { hashPassword } from "../src/common/passwords.js";
import { signToken, SESSION_COOKIE } from "../src/common/tokens.js";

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
  await prisma.adminUser.create({ data: { name: "Mod", email: "mod@test.example", role: "ADMIN", passwordHash: await hashPassword(PASSWORD) } });
  const { buildApp } = await import("../src/server.js");
  app = buildApp({ storage: new MemoryStorage() });
  await app.ready();
  const r = await app.inject({ method: "POST", url: "/admin/login", payload: { email: "mod@test.example", password: PASSWORD } });
  admin = JSON.parse(r.body).accessToken;
});
afterAll(async () => {
  await app?.close();
  await prisma?.$disconnect();
  await t?.stop();
});

async function member(opts: { hub?: boolean; student?: boolean } = {}) {
  n++;
  const u = await prisma.user.create({
    data: {
      name: `Person Number${n}`, email: `r3${n}@test.example`, passwordHash: "x", postcode: "SA1 4PE", postcodeDistrict: "SA1",
      ...(opts.hub === false ? {} : { modules: { create: { module: "HUB" } } }),
      ...(opts.student ? { badges: { create: [{ badge: "STUDENT" }] } } : {}),
    },
  });
  return { id: u.id, cookie: `${SESSION_COOKIE}=${signToken("session", u.id, u.tokenVersion)}` };
}
const call = async (method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE", url: string, o: { cookie?: string; admin?: boolean; body?: object } = {}) => {
  const res = await app.inject({
    method, url, ...(o.body ? { payload: o.body } : {}),
    headers: { ...(o.cookie ? { cookie: o.cookie } : {}), ...(o.admin ? { authorization: `Bearer ${admin}` } : {}) },
  });
  return { status: res.statusCode, body: res.body && String(res.headers["content-type"]).includes("json") ? JSON.parse(res.body) : null, text: res.body };
};

describe("migrations 26 and 27 and the seed", () => {
  it("seeds the drop-ins, a timetable and the cheat sheet once", async () => {
    expect(await prisma.dropInSession.count()).toBe(3);
    expect(await prisma.transitRoute.count()).toBe(2);
    expect((await call("GET", "/resources/dropins")).body.items[0].state).toBe("TBC");
    await (await import("../prisma/seed.js")).runSeed(prisma);
    expect(await prisma.dropInSession.count()).toBe(3);
  });
  it("the database refuses a price above the cap", async () => {
    const u = await member();
    const ins = (asked: number) =>
      t.db.query(
        `insert into "TravelRide"(id,ref,"driverId","originZone","destinationKey","destinationName","departureAt","totalSeats","seatsAvailable",miles,"capPence","askedPence",whatsapp,"consentAt") values ($1,$1,$2,'SA1','CWL','x',now(),3,3,50,100,$3,'07700900123',now())`,
        [`BC-RIDE-2026-000${asked}`, u.id, asked],
      );
    await expect(ins(101)).rejects.toThrow(/chk_dvla_cost_cap/);
    await ins(100);
  });
});

const ride = (over: object = {}) => ({
  destinationKey: "LHR_T5", originZone: "SA1", departureAt: new Date(Date.now() + 3 * 86_400_000).toISOString(), totalSeats: 3, tollsPence: 0, askedPence: 2000,
  luggage: "LARGE_SUITCASE", vehicle: "Sedan", whatsapp: "07700 900123", consent: true, ...over,
});

describe("travel rides", () => {
  it("needs a signed in HUB member to post", async () => {
    expect((await call("POST", "/travel/rides", { body: ride() })).status).toBe(401);
    const nohub = await member({ hub: false });
    expect((await call("POST", "/travel/rides", { cookie: nohub.cookie, body: ride() })).status).toBe(403);
  });
  it("refuses a price above the cap and a missing consent, accepts one at the cap", async () => {
    const d = await member();
    const over = await call("POST", "/travel/rides", { cookie: d.cookie, body: ride({ askedPence: 2851 }) });
    expect(over.status).toBe(400);
    expect(over.body.fieldErrors.askedPence).toContain("£28.50");
    expect((await call("POST", "/travel/rides", { cookie: d.cookie, body: ride({ consent: false }) })).status).toBe(400);
    const ok = await call("POST", "/travel/rides", { cookie: d.cookie, body: ride({ askedPence: 2850 }) });
    expect(ok.status).toBe(201);
    expect(ok.body.capPence).toBe(2850);
  });
  it("never puts the phone number in a public response, but gives it to a signed in member as a link", async () => {
    const d = await member();
    const c = await call("POST", "/travel/rides", { cookie: d.cookie, body: ride() });
    const list = await call("GET", "/travel/rides?to=LHR_T5");
    expect(list.status).toBe(200);
    expect(list.text).not.toContain("07700");
    expect(list.text).not.toContain("447700");
    expect(list.body.items.length).toBeGreaterThan(0);
    expect((await call("GET", `/travel/rides/${c.body.ref}/contact`)).status).toBe(401);
    const other = await member();
    const link = await call("GET", `/travel/rides/${c.body.ref}/contact`, { cookie: other.cookie });
    expect(link.body.link).toContain("https://wa.me/447700900123");
    expect((await call("GET", `/travel/rides/${c.body.ref}/contact`, { cookie: d.cookie })).status).toBe(400); // own ride
  });
  it("lets only the driver change seats and moderators hide a ride", async () => {
    const d = await member();
    const o = await member();
    const c = await call("POST", "/travel/rides", { cookie: d.cookie, body: ride() });
    expect((await call("PATCH", `/travel/rides/${c.body.ref}`, { cookie: o.cookie, body: { seatsAvailable: 0 } })).status).toBe(404);
    expect((await call("PATCH", `/travel/rides/${c.body.ref}`, { cookie: d.cookie, body: { seatsAvailable: 9 } })).status).toBe(400);
    expect((await call("PATCH", `/travel/rides/${c.body.ref}`, { cookie: d.cookie, body: { seatsAvailable: 1 } })).status).toBe(200);
    const row = await prisma.travelRide.findUniqueOrThrow({ where: { ref: c.body.ref } });
    expect((await call("POST", `/admin/travel/rides/${row.id}/hide`, { admin: true, body: { reason: "Looks like a paid service" } })).status).toBe(200);
    expect((await call("GET", "/travel/rides")).text).not.toContain(c.body.ref);
    expect((await call("POST", `/admin/travel/rides/${row.id}/restore`, { admin: true })).status).toBe(200);
  });
  it("saves the checklist and compares fares", async () => {
    const m = await member();
    expect((await call("PUT", "/travel/checklist", { cookie: m.cookie, body: { days: [3, 1, 1] } })).body.days).toEqual([1, 3]);
    expect((await call("GET", "/travel/checklist", { cookie: m.cookie })).body.days).toEqual([1, 3]);
    const s = await call("GET", "/travel/savings?to=LHR_T5");
    expect(s.status).toBe(200);
    expect(s.body.options.map((o: { mode: string }) => o.mode)).toEqual(["COACH", "RIDE_SHARE"]);
  });
  it("admin edits the mileage rate and the cap follows it", async () => {
    expect((await call("PUT", "/admin/travel/settings", { admin: true, body: { ratePencePerMile: 30, nvrVerified: "November 2026", nvrFeeNote: "Check the High Commission." } })).status).toBe(200);
    const d = await member();
    const c = await call("POST", "/travel/rides", { cookie: d.cookie, body: ride({ askedPence: 1900 }) });
    expect(c.body.capPence).toBe(1900); // 190 x 30p / 3
    await call("PUT", "/admin/travel/settings", { admin: true, body: { ratePencePerMile: 45, nvrVerified: "October 2026", nvrFeeNote: "Check the High Commission." } });
  });
});

describe("resources", () => {
  it("counts downloads for real and edits through admin", async () => {
    const a = await call("POST", "/resources/items/welcome-swansea-cheat-sheet/download");
    const b = await call("POST", "/resources/items/welcome-swansea-cheat-sheet/download");
    expect(b.body.downloads).toBe(a.body.downloads + 1);
    expect((await call("GET", "/travel/summary")).body.guideDownloads).toBe(b.body.downloads);
    const c = await call("POST", "/admin/resources/dropins", { admin: true, body: { name: "Test Drop-In", location: "Hall", district: "sa3", weekday: 1, opensAt: "10:00", closesAt: "12:00", services: "Tea and advice for everyone." } });
    expect(c.status).toBe(201);
    expect((await call("POST", "/admin/resources/dropins", { admin: true, body: { name: "x" } })).status).toBe(400);
    expect((await call("GET", "/resources/dropins")).body.items.some((i: { name: string }) => i.name === "Test Drop-In")).toBe(true);
    expect((await call("GET", "/admin/resources/dropins")).status).toBe(401);
  });
});

describe("impact hub", () => {
  async function opportunity(over: object = {}) {
    const r = await call("POST", "/admin/impact/opportunities", {
      admin: true,
      body: { title: "Welcome desk at the library", pathway: "COMMUNITY", role: "dropin", zone: "SA1", organisation: "BayConnect", task: "Greet visitors and show them where things are.", creditMinutes: 120, ...over },
    });
    expect(r.status).toBe(201);
    return prisma.volOpportunity.findUniqueOrThrow({ where: { id: r.body.id } });
  }

  it("QR check in and out logs approved minutes, issues Bronze at 10 hours and a verify page with initials only", async () => {
    const m = await member();
    const opp = await opportunity();
    expect((await call("POST", "/impact/checkin", { cookie: m.cookie, body: { token: opp.qrToken } })).status).toBe(409); // not joined
    expect((await call("POST", "/impact/join", { cookie: m.cookie, body: {} })).status).toBe(200);
    const inn = await call("POST", "/impact/checkin", { cookie: m.cookie, body: { token: opp.qrToken } });
    expect(inn.body.action).toBe("IN");
    expect((await call("POST", "/impact/checkin", { cookie: m.cookie, body: { token: opp.qrToken } })).status).toBe(409); // too soon
    await prisma.volLog.updateMany({ where: { userId: m.id }, data: { startedAt: new Date(Date.now() - 10 * 3_600_000) } }); // 10 hours earlier
    const out = await call("POST", "/impact/checkin", { cookie: m.cookie, body: { token: opp.qrToken } });
    expect(out.body.action).toBe("OUT");
    expect(out.body.minutes).toBe(600);
    const me = await call("GET", "/impact/me", { cookie: m.cookie });
    expect(me.body.hours).toBe(10);
    expect(me.body.tier).toBe("BRONZE");
    expect(me.body.references).toHaveLength(1);
    expect(await prisma.userBadge.count({ where: { userId: m.id, badge: "VOLUNTEER" } })).toBe(1);
    const v = await call("GET", `/impact/verify/${me.body.references[0].code}`);
    expect(v.body).toMatchObject({ valid: true, tier: "BRONZE", hours: 10, initials: "P. N." });
    expect(v.text).not.toContain("Person");
    expect((await call("GET", "/impact/verify/BC-VOL-2026-0000")).status).toBe(404);
    // revoked credentials say so
    const ref = await prisma.volReference.findFirstOrThrow({ where: { userId: m.id } });
    expect((await call("POST", `/admin/impact/references/${ref.id}/revoke`, { admin: true, body: { reason: "Issued in error" } })).status).toBe(200);
    expect((await call("GET", `/impact/verify/${ref.code}`)).body.valid).toBe(false);
  });

  it("a rotated QR code stops the old one working", async () => {
    const m = await member();
    await call("POST", "/impact/join", { cookie: m.cookie, body: {} });
    const opp = await opportunity();
    const r = await call("POST", `/admin/impact/opportunities/${opp.id}/rotate`, { admin: true });
    expect(r.body.qrToken).not.toBe(opp.qrToken);
    expect((await call("POST", "/impact/checkin", { cookie: m.cookie, body: { token: opp.qrToken } })).status).toBe(404);
  });

  it("manual claims wait for an admin and only approved hours count", async () => {
    const m = await member();
    await call("POST", "/impact/join", { cookie: m.cookie, body: {} });
    const day = new Date(Date.now() - 2 * 86_400_000).toISOString().slice(0, 10);
    expect((await call("POST", "/impact/logs", { cookie: m.cookie, body: { date: day, minutes: 90, note: "Packed boxes" } })).status).toBe(201);
    expect((await call("GET", "/impact/me", { cookie: m.cookie })).body.minutes).toBe(0);
    const log = await prisma.volLog.findFirstOrThrow({ where: { userId: m.id } });
    expect((await call("POST", `/admin/impact/logs/${log.id}/approve`, { admin: true })).status).toBe(200);
    expect((await call("GET", "/impact/me", { cookie: m.cookie })).body.minutes).toBe(90);
    expect((await call("POST", "/impact/logs", { cookie: m.cookie, body: { date: "2999-01-01", minutes: 30 } })).status).toBe(400);
  });

  it("locks new field tasks for a student at 19.5 hours of work plus volunteering", async () => {
    const s = await member({ student: true });
    await call("POST", "/impact/join", { cookie: s.cookie, body: {} });
    const opp = await opportunity({ title: "Field survey in Sketty" });
    await prisma.workHourLog.create({ data: { userId: s.id, workedAt: new Date(), hours: 19.5 } });
    const r = await call("POST", `/impact/opportunities/${opp.id}/accept`, { cookie: s.cookie });
    expect(r.status).toBe(409);
    expect(r.body.error).toContain("UKVI Weekly Hour Limit Reached");
    expect((await call("GET", "/impact/me", { cookie: s.cookie })).body.guard.status).toBe("LOCKED");
    const normal = await member();
    await call("POST", "/impact/join", { cookie: normal.cookie, body: {} });
    expect((await call("POST", `/impact/opportunities/${opp.id}/accept`, { cookie: normal.cookie })).status).toBe(201);
  });

  it("time bank: the learner pays one credit when they approve a finished session", async () => {
    const teacher = await member();
    const learner = await member();
    const post = await call("POST", "/impact/skills", { cookie: teacher.cookie, body: { kind: "OFFER", title: "CV review and proofreading", description: "I can review your UK style CV in one hour." } });
    expect(post.status).toBe(201);
    expect((await call("GET", "/impact/skills")).body.items.length).toBeGreaterThan(0);
    expect((await call("POST", `/impact/skills/${post.body.id}/sessions`, { cookie: teacher.cookie })).status).toBe(400); // own post
    const s = await call("POST", `/impact/skills/${post.body.id}/sessions`, { cookie: learner.cookie });
    expect(s.status).toBe(201);
    expect((await call("POST", `/impact/sessions/${s.body.id}/accept`, { cookie: learner.cookie })).status).toBe(409); // not the post owner
    expect((await call("POST", `/impact/sessions/${s.body.id}/accept`, { cookie: teacher.cookie })).status).toBe(200);
    expect((await call("POST", `/impact/sessions/${s.body.id}/done`, { cookie: teacher.cookie })).status).toBe(409); // only the learner approves
    expect((await call("POST", `/impact/sessions/${s.body.id}/done`, { cookie: learner.cookie })).status).toBe(200);
    expect((await call("GET", "/impact/me", { cookie: teacher.cookie })).body.timeBank.balance).toBe(2); // starter 1 + 1 given
    expect((await call("GET", "/impact/me", { cookie: learner.cookie })).body.timeBank.balance).toBe(0);
    const second = await call("POST", `/impact/skills/${post.body.id}/sessions`, { cookie: learner.cookie });
    expect(second.status).toBe(409); // no credit left
  });

  it("metrics are real counts and the leaderboard hides non-opted-in members and names", async () => {
    const m = await call("GET", "/impact/metrics");
    expect(m.body.references).toBeGreaterThanOrEqual(0);
    expect(m.body.hours).toBeGreaterThan(0);
    const lb = await call("GET", "/impact/leaderboard");
    expect(lb.status).toBe(200);
    expect(lb.text).not.toContain("Person");
    const x = await member();
    await call("POST", "/impact/join", { cookie: x.cookie, body: {} });
    await call("PATCH", "/impact/me", { cookie: x.cookie, body: { leaderboard: true } });
    await prisma.volLog.create({ data: { userId: x.id, status: "APPROVED", source: "MANUAL", minutes: 6000, startedAt: new Date(), endedAt: new Date() } });
    const lb2 = await call("GET", "/impact/leaderboard");
    expect(lb2.body.top[0]).toMatchObject({ rank: 1, label: "SA1 Volunteer", hours: 100 });
  });
});
