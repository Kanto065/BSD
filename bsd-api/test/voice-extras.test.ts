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
const adm = async (method: "GET" | "POST" | "PUT" | "DELETE", url: string, body?: object) => {
  const r = await app.inject({ method, url, headers: { authorization: `Bearer ${adminTok}` }, ...(body ? { payload: body } : {}) });
  return { status: r.statusCode, body: r.body ? JSON.parse(r.body) : null };
};


beforeAll(async () => {
  process.env.JWT_SECRET = "test-secret-that-is-long-enough-for-hs256-signing";
  t = await startTestDb();
  process.env.DATABASE_URL = t.url;
  const { PrismaClient: Client } = await import("@prisma/client");
  prisma = new Client({ datasources: { db: { url: t.url } } });
  delete process.env.SEED_ADMIN_EMAIL;
  await (await import("../prisma/seed.js")).runSeed(prisma);
  await prisma.adminUser.create({ data: { name: "Admin", email: "voicex-admin@test.example", role: "ADMIN", passwordHash: await hashPassword("Correct-Horse-Battery-77") } });
  const { buildApp } = await import("../src/server.js");
  app = buildApp({ storage: null });
  await app.ready();
  const r = await app.inject({ method: "POST", url: "/admin/login", payload: { email: "voicex-admin@test.example", password: "Correct-Horse-Battery-77" } });
  adminTok = JSON.parse(r.body).accessToken;
  for (const m of ["finder", "owner", "thief", "idea1", "idea2"]) await member(m);
  await member("nohub", false);
});
afterAll(async () => {
});
afterAll(async () => {
  await app?.close();
  await prisma?.$disconnect();
  await t?.stop();
});

const approve = async (ref: number) => {
  const row = await prisma.voicePost.findUniqueOrThrow({ where: { ref } });
  expect((await adm("POST", `/admin/voice/posts/${row.id}/approve`)).status).toBe(200);
};
const FOUND = { type: "FOUND", category: "LOCAL_ADVICE", title: "Found a black wallet near the library", body: "Found on the bench outside Swansea library on Tuesday.", challengeQuestion: "What colour is the inner lining?", challengeAnswer: "Red silk" };

describe("lost and found with a secret challenge", () => {
  it("needs a secret question and refuses personal numbers", async () => {
    const noQ = await call("POST", "/voice/posts", "finder", { ...FOUND, challengeQuestion: undefined, challengeAnswer: undefined });
    expect(noQ.status).toBe(400);
    const card = await call("POST", "/voice/posts", "finder", { ...FOUND, body: "Wallet with card 4111 1111 1111 1111 inside." });
    expect(card.status).toBe(400);
    expect(card.body.fieldErrors.body).toMatch(/bank card number/);
  });

  it("shows the question, locks after five wrong answers and opens a chat on the right answer", async () => {
    const c = await call("POST", "/voice/posts", "finder", FOUND);
    expect(c.status).toBe(201);
    expect((await call("GET", `/voice/posts/${c.body.ref}/challenge`)).status).toBe(404); // still held
    await approve(c.body.ref);
    const q = await call("GET", `/voice/posts/${c.body.ref}/challenge`);
    expect(q.body.question).toBe("What colour is the inner lining?");
    expect(JSON.stringify((await call("GET", `/voice/posts/${c.body.ref}`)).body)).not.toMatch(/challengeHash|Red silk/i);

    expect((await call("POST", `/voice/posts/${c.body.ref}/claim`, "finder", { answer: "x" })).status).toBe(400); // own item
    const wrong = await call("POST", `/voice/posts/${c.body.ref}/claim`, "thief", { answer: "blue" });
    expect(wrong.body).toMatchObject({ ok: false, attemptsLeft: 4 });
    for (let i = 0; i < 4; i++) await call("POST", `/voice/posts/${c.body.ref}/claim`, "thief", { answer: `nope${i}` });
    expect((await call("POST", `/voice/posts/${c.body.ref}/claim`, "thief", { answer: "red silk" })).status).toBe(403);

    const ok = await call("POST", `/voice/posts/${c.body.ref}/claim`, "owner", { answer: "  RED   silk " });
    expect(ok.body).toMatchObject({ ok: true, unlocked: true });
    const claimId = ok.body.claimId as string;

    expect((await call("GET", `/voice/claims/${claimId}/messages`, "thief")).status).toBe(404);
    expect((await call("POST", `/voice/claims/${claimId}/messages`, "owner", { body: "Hello, it is my wallet." })).status).toBe(201);
    expect((await call("POST", `/voice/claims/${claimId}/messages`, "finder", { body: "Meet at the library desk." })).status).toBe(201);
    const msgs = await call("GET", `/voice/claims/${claimId}/messages`, "finder");
    expect(msgs.body.items.map((m: { mine: boolean }) => m.mine)).toEqual([false, true]);
    const mine = await call("GET", "/voice/claims", "finder");
    expect(mine.body.items[0]).toMatchObject({ role: "finder", unlocked: true });

    expect((await call("POST", `/voice/claims/${claimId}/returned`, "owner")).status).toBe(404);
    expect((await call("POST", `/voice/claims/${claimId}/returned`, "finder")).status).toBe(200);
    expect((await prisma.voicePost.findUniqueOrThrow({ where: { ref: c.body.ref } })).status).toBe("RESOLVED");
    expect((await call("POST", `/voice/claims/${claimId}/messages`, "owner", { body: "Thanks" })).status).toBe(409);
  });
});

