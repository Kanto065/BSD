import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import type { PrismaClient } from "@prisma/client";
import type { FastifyInstance } from "fastify";
import { startTestDb, type TestDb } from "./helpers/testdb.js";
import { MemoryStorage } from "../src/common/storage.js";
import { hashPassword } from "../src/common/passwords.js";
import { call as memberCall, makeMember } from "./helpers/market.js";
import { londonDate } from "../src/common/ukvi.js";

vi.setConfig({ testTimeout: 90_000, hookTimeout: 240_000 });
process.env.JWT_SECRET = "test-secret-that-is-long-enough-for-hs256-signing";

let t: TestDb;
let prisma: PrismaClient;
let app: FastifyInstance;
let n = 0;
const PASSWORD = "Correct-horse-9";
const admins: Record<string, string> = {};

beforeAll(async () => {
  t = await startTestDb();
  process.env.DATABASE_URL = t.url;
  const { PrismaClient: Client } = await import("@prisma/client");
  prisma = new Client({ datasources: { db: { url: t.url } } });
  delete process.env.SEED_ADMIN_EMAIL;
  await (await import("../prisma/seed.js")).runSeed(prisma);
  const hash = await hashPassword(PASSWORD);
  for (const role of ["ADMIN", "MODERATOR"] as const) await prisma.adminUser.create({ data: { name: role, email: `${role.toLowerCase()}@test.example`, role, passwordHash: hash } });
  const { buildApp } = await import("../src/server.js");
  app = buildApp({ storage: new MemoryStorage() });
  await app.ready();
  for (const role of ["ADMIN", "MODERATOR"]) {
    const r = await app.inject({ method: "POST", url: "/admin/login", payload: { email: `${role.toLowerCase()}@test.example`, password: PASSWORD } });
    admins[role] = JSON.parse(r.body).accessToken;
  }
});
afterAll(async () => {
  await app?.close();
  await prisma?.$disconnect();
  await t?.stop();
});

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
async function adm(method: Method, url: string, o: { as?: string; body?: object } = {}) {
  const res = await app.inject({ method, url, headers: o.as ? { authorization: `Bearer ${admins[o.as]}` } : {}, ...(o.body ? { payload: o.body } : {}) });
  return { status: res.statusCode, body: res.body ? JSON.parse(res.body) : null };
}
const mem = (method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE", url: string, cookie?: string, body?: object) =>
  memberCall(app, method as never, url, { cookie, body });
const hubMember = (label: string) => makeMember(prisma, `${label}${++n}`, "HUB");

const JOB = {
  title: "Retail Assistant", description: "Serving customers and stocking shelves in a friendly shop.", track: "STUDENT_PART_TIME", category: "retail-dining",
  payPence: 1500, ageBand: "21_PLUS", hoursPerWeek: 12, shiftText: "Weekend Evenings", postcode: "sa1 4pe",
};
async function employer(label: string, badge?: string) {
  const m = await hubMember(label);
  const r = await mem("PUT", "/jobs/employer", m.cookie, { businessName: `Shop ${label}`, whatsapp: "07700 900123", postcode: "SA1 4PE" });
  expect(r.status).toBe(200);
  if (badge) await prisma.employerProfile.update({ where: { userId: m.id }, data: { badge: badge as never } });
  return m;
}
async function postJob(cookie: string, over: Record<string, unknown> = {}) {
  return mem("POST", "/jobs/employer/jobs", cookie, { ...JOB, ...over });
}

describe("minimum wage setting", () => {
  it("is seeded by the migration with a CLIENT-REVIEW label and served to the wizard", async () => {
    const row = await prisma.siteSetting.findUniqueOrThrow({ where: { key: "nmw" } });
    expect(JSON.stringify(row.value)).toContain("CLIENT-REVIEW");
    const r = await mem("GET", "/jobs/nmw");
    expect(r.status).toBe(200);
    expect(r.body.rates.map((x: { band: string }) => x.band).sort()).toEqual(["18_20", "21_PLUS", "APPRENTICE", "UNDER_18"]);
  });

  it("rejects a post below the stored rate and accepts it at the rate", async () => {
    const e = await employer("nmw");
    const low = await postJob(e.cookie, { payPence: 1270 });
    expect(low.status).toBe(422);
    expect(low.body.code).toBe("below_minimum_wage");
    expect(low.body.minimumPence).toBe(1271);
    expect((await postJob(e.cookie, { payPence: 1271 })).status).toBe(201);
  });

  it("reads the rate from the table: an admin change takes effect at once", async () => {
    const e = await employer("nmw2");
    const rates = (await adm("GET", "/admin/jobs/nmw", { as: "ADMIN" })).body.rates;
    const raised = rates.map((r: { band: string; pence: number }) => (r.band === "21_PLUS" ? { ...r, pence: 1400, effectiveFrom: "2026-04-02" } : r));
    expect((await adm("PUT", "/admin/jobs/nmw", { as: "ADMIN", body: { rates: raised } })).status).toBe(200);
    expect((await postJob(e.cookie, { payPence: 1399 })).status).toBe(422);
    expect((await postJob(e.cookie, { payPence: 1400 })).status).toBe(201);
    // a future effective date does not apply yet
    const future = [...raised, { band: "21_PLUS", label: "next", minAge: 21, maxAge: null, pence: 9000, effectiveFrom: "2999-01-01" }];
    await adm("PUT", "/admin/jobs/nmw", { as: "ADMIN", body: { rates: future } });
    expect((await postJob(e.cookie, { payPence: 1400 })).status).toBe(201);
    await adm("PUT", "/admin/jobs/nmw", { as: "ADMIN", body: { rates } }); // restore
  });

  it("applies the band the employer chose and rejects a band with no rate", async () => {
    const e = await employer("band");
    expect((await postJob(e.cookie, { ageBand: "18_20", payPence: 1085 })).status).toBe(201);
    expect((await postJob(e.cookie, { ageBand: "18_20", payPence: 1084 })).status).toBe(422);
    expect((await postJob(e.cookie, { ageBand: "NO_SUCH_BAND", payPence: 99999 })).status).toBe(422);
  });

  it("is admin only and audited", async () => {
    const rates = (await adm("GET", "/admin/jobs/nmw", { as: "ADMIN" })).body.rates;
    expect((await adm("PUT", "/admin/jobs/nmw", { as: "MODERATOR", body: { rates } })).status).toBe(403);
    expect((await adm("PUT", "/admin/jobs/nmw", { body: { rates } })).status).toBe(401);
    expect((await adm("PUT", "/admin/jobs/nmw", { as: "ADMIN", body: { rates: [...rates, rates[0]] } })).status).toBe(400); // duplicate band and date
    expect((await adm("PUT", "/admin/jobs/nmw", { as: "ADMIN", body: { rates: [{ ...rates[0], pence: 0 }] } })).status).toBe(400);
    expect(await prisma.auditLog.count({ where: { action: "UPDATE_NMW" } })).toBeGreaterThan(0);
  });
});

describe("posting a vacancy", () => {
  it("needs the HUB module and a business profile", async () => {
    expect((await mem("POST", "/jobs/employer/jobs", undefined, JOB)).status).toBe(401);
    const noHub = await makeMember(prisma, `nohub${++n}`, null);
    expect((await mem("POST", "/jobs/employer/jobs", noHub.cookie, JOB)).status).toBe(403);
    const m = await hubMember("noprof");
    const r = await mem("POST", "/jobs/employer/jobs", m.cookie, JOB);
    expect(r.status).toBe(409);
    expect(r.body.code).toBe("employer_profile_required");
  });

  it("computes visaSafe from the hours and ignores a client supplied badge or flag", async () => {
    const e = await employer("visa");
    const safe = await postJob(e.cookie, { hoursPerWeek: 20 });
    const long = await postJob(e.cookie, { hoursPerWeek: 20.5 });
    expect(safe.body.visaSafe).toBe(true);
    expect(long.body.visaSafe).toBe(false);
    expect((await postJob(e.cookie, { visaSafe: true })).status).toBe(400);
    expect((await mem("PUT", "/jobs/employer", e.cookie, { businessName: "X Shop", whatsapp: "07700 900123", postcode: "SA1 4PE", badge: "TRUSTED" })).status).toBe(400);
    expect((await prisma.employerProfile.findUniqueOrThrow({ where: { userId: e.id } })).badge).toBe("NONE");
  });

  it("validates fields", async () => {
    const e = await employer("val");
    const bad = await postJob(e.cookie, { title: "x", postcode: "nope", hoursPerWeek: 0 });
    expect(bad.status).toBe(400);
    const pc = await postJob(e.cookie, { postcode: "nope" });
    expect(pc.body.fieldErrors.postcode).toBeTruthy();
  });
});

describe("browsing", () => {
  it("lists only live vacancies and filters by track, chip, hours, trust and text", async () => {
    const e = await employer("browse", "BSD_VERIFIED");
    const plain = await employer("browse2");
    const a = (await postJob(e.cookie, { title: "Zebra Cashier", track: "STUDENT_PART_TIME", category: "retail-dining", hoursPerWeek: 10 })).body.id;
    const b = (await postJob(e.cookie, { title: "Zebra Driver", track: "FULL_TIME", category: "delivery-driver", hoursPerWeek: 40 })).body.id;
    const c = (await postJob(plain.cookie, { title: "Zebra Cleaner", track: "FULL_TIME", category: "other", hoursPerWeek: 30 })).body.id;
    const ids = async (qs: string) => (await mem("GET", `/jobs?q=Zebra&${qs}`)).body.items.map((i: { id: string }) => i.id).sort();
    expect(await ids("")).toEqual([a, b, c].sort());
    expect(await ids("track=FULL_TIME")).toEqual([b, c].sort());
    expect(await ids("visaSafe=true")).toEqual([a]);
    expect(await ids("category=delivery-driver")).toEqual([b]);
    expect(await ids("trust=true")).toEqual([a, b].sort());
    expect(await ids("hiringNow=true")).toHaveLength(3);
    expect(await ids("district=SA9")).toEqual([]);
    expect(await ids("zone=zone-1")).toEqual([a, b, c].sort());
    // closed, removed and expired stay out
    await prisma.job.update({ where: { id: a }, data: { status: "CLOSED" } });
    await prisma.job.update({ where: { id: b }, data: { expiresAt: new Date(Date.now() - 1000) } });
    expect(await ids("")).toEqual([c]);
    expect((await mem("GET", `/jobs/${a}`)).status).toBe(404);
    expect((await mem("GET", `/jobs/${c}`)).body.employer.name).toBe("Shop browse2");
  });

  it("counts are real database counts", async () => {
    const live = await prisma.job.count({ where: { status: "ACTIVE", expiresAt: { gt: new Date() } } });
    const verified = await prisma.employerProfile.count({ where: { badge: { not: "NONE" } } });
    const r = await mem("GET", "/jobs/meta");
    expect(r.body).toMatchObject({ opportunities: live, verifiedEmployers: verified });
  });

  it("does not expose the employer's WhatsApp number to the public", async () => {
    const e = await employer("wa");
    const id = (await postJob(e.cookie)).body.id;
    const pub = await mem("GET", `/jobs/${id}`);
    expect(JSON.stringify(pub.body)).not.toContain("07700");
    expect((await mem("GET", `/jobs/${id}/contact`)).status).toBe(401);
    const viewer = await hubMember("viewer");
    expect((await mem("GET", `/jobs/${id}/contact`, viewer.cookie)).body.whatsapp).toBe("07700 900123");
  });
});

describe("apply, save and the UKVI lock", () => {
  async function liveJobId(label: string) {
    const e = await employer(label);
    return { e, id: (await postJob(e.cookie)).body.id as string };
  }
  const log = (cookie: string, hours: number, date = londonDate(new Date())) => mem("POST", "/jobs/hours", cookie, { date, hours });

  it("applies once, refuses a repeat and the employer's own vacancy", async () => {
    const { e, id } = await liveJobId("app1");
    const s = await hubMember("seeker");
    expect((await mem("POST", `/jobs/${id}/apply`, s.cookie, {})).status).toBe(201);
    const again = await mem("POST", `/jobs/${id}/apply`, s.cookie, {});
    expect(again.status).toBe(409);
    expect(again.body.code).toBe("already_applied");
    expect((await mem("POST", `/jobs/${id}/apply`, e.cookie, {})).status).toBe(409);
    expect((await mem("POST", `/jobs/${id}/apply`, undefined, {})).status).toBe(401);
    expect((await mem("GET", "/jobs/applications", s.cookie)).body.items).toHaveLength(1);
  });

  it("returns 409 'UKVI Weekly Hour Limit Reached' to a student at 19.5 hours, and nothing is written", async () => {
    const { id } = await liveJobId("lock1");
    const st = await hubMember("student");
    await prisma.userBadge.create({ data: { userId: st.id, badge: "STUDENT" } });
    expect((await log(st.cookie, 19)).status).toBe(201);
    expect((await mem("POST", `/jobs/${id}/apply`, st.cookie, {})).status).toBe(201); // 19 is only amber
    const { id: id2 } = await liveJobId("lock2");
    expect((await log(st.cookie, 0.5)).status).toBe(201);
    const locked = await mem("POST", `/jobs/${id2}/apply`, st.cookie, {});
    expect(locked.status).toBe(409);
    expect(locked.body.error).toBe("UKVI Weekly Hour Limit Reached");
    expect(await prisma.jobApplication.count({ where: { jobId: id2 } })).toBe(0);
    const state = await mem("GET", `/jobs/${id2}/state`, st.cookie);
    expect(state.body).toMatchObject({ locked: true, lockedMessage: "UKVI Weekly Hour Limit Reached" });
    // removing an entry unlocks again
    const entries = (await mem("GET", "/jobs/hours", st.cookie)).body.entries;
    const del = await mem("DELETE", `/jobs/hours/${entries[0].id}`, st.cookie);
    expect(del.status).toBe(200);
    expect(del.body.week.status).not.toBe("LOCKED");
    expect((await mem("POST", `/jobs/${id2}/apply`, st.cookie, {})).status).toBe(201);
  });

  it("does not lock a member without the STUDENT badge", async () => {
    const { id } = await liveJobId("lock3");
    const m = await hubMember("worker");
    await log(m.cookie, 24);
    expect((await mem("GET", "/jobs/hours", m.cookie)).body.week).toMatchObject({ hours: 24, status: "SAFE", tracked: false });
    expect((await mem("POST", `/jobs/${id}/apply`, m.cookie, {})).status).toBe(201);
  });

  it("does not lock a student in a vacation week", async () => {
    const { id } = await liveJobId("lock4");
    const st = await hubMember("vac");
    await prisma.userBadge.create({ data: { userId: st.id, badge: "STUDENT" } });
    await log(st.cookie, 24);
    expect((await mem("GET", "/jobs/hours", st.cookie)).body.week.status).toBe("LOCKED");
    // admin sets term dates that do not include this week
    const term = await adm("POST", "/admin/jobs/terms", { as: "ADMIN", body: { label: "Old term", startsOn: "2020-09-01", endsOn: "2020-12-01" } });
    expect(term.status).toBe(201);
    expect((await mem("GET", "/jobs/hours", st.cookie)).body.week).toMatchObject({ status: "SAFE", termTime: false });
    expect((await mem("POST", `/jobs/${id}/apply`, st.cookie, {})).status).toBe(201);
    expect((await adm("DELETE", `/admin/jobs/terms/${term.body.id}`, { as: "ADMIN" })).status).toBe(200);
    expect((await mem("GET", "/jobs/hours", st.cookie)).body.week.status).toBe("LOCKED");
  });

  it("validates logged hours and keeps logs private", async () => {
    const m = await hubMember("hrs");
    const other = await hubMember("hrs2");
    expect((await log(m.cookie, 0)).status).toBe(400);
    expect((await log(m.cookie, 25)).status).toBe(400);
    expect((await log(m.cookie, 2.1)).status).toBe(400);
    expect((await log(m.cookie, 2, "2999-01-01")).status).toBe(400);
    expect((await log(m.cookie, 2, "2001-01-01")).status).toBe(400);
    expect((await log(m.cookie, 2.25)).status).toBe(201);
    const entries = (await mem("GET", "/jobs/hours", m.cookie)).body.entries;
    expect(entries).toHaveLength(1);
    expect((await mem("DELETE", `/jobs/hours/${entries[0].id}`, other.cookie)).status).toBe(404);
    expect((await mem("GET", "/jobs/hours", other.cookie)).body.entries).toHaveLength(0);
    expect((await mem("GET", "/jobs/hours", m.cookie)).body.disclaimer).toMatch(/^Notice: This tool is a self-management aid/);
    expect(JSON.stringify((await mem("GET", "/jobs/hours", m.cookie)).body)).not.toMatch(/100% Secure/i);
  });

  it("saves and unsaves", async () => {
    const { id } = await liveJobId("sv");
    const m = await hubMember("saver");
    expect((await mem("POST", `/jobs/${id}/save`, m.cookie)).status).toBe(200);
    expect((await mem("POST", `/jobs/${id}/save`, m.cookie)).status).toBe(200);
    expect((await mem("GET", "/jobs/saved", m.cookie)).body.items).toHaveLength(1);
    expect((await mem("GET", `/jobs/${id}/state`, m.cookie)).body.saved).toBe(true);
    await mem("DELETE", `/jobs/${id}/save`, m.cookie);
    expect((await mem("GET", "/jobs/saved", m.cookie)).body.items).toHaveLength(0);
  });
});

describe("employer applicants and dashboards", () => {
  it("shows applicants only to the owner, marks them viewed and lets the owner respond", async () => {
    const e = await employer("own");
    const other = await employer("own2");
    const id = (await postJob(e.cookie)).body.id;
    const s = await hubMember("cand");
    await mem("POST", `/jobs/${id}/apply`, s.cookie, { note: "I can start Monday" });
    expect((await mem("GET", `/jobs/employer/jobs/${id}/applicants`, other.cookie)).status).toBe(404);
    const list = await mem("GET", `/jobs/employer/jobs/${id}/applicants`, e.cookie);
    expect(list.body.items[0]).toMatchObject({ name: expect.stringContaining("Member cand"), note: "I can start Monday" });
    const appId = list.body.items[0].id;
    expect((await prisma.jobApplication.findUniqueOrThrow({ where: { id: appId } })).status).toBe("VIEWED");
    expect((await mem("PATCH", `/jobs/employer/applications/${appId}`, other.cookie, { status: "HIRED" })).status).toBe(404);
    expect((await mem("PATCH", `/jobs/employer/applications/${appId}`, e.cookie, { status: "SHORTLISTED" })).status).toBe(200);
    expect((await mem("PATCH", `/jobs/employer/applications/${appId}`, e.cookie, { status: "SENT" })).status).toBe(400);
    expect((await mem("POST", `/jobs/employer/jobs/${id}/close`, other.cookie)).status).toBe(404);
    expect((await mem("POST", `/jobs/employer/jobs/${id}/close`, e.cookie)).status).toBe(200);
    expect((await mem("POST", `/jobs/${id}/apply`, (await hubMember("late")).cookie, {})).status).toBe(404);
  });

  it("builds the persona dashboard from the member's badges and employer profile", async () => {
    const e = await employer("dash");
    await postJob(e.cookie);
    const d = await mem("GET", "/jobs/me", e.cookie);
    expect(d.body.personas).toEqual(["RESIDENT", "EMPLOYER"]);
    expect(d.body.employer).toMatchObject({ activeVacancies: 1, totalApplicants: 0, fastResponder: false });
    const st = await hubMember("dashst");
    await prisma.userBadge.create({ data: { userId: st.id, badge: "STUDENT" } });
    const s = await mem("GET", "/jobs/me", st.cookie);
    expect(s.body.personas).toEqual(["STUDENT"]);
    expect(s.body.student.week).toMatchObject({ status: "SAFE", limit: 20, hours: 0 });
  });
});

describe("admin: employers, vacancies, training", () => {
  it("sets badge levels (moderator and above) and audits", async () => {
    const e = await employer("badge");
    const row = await prisma.employerProfile.findUniqueOrThrow({ where: { userId: e.id } });
    expect((await adm("PATCH", `/admin/jobs/employers/${row.id}/badge`, { body: { badge: "TRUSTED" } })).status).toBe(401);
    expect((await adm("PATCH", `/admin/jobs/employers/${row.id}/badge`, { as: "MODERATOR", body: { badge: "GOLD" } })).status).toBe(400);
    expect((await adm("PATCH", `/admin/jobs/employers/${row.id}/badge`, { as: "MODERATOR", body: { badge: "TRUSTED" } })).status).toBe(200);
    expect((await prisma.employerProfile.findUniqueOrThrow({ where: { id: row.id } })).badge).toBe("TRUSTED");
    expect(await prisma.auditLog.count({ where: { action: "EMPLOYER_BADGE", entityId: row.id } })).toBe(1);
    const list = await adm("GET", "/admin/jobs/employers?q=Shop badge", { as: "MODERATOR" });
    expect(list.body.items.length).toBeGreaterThan(0);
  });

  it("removes a vacancy with a reason and it leaves the public list", async () => {
    const e = await employer("rem");
    const id = (await postJob(e.cookie)).body.id;
    expect((await adm("POST", `/admin/jobs/vacancies/${id}/remove`, { as: "MODERATOR", body: {} })).status).toBe(400);
    expect((await adm("POST", `/admin/jobs/vacancies/${id}/remove`, { as: "MODERATOR", body: { reason: "Looks like a scam" } })).status).toBe(200);
    expect((await mem("GET", `/jobs/${id}`)).status).toBe(404);
    expect((await mem("GET", "/jobs/employer/jobs", e.cookie)).body.items[0]).toMatchObject({ status: "REMOVED", removalReason: "Looks like a scam" });
  });

  it("manages training courses, https links only, and the public directory filters by chip", async () => {
    const course = { title: "Free ESOL Entry Level", provider: "Gower College Swansea", summary: "Entry level to Level 2 English classes.", category: "esol", applyUrl: "https://www.gcs.ac.uk/", open: true, published: true, sortOrder: 1 };
    expect((await adm("POST", "/admin/jobs/training", { as: "MODERATOR", body: course })).status).toBe(403);
    expect((await adm("POST", "/admin/jobs/training", { as: "ADMIN", body: { ...course, applyUrl: "http://insecure.example" } })).status).toBe(400);
    expect((await adm("POST", "/admin/jobs/training", { as: "ADMIN", body: { ...course, applyUrl: "javascript:alert(1)" } })).status).toBe(400);
    const made = await adm("POST", "/admin/jobs/training", { as: "ADMIN", body: course });
    expect(made.status).toBe(201);
    await adm("POST", "/admin/jobs/training", { as: "ADMIN", body: { ...course, title: "Care Certificate Walkthrough", category: "care", published: false } });
    const all = await mem("GET", "/jobs/training");
    expect(all.body.items.map((c: { title: string }) => c.title)).toEqual(["Free ESOL Entry Level"]); // unpublished stays hidden
    expect((await mem("GET", "/jobs/training?category=care")).body.items).toEqual([]);
    expect((await mem("GET", "/jobs/training?category=esol")).body.items).toHaveLength(1);
    expect((await mem("GET", "/jobs/training?category=bogus")).status).toBe(400);
    expect((await adm("PUT", `/admin/jobs/training/${made.body.id}`, { as: "ADMIN", body: { ...course, open: false } })).status).toBe(200);
    expect((await mem("GET", "/jobs/training")).body.items[0].open).toBe(false);
    expect((await adm("DELETE", `/admin/jobs/training/${made.body.id}`, { as: "ADMIN" })).status).toBe(200);
    expect(await prisma.auditLog.count({ where: { action: { startsWith: "TRAINING_" } } })).toBe(4);
  });
});
