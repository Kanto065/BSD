import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import type { PrismaClient } from "@prisma/client";
import type { FastifyInstance } from "fastify";
import { startTestDb, type TestDb } from "./helpers/testdb.js";
import { hashPassword } from "../src/common/passwords.js";
import { signToken, SESSION_COOKIE } from "../src/common/tokens.js";

vi.setConfig({ testTimeout: 60_000, hookTimeout: 240_000 });

let t: TestDb;
let prisma: PrismaClient;
let app: FastifyInstance;
let adminTok = "";
let ip = 0;
const ck: Record<string, string> = {};
const ids: Record<string, string> = {};

async function member(label: string, hub = true) {
  const u = await prisma.user.create({
    data: { name: `Member ${label}`, email: `${label}@test.example`, passwordHash: "x", postcode: "SA1 4PE", postcodeDistrict: "SA1", ...(hub ? { modules: { create: { module: "HUB" } } } : {}) },
  });
  ids[label] = u.id;
  ck[label] = `${SESSION_COOKIE}=${signToken("session", u.id, u.tokenVersion)}`;
}
const call = async (method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE", url: string, who?: string, body?: object) => {
  const r = await app.inject({ method, url, headers: { "x-forwarded-for": `10.7.${Math.floor(++ip / 250)}.${ip % 250}`, ...(who ? { cookie: ck[who]! } : {}) }, ...(body ? { payload: body } : {}) });
  return { status: r.statusCode, body: r.body ? JSON.parse(r.body) : null };
};
const adm = async (method: "GET" | "POST" | "PUT", url: string, body?: object) => {
  const r = await app.inject({ method, url, headers: { authorization: `Bearer ${adminTok}` }, ...(body ? { payload: body } : {}) });
  return { status: r.statusCode, body: r.body ? JSON.parse(r.body) : null };
};
const Q = { type: "QUESTION", category: "HOUSING", title: "Landlord wants a cleaning fee from my deposit", body: "Is this legal in Wales? My landlord asked for 200 pounds." };

beforeAll(async () => {
  process.env.JWT_SECRET = "test-secret-that-is-long-enough-for-hs256-signing";
  t = await startTestDb();
  process.env.DATABASE_URL = t.url;
  const { PrismaClient: Client } = await import("@prisma/client");
  prisma = new Client({ datasources: { db: { url: t.url } } });
  delete process.env.SEED_ADMIN_EMAIL;
  await (await import("../prisma/seed.js")).runSeed(prisma);
  await prisma.adminUser.create({ data: { name: "Admin", email: "voice-admin@test.example", role: "ADMIN", passwordHash: await hashPassword("Correct-Horse-Battery-77") } });
  const { buildApp } = await import("../src/server.js");
  app = buildApp({ storage: null });
  await app.ready();
  const r = await app.inject({ method: "POST", url: "/admin/login", payload: { email: "voice-admin@test.example", password: "Correct-Horse-Battery-77" } });
  adminTok = JSON.parse(r.body).accessToken;
  for (const m of ["asker", "helper", "other", "r1", "r2", "r3", "r4"]) await member(m);
  await member("nohub", false);
});
afterAll(async () => {
  await app?.close();
  await prisma?.$disconnect();
  await t?.stop();
});

// Gets a post live: the first two posts of a new member are held, so approve through the admin API.
async function livePost(who: string, over: object = {}) {
  const c = await call("POST", "/voice/posts", who, { ...Q, ...over });
  expect(c.status).toBe(201);
  if (c.body.held) {
    const row = await prisma.voicePost.findUniqueOrThrow({ where: { ref: c.body.ref } });
    expect((await adm("POST", `/admin/voice/posts/${row.id}/approve`)).status).toBe(200);
  }
  return c.body.ref as number;
}

describe("posting and moderation", () => {
  it("needs a signed-in member who joined the hub", async () => {
    expect((await call("POST", "/voice/posts", undefined, Q)).status).toBe(401);
    expect((await call("POST", "/voice/posts", "nohub", Q)).status).toBe(403);
  });
  it("holds a new member's first post until approved, then shows it with smart banners", async () => {
    const c = await call("POST", "/voice/posts", "asker", Q);
    expect(c.body.held).toBe(true);
    expect((await call("GET", `/voice/posts/${c.body.ref}`)).status).toBe(404);
    const row = await prisma.voicePost.findUniqueOrThrow({ where: { ref: c.body.ref } });
    expect((await adm("POST", `/admin/voice/posts/${row.id}/approve`)).status).toBe(200);
    const d = await call("GET", `/voice/posts/${c.body.ref}`);
    expect(d.status).toBe(200);
    expect(d.body.banners.map((b: { key: string }) => b.key)).toEqual(["housing"]);
  });
  it("never shows the author of an anonymous post, and the admin reveal is audited", async () => {
    const ref = await livePost("asker", { anonymous: true, title: "A private question about my GP", body: "How do I register with a GP without a fixed address?" });
    const card = (await call("GET", `/voice/posts/${ref}`)).body;
    expect(card.author).toBeNull();
    const row = await prisma.voicePost.findUniqueOrThrow({ where: { ref } });
    const q = await adm("GET", "/admin/voice/queue?filter=live");
    expect(q.body.items.find((i: { ref: number }) => i.ref === ref).author).toBeNull();
    const reveal = await adm("GET", `/admin/voice/posts/${row.id}/author`);
    expect(reveal.body.author.email).toBe("asker@test.example");
    expect(await prisma.auditLog.count({ where: { action: "VOICE_REVEAL_AUTHOR", entityId: row.id } })).toBe(1);
  });
  it("pins, converts and needs a reason to reject", async () => {
    const ref = await livePost("asker", { title: "How do I open a UK bank account quickly?", body: "I just arrived as a student, which banks accept a letter?" });
    const row = await prisma.voicePost.findUniqueOrThrow({ where: { ref } });
    expect((await adm("POST", `/admin/voice/posts/${row.id}/pin`, { pinned: true })).status).toBe(200);
    expect((await call("GET", "/voice/posts")).body.items[0].ref).toBe(ref);
    expect((await adm("POST", `/admin/voice/posts/${row.id}/convert`)).status).toBe(200);
    expect((await prisma.voicePost.findUniqueOrThrow({ where: { id: row.id } })).status).toBe("CONVERTED");
    expect((await adm("POST", `/admin/voice/posts/${row.id}/reject`, { reason: "x" })).status).toBe(400);
  });
});

