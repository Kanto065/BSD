import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { boot, type Ctx } from "./helpers/pass.js";
import { rank } from "../src/modules/hub/hub.routes.js";

vi.setConfig({ testTimeout: 60_000, hookTimeout: 240_000 });

let c: Ctx;
let n = 0;
const xff = () => `10.9.${Math.floor(++n / 250)}.${n % 250}`;
const get = (url: string, cookie?: string) => c.call("GET", url, { xff: xff(), cookie });
const mods = (body: { groups: { module: string }[] }) => body.groups.map((g) => g.module);
const titles = (body: { groups: { items: { title: string }[] }[] }) => body.groups.flatMap((g) => g.items.map((i) => i.title));

beforeAll(async () => {
  c = await boot();
  const p = c.prisma;
  await c.shop("ACTIVE", { name: "Bengal Spice Halal Kitchen", description: "Halal curry house in the city centre, open every evening.", verificationStatus: "COMMUNITY_VERIFIED" });
  await c.shop(null, { name: "Neath Halal Butcher", description: "Fresh halal meat for families in Neath.", postcode: "SA11 1AA", postcodeDistrict: "SA11" });
  const owner = await c.user("Seller");
  const cat = await p.marketCategory.findFirstOrThrow({ where: { staged: false } });
  const later = new Date(Date.now() + 10 * 86_400_000);
  const listing = (title: string, over: Record<string, unknown> = {}) =>
    p.marketListing.create({
      data: { slug: title.toLowerCase().replace(/\W+/g, "-"), ownerUserId: owner.id, kind: "SELL", title, description: "Good condition, collect in Swansea.", pricePence: 2500, categoryId: cat.id, postcode: "SA1 4PE", postcodeDistrict: "SA1", whatsapp: "07700900123", status: "ACTIVE", expiresAt: later, ...over },
    });
  await listing("Halal rice cooker");
  await listing("Halal cookbook pending", { status: "PENDING" });
  await listing("Halal pans expired", { expiresAt: new Date(Date.now() - 86_400_000) });
  await listing("Free halal spices", { kind: "GIVEAWAY", pricePence: null });
  await p.guideArticle.create({ data: { slug: "halal-food-guide", category: "OTHER", title: "Halal food near Swansea University", summary: "Where to buy halal food.", body: "Shops and restaurants.", published: true } });
  await p.guideArticle.create({ data: { slug: "draft-halal", category: "OTHER", title: "Draft halal guide", summary: "x", body: "x", published: false } });
  await p.voicePost.create({ data: { authorId: owner.id, type: "QUESTION", category: "HEALTH_GP", sector: "SA1", title: "Can I register GP without proof of address?", body: "Just moved here.", status: "ACTIVE" } });
  await p.voicePost.create({ data: { authorId: owner.id, type: "QUESTION", category: "HEALTH_GP", sector: "SA1", title: "GP pending question", body: "Held.", status: "PENDING" } });
});
afterAll(async () => {
  await c?.close();
});

