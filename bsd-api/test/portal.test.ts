import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { boot, type Ctx } from "./helpers/pass.js";

vi.setConfig({ testTimeout: 60_000, hookTimeout: 240_000 });

let c: Ctx;
beforeAll(async () => {
  c = await boot();
});
afterAll(async () => {
  await c?.close();
});

let n = 0;
const xff = () => `10.7.${Math.floor(++n / 250)}.${n % 250}`;
const pub = (method: "GET" | "POST" | "PUT" | "PATCH", url: string, o: { cookie?: string; body?: object } = {}) => c.call(method, url, { ...o, xff: xff() });

/** A member who joined the hub. */
async function hubMember() {
  const m = await c.user();
  await c.prisma.userModule.create({ data: { userId: m.id, module: "HUB" } });
  return m;
}

describe("seeded checklist", () => {
  it("has Days 1 to 3 from the document and nothing for later days", async () => {
    const r = await pub("GET", "/portal/checklist");
    expect(r.status).toBe(200);
    const items = r.body.items as { day: number; title: string }[];
    expect(new Set(items.map((i) => i.day))).toEqual(new Set([1, 2, 3]));
    expect(items.find((i) => i.day === 1)!.title).toBe("BRP Pickup & Police Registration Guidance");
    expect(items.filter((i) => i.day === 2)).toHaveLength(2);
  });

  it("saves progress per member and needs the hub module", async () => {
    const items = (await pub("GET", "/portal/checklist")).body.items as { id: string }[];
    const outsider = await c.user(); // joined CARD only
    expect((await pub("PUT", `/portal/checklist/progress/${items[0]!.id}`, { cookie: outsider.cookie, body: { done: true } })).status).toBe(403);
    const a = await hubMember();
    const b = await hubMember();
    expect((await pub("PUT", `/portal/checklist/progress/${items[0]!.id}`, { cookie: a.cookie, body: { done: true } })).status).toBe(200);
    expect((await pub("GET", "/portal/checklist/progress", { cookie: a.cookie })).body.done).toEqual([items[0]!.id]);
    expect((await pub("GET", "/portal/checklist/progress", { cookie: b.cookie })).body.done).toEqual([]);
    await pub("PUT", `/portal/checklist/progress/${items[0]!.id}`, { cookie: a.cookie, body: { done: false } });
    expect((await pub("GET", "/portal/checklist/progress", { cookie: a.cookie })).body.done).toEqual([]);
    expect((await pub("PUT", "/portal/checklist/progress/nope", { cookie: a.cookie, body: { done: true } })).status).toBe(404);
  });
});

describe("persona", () => {
  it("is saved on the account and can be cleared", async () => {
    const m = await c.user();
    const r = await pub("PATCH", "/auth/me/persona", { cookie: m.cookie, body: { persona: "FAMILY" } });
    expect(r.status).toBe(200);
    expect(r.body.user.persona).toBe("FAMILY");
    expect((await pub("GET", "/auth/me", { cookie: m.cookie })).body.user.persona).toBe("FAMILY");
    expect((await pub("PATCH", "/auth/me/persona", { cookie: m.cookie, body: { persona: "ROBOT" } })).status).toBe(400);
    expect((await pub("PATCH", "/auth/me/persona", { cookie: m.cookie, body: { persona: null } })).body.user.persona).toBeNull();
    expect((await pub("PATCH", "/auth/me/persona", { body: { persona: "STUDENT" } })).status).toBe(401);
  });
});

