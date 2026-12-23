import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { boot, type Ctx } from "./helpers/pass.js";
import { makeMember } from "./helpers/market.js";

// Gaps of client documents 8, 9 and 10 (migration 42).
vi.setConfig({ testTimeout: 60_000, hookTimeout: 240_000 });

type M = { id: string; cookie: string };
let c: Ctx;
let boss: M, ann: M, bob: M, out: M;
let employerId = "";
const hub = (label: string) => makeMember(c.prisma, `gap-${label}`, "HUB" as never);
const H = 3_600_000;

beforeAll(async () => {
  c = await boot();
  [boss, ann, bob, out] = (await Promise.all(["boss", "ann", "bob", "out"].map(hub))) as [M, M, M, M];
  employerId = (await c.prisma.employerProfile.create({ data: { userId: boss.id, businessName: "Premier Test Store", whatsapp: "07700900123", postcode: "SA1 4PE", postcodeDistrict: "SA1" } })).id;
});
afterAll(async () => { await c?.close(); });

const job = (over: object = {}) => c.prisma.job.create({
  data: { employerId, title: "Retail Assistant", description: "x".repeat(30), track: "STUDENT_PART_TIME", category: "retail-dining", payPence: 1300, ageBand: "21_PLUS", hoursPerWeek: 12, shiftText: "Weekend evenings", postcode: "SA1 4PE", postcodeDistrict: "SA1", visaSafe: true, expiresAt: new Date(Date.now() + 86400_000), ...over },
});

describe("jobs", () => {
  it("filters by radius and suggests jobs, employers and courses", async () => {
    const near = await job();
    await job({ title: "Retail Lead", postcodeDistrict: "SA31" });
    const ids = (await c.call("GET", "/jobs?from=SA1&miles=5")).body.items.map((i: { id: string }) => i.id);
    expect(ids).toEqual([near.id]);
    await c.prisma.trainingCourse.create({ data: { title: "Retail NVQ", provider: "College", summary: "s", eligibility: "e", category: "other", applyUrl: "https://example.com", published: true } });
    const s = (await c.call("GET", "/jobs/suggest?q=reta")).body;
    expect(s.items).toHaveLength(2);
    expect(s.categories.map((x: { note: string }) => x.note)).toEqual(["Course"]);
    expect((await c.call("GET", "/jobs/suggest?q=premier")).body.categories[0]).toMatchObject({ name: "Premier Test Store", note: "Employer" });
    expect((await c.call("GET", "/jobs/suggest?q=r")).status).toBe(400);
  });

  it("ticks the journey only from what the member did", async () => {
    const m = await hub("journey");
    expect((await c.call("GET", "/jobs/me", m)).body).toMatchObject({ journey: [false, false, false, false, false, false], cvScore: null, shareCodeReady: false });
    const j = await job();
    await c.call("PUT", "/jobs/cv", { ...m, body: { fullName: "Test Member" } });
    await c.call("PUT", "/jobs/vault", { ...m, body: { shareCode: "W12345678" } });
    await c.call("POST", `/jobs/${j.id}/apply`, { ...m, body: {} });
    expect((await c.call("GET", "/jobs/me", m)).body).toMatchObject({ journey: [true, true, true, true, false, false], cvScore: 10, shareCodeReady: true, niReady: false });
  });

  it("keeps a swap between registered staff and needs the manager's approval", async () => {
    const code = (await c.call("POST", "/jobs/staff/code", boss)).body.staffCode;
    expect((await c.call("POST", "/jobs/staff/code", ann)).status).toBe(409);
    const shift = { employerId, shiftAt: new Date(Date.now() + 48 * H).toISOString(), shiftText: "Sunday 8 AM to 2 PM", wish: "Looking for Saturday evening." };
    expect((await c.call("POST", "/jobs/swaps", { ...ann, body: shift })).status).toBe(403);
    expect((await c.call("POST", "/jobs/staff/join", { ...ann, body: { code: "STAFF-NOPE" } })).status).toBe(404);
    for (const m of [ann, bob]) expect((await c.call("POST", "/jobs/staff/join", { ...m, body: { code: code.toLowerCase() } })).status).toBe(200);
    expect((await c.call("GET", "/jobs/staff", ann)).body.items[0]).not.toHaveProperty("staffCode");
    const id = (await c.call("POST", "/jobs/swaps", { ...ann, body: shift })).body.id;
    expect((await c.call("GET", "/jobs/swaps")).status).toBe(401);
    expect((await c.call("GET", "/jobs/swaps", out)).body.items).toEqual([]);
    expect((await c.call("GET", "/jobs/swaps", bob)).body.items[0]).toMatchObject({ id, mine: false, workplace: "Premier Test Store", offers: [] });
    expect((await c.call("POST", `/jobs/swaps/${id}/offer`, { ...out, body: { managerApproved: true } })).status).toBe(404);
    expect((await c.call("POST", `/jobs/swaps/${id}/offer`, { ...bob, body: { managerApproved: false } })).status).toBe(400);
    const chatId = (await c.call("POST", `/jobs/swaps/${id}/offer`, { ...bob, body: { managerApproved: true } })).body.chatId;
    expect((await c.call("POST", `/jobs/chats/${chatId}`, { ...bob, body: { body: "Happy to swap" } })).status).toBe(201);
    expect((await c.call("GET", `/jobs/chats/${chatId}`, ann)).body.items).toMatchObject([{ body: "Happy to swap", mine: false }]);
    expect((await c.call("GET", `/jobs/chats/${chatId}`, out)).status).toBe(404);
    expect((await c.call("POST", `/jobs/swaps/${id}/accept`, { ...bob, body: { chatId } })).status).toBe(404);
    expect((await c.call("POST", `/jobs/swaps/${id}/accept`, { ...ann, body: { chatId } })).status).toBe(200);
    expect((await c.call("GET", "/jobs/swaps", bob)).body.items).toEqual([]);
  });

  it("saves a cover request, opens a relay chat and reports the student lock before applying", async () => {
    const cover = await c.prisma.jobCover.create({ data: { employerId, title: "Kitchen Hand", note: "Staff sick tonight", payPence: 1300, startsAt: new Date(Date.now() + H), hours: 6, postcodeDistrict: "SA1", expiresAt: new Date(Date.now() + 86400_000) } });
    expect((await c.call("GET", "/jobs/cover")).body.items[0]).toMatchObject({ hours: 6, rightToWork: true });
    await c.call("POST", `/jobs/cover/${cover.id}/save`, bob);
    await c.call("POST", `/jobs/cover/${cover.id}/apply`, bob);
    expect((await c.call("GET", "/jobs/cover/state", bob)).body).toEqual({ saved: [cover.id], applied: [cover.id], locked: false });
    const { chatId } = (await c.call("POST", `/jobs/cover/${cover.id}/chat`, bob)).body;
    expect((await c.call("POST", `/jobs/cover/${cover.id}/chat`, bob)).body.chatId).toBe(chatId);
    expect((await c.call("GET", `/jobs/chats/${chatId}`, boss)).status).toBe(200);
    const mine = (await c.call("GET", "/jobs/cover/mine", boss)).body.items[0];
    expect(mine.people).toEqual([{ name: "Member gap-bob", student: false, shareCodeReady: false }]);
  });
});

