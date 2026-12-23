import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import type { PrismaClient } from "@prisma/client";
import type { FastifyInstance } from "fastify";
import { startTestDb, type TestDb } from "./helpers/testdb.js";
import { multipart, noisyJpeg } from "./helpers/market.js";
import { MemoryStorage } from "../src/common/storage.js";
import { hashPassword } from "../src/common/passwords.js";
import { signToken, SESSION_COOKIE } from "../src/common/tokens.js";
import { makePassToken } from "../src/common/pass-token.js";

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
  await prisma.adminUser.create({ data: { name: "Mod", email: "mod@test.example", role: "MODERATOR", passwordHash: await hashPassword(PASSWORD) } });
  const { buildApp } = await import("../src/server.js");
  app = buildApp({ storage: new MemoryStorage() });
  // Event creation has returned a rare 500 here that could not be reproduced on demand. Print the cause if it comes back.
  app.addHook("onError", async (_req, _reply, err) => { if ((err.statusCode ?? 500) >= 500) console.error("events.test 500:", err); });
  await app.ready();
  const r = await app.inject({ method: "POST", url: "/admin/login", payload: { email: "mod@test.example", password: PASSWORD } });
  admin = JSON.parse(r.body).accessToken;
});
afterAll(async () => {
  await app?.close();
  await prisma?.$disconnect();
  await t?.stop();
});

async function member(opts: { hub?: boolean; badges?: ("STUDENT" | "VOLUNTEER")[]; pass?: boolean } = {}) {
  n++;
  const u = await prisma.user.create({
    data: {
      name: `Person ${n}`, email: `ev${n}@test.example`, passwordHash: "x", postcode: "SA1 4PE", postcodeDistrict: "SA1",
      ...(opts.hub === false ? {} : { modules: { create: { module: "HUB" } } }),
      ...(opts.badges?.length ? { badges: { create: opts.badges.map((badge) => ({ badge })) } } : {}),
      ...(opts.pass ? { privilegeCard: { create: { cardNumber: `BC-2026-${100000 + n}`, secret: "c2VjcmV0" } } } : {}),
    },
  });
  return { id: u.id, cookie: `${SESSION_COOKIE}=${signToken("session", u.id, u.tokenVersion)}` };
}

const call = async (method: "GET" | "POST" | "DELETE", url: string, o: { cookie?: string; admin?: boolean; body?: object } = {}) => {
  const res = await app.inject({
    method, url, ...(o.body ? { payload: o.body } : {}),
    headers: { ...(o.cookie ? { cookie: o.cookie } : {}), ...(o.admin ? { authorization: `Bearer ${admin}` } : {}) },
  });
  return { status: res.statusCode, body: res.body && String(res.headers["content-type"]).includes("json") ? JSON.parse(res.body) : null, text: res.body, headers: res.headers };
};

const START = () => new Date(Date.now() + 5 * 86_400_000).toISOString();
const FIELDS = (over: Record<string, string> = {}) => ({
  title: "Swansea Bay Cultural Reunion", description: "An evening of food, music and neighbours at the library hall.", category: "CULTURAL",
  startsAt: START(), venueName: "Central Library Hall", postcode: "SA1 3SN", capacity: "50", organiserName: "Amina", organiserWhatsapp: "07700 900123",
  halalCatering: "true", familyFriendly: "true", legalAcknowledged: "true",
  tickets: JSON.stringify([{ kind: "FREE", quota: 50 }]), ...over,
});
async function create(cookie: string, over: Record<string, string> = {}, withImage = false) {
  const m = multipart(FIELDS(over), withImage ? [{ name: "b.jpg", type: "image/jpeg", body: await noisyJpeg(1200, 800) }] : []);
  const res = await app.inject({ method: "POST", url: "/events", payload: m.payload, headers: { ...m.headers, cookie } });
  return { status: res.statusCode, body: JSON.parse(res.body) };
}
async function published(org: { cookie: string }, over: Record<string, string> = {}) {
  const c = await create(org.cookie, over);
  expect(c.status).toBe(201);
  const e = await prisma.event.findUniqueOrThrow({ where: { ref: c.body.event.ref }, include: { ticketTypes: true } });
  const ok = await call("POST", `/admin/events/${e.id}/approve`, { admin: true });
  expect(ok.status).toBe(200);
  return e;
}
const book = (cookie: string, ref: string, typeId: string, extra: object = {}) => call("POST", `/events/${ref}/tickets`, { cookie, body: { typeId, ...extra } });

