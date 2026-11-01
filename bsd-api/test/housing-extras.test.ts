import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import type { PrismaClient } from "@prisma/client";
import type { FastifyInstance } from "fastify";
import { startTestDb, type TestDb } from "./helpers/testdb.js";
import { multipart, noisyJpeg, makeMember } from "./helpers/market.js";
import { MemoryStorage } from "../src/common/storage.js";
import { hashPassword } from "../src/common/passwords.js";
import { DEFAULT_EPC, heatingEstimate } from "../src/common/housing.js";

vi.setConfig({ testTimeout: 60_000, hookTimeout: 240_000 });

let t: TestDb;
let prisma: PrismaClient;
let app: FastifyInstance;
let admin = "";
let storage: MemoryStorage;

beforeAll(async () => {
  process.env.JWT_SECRET = "test-secret-that-is-long-enough-for-hs256-signing";
  t = await startTestDb();
  process.env.DATABASE_URL = t.url;
  const { PrismaClient: Client } = await import("@prisma/client");
  prisma = new Client({ datasources: { db: { url: t.url } } });
  delete process.env.SEED_ADMIN_EMAIL;
  await (await import("../prisma/seed.js")).runSeed(prisma);
  await prisma.adminUser.create({ data: { name: "Admin", email: "hsx-admin@test.example", role: "ADMIN", passwordHash: await hashPassword("Correct-Horse-Battery-77") } });
  const { buildApp } = await import("../src/server.js");
  storage = new MemoryStorage();
  app = buildApp({ storage });
  await app.ready();
  const r = await app.inject({ method: "POST", url: "/admin/login", payload: { email: "hsx-admin@test.example", password: "Correct-Horse-Battery-77" } });
  admin = JSON.parse(r.body).accessToken;
});
afterAll(async () => {
  await app?.close();
  await prisma?.$disconnect();
  await t?.stop();
});

describe("heating estimate", () => {
  it("scales with rating, area and price, and rejects nonsense", () => {
    const c = heatingEstimate("C", 50);
    const e = heatingEstimate("E", 50);
    expect(c).toBe(Math.round((140 * 50 * 7) / 12));
    expect(e!).toBeGreaterThan(c!);
    expect(heatingEstimate("Z", 50)).toBeNull();
    expect(heatingEstimate("C", 1)).toBeNull();
    expect(heatingEstimate("c", 50, { ...DEFAULT_EPC, pencePerKwh: 14 })).toBeCloseTo(c! * 2, -1);
  });
});

describe("move-in vault", () => {
  it("keeps dated private photos for their owner only", async () => {
    const a = await makeMember(prisma, "vaulta", "HUB" as never);
    const b = await makeMember(prisma, "vaultb", "HUB" as never);
    const json = (cookie: string) => ({ cookie, "x-forwarded-for": "10.5.0.1" });
    const mk = await app.inject({ method: "POST", url: "/housing/vaults", headers: json(a.cookie), payload: { label: "12 Uplands Road" } });
    expect(mk.statusCode).toBe(201);
    const id = JSON.parse(mk.body).id as string;

    const jpg = await noisyJpeg(900, 700);
    const form = multipart({ room: "Kitchen", note: "Scratch on the worktop" }, [{ name: "k.jpg", type: "image/jpeg", body: jpg, field: "images" }]);
    const up = await app.inject({ method: "POST", url: `/housing/vaults/${id}/photos`, headers: { ...form.headers, cookie: a.cookie }, payload: form.payload });
    expect(up.statusCode).toBe(201);
    const photo = JSON.parse(up.body).photo;
    expect(photo.sha256).toHaveLength(64);

    const noRoom = multipart({ room: "" }, [{ name: "k.jpg", type: "image/jpeg", body: jpg, field: "images" }]);
    expect((await app.inject({ method: "POST", url: `/housing/vaults/${id}/photos`, headers: { ...noRoom.headers, cookie: a.cookie }, payload: noRoom.payload })).statusCode).toBe(400);
    expect((await app.inject({ method: "POST", url: `/housing/vaults/${id}/photos`, headers: { ...form.headers, cookie: b.cookie }, payload: form.payload })).statusCode).toBe(404);

    const detail = JSON.parse((await app.inject({ method: "GET", url: `/housing/vaults/${id}`, headers: { cookie: a.cookie } })).body);
    expect(detail.photos).toHaveLength(1);
    expect(JSON.stringify(detail)).not.toMatch(/vault\//); // storage keys never leave the API
    const img = await app.inject({ method: "GET", url: `/housing/vault-photos/${photo.id}/image`, headers: { cookie: a.cookie } });
    expect(img.statusCode).toBe(200);
    expect(img.headers["content-type"]).toBe("image/webp");
    expect((await app.inject({ method: "GET", url: `/housing/vault-photos/${photo.id}/image`, headers: { cookie: b.cookie } })).statusCode).toBe(404);
    expect((await app.inject({ method: "GET", url: `/housing/vaults/${id}`, headers: { cookie: b.cookie } })).statusCode).toBe(404);

    expect((await app.inject({ method: "DELETE", url: `/housing/vaults/${id}`, headers: { cookie: a.cookie } })).statusCode).toBe(200);
    expect(await prisma.housingVaultPhoto.count()).toBe(0);
  });
});

describe("epc settings and emergency request", () => {
  it("serves defaults, lets an admin change them, and files an emergency ticket", async () => {
    const get = async () => JSON.parse((await app.inject({ method: "GET", url: "/housing/epc-settings" })).body);
    expect((await get()).pencePerKwh).toBe(7);
    const kwh = { A: 40, B: 80, C: 130, D: 190, E: 270, F: 370, G: 470 };
    const put = await app.inject({ method: "PUT", url: "/admin/housing/epc-settings", headers: { authorization: `Bearer ${admin}` }, payload: { kwhPerM2: kwh, pencePerKwh: 9.5 } });
    expect(put.statusCode).toBe(200);
    expect(await get()).toMatchObject({ pencePerKwh: 9.5, kwhPerM2: { C: 130 } });
    expect((await app.inject({ method: "PUT", url: "/admin/housing/epc-settings", headers: { authorization: `Bearer ${admin}` }, payload: { kwhPerM2: { A: 1 }, pencePerKwh: 9 } })).statusCode).toBe(400);

    const m = await makeMember(prisma, "emerg", "HUB" as never);
    expect((await app.inject({ method: "POST", url: "/housing/emergency", headers: { cookie: m.cookie }, payload: { message: "short" } })).statusCode).toBe(400);
    const ok = await app.inject({ method: "POST", url: "/housing/emergency", headers: { cookie: m.cookie }, payload: { message: "I have nowhere to sleep tonight in Swansea." } });
    expect(ok.statusCode).toBe(201);
    expect((await prisma.supportTicket.findFirstOrThrow({ where: { userId: m.id } })).category).toBe("HOUSING_EMERGENCY");
  });
});