describe("community voice", () => {
  const vpost = (authorId: string, over: object = {}) => c.prisma.voicePost.create({ data: { authorId, type: "QUESTION", category: "HOUSING", sector: "SA1", title: "How do I check a deposit?", body: "Question body here", status: "ACTIVE", ...over } as never });

  it("counts views once per call, credits a best solution as hours and shows the badge", async () => {
    const helper = await hub("helper");
    const q = await vpost(ann.id);
    await c.call("POST", `/voice/posts/${q.ref}/view`);
    await c.prisma.volLog.create({ data: { userId: helper.id, status: "APPROVED", source: "MANUAL", minutes: 580 } as never });
    const a = await c.prisma.voiceAnswer.create({ data: { postId: q.id, authorId: helper.id, body: "Use a scheme" } });
    expect((await c.call("POST", `/voice/posts/${q.ref}/best`, { ...ann, body: { answerId: a.id } })).status).toBe(200);
    // 580 minutes + 50 credits (30 minutes) passes 10 hours, so Bronze is issued there and then.
    expect(await c.prisma.volReference.findFirst({ where: { userId: helper.id } })).toMatchObject({ tier: "BRONZE", minutes: 610 });
    await vpost(helper.id, { title: "Helper asks something" });
    await vpost(helper.id, { title: "Helper asks quietly", anonymous: true });
    const items = (await c.call("GET", "/voice/posts")).body.items as { title: string; views: number; solved: boolean; author: { badges: string[] } | null }[];
    const by = (t: string) => items.find((i) => i.title === t)!;
    expect(by("How do I check a deposit?")).toMatchObject({ views: 1, solved: true });
    expect(by("Helper asks something").author!.badges).toEqual(["Housing Contributor", "Community Volunteer"]);
    expect(by("Helper asks quietly").author).toBeNull();
    expect(JSON.stringify(items)).not.toContain(helper.id);
  });

  it("turns a thread into an unpublished guide and an idea into a closed opportunity", async () => {
    const q = await vpost(ann.id, { anonymous: true, title: "Registering with a GP", category: "HEALTH_GP" });
    await c.prisma.voiceAnswer.create({ data: { postId: q.id, authorId: bob.id, body: "Call the surgery." } });
    const r = await c.call("POST", `/admin/voice/posts/${q.id}/convert`, { admin: "MODERATOR" });
    const g = await c.prisma.guideArticle.findUniqueOrThrow({ where: { id: r.body.guideId } });
    expect(g).toMatchObject({ published: false, category: "GP_NHS", title: "Registering with a GP" });
    expect(g.body).toContain("Call the surgery.");
    expect(JSON.stringify(g)).not.toContain("gap-ann");
    const idea = await vpost(ann.id, { type: "IDEA", title: "Beach clean every month" });
    expect((await c.call("POST", `/admin/voice/ideas/${idea.id}/draft`, { admin: "MODERATOR", body: { target: "EVENTS" } })).body.href).toBe(`/events/new?idea=${idea.ref}`);
    for (let i = 0; i < 2; i++) await c.call("POST", `/admin/voice/ideas/${idea.id}/draft`, { admin: "MODERATOR", body: { target: "IMPACT" } });
    expect(await c.prisma.volOpportunity.findMany({ where: { title: "Beach clean every month" }, select: { open: true } })).toEqual([{ open: false }]);
  });

  it("alerts neighbours once about a lost document, and reads SA14 to SA34 as a range", async () => {
    const lost = await vpost(ann.id, { type: "LOST", title: "Lost BRP near the station", status: "PENDING" });
    await c.call("POST", `/admin/voice/posts/${lost.id}/approve`, { admin: "MODERATOR" });
    await c.prisma.voicePost.update({ where: { id: lost.id }, data: { status: "PENDING" } });
    await c.call("POST", `/admin/voice/posts/${lost.id}/approve`, { admin: "MODERATOR" });
    const where = { href: `/community-voice/q/${lost.ref}` };
    expect(await c.prisma.notification.count({ where: { ...where, userId: bob.id } })).toBe(1);
    expect(await c.prisma.notification.count({ where: { ...where, userId: ann.id } })).toBe(0);
    await vpost(bob.id, { type: "HELP", sector: "SA15", title: "Help in Llanelli please" });
    const titles = async (s: string) => (await c.call("GET", `/voice/feed?sector=${s}`)).body.help.map((h: { title: string }) => h.title);
    expect(await titles("SA14-SA34")).toEqual(["Help in Llanelli please"]);
    expect(await titles("SA1")).toEqual([]);
  });
});