describe("idea wall and neighbourhood feed", () => {
  it("holds ideas, counts one support per member and lets an admin start a draft", async () => {
    const c = await call("POST", "/voice/posts", "idea1", { type: "IDEA", category: "COMMUNITY_FEEDBACK", title: "Weekly Bengali and Welsh language practice groups", body: "A friendly weekly meet up in the library." });
    expect(c.status).toBe(201);
    expect(c.body.held).toBe(true);
    expect((await call("GET", "/voice/ideas")).body.total).toBe(0);
    await approve(c.body.ref);
    expect((await call("PUT", `/voice/posts/${c.body.ref}/support`, "idea1")).body.count).toBe(1);
    await call("PUT", `/voice/posts/${c.body.ref}/support`, "idea1");
    expect((await call("PUT", `/voice/posts/${c.body.ref}/support`, "idea2")).body.count).toBe(2);
    expect((await call("GET", "/voice/supports", "idea2")).body.refs).toEqual([c.body.ref]);
    expect((await call("DELETE", `/voice/posts/${c.body.ref}/support`, "idea2")).body.count).toBe(1);
    const list = await call("GET", "/voice/ideas");
    expect(list.body.items[0]).toMatchObject({ support: 1, draftFor: null });
    const row = await prisma.voicePost.findUniqueOrThrow({ where: { ref: c.body.ref } });
    expect((await adm("POST", `/admin/voice/ideas/${row.id}/draft`, { target: "EVENTS" })).status).toBe(200);
    expect((await call("GET", "/voice/ideas")).body.items[0].draftFor).toBe("EVENTS");
    expect((await adm("POST", `/admin/voice/ideas/${row.id}/draft`, { target: "BOGUS" })).status).toBe(400);
  });

  it("feed shows admin alerts for the area and help requests with a hub link", async () => {
    expect((await adm("POST", "/admin/voice/alerts", { kind: "BIN", sector: "SA1", text: "Recycling collection delayed by 1 day.", days: 3 })).status).toBe(201);
    expect((await adm("POST", "/admin/voice/alerts", { kind: "ROAD", sector: "SA9", text: "Road works on the A4067 tonight." })).status).toBe(201);
    const h = await call("POST", "/voice/posts", "idea1", { type: "HELP", category: "LOCAL_ADVICE", title: "Looking for a secondhand student desk", body: "Any advice on where to buy a cheap desk?", helpKind: "REQUEST" });
    await approve(h.body.ref);
    const feed = await call("GET", "/voice/feed?sector=SA1");
    expect(feed.body.alerts.map((a: { sector: string }) => a.sector)).toEqual(["SA1"]);
    expect(feed.body.help[0]).toMatchObject({ helpKind: "REQUEST", link: { href: "/market" } });
    expect((await call("GET", "/voice/feed?sector=zz")).status).toBe(400);
    const id = (await adm("GET", "/admin/voice/alerts")).body.items.find((a: { sector: string }) => a.sector === "SA9").id;
    expect((await adm("DELETE", `/admin/voice/alerts/${id}`)).status).toBe(200);
  });
});