describe("guides", () => {
  it("admin creates a guide, only published ones are public, search uses the synonym table", async () => {
    const mod = await pub("POST", "/admin/portal/guides", { body: {} });
    expect(mod.status).toBe(401);
    const post = (body: object, role = "ADMIN") => c.call("POST", "/admin/portal/guides", { admin: role, body });
    expect((await post({ title: "x", summary: "s", body: "b", category: "GP_NHS" }, "MODERATOR")).status).toBe(403);
    const made = await post({ title: "How to register with a GP", summary: "Register with an NHS surgery.", body: "Find a surgery near you.\n\nBring your address.", category: "GP_NHS", tags: ["gp", "doctor"], published: true, titleBn: "জিপি" });
    expect(made.status).toBe(201);
    expect(made.body.slug).toBe("how-to-register-with-a-gp");
    expect((await post({ title: "How to register with a GP", summary: "s", body: "b", category: "GP_NHS" })).status).toBe(409);
    await post({ title: "Draft only", summary: "hidden", body: "secret draft text", category: "OTHER" });

    expect((await pub("GET", "/portal/guides/draft-only")).status).toBe(404);
    const got = await pub("GET", "/portal/guides/how-to-register-with-a-gp");
    expect(got.status).toBe(200);
    expect(got.body.published).toBeUndefined();

    const all = await pub("GET", "/portal/guides");
    expect(all.body.items.map((i: { slug: string }) => i.slug)).toEqual(["how-to-register-with-a-gp"]);
    expect(all.body.items[0].body).toBeUndefined();
    expect((await pub("GET", "/portal/guides?q=surgery")).body.total).toBe(1);
    expect((await pub("GET", "/portal/guides?q=kivabe%20dentist")).body.total).toBe(0);
    expect((await pub("GET", "/portal/guides?category=HOUSING")).body.total).toBe(0);
    expect((await pub("GET", "/portal/guides?category=NOPE")).status).toBe(400);

    // Banglish word mapped by the admin synonym table finds the guide.
    await c.prisma.searchSynonym.create({ data: { term: "daktar", expansions: ["doctor"] } });
    const { clearSynonymCache } = await import("../src/common/search.js");
    clearSynonymCache();
    expect((await pub("GET", "/portal/guides?q=daktar")).body.total).toBe(1);

    // Zone filter keeps guides for every zone and for that zone only.
    await c.call("PATCH", `/admin/portal/guides/${made.body.id}`, { admin: "ADMIN", body: { zoneSlug: "zone-2" } });
    expect((await pub("GET", "/portal/guides?zone=zone-1")).body.total).toBe(0);
    expect((await pub("GET", "/portal/guides?zone=zone-2")).body.total).toBe(1);
  });

  it("counts views and hides the counter below the floor", async () => {
    const before = (await pub("GET", "/portal/counters")).body;
    expect(before).toEqual({ guidesViewed: null, newcomersSupported: null, studentSettlements: null, mentorRequestsCompleted: null });
    const g = await c.prisma.guideArticle.findFirstOrThrow({ where: { slug: "how-to-register-with-a-gp" } });
    await c.prisma.guideArticle.update({ where: { id: g.id }, data: { viewCount: 12 } });
    expect((await pub("GET", "/portal/counters")).body.guidesViewed).toBe(12);
  });
});