describe("organiser creates, admin approves", () => {
  it("holds a new event as PENDING, hides it from the public, then lists it after approval", async () => {
    const org = await member();
    const c = await create(org.cookie, {}, true);
    expect(c.status).toBe(201);
    expect(c.body.event.status).toBe("PENDING");
    const ref = c.body.event.ref as string;
    expect(ref).toMatch(/^BC-EVT-\d{4}-\d{4}$/);
    expect((await call("GET", `/events/${ref}`)).status).toBe(404);
    expect((await call("GET", "/events")).body.items.map((i: { ref: string }) => i.ref)).not.toContain(ref);
    const e = await prisma.event.findUniqueOrThrow({ where: { ref } });
    expect(e.imageKey).toMatch(/^events\/.+\.webp$/);
    expect((await call("GET", "/admin/events/queue", { admin: true })).body.items.map((i: { ref: string }) => i.ref)).toContain(ref);
    expect((await call("POST", `/admin/events/${e.id}/approve`, { admin: true })).status).toBe(200);
    const list = await call("GET", "/events");
    expect(list.body.items.map((i: { ref: string }) => i.ref)).toContain(ref);
    const detail = await call("GET", `/events/${ref}`);
    expect(detail.body.ticketTypes[0]).toMatchObject({ kind: "FREE", price: 0, left: 50 });
    expect(detail.body.whatsappLink).toContain("wa.me/447700900123");
    expect(JSON.stringify(detail.body)).not.toContain("07700");
    expect((await call("GET", "/events/mine", { cookie: org.cookie })).body.items[0]).toMatchObject({ ref, status: "PUBLISHED" });
  });

  it("rejects bad input with field errors and needs the HUB module", async () => {
    const org = await member();
    const past = await create(org.cookie, { startsAt: new Date(Date.now() - 1000).toISOString() });
    expect(past.status).toBe(400);
    expect(past.body.fieldErrors.startsAt).toBeTruthy();
    const out = await create(org.cookie, { postcode: "CF10 1AA" });
    expect(out.body.fieldErrors.postcode).toBeTruthy();
    const dup = await create(org.cookie, { tickets: JSON.stringify([{ kind: "FREE", quota: 5 }, { kind: "FREE", quota: 5 }]) });
    expect(dup.body.fieldErrors.tickets).toBeTruthy();
    const big = await create(org.cookie, { tickets: JSON.stringify([{ kind: "FREE", quota: 500 }]) });
    expect(big.body.fieldErrors.tickets).toBeTruthy();
    const noPass = await create(org.cookie, { tickets: JSON.stringify([{ kind: "PASS", pricePence: 1000, quota: 5 }]) });
    expect(noPass.body.fieldErrors.tickets).toBeTruthy();
    const nobody = await member({ hub: false });
    expect((await create(nobody.cookie)).status).toBe(403);
    expect((await call("GET", "/events/mine")).status).toBe(401);
  });

  it("admin can decline with a reason, which the organiser sees", async () => {
    const org = await member();
    const c = await create(org.cookie);
    const e = await prisma.event.findUniqueOrThrow({ where: { ref: c.body.event.ref } });
    expect((await call("POST", `/admin/events/${e.id}/reject`, { admin: true, body: {} })).status).toBe(400);
    expect((await call("POST", `/admin/events/${e.id}/reject`, { admin: true, body: { reason: "Not a community event." } })).status).toBe(200);
    const mine = (await call("GET", "/events/mine", { cookie: org.cookie })).body.items.find((i: { ref: string }) => i.ref === c.body.event.ref);
    expect(mine).toMatchObject({ status: "CANCELLED", decisionReason: "Not a community event." });
    expect((await prisma.auditLog.count({ where: { action: "EVENT_REJECT", entityId: e.id } }))).toBe(1);
  });

  it("filters by category, chip, amenity and near me", async () => {
    const org = await member();
    const free = await published(org, { title: "Free football league day", category: "SPORTS", postcode: "SA1 3SN", wheelchairAccess: "true" });
    const paid = await published(org, { title: "Networking dinner paid", category: "NETWORKING", postcode: "SA34 0AA", tickets: JSON.stringify([{ kind: "STANDARD", pricePence: 1500, quota: 10 }]) });
    const refs = async (qs: string) => (await call("GET", `/events?${qs}`)).body.items.map((i: { ref: string }) => i.ref);
    expect(await refs("category=SPORTS")).toContain(free.ref);
    expect(await refs("category=SPORTS")).not.toContain(paid.ref);
    expect(await refs("chip=free")).toContain(free.ref);
    expect(await refs("chip=free")).not.toContain(paid.ref);
    expect(await refs("chip=ticketed")).toEqual(expect.arrayContaining([paid.ref]));
    expect(await refs("amenities=wheelchairAccess")).toContain(free.ref);
    expect(await refs("amenities=wheelchairAccess")).not.toContain(paid.ref);
    expect(await refs("near=SA1")).toContain(free.ref);
    expect(await refs("near=SA1")).not.toContain(paid.ref);
    expect(await refs("chip=week")).toContain(free.ref);
    expect(await refs("q=networking")).toEqual([paid.ref]);
    expect((await call("GET", "/events?chip=bogus")).status).toBe(400);
  });
});

