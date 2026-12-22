import { randomBytes } from "node:crypto";
import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { sanitizeText } from "../../common/sanitize.js";
import { notify } from "../../common/notify.js";
import { DISTRICT_CENTRES } from "../../common/geo.js";
import { fieldRules } from "../businesses/businesses.submit.js";
import { idParams, invalid } from "../admin/admin.service.js";

// Roommate Matchmaker and the stored sublet consent. Registered inside housing.routes.ts, so paths are /housing/...
// Roommate profiles are for signed-in hub members only. A WhatsApp number is shared, both ways, only after the other
// person accepts. A consent form is reached by one private link per party and only that link can confirm it.

export const TRAITS = ["QUIET_STUDY", "HALAL_FOOD", "CLEANLINESS", "FEMALE_ONLY"] as const;
export const MAX_ROOMMATE_REQUESTS_PER_DAY = 5;
export const MAX_CONSENTS = 10;
const DAY = 24 * 60 * 60_000;

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date.").refine((v) => !Number.isNaN(Date.parse(v)), "Enter a real date.");
const profileBody = z.object({
  traits: z.array(z.enum(TRAITS)).max(TRAITS.length).transform((t) => [...new Set(t)]),
  district: z.string().trim().toUpperCase().refine((d) => d in DISTRICT_CENTRES, "Choose an area from the list."),
  budgetPcm: z.number().int().min(50).max(5000).nullable(),
  moveIn: isoDate.nullable(),
  about: z.string().trim().min(20, "Write at least 20 characters about yourself.").max(500, "Keep this under 500 characters."),
  whatsapp: fieldRules.phone,
  active: z.boolean(),
}).strict();
const listQuery = z.object({ trait: z.enum(TRAITS).optional(), district: z.string().trim().toUpperCase().max(4).optional() });
const requestBody = z.object({ body: z.string().trim().min(5, "Write at least 5 characters.").max(500) }).strict();
const decideBody = z.object({ decision: z.enum(["approve", "decline"]) }).strict();

const name = z.string().trim().min(2, "Enter this.").max(120);
const consentBody = z.object({
  landlord: name, tenant: name, subtenant: name, address: z.string().trim().min(5, "Enter the address.").max(200),
  from: isoDate, to: isoDate, rentPcm: z.number().int().min(0).max(1_000_000), deposit: z.number().int().min(0).max(2_000_000), // pence
}).strict().refine((v) => v.to >= v.from, { path: ["to"], message: "The end date must be after the start date." });
const tokenParams = z.object({ token: z.string().regex(/^[a-f0-9]{48}$/) });

const first = (n: string) => n.trim().split(/\s+/)[0] ?? "";
const consentSelect = { landlord: true, tenant: true, subtenant: true, address: true, fromDate: true, toDate: true, rentPcmPence: true, depositPence: true, landlordConfirmedAt: true, subtenantConfirmedAt: true, createdAt: true } as const;