describe("whatsapp reference", () => {
  it("is stable per member and topic and uses the client's sentence", async () => {
    const m = await hubMember();
    const a = await pub("POST", "/portal/ref", { cookie: m.cookie, body: { topic: "GP", label: "GP registration" } });
    expect(a.status).toBe(200);
    expect(a.body.ref).toMatch(/^#BC-PORTAL-\d{4}$/);
    expect(a.body.text).toBe(`Hi, I am contacting you via BayConnect Student & Newcomer Portal regarding GP registration. Ref: ${a.body.ref}`);
    expect((await pub("POST", "/portal/ref", { cookie: m.cookie, body: { topic: "GP" } })).body.ref).toBe(a.body.ref);
    const other = await pub("POST", "/portal/ref", { cookie: (await hubMember()).cookie, body: { topic: "GP" } });
    expect(other.body.ref).not.toBe(a.body.ref);
    expect((await pub("POST", "/portal/ref", { cookie: m.cookie, body: { topic: "BAD" } })).status).toBe(400);
  });
});

describe("bin day link", () => {
  it("links out to the council for a postcode and computes no day", async () => {
    const r = await pub("GET", "/portal/bin-link?postcode=sa1%204pe");
    expect(r.body).toMatchObject({ council: "Swansea Council", postcode: "SA1 4PE" });
    expect(r.body.url).toContain("postcode=SA1%204PE");
    expect((await pub("GET", "/portal/bin-link?postcode=nope")).status).toBe(400);
  });
});

describe("mentor and welcome pack requests", () => {
  it("validates, allows one open request, and are worked in the admin queue by hand", async () => {
    const m = await hubMember();
    const mentor = { help: ["AIRPORT_PICKUP"], area: "sa1", arrivalDate: "2026-12-01", note: "Landing at night" };
    expect((await pub("POST", "/portal/mentor-requests", { body: mentor })).status).toBe(401);
    expect((await pub("POST", "/portal/mentor-requests", { cookie: m.cookie, body: { ...mentor, help: [] } })).status).toBe(400);
    expect((await pub("POST", "/portal/mentor-requests", { cookie: m.cookie, body: { ...mentor, area: "EC1" } })).status).toBe(400);
    const ok = await pub("POST", "/portal/mentor-requests", { cookie: m.cookie, body: mentor });
    expect(ok.status).toBe(201);
    expect((await pub("POST", "/portal/mentor-requests", { cookie: m.cookie, body: mentor })).status).toBe(409);

    const pack = await pub("POST", "/portal/welcome-pack-requests", { cookie: m.cookie, body: { items: ["GROCERIES", "WINTER_CLOTHES"], householdSize: 3, area: "SA2" } });
    expect(pack.status).toBe(201);
    expect((await pub("POST", "/portal/welcome-pack-requests", { cookie: m.cookie, body: { items: ["GROCERIES"], householdSize: 0, area: "SA2" } })).status).toBe(400);

    const list = await c.call("GET", "/admin/portal/mentor-requests?status=NEW", { admin: "MODERATOR" });
    expect(list.status).toBe(200);
    const row = list.body.items.find((i: { id: string }) => i.id === ok.body.id);
    expect(row.user.email).toContain("@test.example");
    expect((await c.call("GET", "/admin/portal/mentor-requests", { admin: "VOLUNTEER" })).status).toBe(403);

    const patched = await c.call("PATCH", `/admin/portal/mentor-requests/${ok.body.id}`, { admin: "MODERATOR", body: { status: "ASSIGNED", assignedTo: "Rahim A.", adminNote: "Called" } });
    expect(patched.body).toMatchObject({ status: "ASSIGNED", assignedTo: "Rahim A." });
    const pp = await c.call("PATCH", `/admin/portal/welcome-pack-requests/${pack.body.id}`, { admin: "MODERATOR", body: { status: "COMPLETED" } });
    expect(pp.body.status).toBe("COMPLETED");
    expect((await c.call("GET", "/admin/portal/counts", { admin: "MODERATOR" })).body).toEqual({ mentor: 0, pack: 0, extra: 0 });
    const mine = await pub("GET", "/portal/mentor-requests", { cookie: m.cookie });
    expect(mine.body.items[0].status).toBe("ASSIGNED");
  });
});

describe("checklist admin", () => {
  it("adds an item on a later day and deleting it removes ticks", async () => {
    const made = await c.call("POST", "/admin/portal/checklist", { admin: "ADMIN", body: { day: 4, title: "Open a savings pot" } });
    expect(made.status).toBe(201);
    expect((await c.call("POST", "/admin/portal/checklist", { admin: "ADMIN", body: { day: 31, title: "x" } })).status).toBe(400);
    expect((await c.call("POST", "/admin/portal/checklist", { admin: "MODERATOR", body: { day: 4, title: "x" } })).status).toBe(403);
    const m = await hubMember();
    await pub("PUT", `/portal/checklist/progress/${made.body.id}`, { cookie: m.cookie, body: { done: true } });
    await c.call("PATCH", `/admin/portal/checklist/${made.body.id}`, { admin: "ADMIN", body: { active: false } });
    expect(((await pub("GET", "/portal/checklist")).body.items as { id: string }[]).some((i) => i.id === made.body.id)).toBe(false);
    expect((await c.call("DELETE", `/admin/portal/checklist/${made.body.id}`, { admin: "ADMIN" }) as { status: number }).status).toBe(200);
    expect(await c.prisma.checklistProgress.count({ where: { itemId: made.body.id } })).toBe(0);
  });
});
