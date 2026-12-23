import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import type { PrismaClient } from "@prisma/client";
import type { FastifyInstance } from "fastify";
import { startTestDb, type TestDb } from "./helpers/testdb.js";
import { signToken, SESSION_COOKIE } from "../src/common/tokens.js";
import { londonDate } from "../src/common/ukvi.js";
import { cvScore, isNi, isShareCode, cvSchema } from "../src/common/jobs-extras.js";

vi.setConfig({ testTimeout: 60_000, hookTimeout: 240_000 });

let t: TestDb;
let prisma: PrismaClient;
let app: FastifyInstance;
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
  const { buildApp } = await import("../src/server.js");
  app = buildApp({ storage: null });
  await app.ready();
});
afterAll(async () => {
  await app?.close();
  await prisma?.$disconnect();
  await t?.stop();
});

async function hub(student = false) {
  n++;
  const u = await prisma.user.create({
    data: { name: `Jobber ${n}`, email: `jx${n}@test.example`, passwordHash: "x", postcode: "SA1 4PE", postcodeDistrict: "SA1", modules: { create: { module: "HUB" } }, ...(student ? { badges: { create: { badge: "STUDENT" } } } : {}) },
  });
  return { id: u.id, cookie: `${SESSION_COOKIE}=${signToken("session", u.id, u.tokenVersion)}` };
}
const call = async (method: "GET" | "POST" | "PUT" | "DELETE", url: string, cookie?: string, body?: object) => {
  const r = await app.inject({ method, url, headers: { "x-forwarded-for": `10.8.${Math.floor(++ip / 250)}.${ip % 250}`, ...(cookie ? { cookie } : {}) }, ...(body ? { payload: body } : {}) });
  return { status: r.statusCode, body: r.body ? JSON.parse(r.body) : null, raw: r.body };
};

describe("jobs extras rules", () => {
  it("validates NI numbers and share codes", () => {
    expect(isNi("ab 12 34 56 c")).toBe(true);
    expect(isNi("BG123456A")).toBe(false);
    expect(isNi("AB123456E")).toBe(false);
    expect(isShareCode("w12-345-678")).toBe(true);
    expect(isShareCode("W1234")).toBe(false);
  });
  it("scores a CV by completeness only", () => {
    const empty = cvSchema.parse({ fullName: "Ari Khan" });
    expect(cvScore(empty).score).toBe(10);
    const full = cvSchema.parse({
      fullName: "Ari Khan", email: "a@b.co", area: "Swansea", summary: "x".repeat(70), skills: ["a", "b", "c"], languages: ["Bangla"],
      experience: [{ role: "Waiter", employer: "Cafe", from: "2025", to: "2026", bullets: ["Served", "Cleaned"] }],
    });
    expect(cvScore(full)).toEqual({ score: 100, tips: [] });
  });
});

describe("CV", () => {
  it("saves one CV per member and returns the score", async () => {
    const m = await hub();
    expect((await call("GET", "/jobs/cv")).status).toBe(401);
    expect((await call("GET", "/jobs/cv", m.cookie)).body.data).toBeNull();
    expect((await call("PUT", "/jobs/cv", m.cookie, { fullName: "A" })).status).toBe(400);
    const ok = await call("PUT", "/jobs/cv", m.cookie, { fullName: "Ari Khan", skills: ["Till work", "Halal prep", "Bangla"], photo: "x" });
    expect(ok.status).toBe(400); // no photo field is accepted
    expect((await call("PUT", "/jobs/cv", m.cookie, { fullName: "Ari <b>Khan</b>", skills: ["Till work", "Halal prep", "Bangla"] })).status).toBe(200);
    const g = await call("GET", "/jobs/cv", m.cookie);
    expect(g.body.data.fullName).not.toContain("<");
    expect(g.body.score).toBe(25);
    // Only verified reasons count as volunteer hours, so the first row adds nothing.
    await prisma.impactCreditLedger.create({ data: { userId: m.id, credits: 900, reason: "TEST", sourceId: "s0" } });
    await prisma.impactCreditLedger.create({ data: { userId: m.id, credits: 250, reason: "VOICE_BEST_SOLUTION", sourceId: "s1" } });
    expect((await call("GET", "/jobs/cv", m.cookie)).body.volunteerHours).toBe(2.5);
  });
});

