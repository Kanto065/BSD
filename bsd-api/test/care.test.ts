import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import type { PrismaClient } from "@prisma/client";
import type { FastifyInstance } from "fastify";
import { startTestDb, type TestDb } from "./helpers/testdb.js";
import { hashPassword } from "../src/common/passwords.js";
import { sealJson } from "../src/common/care-crypto.js";
import { scrubPii, purgeExpiredPins } from "../src/common/care-scrub.js";

vi.setConfig({ testTimeout: 60_000, hookTimeout: 240_000 });

const PASSWORD = "Correct-Horse-Battery-77";
const ROLES = ["SUPER_ADMIN", "SAFEGUARDING_LEAD", "COORDINATOR", "ADMIN", "MODERATOR"] as const;
const PII = { name: "Amina Khan", phone: "07700 900123", address: "12 Zebra Street Swansea" };
const FORM = { category: "RAMADAN_IFTAR", householdSize: "SMALL_FAMILY", dietary: ["HALAL"], sector: "sa1  2", contactMode: "CHAT_RELAY", ...PII, note: "Leave at door", consent: true };

let t: TestDb;
let prisma: PrismaClient;
let app: FastifyInstance;
const tok: Record<string, string> = {};
let ip = 0;

beforeAll(async () => {
  process.env.JWT_SECRET = "test-secret-that-is-long-enough-for-hs256-signing";
  t = await startTestDb();
  process.env.DATABASE_URL = t.url;
  const { PrismaClient: Client } = await import("@prisma/client");
  prisma = new Client({ datasources: { db: { url: t.url } } });
  delete process.env.SEED_ADMIN_EMAIL;
  await (await import("../prisma/seed.js")).runSeed(prisma);
  const hash = await hashPassword(PASSWORD);
  for (const role of ROLES) await prisma.adminUser.create({ data: { name: role, email: `${role.toLowerCase()}@test.example`, role, passwordHash: hash } });
  const { buildApp } = await import("../src/server.js");
  app = buildApp({ storage: null });
  await app.ready();
  for (const role of ROLES) {
    const r = await app.inject({ method: "POST", url: "/admin/login", payload: { email: `${role.toLowerCase()}@test.example`, password: PASSWORD } });
    tok[role] = JSON.parse(r.body).accessToken;
  }
});
afterAll(async () => {
  await app?.close();
  await prisma?.$disconnect();
  await t?.stop();
});

// Each call gets its own client address so the 5 per minute submit limit never trips between tests.
const pub = (method: "GET" | "POST", url: string, payload?: object) =>
  app.inject({ method, url, headers: { "x-forwarded-for": `10.9.${Math.floor(++ip / 250)}.${ip % 250}` }, ...(payload ? { payload } : {}) });
const adm = (role: string, method: "GET" | "POST" | "PATCH", url: string, payload?: object, xff?: string) =>
  app.inject({ method, url, headers: { authorization: `Bearer ${tok[role]}`, ...(xff ? { "x-forwarded-for": xff } : {}) }, ...(payload ? { payload } : {}) });

async function submit(over: object = {}) {
  const r = await pub("POST", "/hadiya/submit", { ...FORM, ...over });
  return { status: r.statusCode, body: JSON.parse(r.body) as { ticket: string; statusToken: string } };
}