describe("booking", () => {
  it("books a free ticket, refuses a second one, and cancelling frees the place", async () => {
    const org = await member();
    const e = await published(org, { capacity: "10", tickets: JSON.stringify([{ kind: "FREE", quota: 10 }]) });
    const guest = await member();
    const b = await book(guest.cookie, e.ref, e.ticketTypes[0]!.id);
    expect(b.status).toBe(201);
    expect(b.body.code).toMatch(/^EV-/);
    expect((await book(guest.cookie, e.ref, e.ticketTypes[0]!.id)).status).toBe(409);
    const detail = (await call("GET", `/events/${e.ref}`)).body;
    expect(detail).toMatchObject({ claimed: 1, left: 9, percent: 10 });
    expect((await call("GET", "/events/tickets/mine", { cookie: guest.cookie })).body.items).toHaveLength(1);
    expect((await call("DELETE", `/events/tickets/${b.body.ticketId}`, { cookie: guest.cookie })).status).toBe(200);
    expect((await call("GET", `/events/${e.ref}`)).body.claimed).toBe(0);
    expect((await book(guest.cookie, e.ref, e.ticketTypes[0]!.id)).status).toBe(201);
    expect((await book("", e.ref, e.ticketTypes[0]!.id)).status).toBe(401);
  });

  it("never oversells: concurrent bookings of a 2 place event admit exactly 2", async () => {
    const org = await member();
    const e = await published(org, { capacity: "2", tickets: JSON.stringify([{ kind: "FREE", quota: 2 }]) });
    const people = await Promise.all([member(), member(), member(), member(), member()]);
    const results = await Promise.all(people.map((p) => book(p.cookie, e.ref, e.ticketTypes[0]!.id)));
    expect(results.map((r) => r.status).sort()).toEqual([201, 201, 409, 409, 409]);
    expect(results.filter((r) => r.status === 409)).toHaveLength(3);
    expect(await prisma.eventTicket.count({ where: { eventId: e.id } })).toBe(2);
  });

  it("a type quota limits that type even when the event has room", async () => {
    const org = await member();
    const e = await published(org, { capacity: "20", tickets: JSON.stringify([{ kind: "FREE", quota: 1 }, { kind: "STANDARD", pricePence: 500, quota: 5 }]) });
    const free = e.ticketTypes.find((x) => x.kind === "FREE")!;
    const [a, b] = [await member(), await member()];
    expect((await book(a.cookie, e.ref, free.id)).status).toBe(201);
    const second = await book(b.cookie, e.ref, free.id);
    expect(second.status).toBe(409);
    expect(second.body.error).toMatch(/sold out/);
  });

  it("family bundle: default limits, one QR for the party, organiser can lower them", async () => {
    const org = await member();
    const e = await published(org, { capacity: "20", tickets: JSON.stringify([{ kind: "FAMILY", quota: 5 }]) });
    const fam = e.ticketTypes[0]!;
    const p1 = await member();
    expect((await book(p1.cookie, e.ref, fam.id, { adults: 3, children: 0 })).status).toBe(400);
    expect((await book(p1.cookie, e.ref, fam.id, { adults: 2, children: 4 })).status).toBe(400);
    expect((await book(p1.cookie, e.ref, fam.id, { adults: 2, children: 3 })).status).toBe(201);
    expect((await call("GET", `/events/${e.ref}`)).body.claimed).toBe(5);
    const e2 = await published(org, { capacity: "20", tickets: JSON.stringify([{ kind: "FAMILY", quota: 5, maxAdults: 1, maxChildren: 2 }]) });
    const p2 = await member();
    expect((await book(p2.cookie, e2.ref, e2.ticketTypes[0]!.id, { adults: 2 })).status).toBe(400);
    expect((await book(p2.cookie, e2.ref, e2.ticketTypes[0]!.id, { adults: 1, children: 2 })).status).toBe(201);
    // a bundle that does not fit the remaining places is refused
    const e3 = await published(org, { capacity: "4", tickets: JSON.stringify([{ kind: "FAMILY", quota: 2 }]) });
    expect((await book((await member()).cookie, e3.ref, e3.ticketTypes[0]!.id, { adults: 2, children: 3 })).status).toBe(409);
  });

  it("student, pass and volunteer tickets check the member's status (R-11)", async () => {
    const org = await member();
    const types = JSON.stringify([
      { kind: "STUDENT", pricePence: 500, quota: 10 }, { kind: "PASS", pricePence: 1000, discountPercent: 20, quota: 10 }, { kind: "VOLUNTEER", quota: 10 },
    ]);
    const e = await published(org, { capacity: "30", tickets: types });
    const of = (k: string) => e.ticketTypes.find((x) => x.kind === k)!.id;
    const plain = await member();
    const r1 = await book(plain.cookie, e.ref, of("STUDENT"));
    expect(r1.status).toBe(403);
    expect(r1.body.error).toMatch(/verified student/);
    expect((await book(plain.cookie, e.ref, of("PASS"))).status).toBe(403);
    expect((await book(plain.cookie, e.ref, of("VOLUNTEER"))).status).toBe(403);
    expect((await book((await member({ badges: ["STUDENT"] })).cookie, e.ref, of("STUDENT"))).status).toBe(201);
    expect((await book((await member({ pass: true })).cookie, e.ref, of("PASS"))).status).toBe(201);
    const suspended = await member({ pass: true });
    await prisma.privilegeCard.update({ where: { userId: suspended.id }, data: { status: "SUSPENDED" } });
    expect((await book(suspended.cookie, e.ref, of("PASS"))).status).toBe(403);
    expect((await book((await member({ badges: ["VOLUNTEER"] })).cookie, e.ref, of("VOLUNTEER"))).status).toBe(201);
    const detail = (await call("GET", `/events/${e.ref}`)).body;
    expect(detail.ticketTypes.find((x: { kind: string }) => x.kind === "PASS")).toMatchObject({ price: 800, pricePence: 1000, discountPercent: 20 });
  });

  it("refuses a finished or cancelled event", async () => {
    const org = await member();
    const e = await published(org);
    await prisma.event.update({ where: { id: e.id }, data: { startsAt: new Date(Date.now() - 5 * 3_600_000) } });
    expect((await book((await member()).cookie, e.ref, e.ticketTypes[0]!.id)).status).toBe(409);
    const e2 = await published(org);
    expect((await call("POST", `/events/${e2.id}/cancel`, { cookie: org.cookie, body: { reason: "Venue closed" } })).status).toBe(200);
    expect((await book((await member()).cookie, e2.ref, e2.ticketTypes[0]!.id)).status).toBe(404);
    expect((await call("GET", `/events/${e2.ref}`)).body).toMatchObject({ status: "CANCELLED", cancelReason: "Venue closed" });
  });
});