describe("right to work vault", () => {
  it("encrypts values, masks them, reveals to the owner and wipes the share code after 24 hours", async () => {
    const m = await hub();
    const other = await hub();
    expect((await call("PUT", "/jobs/vault", m.cookie, {})).status).toBe(400);
    const bad = await call("PUT", "/jobs/vault", m.cookie, { niNumber: "nope", shareCode: "123" });
    expect(Object.keys(bad.body.fieldErrors)).toEqual(["niNumber", "shareCode"]);
    expect((await call("PUT", "/jobs/vault", m.cookie, { niNumber: "ab 12 34 56 c", shareCode: "w12 345 678" })).status).toBe(200);

    const row = await prisma.jobVault.findUniqueOrThrow({ where: { userId: m.id } });
    expect(Buffer.from(row.niCipher!).toString("utf8")).not.toContain("AB123456C");
    const view = await call("GET", "/jobs/vault", m.cookie);
    expect(view.body).toMatchObject({ ni: { set: true, hint: "6C" }, shareCode: { set: true } });
    expect(view.raw).not.toContain("AB123456C");
    expect((await call("POST", "/jobs/vault/reveal", m.cookie, { field: "ni" })).body.value).toBe("AB123456C");
    expect((await call("POST", "/jobs/vault/reveal", m.cookie, { field: "shareCode" })).body.value).toBe("W12345678");
    expect((await call("POST", "/jobs/vault/reveal", other.cookie, { field: "ni" })).status).toBe(404);

    await prisma.jobVault.update({ where: { userId: m.id }, data: { shareExpiresAt: new Date(Date.now() - 1000) } });
    expect((await call("POST", "/jobs/vault/reveal", m.cookie, { field: "shareCode" })).status).toBe(404);
    const after = await call("GET", "/jobs/vault", m.cookie);
    expect(after.body).toMatchObject({ ni: { set: true }, shareCode: { set: false } });
    expect((await call("DELETE", "/jobs/vault", m.cookie)).status).toBe(200);
    expect((await call("GET", "/jobs/vault", m.cookie)).body.ni.set).toBe(false);
  });
});

describe("emergency shift cover", () => {
  it("applies the minimum wage, lists open cover, and locks a student at 19.5 hours", async () => {
    const emp = await hub();
    const body = { title: "Tonight dinner rush", note: "Staff sick, urgent cover needed.", payPence: 1500, ageBand: "21_PLUS", startsAt: new Date(Date.now() + 3_600_000).toISOString() };
    expect((await call("POST", "/jobs/cover", emp.cookie, body)).status).toBe(409); // no business profile yet
    expect((await call("PUT", "/jobs/employer", emp.cookie, { businessName: "Bengal Spice", whatsapp: "07700 900123", postcode: "SA1 4PE" })).status).toBe(200);
    expect((await call("POST", "/jobs/cover", emp.cookie, { ...body, payPence: 300 })).status).toBe(422);
    const made = await call("POST", "/jobs/cover", emp.cookie, body);
    expect(made.status).toBe(201);
    const id = made.body.id as string;

    const list = await call("GET", "/jobs/cover");
    expect(list.body.items[0]).toMatchObject({ title: "Tonight dinner rush", employer: { name: "Bengal Spice" }, applicants: 0 });
    expect(JSON.stringify(list.body)).not.toContain("07700"); // contact details stay private

    const student = await hub(true);
    expect((await call("POST", `/jobs/cover/${id}/apply`, emp.cookie)).status).toBe(409); // own request
    expect((await call("POST", "/jobs/hours", student.cookie, { date: londonDate(new Date()), hours: 19.5 })).status).toBe(201);
    const locked = await call("POST", `/jobs/cover/${id}/apply`, student.cookie);
    expect(locked.status).toBe(409);
    expect(locked.body.code).toBe("ukvi_locked");
    expect(await prisma.jobCoverApply.count()).toBe(0);

    const worker = await hub();
    expect((await call("POST", `/jobs/cover/${id}/apply`, worker.cookie)).status).toBe(201);
    expect((await call("POST", `/jobs/cover/${id}/apply`, worker.cookie)).body.code).toBe("already_applied");
    const mine = await call("GET", "/jobs/cover/mine", emp.cookie);
    expect(mine.body.items[0].applicants).toEqual([expect.stringContaining("Jobber")]);
    expect((await call("POST", `/jobs/cover/${id}/status`, worker.cookie, { status: "FILLED" })).status).toBe(404);
    expect((await call("POST", `/jobs/cover/${id}/status`, emp.cookie, { status: "FILLED" })).status).toBe(200);
    expect((await call("GET", "/jobs/cover")).body.items).toHaveLength(0);
    expect((await call("POST", `/jobs/cover/${id}/apply`, worker.cookie)).status).toBe(404);
  });
});
