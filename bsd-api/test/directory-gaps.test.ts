import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { boot, type Ctx } from "./helpers/pass.js";
import { socialUrl } from "../src/common/listing-attrs.js";
import { expireStudentBadges } from "../src/common/proof-purge.js";

vi.setConfig({ testTimeout: 60_000, hookTimeout: 240_000 });

// Directory and Pass documents: search filters and sort, suggestions, related and branches, listing attributes, the
// activity line, the trust counter, the Volunteer badge and the yearly student renewal.

let c: Ctx;
beforeAll(async () => {
  c = await boot();
});
afterAll(async () => {
  await c?.close();
});

const names = (r: { body: { items: { name: string }[] } }) => r.body.items.map((i) => i.name);

describe("social addresses", () => {
  it("accepts a handle or an address on the network's own site and nothing else", () => {
    expect(socialUrl("facebook", "@bengalspice")).toBe("https://www.facebook.com/bengalspice");
    expect(socialUrl("tiktok", "shop")).toBe("https://www.tiktok.com/@shop");
    expect(socialUrl("instagram", "https://www.instagram.com/shop/?igsh=abc")).toBe("https://www.instagram.com/shop");
    expect(socialUrl("facebook", "m.facebook.com/profile.php?id=123")).toBe("https://www.facebook.com/profile.php?id=123");
    for (const bad of ["https://evil.example/facebook.com", "https://facebook.com.evil.example/x", "javascript:alert(1)", "facebook.com", "a b", "x/y"]) expect(socialUrl("facebook", bad)).toBeNull();
  });
});

describe("search filters, sort and suggestions", () => {
  it("filters by district, trust badge, offer and payment, and sorts", async () => {
    const day = 86_400_000;
    await c.shop(null, { name: "Zed Verified", verificationStatus: "COMMUNITY_VERIFIED", reviewedAt: new Date(Date.now() - 60 * day) });
    await c.shop("ACTIVE", { name: "Alpha New", reviewedAt: new Date(), postcodeDistrict: "SA5", paymentMethods: ["Cash"] });
    await c.shop("PAUSED", { name: "Mid Paused", reviewedAt: new Date(Date.now() - 5 * day) });
    const s = async (qs: string) => c.call("GET", `/businesses/search?${qs}`);

    expect(names(await s(""))[0]).toBe("Zed Verified");
    expect(names(await s("sort=az"))[0]).toBe("Alpha New");
    expect(names(await s("sort=newest"))).toEqual(["Alpha New", "Mid Paused", "Zed Verified"]);
    expect(names(await s("district=sa5"))).toEqual(["Alpha New"]);
    expect(names(await s("verified=1"))).toEqual(["Zed Verified"]);
    expect(names(await s("offer=1"))).toEqual(["Alpha New"]);
    expect(names(await s("offer=student"))).toEqual([]);
    expect(names(await s("payment=Cash"))).toEqual(["Alpha New"]);
    expect((await s("district=CF1")).status).toBe(400);

    const r = await s("sort=newest");
    expect(r.body.items.map((i: { recentlyAdded: boolean }) => i.recentlyAdded)).toEqual([true, true, false]);
    expect(r.raw).not.toContain("reviewedAt");
  });

  it("suggests public listings and categories only", async () => {
    await c.shop(null, { name: "Alphabet Pending", status: "PENDING" });
    const r = await c.call("GET", "/businesses/suggest?q=alpha");
    expect(r.body.businesses.map((b: { name: string }) => b.name)).toEqual(["Alpha New"]);
    expect(Object.keys(r.body.businesses[0]).sort()).toEqual(["area", "category", "name", "slug"]);
    expect((await c.call("GET", "/businesses/suggest?q=restaurant")).body.categories.length).toBeGreaterThan(0);
    expect((await c.call("GET", "/businesses/suggest?q=a")).status).toBe(400);
  });
});