describe("events", () => {
  it("checks a volunteer in from the organiser's rotating QR, once", async () => {
    const e = await c.prisma.event.create({
      data: { ref: "BC-EVT-2026-4242", organiserId: boss.id, title: "Community fair", description: "x".repeat(30), category: "COMMUNITY", startsAt: new Date(Date.now() + H), venueName: "Hall", postcode: "SA1 4PE", postcodeDistrict: "SA1", capacity: 50, organiserName: "Boss", organiserWhatsapp: "07700900123", status: "PUBLISHED", volunteerRoles: { create: { title: "Steward", slots: 2, minutes: 120 } } } as never,
      include: { volunteerRoles: true },
    });
    expect((await c.call("GET", "/events")).body.items[0]).toMatchObject({ ref: e.ref, volunteerCredits: true });
    expect((await c.call("GET", `/events/${e.id}/volunteer-qr`, bob)).status).toBe(404);
    const { token } = (await c.call("GET", `/events/${e.id}/volunteer-qr`, boss)).body;
    expect((await c.call("POST", "/events/volunteer/scan", { ...bob, body: { token } })).status).toBe(409);
    await c.call("POST", `/events/volunteer-roles/${(e as unknown as { volunteerRoles: { id: string }[] }).volunteerRoles[0]!.id}/signup`, bob);
    expect((await c.call("POST", "/events/volunteer/scan", { ...bob, body: { token: `${token}x` } })).status).toBe(400);
    expect((await c.call("POST", "/events/volunteer/scan", { ...bob, body: { token } })).body).toMatchObject({ result: "checked_in", role: "Steward", credits: 200 });
    expect((await c.call("POST", "/events/volunteer/scan", { ...bob, body: { token } })).body).toEqual({ result: "already" });
    expect((await c.call("GET", "/impact/me", bob)).body.minutes).toBe(120);
  });
});