describe("hub search", () => {
  it("searches every module and shows only public items", async () => {
    const r = await get("/hub/search?q=halal");
    expect(r.status).toBe(200);
    expect(r.headers["cache-control"]).toBe("no-store");
    expect(mods(r.body)).toEqual(expect.arrayContaining(["directory", "market", "guides"]));
    const t = titles(r.body);
    expect(t).toEqual(expect.arrayContaining(["Bengal Spice Halal Kitchen", "Halal rice cooker", "Halal food near Swansea University"]));
    expect(t).not.toContain("Halal cookbook pending");
    expect(t).not.toContain("Halal pans expired");
    expect(t).not.toContain("Draft halal guide");
    const gp = await get("/hub/search?q=GP%20address");
    expect(titles(gp.body)).toContain("Can I register GP without proof of address?");
    expect(titles(gp.body)).not.toContain("GP pending question");
  });

  it("uses the admin synonym table", async () => {
    await c.prisma.searchSynonym.create({ data: { term: "khabar", expansions: ["halal"] } });
    const { clearSynonymCache } = await import("../src/common/search.js");
    clearSynonymCache();
    const r = await get("/hub/search?q=khabar&modules=directory");
    expect(titles(r.body)).toContain("Bengal Spice Halal Kitchen");
    expect(r.body.expanded[0].term).toBe("khabar");
  });

  it("filters by district, zone, near me, verified and free", async () => {
    const sa11 = await get("/hub/search?q=halal&district=SA11");
    expect(titles(sa11.body)).toContain("Neath Halal Butcher");
    expect(titles(sa11.body)).not.toContain("Bengal Spice Halal Kitchen");
    expect(titles(sa11.body)).toContain("Halal food near Swansea University"); // general guide, every zone
    const z2 = await get("/hub/search?q=halal&zone=zone-2&modules=directory");
    expect(titles(z2.body)).toEqual(["Neath Halal Butcher"]);
    const near = await get("/hub/search?q=halal&near=SA1&modules=directory");
    expect(titles(near.body)).toEqual(["Bengal Spice Halal Kitchen"]);
    const verified = await get("/hub/search?q=halal&verified=1");
    expect(mods(verified.body)).toEqual(["directory", "pass"]);
    expect(new Set(titles(verified.body))).toEqual(new Set(["Bengal Spice Halal Kitchen"]));
    const free = await get("/hub/search?q=halal&free=1");
    expect(titles(free.body)).toEqual(["Free halal spices"]);
    const pass = await get("/hub/search?modules=pass");
    expect(titles(pass.body)).toEqual(["Bengal Spice Halal Kitchen"]);
  });

  it("lists the latest items in an area when there is no search text", async () => {
    const r = await get("/hub/search?district=SA1&modules=market,voice&limit=2");
    expect(r.body.groups.find((g: { module: string }) => g.module === "market").items).toHaveLength(2);
    expect(titles(r.body)).toContain("Can I register GP without proof of address?");
  });

  it("rejects bad filters and wildcard only text", async () => {
    expect((await get("/hub/search?zone=zone-9")).status).toBe(400);
    expect((await get("/hub/search?limit=99")).status).toBe(400);
    expect((await get("/hub/search?q=%25%25")).body.groups).toEqual([]);
  });

  it("ranks rows with more matching words first and keeps ties in order", () => {
    expect(rank(["gp", "gp registration help", "registration"], ["gp", "registration"], (s) => s)).toEqual(["gp registration help", "gp", "registration"]);
  });
});

describe("hub stats", () => {
  it("returns real counts with a cache header", async () => {
    const r = await get("/hub/stats");
    expect(r.status).toBe(200);
    expect(r.headers["cache-control"]).toBe("public, max-age=300");
    expect(r.body.businesses).toBe(2);
    expect(r.body.housing).toBe(0);
    expect(typeof r.body.members).toBe("number");
    expect(Object.keys(r.body).sort()).toEqual(["businesses", "carePacks", "housing", "jobs", "members", "passHolders", "volunteerHours"]);
  });
});

describe("onboarding card", () => {
  it("stores the answers once, accepts a skip and checks the sector", async () => {
    const m = await c.user();
    const me = await get("/auth/me", m.cookie);
    expect(me.body.user.onboarding).toEqual({ role: null, sector: null, need: null, done: false });
    const patch = (body: object) => c.call("PATCH", "/auth/me/onboarding", { cookie: m.cookie, body, xff: xff() });
    expect((await patch({ role: "STUDENT", sector: "SA40", need: "JOBS" })).status).toBe(400);
    expect((await patch({ role: "ROBOT", sector: "SA1", need: "JOBS" })).status).toBe(400);
    const ok = await patch({ role: "STUDENT", sector: "sa2", need: "JOBS" });
    expect(ok.status).toBe(200);
    expect(ok.body.user.onboarding).toEqual({ role: "STUDENT", sector: "SA2", need: "JOBS", done: true });
    const other = await c.user();
    const skip = await c.call("PATCH", "/auth/me/onboarding", { cookie: other.cookie, body: { skip: true }, xff: xff() });
    expect(skip.body.user.onboarding).toEqual({ role: null, sector: null, need: null, done: true });
    expect((await c.call("PATCH", "/auth/me/onboarding", { body: { skip: true }, xff: xff() })).status).toBe(401);
  });
});