describe("answers, helpful, best solution and credits", () => {
  let ref: number;
  let answerId: string;
  let ownAnswerId: string;
  beforeAll(async () => {
    ref = await livePost("asker", { title: "Which council tax exemption applies to students?", body: "Need the certificate guide for my landlord." });
    await call("POST", `/voice/posts/${ref}/answers`, "helper", { body: "Ask your university for a council tax certificate." });
    await call("POST", `/voice/posts/${ref}/answers`, "asker", { body: "Adding my own note here for later." });
    const rows = await prisma.voiceAnswer.findMany({ where: { post: { ref } } });
    answerId = rows.find((r) => r.authorId === ids["helper"])!.id;
    ownAnswerId = rows.find((r) => r.authorId === ids["asker"])!.id;
  });
  it("helpful toggles and cannot be used on your own answer", async () => {
    expect((await call("POST", `/voice/answers/${answerId}/helpful`, "other")).body).toMatchObject({ helpful: true, count: 1 });
    expect((await call("POST", `/voice/answers/${answerId}/helpful`, "other")).body).toMatchObject({ helpful: false, count: 0 });
    expect((await call("POST", `/voice/answers/${ownAnswerId}/helpful`, "asker")).status).toBe(400);
  });
  it("only the author picks, never their own answer, once, and awards 50 credits once", async () => {
    expect((await call("POST", `/voice/posts/${ref}/best`, "other", { answerId })).status).toBe(404);
    expect((await call("POST", `/voice/posts/${ref}/best`, "asker", { answerId: ownAnswerId })).status).toBe(400);
    expect((await call("POST", `/voice/posts/${ref}/best`, "asker", { answerId })).body).toMatchObject({ ok: true, credits: 50 });
    expect((await call("POST", `/voice/posts/${ref}/best`, "asker", { answerId })).status).toBe(409);
    const ledger = await prisma.impactCreditLedger.findMany({ where: { userId: ids["helper"] } });
    expect(ledger).toHaveLength(1);
    expect(ledger[0]).toMatchObject({ credits: 50, reason: "VOICE_BEST_SOLUTION" });
    expect((await call("GET", "/voice/me", "helper")).body).toMatchObject({ credits: 50, hours: 0.5 });
    expect((await prisma.voicePost.findUniqueOrThrow({ where: { ref } })).status).toBe("RESOLVED");
    expect((await call("GET", `/voice/posts/${ref}`)).body.answers[0].best).toBe(true);
  });
  it("trusted contributors verify; others cannot", async () => {
    expect((await call("POST", `/voice/answers/${answerId}/verify`, "other")).status).toBe(403);
    expect((await adm("PUT", "/admin/voice/contributors", { email: "other@test.example", trusted: true })).status).toBe(200);
    expect((await call("POST", `/voice/answers/${answerId}/verify`, "other")).status).toBe(200);
    expect((await call("GET", `/voice/posts/${ref}`)).body.answers.find((a: { id: string }) => a.id === answerId).verified).toBe(true);
  });
  it("champions list only opted-in members, as a sector label", async () => {
    expect((await call("GET", "/voice/champions")).body.items).toEqual([]);
    await call("PATCH", "/voice/me", "helper", { leaderboard: true });
    const c = (await call("GET", "/voice/champions")).body.items;
    expect(c).toHaveLength(1);
    expect(c[0]).toMatchObject({ rank: 1, label: "SA1 Resident", credits: 50, hours: 0.5 });
    expect(JSON.stringify(c)).not.toContain("helper");
  });
});