describe("submit", () => {
  it("returns a ticket and token, and stores no plaintext anywhere in the row", async () => {
    const s = await submit();
    expect(s.status).toBe(201);
    expect(s.body.ticket).toMatch(/^#HD-\d+$/);
    expect(s.body.statusToken.length).toBeGreaterThan(20);
    const rows = await prisma.$queryRawUnsafe<Record<string, unknown>[]>(`SELECT * FROM "CareRequest" WHERE "ticketNo" = ${s.body.ticket.slice(4)}`);
    const dump = JSON.stringify(rows[0], (_k, v) => (v && typeof v === "object" && v.type === "Buffer" ? Buffer.from(v.data).toString("latin1") : v));
    for (const secret of ["Amina", "Zebra", "07700", "900123", "Leave at door", s.body.statusToken]) expect(dump).not.toContain(secret);
    expect(rows[0]!.sector).toBe("SA1 2");
    expect(rows[0]!.zone).toBeTruthy();
    expect(rows[0]!.contactHint).toBe("••• ••• •123");
    expect(rows[0]!.piiCipher).toBeTruthy();
  });

  it("requires consent, name, phone and address, and an area we cover", async () => {
    expect((await submit({ consent: false })).status).toBe(400);
    expect((await submit({ name: "" })).status).toBe(400);
    expect((await submit({ phone: "abc" })).status).toBe(400);
    expect((await submit({ address: "" })).status).toBe(400);
    expect((await submit({ sector: "SA1 2XX" })).status).toBe(400); // a full postcode is refused
    expect((await submit({ sector: "EC1" })).status).toBe(400); // outside coverage
    expect((await submit({ extra: 1 })).status).toBe(400);
  });

  it("is limited to 5 a minute per address", async () => {
    const codes: number[] = [];
    for (let i = 0; i < 7; i++) codes.push((await app.inject({ method: "POST", url: "/hadiya/submit", headers: { "x-forwarded-for": "10.77.0.1" }, payload: { ...FORM, consent: false } })).statusCode);
    expect(codes.slice(0, 5).every((c) => c === 400)).toBe(true);
    expect(codes[5]).toBe(429);
  });
});

describe("status", () => {
  it("shows only a coarse stage and no personal data, and gives one answer for every miss", async () => {
    const s = await submit();
    const q = (ticket: string, token: string) => pub("GET", `/hadiya/status?ticket=${encodeURIComponent(ticket)}&token=${token}`);
    const ok = await q(s.body.ticket, s.body.statusToken);
    expect(ok.statusCode).toBe(200);
    expect(JSON.parse(ok.body)).toEqual({ stage: 1, label: "Received & Encrypted" });
    for (const secret of ["Amina", "Zebra", "07700", "SA1", "RAMADAN"]) expect(ok.body).not.toContain(secret);

    const row = await prisma.careRequest.findFirstOrThrow({ where: { ticketNo: Number(s.body.ticket.slice(4)) } });
    await prisma.careRequest.update({ where: { id: row.id }, data: { status: "PACKED" } });
    expect(JSON.parse((await q(s.body.ticket, s.body.statusToken)).body).label).toBe("Packed with Love");
    await prisma.careRequest.update({ where: { id: row.id }, data: { status: "DISPATCHED" } });
    expect(JSON.parse((await q(s.body.ticket, s.body.statusToken)).body).label).toBe("Out for Delivery");

    const wrong = await q(s.body.ticket, "x".repeat(32));
    const missing = await q("#HD-99999", s.body.statusToken);
    expect(wrong.statusCode).toBe(404);
    expect(missing.statusCode).toBe(404);
    expect(wrong.body).toBe(missing.body);
    await prisma.careRequest.update({ where: { id: row.id }, data: { status: "CANCELLED" } });
    expect((await q(s.body.ticket, s.body.statusToken)).body).toBe(missing.body);
  });
});

describe("public lists and counters", () => {
  it("serves the seeded warm hubs and real counters", async () => {
    const hubs = JSON.parse((await pub("GET", "/care/warm-hubs")).body).hubs as { name: string }[];
    expect(hubs.length).toBe(4);
    const before = JSON.parse((await pub("GET", "/care/counters")).body);
    expect(before).toEqual({ packsShared: before.packsShared, studentKits: before.studentKits, volunteers: 0, sponsors: 0, householdsSupported: before.packsShared, packsFunded: 0, packsTarget: 400 });
    const s = await submit({ category: "STUDENT_EXAM" });
    const row = await prisma.careRequest.findFirstOrThrow({ where: { ticketNo: Number(s.body.ticket.slice(4)) } });
    await prisma.careRequest.update({ where: { id: row.id }, data: { status: "DELIVERED" } });
    const after = JSON.parse((await pub("GET", "/care/counters")).body);
    expect(after.packsShared).toBe(before.packsShared + 1);
    expect(after.studentKits).toBe(before.studentKits + 1);
  });
});

describe("role matrix", () => {
  it("lets only the care roles and super admin into the ledger", async () => {
    const codes: Record<string, number> = {};
    for (const role of ROLES) codes[role] = (await adm(role, "GET", "/admin/care/requests")).statusCode;
    expect(codes).toEqual({ SUPER_ADMIN: 200, SAFEGUARDING_LEAD: 200, COORDINATOR: 200, ADMIN: 403, MODERATOR: 403 });
    expect((await app.inject({ method: "GET", url: "/admin/care/requests" })).statusCode).toBe(401);
  });

  it("shows leads the masked ledger and coordinators only outward code and package", async () => {
    await submit();
    const lead = JSON.parse((await adm("SAFEGUARDING_LEAD", "GET", "/admin/care/requests")).body).items[0];
    expect(lead).toMatchObject({ ticket: expect.stringMatching(/^#HD-/), zone: expect.any(String), fullSector: "SA1 2", householdSize: "SMALL_FAMILY", contact: "••• ••• •123" });
    const coordRes = await adm("COORDINATOR", "GET", "/admin/care/requests");
    const coord = JSON.parse(coordRes.body).items[0];
    expect(Object.keys(coord).sort()).toEqual(["category", "id", "sector", "status", "ticket"]);
    expect(coord.sector).toBe("SA1");
    for (const secret of ["Amina", "Zebra", "07700", "123", "SA1 2"]) expect(coordRes.body).not.toContain(secret);
  });

  it("keeps the existing roles out of care and the care roles out of everything else", async () => {
    expect((await adm("SAFEGUARDING_LEAD", "GET", "/admin/listings")).statusCode).toBe(403);
    expect((await adm("COORDINATOR", "GET", "/admin/listings")).statusCode).toBe(403);
    expect((await adm("ADMIN", "GET", "/admin/listings")).statusCode).toBe(200);
    expect((await adm("MODERATOR", "GET", "/admin/listings")).statusCode).toBe(200);
  });

  it("lets a coordinator mark packed or dispatched but nothing else; leads set any status and audit it", async () => {
    const s = await submit();
    const row = await prisma.careRequest.findFirstOrThrow({ where: { ticketNo: Number(s.body.ticket.slice(4)) } });
    const url = `/admin/care/requests/${row.id}/status`;
    expect((await adm("COORDINATOR", "PATCH", url, { status: "PACKED" })).statusCode).toBe(200);
    expect((await adm("COORDINATOR", "PATCH", url, { status: "DELIVERED" })).statusCode).toBe(403);
    expect((await adm("MODERATOR", "PATCH", url, { status: "PACKED" })).statusCode).toBe(403);
    expect((await adm("SAFEGUARDING_LEAD", "PATCH", url, { status: "DELIVERED" })).statusCode).toBe(200);
    const done = await prisma.careRequest.findUniqueOrThrow({ where: { id: row.id } });
    expect(done.scrubAt!.getTime()).toBeGreaterThan(Date.now() + 29 * 86_400_000);
    expect(await prisma.auditLog.count({ where: { action: "CARE_STATUS", entityId: row.id } })).toBe(2);
  });
});

describe("decrypt", () => {
  it("needs the password again, returns the details, and audits every attempt without the details", async () => {
    const s = await submit();
    const row = await prisma.careRequest.findFirstOrThrow({ where: { ticketNo: Number(s.body.ticket.slice(4)) } });
    const url = `/admin/care/requests/${row.id}/decrypt`;

    expect((await adm("COORDINATOR", "POST", url, { password: PASSWORD })).statusCode).toBe(403);
    expect((await adm("MODERATOR", "POST", url, { password: PASSWORD })).statusCode).toBe(403);
    expect((await adm("SAFEGUARDING_LEAD", "POST", url, {})).statusCode).toBe(400);
    const bad = await adm("SAFEGUARDING_LEAD", "POST", url, { password: "not-the-password" });
    expect(bad.statusCode).toBe(403);
    expect(bad.body).not.toContain("Amina");

    const ok = await adm("SAFEGUARDING_LEAD", "POST", url, { password: PASSWORD });
    expect(ok.statusCode).toBe(200);
    expect(JSON.parse(ok.body)).toMatchObject({ ticket: s.body.ticket, name: PII.name, phone: PII.phone, address: PII.address, note: "Leave at door", showForSeconds: 60 });
    expect((await adm("SUPER_ADMIN", "POST", url, { password: PASSWORD })).statusCode).toBe(200);

    const logs = await prisma.auditLog.findMany({ where: { entityId: row.id, action: { startsWith: "CARE_DECRYPT" } }, orderBy: { createdAt: "asc" } });
    expect(logs.map((l) => l.action)).toEqual(["CARE_DECRYPT_DENIED", "CARE_DECRYPT", "CARE_DECRYPT"]);
    const text = JSON.stringify(logs);
    for (const secret of ["Amina", "Zebra", "07700", PASSWORD, "not-the-password"]) expect(text).not.toContain(secret);
  });

  it("is rate limited, and refuses a tampered or scrubbed record", async () => {
    const s = await submit();
    const row = await prisma.careRequest.findFirstOrThrow({ where: { ticketNo: Number(s.body.ticket.slice(4)) } });
    const url = `/admin/care/requests/${row.id}/decrypt`;
    const codes: number[] = [];
    for (let i = 0; i < 12; i++) codes.push((await adm("SAFEGUARDING_LEAD", "POST", url, { password: "nope-nope" }, "10.88.0.1")).statusCode);
    expect(codes.slice(0, 10).every((c) => c === 403)).toBe(true);
    expect(codes[10]).toBe(429);

    const t2 = await submit();
    const row2 = await prisma.careRequest.findFirstOrThrow({ where: { ticketNo: Number(t2.body.ticket.slice(4)) } });
    const tag = Buffer.from(row2.authTag!);
    tag[0] = tag[0]! ^ 1;
    await prisma.careRequest.update({ where: { id: row2.id }, data: { authTag: tag } });
    const bad = await adm("SAFEGUARDING_LEAD", "POST", `/admin/care/requests/${row2.id}/decrypt`, { password: PASSWORD });
    expect(bad.statusCode).toBe(500);
    expect(await prisma.auditLog.count({ where: { action: "CARE_DECRYPT_FAILED", entityId: row2.id } })).toBe(1);

    await prisma.careRequest.update({ where: { id: row.id }, data: { piiCipher: null, piiIv: null, authTag: null } });
    expect((await adm("SAFEGUARDING_LEAD", "POST", url, { password: PASSWORD }, "10.88.0.2")).statusCode).toBe(410);
  });
});

describe("scrub", () => {
  it("nulls details only once scrubAt has passed, keeps the anonymous row, and is safe to repeat", async () => {
    const mk = async (scrubAt: Date | null) => {
      const s = await submit();
      const row = await prisma.careRequest.findFirstOrThrow({ where: { ticketNo: Number(s.body.ticket.slice(4)) } });
      await prisma.careRequest.update({ where: { id: row.id }, data: { status: scrubAt ? "DELIVERED" : "RECEIVED", scrubAt } });
      return row.id;
    };
    const due = await mk(new Date(Date.now() - 1000));
    const later = await mk(new Date(Date.now() + 86_400_000));
    const open = await mk(null);
    expect(await scrubPii(prisma)).toBeGreaterThanOrEqual(1);
    const [d, l, o] = await Promise.all([due, later, open].map((id) => prisma.careRequest.findUniqueOrThrow({ where: { id } })));
    expect(d!.piiCipher).toBeNull();
    expect(d!.piiIv).toBeNull();
    expect(d!.authTag).toBeNull();
    expect(d!.contactHint).toBeNull();
    expect(d!.scrubbedAt).not.toBeNull();
    expect(d!.zone).toBeTruthy(); // anonymous stats stay
    expect(l!.piiCipher).not.toBeNull();
    expect(o!.piiCipher).not.toBeNull();
    expect(await scrubPii(prisma)).toBe(0);
  });

  it("drops map pins when their time is up", async () => {
    const s = await submit();
    const row = await prisma.careRequest.findFirstOrThrow({ where: { ticketNo: Number(s.body.ticket.slice(4)) } });
    const pin = sealJson({ lat: 51.62, lng: -3.94 });
    const data = { requestId: row.id, pinCipher: pin.cipher, pinIv: pin.iv, pinAuthTag: pin.authTag };
    const job = await prisma.careJob.create({ data: { ...data, pinExpiresAt: new Date(Date.now() - 1000) } });
    const live = await prisma.careJob.create({ data: { ...data, requestId: (await prisma.careRequest.findFirstOrThrow({ where: { id: { not: row.id } } })).id, pinExpiresAt: new Date(Date.now() + 600_000) } });
    expect(await purgeExpiredPins(prisma)).toBe(1);
    expect((await prisma.careJob.findUniqueOrThrow({ where: { id: job.id } })).pinCipher).toBeNull();
    expect((await prisma.careJob.findUniqueOrThrow({ where: { id: live.id } })).pinCipher).not.toBeNull();
  });
});