describe("listing attributes, branches and related", () => {
  it("lets the owner set them and shows them on the public page", async () => {
    const main = await c.shop(null, { name: "Main Shop" });
    const branch = await c.shop(null, { name: "Second Shop", ownerUserId: main.owner.id });
    const other = await c.shop(null, { name: "Someone Else" });
    const patch = (id: string, body: object) => c.call("PATCH", `/auth/listings/${id}`, { cookie: main.owner.cookie, body });

    const ok = await patch(branch.biz.id, { amenities: ["Parking"], paymentMethods: ["Card"], facebook: "@second", instagram: "", branchOf: main.biz.id });
    expect(ok.status).toBe(200);
    expect(ok.body.listing.branchOf).toBe(main.biz.id);
    expect((await patch(branch.biz.id, { facebook: "https://evil.example/x" })).status).toBe(400);
    expect((await patch(branch.biz.id, { branchOf: other.biz.id })).status).toBe(400); // not the member's own
    expect((await patch(main.biz.id, { branchOf: branch.biz.id })).status).toBe(400); // a main listing with branches
    expect((await patch(main.biz.id, { branchOf: main.biz.id })).status).toBe(400);

    const pub = await c.call("GET", `/businesses/${branch.biz.slug}`);
    expect(pub.body).toMatchObject({ amenities: ["Parking"], paymentMethods: ["Card"], socials: { facebook: "https://www.facebook.com/second", instagram: null } });
    expect(pub.body.branches).toEqual([{ slug: main.biz.slug, name: "Main Shop", area: "SA1" }]);
    const rel = pub.body.related.map((x: { slug: string }) => x.slug);
    expect(rel).toHaveLength(4);
    expect(rel).not.toContain(branch.biz.slug);
    expect(rel).not.toContain(main.biz.slug);
    expect(pub.raw).not.toContain(main.biz.id);
    expect((await c.call("GET", `/businesses/${main.biz.slug}`)).body.branches.map((b: { name: string }) => b.name)).toEqual(["Second Shop"]);
  });
});

describe("activity, counters and badges", () => {
  it("gives a district only when five members saved there, and no personal data", async () => {
    const s = await c.shop();
    const members: Awaited<ReturnType<Ctx["holder"]>>[] = [];
    const save = async () => {
      const m = await c.holder();
      members.push(m);
      const card = await c.prisma.privilegeCard.findUniqueOrThrow({ where: { userId: m.id } });
      await c.prisma.privilegeRedemption.create({ data: { cardId: card.id, offerId: s.offer!.id, businessId: s.biz.id, scannedByUserId: s.owner.id, method: "QR", confirmedAt: new Date(), billPence: 8500, savingPence: 850 } });
    };
    const savings = async () => {
      const r = await c.call("GET", "/pass/activity");
      return { raw: r.raw, items: r.body.items.filter((i: { kind: string }) => i.kind === "saving") };
    };
    for (let i = 0; i < 4; i++) await save();
    expect((await savings()).items[0]).toEqual({ kind: "saving", shop: s.biz.name, pence: 850, area: null });
    await save();
    const after = await savings();
    expect(after.items[0].area).toBe("SA1");
    for (const m of members) expect(after.raw).not.toContain(m.name);
    // Five confirmed discounts this week also make the offer popular on the partner list.
    const partners = (await c.call("GET", "/pass/partners?pageSize=50")).body.items as { slug: string; popular: boolean }[];
    expect(partners.find((p) => p.slug === s.biz.slug)!.popular).toBe(true);
    expect(partners.filter((p) => p.popular)).toHaveLength(1);
  });

  it("counts only live offers of public listings", async () => {
    const before = (await c.call("GET", "/pass/stats")).body.partners;
    await c.shop("ACTIVE", { status: "REMOVED" });
    await c.shop("PENDING");
    await c.shop("ACTIVE");
    expect((await c.call("GET", "/pass/stats")).body.partners).toBe(before + 1);
  });

  it("shows VOLUNTEER from ten approved hours, and STUDENT wins", async () => {
    const h = await c.holder();
    const badge = async () => (await c.call("GET", "/pass/me", { cookie: h.cookie })).body.badge;
    await c.prisma.volLog.create({ data: { userId: h.id, status: "APPROVED", minutes: 599 } });
    expect(await badge()).toBe("MEMBER");
    await c.prisma.volLog.create({ data: { userId: h.id, status: "APPROVED", minutes: 1 } });
    expect(await badge()).toBe("VOLUNTEER");
    await c.prisma.userBadge.create({ data: { userId: h.id, badge: "STUDENT" } });
    expect(await badge()).toBe("STUDENT");
  });

  it("ends student status after twelve months and leaves other badges", async () => {
    const [a, b] = [await c.user(), await c.user()];
    const old = new Date(Date.now() - 370 * 86_400_000);
    await c.prisma.userBadge.createMany({ data: [{ userId: a.id, badge: "STUDENT", createdAt: old }, { userId: a.id, badge: "VOLUNTEER", createdAt: old }, { userId: b.id, badge: "STUDENT" }] });
    expect(await expireStudentBadges(c.prisma)).toBe(1);
    expect((await c.prisma.userBadge.findMany({ where: { userId: a.id } })).map((x) => x.badge)).toEqual(["VOLUNTEER"]);
    expect(await c.prisma.userBadge.count({ where: { userId: b.id } })).toBe(1);
  });
});