const housingCommunity: FastifyPluginAsync = async (app) => {
  const db = app.prisma;
  const member = { preHandler: app.requireModule("HUB") };
  const nf = (reply: { code: (n: number) => { send: (b: object) => unknown } }) => reply.code(404).send({ error: "Not found." });

  // ---- roommates ----

  app.get("/roommates/me", member, async (req) => {
    const p = await db.roommateProfile.findUnique({ where: { userId: req.user!.id } });
    if (!p) return { profile: null, received: [], sent: [] };
    const other = { select: { traits: true, district: true, whatsapp: true, user: { select: { name: true } } } };
    const [received, sent] = await Promise.all([
      db.roommateRequest.findMany({ where: { toId: p.id, from: { user: { deletedAt: null } } }, orderBy: { createdAt: "desc" }, take: 50, include: { from: other } }),
      db.roommateRequest.findMany({ where: { fromId: p.id, to: { user: { deletedAt: null } } }, orderBy: { createdAt: "desc" }, take: 50, include: { to: other } }),
    ]);
    const row = (r: { id: string; body: string; status: string; createdAt: Date }, o: (typeof received)[number]["from"]) => ({
      id: r.id, body: r.body, status: r.status, createdAt: r.createdAt, firstName: first(o.user.name), district: o.district, traits: o.traits,
      whatsapp: r.status === "APPROVED" ? o.whatsapp : null,
    });
    const { userId: _u, id: _i, ...profile } = p;
    return { profile, received: received.map((r) => row(r, r.from)), sent: sent.map((r) => row(r, r.to)) };
  });

  app.put("/roommates/me", { ...member, config: { rateLimit: { max: 30, timeWindow: "1 hour" } } }, async (req, reply) => {
    const b = profileBody.safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    const { budgetPcm, moveIn, about, ...rest } = b.data;
    const data = { ...rest, about: sanitizeText(about), budgetPcmPence: budgetPcm === null ? null : budgetPcm * 100, moveIn: moveIn ? new Date(`${moveIn}T00:00:00.000Z`) : null };
    await db.roommateProfile.upsert({ where: { userId: req.user!.id }, create: { userId: req.user!.id, ...data }, update: data });
    return { ok: true };
  });

  app.delete("/roommates/me", member, async (req) => {
    await db.roommateProfile.deleteMany({ where: { userId: req.user!.id } });
    return { ok: true };
  });

  // Best match first: shared preferences, then the same area. ponytail: ranks the newest 200 in memory.
  app.get("/roommates", member, async (req, reply) => {
    const q = listQuery.safeParse(req.query);
    if (!q.success) return invalid(reply, q.error);
    const [mine, rows] = await Promise.all([
      db.roommateProfile.findUnique({ where: { userId: req.user!.id }, select: { traits: true, district: true } }),
      db.roommateProfile.findMany({
        where: { active: true, userId: { not: req.user!.id }, user: { deletedAt: null }, ...(q.data.trait ? { traits: { has: q.data.trait } } : {}), ...(q.data.district ? { district: q.data.district } : {}) },
        orderBy: { updatedAt: "desc" }, take: 200, include: { user: { select: { name: true } } },
      }),
    ]);
    const items = rows.map((r) => ({
      id: r.id, firstName: first(r.user.name), traits: r.traits, district: r.district, budgetPcmPence: r.budgetPcmPence, moveIn: r.moveIn, about: r.about,
      shared: mine ? r.traits.filter((t) => mine.traits.includes(t)).length : 0, sameArea: mine?.district === r.district,
    }));
    items.sort((a, b) => b.shared - a.shared || Number(b.sameArea) - Number(a.sameArea));
    return { items: items.slice(0, 48), hasProfile: mine !== null };
  });

  app.post("/roommates/:id/requests", { ...member, config: { rateLimit: { max: 20, timeWindow: "1 hour" } } }, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const to = p.success ? await db.roommateProfile.findFirst({ where: { id: p.data.id, active: true, user: { deletedAt: null } }, select: { id: true, userId: true } }) : null;
    if (!to || to.userId === req.user!.id) return nf(reply);
    const b = requestBody.safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    const from = await db.roommateProfile.findUnique({ where: { userId: req.user!.id }, select: { id: true } });
    if (!from) return reply.code(409).send({ error: "Create your roommate profile first, so the other person can see who is asking." });
    if (await db.roommateRequest.findUnique({ where: { fromId_toId: { fromId: from.id, toId: to.id } }, select: { id: true } })) return reply.code(409).send({ error: "You already asked this person." });
    if ((await db.roommateRequest.count({ where: { fromId: from.id, createdAt: { gte: new Date(Date.now() - DAY) } } })) >= MAX_ROOMMATE_REQUESTS_PER_DAY) {
      return reply.code(429).send({ error: `You can send up to ${MAX_ROOMMATE_REQUESTS_PER_DAY} requests a day. Please try again tomorrow.` });
    }
    await db.roommateRequest.create({ data: { fromId: from.id, toId: to.id, body: sanitizeText(b.data.body) } });
    await notify(db, to.userId, { group: "HOUSING_MARKET", title: "New roommate request", body: "Someone would like to share a home with you.", href: "/housing/roommates" }, req.log);
    return reply.code(201).send({ ok: true });
  });

  app.post("/roommates/requests/:id/decide", member, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const b = decideBody.safeParse(req.body);
    const r = p.success ? await db.roommateRequest.findFirst({ where: { id: p.data.id, to: { userId: req.user!.id } }, select: { id: true, status: true, from: { select: { userId: true } } } }) : null;
    if (!r) return nf(reply);
    if (!b.success) return invalid(reply, b.error);
    if (r.status !== "PENDING") return reply.code(409).send({ error: "You already answered this request." });
    await db.roommateRequest.update({ where: { id: r.id }, data: { status: b.data.decision === "approve" ? "APPROVED" : "DECLINED" } });
    if (b.data.decision === "approve") await notify(db, r.from.userId, { group: "HOUSING_MARKET", title: "Roommate request accepted", body: "You can now see each other's WhatsApp number.", href: "/housing/roommates" }, req.log);
    return { ok: true };
  });

  // ---- sublet consent ----

  app.get("/consents", member, async (req) => ({
    items: await db.subletConsent.findMany({ where: { userId: req.user!.id }, orderBy: { createdAt: "desc" }, select: { id: true, landlordToken: true, subtenantToken: true, ...consentSelect } }),
  }));

  app.post("/consents", { ...member, config: { rateLimit: { max: 20, timeWindow: "1 hour" } } }, async (req, reply) => {
    const b = consentBody.safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    if ((await db.subletConsent.count({ where: { userId: req.user!.id } })) >= MAX_CONSENTS) return reply.code(409).send({ error: `You can keep up to ${MAX_CONSENTS} forms. Delete an old one first.` });
    const d = b.data;
    const row = await db.subletConsent.create({
      data: {
        userId: req.user!.id, landlord: sanitizeText(d.landlord), tenant: sanitizeText(d.tenant), subtenant: sanitizeText(d.subtenant), address: sanitizeText(d.address),
        fromDate: d.from, toDate: d.to, rentPcmPence: d.rentPcm, depositPence: d.deposit,
        landlordToken: randomBytes(24).toString("hex"), subtenantToken: randomBytes(24).toString("hex"),
      },
      select: { id: true, landlordToken: true, subtenantToken: true, ...consentSelect },
    });
    return reply.code(201).send({ ok: true, consent: row });
  });

  app.delete("/consents/:id", member, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const r = p.success ? await db.subletConsent.deleteMany({ where: { id: p.data.id, userId: req.user!.id } }) : { count: 0 };
    return r.count ? { ok: true } : nf(reply);
  });

  const byToken = async (params: unknown) => {
    const p = tokenParams.safeParse(params);
    if (!p.success) return null;
    const row = await db.subletConsent.findFirst({ where: { OR: [{ landlordToken: p.data.token }, { subtenantToken: p.data.token }], user: { deletedAt: null } }, select: { id: true, landlordToken: true, ...consentSelect } });
    if (!row) return null;
    const { id, landlordToken, ...form } = row;
    return { id, role: landlordToken === p.data.token ? ("landlord" as const) : ("subtenant" as const), form };
  };
  const linkLimit = { config: { rateLimit: { max: 30, timeWindow: "1 minute" } } };

  app.get("/consent-links/:token", linkLimit, async (req, reply) => {
    const c = await byToken(req.params);
    return c ? { role: c.role, form: c.form } : nf(reply);
  });

  // Confirming twice keeps the first time.
  app.post("/consent-links/:token/confirm", linkLimit, async (req, reply) => {
    const c = await byToken(req.params);
    if (!c) return nf(reply);
    const key = c.role === "landlord" ? "landlordConfirmedAt" : "subtenantConfirmedAt";
    await db.subletConsent.updateMany({ where: { id: c.id, [key]: null }, data: { [key]: new Date() } });
    const again = await byToken(req.params);
    return again ? { role: again.role, form: again.form } : nf(reply);
  });
};

export default housingCommunity;