describe("rotating QR, scanner and attendance", () => {
  async function setup() {
    const org = await member();
    const e = await published(org, { capacity: "10", tickets: JSON.stringify([{ kind: "FREE", quota: 10 }]) });
    const guest = await member();
    const b = await book(guest.cookie, e.ref, e.ticketTypes[0]!.id);
    return { org, e, guest, ticketId: b.body.ticketId as string, code: b.body.code as string };
  }
  const scan = (cookie: string, eventId: string, body: object) => call("POST", `/events/${eventId}/scan`, { cookie, body });

  it("serves a 30 second token only to the ticket owner and checks in once", async () => {
    const { org, e, guest, ticketId } = await setup();
    const tok = await call("GET", `/events/tickets/${ticketId}/token`, { cookie: guest.cookie });
    expect(tok.status).toBe(200);
    expect(tok.body.expiresInSeconds).toBeGreaterThan(0);
    expect(tok.body.expiresInSeconds).toBeLessThanOrEqual(30);
    expect((await call("GET", `/events/tickets/${ticketId}/token`, { cookie: org.cookie })).status).toBe(404);
    const first = await scan(org.cookie, e.id, { type: "qr", token: tok.body.token });
    expect(first.body.result).toBe("checked_in");
    expect(first.body.attendee).toMatchObject({ kind: "FREE", adults: 1, children: 0 });
    const second = await scan(org.cookie, e.id, { type: "qr", token: tok.body.token });
    expect(second.body.result).toBe("already");
    expect((await call("GET", `/events/tickets/${ticketId}/token`, { cookie: guest.cookie })).status).toBe(409);
    const att = (await call("GET", `/events/${e.id}/attendance`, { cookie: org.cookie })).body;
    expect(att.counts).toMatchObject({ tickets: 1, checkedIn: 1, checkedInSeats: 1 });
    expect(att.tickets[0]).toMatchObject({ status: "CHECKED_IN" });
  });

  it("an old token is expired, a forged one invalid, a stranger cannot scan", async () => {
    const { org, e, guest, ticketId } = await setup();
    const row = await prisma.eventTicket.findUniqueOrThrow({ where: { id: ticketId } });
    const old = makePassToken({ id: row.id, secret: row.seed, deviceHash: null }, Date.now() - 5 * 60_000)!;
    expect((await scan(org.cookie, e.id, { type: "qr", token: old })).body.result).toBe("expired");
    const forged = makePassToken({ id: row.id, secret: "wrong-secret", deviceHash: null })!;
    expect((await scan(org.cookie, e.id, { type: "qr", token: forged })).body.result).toBe("invalid");
    expect((await scan(org.cookie, e.id, { type: "qr", token: "garbage" })).body.result).toBe("invalid");
    expect((await scan(guest.cookie, e.id, { type: "qr", token: old })).status).toBe(404);
    expect((await call("GET", `/events/${e.id}/attendance`, { cookie: guest.cookie })).status).toBe(404);
    expect((await prisma.eventTicket.findUniqueOrThrow({ where: { id: ticketId } })).status).toBe("ISSUED");
  });

  it("manual code works, ignores spacing and case, and a ticket for another event is refused", async () => {
    const { org, e, code } = await setup();
    const other = await published(org);
    expect((await scan(org.cookie, other.id, { type: "code", code })).body.result).toBe("wrong_event");
    expect((await scan(org.cookie, e.id, { type: "code", code: "EV-NOPE00" })).body.result).toBe("invalid");
    const ok = await scan(org.cookie, e.id, { type: "code", code: ` ${code.toLowerCase().replace("-", " ")} ` });
    expect(ok.body.result).toBe("checked_in");
  });

  it("two scanners racing on one ticket admit it once", async () => {
    const { org, e, code } = await setup();
    const rs = await Promise.all([1, 2, 3].map(() => scan(org.cookie, e.id, { type: "code", code })));
    expect(rs.filter((r) => r.body.result === "checked_in")).toHaveLength(1);
    expect(rs.filter((r) => r.body.result === "already")).toHaveLength(2);
  });
});

describe("calendar and ticket page", () => {
  it("serves an .ics and the ticket detail with a WhatsApp link", async () => {
    const org = await member();
    const e = await published(org);
    const ics = await call("GET", `/events/${e.ref}/calendar.ics`);
    expect(ics.status).toBe(200);
    expect(String(ics.headers["content-type"])).toContain("text/calendar");
    expect(ics.text).toContain(`UID:${e.ref}@bayconnect.uk`);
    const guest = await member();
    const b = await book(guest.cookie, e.ref, e.ticketTypes[0]!.id);
    const d = await call("GET", `/events/tickets/${b.body.ticketId}`, { cookie: guest.cookie });
    expect(d.body.event.whatsappLink).toContain(encodeURIComponent(`Ref: #${e.ref}`));
    expect(d.body.event.organiserWhatsapp).toBeUndefined();
    expect(JSON.stringify(d.body)).not.toContain("seed");
  });
});