describe("reports, saves and search", () => {
  it("the third report holds a post; a repeat report is a no-op", async () => {
    const ref = await livePost("other", { title: "Misleading claim about visa rules here", body: "Everyone can work unlimited hours on any visa." });
    expect((await call("POST", `/voice/posts/${ref}/report`, "other", { reason: "Misinformation" })).status).toBe(400);
    await call("POST", `/voice/posts/${ref}/report`, "r1", { reason: "Misinformation" });
    expect((await call("POST", `/voice/posts/${ref}/report`, "r1", { reason: "Misinformation" })).body.already).toBe(true);
    await call("POST", `/voice/posts/${ref}/report`, "r2", { reason: "Misinformation" });
    expect((await call("GET", `/voice/posts/${ref}`)).status).toBe(200);
    expect((await call("POST", `/voice/posts/${ref}/report`, "r3", { reason: "Misinformation" })).body.underReview).toBe(true);
    expect((await call("GET", `/voice/posts/${ref}`)).status).toBe(404);
    expect((await adm("GET", "/admin/voice/queue?filter=pending")).body.items.some((i: { ref: number }) => i.ref === ref)).toBe(true);
  });
  it("the third report hides an answer", async () => {
    const ref = await livePost("other", { title: "Where can I find a good halal butcher?", body: "New to Swansea and need a recommendation please." });
    await call("POST", `/voice/posts/${ref}/answers`, "helper", { body: "Buy my crypto course at this link now." });
    const a = await prisma.voiceAnswer.findFirstOrThrow({ where: { post: { ref } } });
    for (const w of ["r1", "r2", "r3"]) await call("POST", `/voice/answers/${a.id}/report`, w, { reason: "Spam or advert" });
    expect((await call("GET", `/voice/posts/${ref}`)).body.answers).toHaveLength(0);
    expect((await adm("POST", `/admin/voice/answers/${a.id}/hide`, { hidden: false })).status).toBe(200);
    expect((await call("GET", `/voice/posts/${ref}`)).body.answers).toHaveLength(1);
  });
  it("saves and lists saved threads", async () => {
    const ref = await livePost("other", { title: "Where to buy a second hand student desk?", body: "Looking for advice on a cheap desk near Uplands." });
    expect((await call("PUT", `/voice/posts/${ref}/save`, "r4")).body.saved).toBe(true);
    expect((await call("GET", `/voice/posts/${ref}/me`, "r4")).body.saved).toBe(true);
    expect((await call("GET", "/voice/saved", "r4")).body.items.map((i: { ref: number }) => i.ref)).toContain(ref);
    await call("DELETE", `/voice/posts/${ref}/save`, "r4");
    expect((await call("GET", "/voice/saved", "r4")).body.items).toEqual([]);
  });
  it("search uses the synonym table", async () => {
    await prisma.searchSynonym.create({ data: { term: "bondhok", expansions: ["deposit"] } });
    const { clearSynonymCache } = await import("../src/common/search.js");
    clearSynonymCache();
    const r = await call("GET", "/voice/posts?q=bondhok");
    expect(r.body.items.length).toBeGreaterThan(0);
    expect((await call("GET", "/voice/posts?q=zzzzqqq")).body.total).toBe(0);
  });
  it("pulse shows real counts", async () => {
    const p = (await call("GET", "/voice/pulse")).body;
    expect(p.housingSolved).toBeGreaterThanOrEqual(1);
    expect(p.contributors).toBeGreaterThanOrEqual(1);
  });
});

describe("petitions", () => {
  let ref: number;
  it("needs the scope tick and admin approval before it is public", async () => {
    const body = { title: "Improved street lighting on St Helen Road", body: "The road is very dark at night and unsafe for students walking home." };
    expect((await call("POST", "/voice/petitions", "asker", body)).status).toBe(400);
    const c = await call("POST", "/voice/petitions", "asker", { ...body, scopeAck: true });
    expect(c.status).toBe(201);
    ref = c.body.ref;
    expect((await call("GET", `/voice/petitions/${ref}`)).status).toBe(404);
    expect((await call("POST", `/voice/petitions/${ref}/sign`, "helper")).status).toBe(404);
    const row = await prisma.voicePost.findUniqueOrThrow({ where: { ref } });
    await adm("POST", `/admin/voice/posts/${row.id}/approve`);
    const d = (await call("GET", `/voice/petitions/${ref}`)).body;
    expect(d).toMatchObject({ count: 0, next: 100, progress: 0 });
    expect(d.daysRemaining).toBeGreaterThan(0);
  });
  it("one signature per signed-in member", async () => {
    expect((await call("POST", `/voice/petitions/${ref}/sign`)).status).toBe(401);
    expect((await call("POST", `/voice/petitions/${ref}/sign`, "helper")).body.count).toBe(1);
    expect((await call("POST", `/voice/petitions/${ref}/sign`, "helper")).status).toBe(409);
    expect((await call("GET", `/voice/posts/${ref}/me`, "helper")).body.signed).toBe(true);
    expect((await call("GET", "/voice/petitions")).body.items[0].count).toBe(1);
  });
  it("stops after the closing date", async () => {
    await prisma.voicePost.update({ where: { ref }, data: { closesAt: new Date(Date.now() - 1000) } });
    expect((await call("POST", `/voice/petitions/${ref}/sign`, "other")).status).toBe(409);
  });
});
