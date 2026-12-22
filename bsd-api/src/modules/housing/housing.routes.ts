import type { FastifyPluginAsync, FastifyReply, FastifyRequest } from "fastify";
import { Prisma, type HousingStatus } from "@prisma/client";
import { z } from "zod";
import { badQuery } from "../../common/public.js";
import { DISTRICT_CENTRES, districtsWithin } from "../../common/geo.js";
import { sanitizeText } from "../../common/sanitize.js";
import { notify, replyTitle } from "../../common/notify.js";
import { idParams } from "../admin/admin.service.js";
import { MarketError, readMultipart } from "../market/market.listings.js";
import { CONTACT_COOLDOWN_MS, contactTokenAge, sign } from "../market/market.routes.js";
import {
  ADMIN_BADGES, ANTI_SCAM_BANNER, DEFAULT_DEPOSIT_CAP_WEEKS, HOUSING_LISTING_DAYS, MAX_MESSAGES_PER_DAY, MAX_MESSAGES_PER_LISTING_PER_DAY,
  REPORTS_TO_HIDE, SETTING_KEY, epcRatingsUpTo, tenureWhere, whatsappDraft,
} from "../../common/housing.js";
import { EPC, HousingError, KINDS, SELECTS, createListing, editListing, editSchema, publicWhere, toDetail, toListItem, toMine } from "./housing.listings.js";

// Housing & Sublet Shield API (MOD-005). Public reads, then the member routes (HUB module) for listings, reports,
// saves and the asynchronous secure messages. A listing owned by someone else is a 404, never a 403.

const DAY = 24 * 60 * 60_000;
const PAGE_SIZE = 24;
export const REPORT_REASONS = ["Scam or fraud", "Wrong information", "Fake photos", "Asked for money before viewing", "Offensive content", "Other"] as const;

const bool = z.enum(["true", "false"]);
const district = z.string().trim().toUpperCase().regex(/^[A-Z]{1,2}\d[A-Z\d]?$/);
const suggestQuery = z.object({ q: z.string().trim().min(2).max(60) });
const listQuery = z.object({
  zone: z.string().trim().toLowerCase().regex(/^[a-z0-9-]{1,100}$/).optional(),
  district: district.optional(),
  from: district.optional(), // Near Me: the visitor's own district
  miles: z.coerce.number().min(1).max(50).optional(),
  video: bool.optional(),
  kind: z.enum(KINDS).optional(),
  tenure: z.enum(["SUBLET", "LONG_TERM", "ROOM_SHARE", "WHOLE_PROPERTY"]).optional(),
  bills: bool.optional(),
  taxExempt: bool.optional(),
  verified: bool.optional(),
  femaleOnly: bool.optional(),
  accessible: bool.optional(),
  epc: z.enum(EPC).optional(), // best rating accepted worst: "C" means A to C
  minRent: z.coerce.number().min(0).max(100_000).optional(), // pounds per month
  maxRent: z.coerce.number().min(0).max(100_000).optional(),
  q: z.string().trim().max(100).optional(),
  sort: z.enum(["newest", "rent_asc", "rent_desc"]).default("newest"),
  page: z.coerce.number().int().min(1).max(1000).default(1),
});
const slugParams = z.object({ slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]{1,100}$/) });
const reportBody = z.object({ reason: z.enum(REPORT_REASONS), note: z.string().trim().max(500).optional() }).strict();
const messageBody = z.object({
  kind: z.enum(["MESSAGE", "CONTACT_REQUEST"]),
  body: z.string().trim().min(5, "Write at least 5 characters.").max(1000, "Keep this under 1000 characters."),
}).strict();
const decideBody = z.object({ decision: z.enum(["approve", "decline"]).optional(), reply: z.string().trim().min(1).max(1000).optional() })
  .strict().refine((v) => v.decision || v.reply, { message: "Send a decision or a reply." });

/** Where the deposit cap weeks come from. A SiteSetting, so an admin can change it. */
export async function depositCapWeeks(db: { siteSetting: { findUnique: (a: { where: { key: string } }) => Promise<{ value: unknown } | null> } }): Promise<number> {
  const row = await db.siteSetting.findUnique({ where: { key: SETTING_KEY } });
  const v = (row?.value as { depositCapWeeks?: unknown } | null)?.depositCapWeeks;
  return typeof v === "number" && v >= 1 && v <= 52 ? v : DEFAULT_DEPOSIT_CAP_WEEKS;
}

const messageSelect = {
  id: true, kind: true, body: true, status: true, reply: true, createdAt: true, decidedAt: true,
  listing: { select: { slug: true, title: true, postcodeDistrict: true } },
} as const;

import housingExtras from "./housing.extras.js";
import housingCommunity from "./housing.community.js";

const housingRoutes: FastifyPluginAsync = async (app) => {
  // Before the registers: a hook added later would not reach them, and consent forms hold names and addresses.
  app.addHook("onSend", async (_req, reply) => {
    if (!reply.hasHeader("Cache-Control")) reply.header("Cache-Control", "no-store");
  });
  await app.register(housingExtras);
  await app.register(housingCommunity);
  const member = app.requireModule("HUB");

  const fail = (reply: FastifyReply, err: unknown) => {
    if (err instanceof HousingError || err instanceof MarketError) return reply.code(err.status).send({ ok: false, error: err.message, fieldErrors: err.fieldErrors });
    throw err;
  };

  // ---- public ----

  app.get("/settings", async () => ({ depositCapWeeks: await depositCapWeeks(app.prisma), antiScamBanner: ANTI_SCAM_BANNER }));

  // Real counts, never sample numbers. A verified host owns a live listing that an admin has awarded a badge.
  app.get("/stats", async () => {
    const where = publicWhere({ status: "ACTIVE" });
    const [listings, hosts] = await Promise.all([
      app.prisma.housingListing.count({ where }),
      app.prisma.housingListing.findMany({ where: publicWhere({ status: "ACTIVE", badges: { some: { badge: { in: [...ADMIN_BADGES] } } } }), select: { ownerUserId: true }, distinct: ["ownerUserId"] }),
    ]);
    return { listings, verifiedHosts: hosts.length };
  });

  app.get("/council-tax", async () => ({
    rows: (await app.prisma.councilTaxBandRef.findMany({ orderBy: { district: "asc" } })).map(({ updatedAt: _u, ...r }) => r),
  }));

  app.get("/listings", async (req, reply) => {
    const q = listQuery.safeParse(req.query);
    if (!q.success) return reply.code(400).send(badQuery(q.error));
    const f = q.data;
    const and: Prisma.HousingListingWhereInput[] = [{ status: "ACTIVE" }];
    if (f.district) and.push({ postcodeDistrict: f.district });
    if (f.zone) {
      const zone = await app.prisma.coverageZone.findUnique({ where: { slug: f.zone }, select: { postcodeDistricts: true } });
      and.push({ postcodeDistrict: { in: zone?.postcodeDistricts ?? [] } });
    }
    if (f.kind) and.push({ kind: f.kind });
    if (f.tenure) and.push(tenureWhere(f.tenure));
    if (f.bills === "true") and.push({ billsIncluded: true });
    if (f.taxExempt === "true") and.push({ councilTaxExempt: true });
    if (f.verified === "true") and.push({ badges: { some: { badge: { in: [...ADMIN_BADGES] } } } });
    if (f.femaleOnly === "true") and.push({ femaleOnly: true });
    if (f.accessible === "true") and.push({ accessible: true });
    if (f.video === "true") and.push({ videoUrl: { not: null } });
    const centre = f.from ? DISTRICT_CENTRES[f.from] : undefined;
    if (centre && f.miles) and.push({ postcodeDistrict: { in: districtsWithin(centre[0], centre[1], f.miles) } });
    if (f.epc) and.push({ epcRating: { in: epcRatingsUpTo(f.epc) as ("A" | "B" | "C" | "D" | "E" | "F" | "G")[] } });
    if (f.minRent !== undefined) and.push({ rentPcmPence: { gte: Math.round(f.minRent * 100) } });
    if (f.maxRent !== undefined) and.push({ rentPcmPence: { lte: Math.round(f.maxRent * 100) } });
    if (f.q) and.push({ OR: [{ title: { contains: f.q, mode: "insensitive" } }, { description: { contains: f.q, mode: "insensitive" } }, { postcodeDistrict: { equals: f.q.toUpperCase().replace(/\s+.*$/, "") } }] });
    const where = publicWhere({ AND: and });
    const orderBy: Prisma.HousingListingOrderByWithRelationInput = f.sort === "rent_asc" ? { rentPcmPence: "asc" } : f.sort === "rent_desc" ? { rentPcmPence: "desc" } : { bumpedAt: "desc" };
    const [total, rows] = await Promise.all([
      app.prisma.housingListing.count({ where }),
      app.prisma.housingListing.findMany({ where, select: SELECTS.listSelect, orderBy, skip: (f.page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
    ]);
    const taxes = new Map((await app.prisma.councilTaxBandRef.findMany({ where: { district: { in: rows.map((r) => r.postcodeDistrict) } }, select: { district: true, authority: true, band: true, monthlyPence: true } })).map((t) => [t.district, t]));
    return { total, page: f.page, pageSize: PAGE_SIZE, items: rows.map((r) => ({ ...toListItem(r), councilTax: taxes.get(r.postcodeDistrict) ?? null })) };
  });

  // Type-ahead for the search box: live listings by title.
  app.get("/suggest", { config: { rateLimit: { max: 120, timeWindow: "1 minute" } } }, async (req, reply) => {
    const q = suggestQuery.safeParse(req.query);
    if (!q.success) return reply.code(400).send(badQuery(q.error));
    const rows = await app.prisma.housingListing.findMany({ where: publicWhere({ status: "ACTIVE", title: { contains: q.data.q, mode: "insensitive" } }), orderBy: { bumpedAt: "desc" }, take: 6, select: { slug: true, title: true, postcodeDistrict: true } });
    return { items: rows.map((r) => ({ slug: r.slug, name: r.title, area: r.postcodeDistrict })), categories: [] };
  });

  const visible = (slug: string) => publicWhere({ slug, status: { in: ["ACTIVE", "LET"] } });

  app.get("/listings/:slug", async (req, reply) => {
    const p = slugParams.safeParse(req.params);
    if (!p.success) return reply.code(404).send({ error: "Not found." });
    const row = await app.prisma.housingListing.findFirst({ where: visible(p.data.slug), select: SELECTS.detailSelect });
    if (!row) return reply.code(404).send({ error: "Not found." });
    const tax = await app.prisma.councilTaxBandRef.findUnique({ where: { district: row.postcodeDistrict }, select: { authority: true, band: true, monthlyPence: true, note: true } });
    return { ...toDetail(row), councilTax: tax };
  });

  // Option A only: a COMMERCIAL listing releases its number after the same 10 second signed-token wait as the Marketplace.
  app.get("/listings/:slug/contact", { config: { rateLimit: { max: 20, timeWindow: "1 minute" } } }, async (req, reply) => {
    const p = slugParams.safeParse(req.params);
    const row = p.success ? await app.prisma.housingListing.findFirst({ where: visible(p.data.slug), select: { id: true, contactMode: true, phone: true, whatsapp: true, postcodeDistrict: true } }) : null;
    if (!row || row.contactMode !== "COMMERCIAL") return reply.code(404).send({ error: "Not found." });
    const key = `housing:${row.id}`;
    const token = (req.query as { token?: unknown }).token;
    if (typeof token !== "string" || token === "") return { ready: false, retryAfterSeconds: CONTACT_COOLDOWN_MS / 1000, token: sign(key, Date.now()) };
    const age = contactTokenAge(key, token);
    if (age === null) return reply.code(400).send({ error: "Please try again." });
    if (age < CONTACT_COOLDOWN_MS) return reply.code(425).send({ ready: false, retryAfterSeconds: Math.ceil((CONTACT_COOLDOWN_MS - age) / 1000), error: "Please wait a few seconds." });
    return { ready: true, phone: row.phone ?? row.whatsapp, whatsapp: row.whatsapp, draft: whatsappDraft(row.postcodeDistrict) };
  });

  // ---- member: own listings ----

  app.post("/listings", { preHandler: member, config: { rateLimit: { max: 10, timeWindow: "1 hour" } } }, async (req, reply) => {
    try {
      const listing = await createListing(app.prisma, app.storage, req.user!.id, await readMultipart(req));
      return reply.code(201).send({ ok: true, listing, held: listing.status === "PENDING" });
    } catch (err) {
      return fail(reply, err);
    }
  });

  app.get("/mine", { preHandler: member }, async (req) => {
    const rows = await app.prisma.housingListing.findMany({ where: { ownerUserId: req.user!.id }, select: SELECTS.mineSelect, orderBy: { createdAt: "desc" }, take: 200 });
    return { items: rows.map(toMine) };
  });

  const own = async (req: FastifyRequest, reply: FastifyReply) => {
    const p = idParams.safeParse(req.params);
    const row = p.success ? await app.prisma.housingListing.findFirst({ where: { id: p.data.id, ownerUserId: req.user!.id }, select: { id: true, status: true, bumpedAt: true, rentPence: true, rentPeriod: true } }) : null;
    if (!row) {
      reply.code(404).send({ error: "Not found." });
      return null;
    }
    return row;
  };

  app.patch("/listings/:id", { preHandler: member }, async (req, reply) => {
    const row = await own(req, reply);
    if (!row) return;
    if (row.status === "REMOVED") return reply.code(409).send({ error: "This listing was removed." });
    const body = editSchema.safeParse(req.body);
    if (!body.success) return reply.code(400).send({ ok: false, error: "Please check the highlighted fields.", fieldErrors: Object.fromEntries(body.error.issues.map((i) => [String(i.path[0] ?? "form"), i.message])) });
    try {
      return { ok: true, listing: await editListing(app.prisma, row, body.data) };
    } catch (err) {
      return fail(reply, err);
    }
  });

  // A listing held for review (PENDING) or removed never moves by itself, so these cannot skip moderation.
  const move = (name: string, from: HousingStatus[], to: HousingStatus, relist = false) =>
    app.post(`/listings/:id/${name}`, { preHandler: member }, async (req, reply) => {
      const row = await own(req, reply);
      if (!row) return;
      if (!from.includes(row.status)) return reply.code(409).send({ error: "That is not possible for this listing right now." });
      const now = new Date();
      if (relist && now.getTime() - row.bumpedAt.getTime() < DAY) return reply.code(429).send({ error: "A listing can be relisted once every 24 hours." });
      const closed = to === "ARCHIVED" || to === "LET";
      const updated = await app.prisma.housingListing.update({
        where: { id: row.id },
        data: { status: to, closedAt: closed ? now : null, ...(relist ? { bumpedAt: now, expiresAt: new Date(now.getTime() + HOUSING_LISTING_DAYS * DAY) } : {}) },
        select: SELECTS.mineSelect,
      });
      return { ok: true, listing: toMine(updated) };
    });
  move("let", ["ACTIVE"], "LET");
  move("archive", ["ACTIVE", "LET"], "ARCHIVED");
  move("relist", ["ACTIVE", "LET", "ARCHIVED"], "ACTIVE", true);

  app.delete("/listings/:id", { preHandler: member }, async (req, reply) => {
    const row = await own(req, reply);
    if (!row) return;
    const images = await app.prisma.housingImage.findMany({ where: { listingId: row.id }, select: { key: true, thumbKey: true } });
    await app.prisma.housingListing.delete({ where: { id: row.id } });
    if (app.storage) await Promise.allSettled(images.flatMap((i) => [app.storage!.delete(i.key), app.storage!.delete(i.thumbKey)]));
    return { ok: true };
  });

  // ---- member: reports (3 distinct reports send a live listing back to review, same as the Marketplace) ----

  app.post("/listings/:id/report", { preHandler: member, config: { rateLimit: { max: 20, timeWindow: "1 hour" } } }, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const body = reportBody.safeParse(req.body);
    const listing = p.success ? await app.prisma.housingListing.findFirst({ where: publicWhere({ id: p.data.id, status: { in: ["ACTIVE", "LET"] } }), select: { id: true, ownerUserId: true } }) : null;
    if (!listing) return reply.code(404).send({ error: "Not found." });
    if (listing.ownerUserId === req.user!.id) return reply.code(400).send({ error: "You cannot report your own listing." });
    if (!body.success) return reply.code(400).send({ error: "Please check the highlighted fields.", fieldErrors: { reason: "Choose a reason." } });
    if (await app.prisma.housingReport.findUnique({ where: { listingId_reporterUserId: { listingId: listing.id, reporterUserId: req.user!.id } }, select: { id: true } })) return { ok: true, already: true };
    try {
      const hidden = await app.prisma.$transaction(async (tx) => {
        await tx.housingReport.create({ data: { listingId: listing.id, reporterUserId: req.user!.id, reason: body.data.reason, note: body.data.note ? sanitizeText(body.data.note) : null } });
        const count = await tx.housingReport.count({ where: { listingId: listing.id } });
        const flip = count >= REPORTS_TO_HIDE;
        await tx.housingListing.update({ where: { id: listing.id }, data: { reportCount: count } });
        if (flip) await tx.housingListing.updateMany({ where: { id: listing.id, status: { in: ["ACTIVE", "LET"] } }, data: { status: "PENDING" } });
        return flip;
      });
      return reply.code(201).send({ ok: true, underReview: hidden });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") return { ok: true, already: true };
      throw err;
    }
  });

  // ---- member: saved ----

  app.get("/saves", { preHandler: member }, async (req) => {
    const rows = await app.prisma.housingSave.findMany({
      where: { userId: req.user!.id, listing: publicWhere({ status: { in: ["ACTIVE", "LET"] } }) },
      orderBy: { createdAt: "desc" }, take: 100, select: { listing: { select: { ...SELECTS.listSelect, status: true } } },
    });
    return { items: rows.map(({ listing: { status, ...l } }) => ({ ...toListItem(l), status })) };
  });
  app.put("/saves/:id", { preHandler: member, config: { rateLimit: { max: 120, timeWindow: "1 hour" } } }, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const listing = p.success ? await app.prisma.housingListing.findFirst({ where: publicWhere({ id: p.data.id, status: { in: ["ACTIVE", "LET"] } }), select: { id: true } }) : null;
    if (!listing) return reply.code(404).send({ error: "Not found." });
    await app.prisma.housingSave.upsert({ where: { userId_listingId: { userId: req.user!.id, listingId: listing.id } }, create: { userId: req.user!.id, listingId: listing.id }, update: {} });
    return { ok: true, saved: true };
  });
  app.delete("/saves/:id", { preHandler: member }, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    if (!p.success) return reply.code(404).send({ error: "Not found." });
    await app.prisma.housingSave.deleteMany({ where: { userId: req.user!.id, listingId: p.data.id } });
    return { ok: true, saved: false };
  });

  // ---- member: secure messages and contact requests (asynchronous, no realtime chat) ----

  app.post("/listings/:id/messages", { preHandler: member, config: { rateLimit: { max: 30, timeWindow: "1 hour" } } }, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const body = messageBody.safeParse(req.body);
    const listing = p.success ? await app.prisma.housingListing.findFirst({ where: publicWhere({ id: p.data.id, status: "ACTIVE" }), select: { id: true, ownerUserId: true } }) : null;
    if (!listing) return reply.code(404).send({ error: "Not found." });
    if (listing.ownerUserId === req.user!.id) return reply.code(400).send({ error: "This is your own listing." });
    if (!body.success) return reply.code(400).send({ error: "Please check the highlighted fields.", fieldErrors: { body: body.error.issues[0]?.message ?? "Check the message." } });
    const since = new Date(Date.now() - DAY);
    if ((await app.prisma.housingMessage.count({ where: { fromUserId: req.user!.id, createdAt: { gte: since } } })) >= MAX_MESSAGES_PER_DAY) {
      return reply.code(429).send({ error: `You can send up to ${MAX_MESSAGES_PER_DAY} messages a day. Please try again tomorrow.` });
    }
    if ((await app.prisma.housingMessage.count({ where: { fromUserId: req.user!.id, listingId: listing.id, createdAt: { gte: since } } })) >= MAX_MESSAGES_PER_LISTING_PER_DAY) {
      return reply.code(429).send({ error: "You have already written to this host today. Please wait for a reply." });
    }
    if (body.data.kind === "CONTACT_REQUEST" && (await app.prisma.housingMessage.findFirst({ where: { fromUserId: req.user!.id, listingId: listing.id, kind: "CONTACT_REQUEST", status: { in: ["PENDING", "APPROVED"] } }, select: { id: true } }))) {
      return reply.code(409).send({ error: "You already have a contact request for this listing." });
    }
    const msg = await app.prisma.housingMessage.create({
      data: { listingId: listing.id, fromUserId: req.user!.id, toUserId: listing.ownerUserId, kind: body.data.kind, body: sanitizeText(body.data.body) },
      select: messageSelect,
    });
    const what = body.data.kind === "CONTACT_REQUEST" ? "New contact request" : "New message";
    await notify(app.prisma, listing.ownerUserId, { group: "HOUSING_MARKET", title: what, body: `About your listing ${msg.listing.title}.`, href: "/housing/my" }, req.log);
    return reply.code(201).send({ ok: true, message: msg, banner: ANTI_SCAM_BANNER });
  });

  // What the member sent (with the owner's answer) and what the member received as an owner.
  app.get("/messages/sent", { preHandler: member }, async (req) => ({
    items: await app.prisma.housingMessage.findMany({ where: { fromUserId: req.user!.id }, orderBy: { createdAt: "desc" }, take: 100, select: messageSelect }),
  }));
  app.get("/messages/received", { preHandler: member }, async (req) => ({
    items: await app.prisma.housingMessage.findMany({
      where: { toUserId: req.user!.id }, orderBy: { createdAt: "desc" }, take: 100,
      select: { ...messageSelect, from: { select: { name: true } } },
    }),
  }));

  // The owner approves or declines a contact request and may leave one written reply on any message.
  app.post("/messages/:id/decide", { preHandler: member }, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const body = decideBody.safeParse(req.body);
    const m = p.success ? await app.prisma.housingMessage.findFirst({ where: { id: p.data.id, toUserId: req.user!.id }, select: { id: true, kind: true, status: true, fromUserId: true } }) : null;
    if (!m) return reply.code(404).send({ error: "Not found." });
    if (!body.success) return reply.code(400).send({ error: "Send a decision or a reply." });
    if (body.data.decision && (m.kind !== "CONTACT_REQUEST" || m.status !== "PENDING")) return reply.code(409).send({ error: "That is not possible for this message." });
    const updated = await app.prisma.housingMessage.update({
      where: { id: m.id },
      data: {
        ...(body.data.decision ? { status: body.data.decision === "approve" ? "APPROVED" : "DECLINED", decidedAt: new Date() } : {}),
        ...(body.data.reply ? { reply: sanitizeText(body.data.reply) } : {}),
      },
      select: messageSelect,
    });
    await notify(app.prisma, m.fromUserId, { group: "HOUSING_MARKET", title: replyTitle(body.data.decision), body: `About ${updated.listing.title}.`, href: "/housing/my" }, req.log);
    return { ok: true, message: updated };
  });

  // WhatsApp only after the owner approved the request, and only after the 10 second warning (same signed-token wait).
  app.get("/messages/:id/contact", { preHandler: member, config: { rateLimit: { max: 20, timeWindow: "1 minute" } } }, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const m = p.success
      ? await app.prisma.housingMessage.findFirst({
          where: { id: p.data.id, fromUserId: req.user!.id, kind: "CONTACT_REQUEST", status: "APPROVED", listing: publicWhere({ status: "ACTIVE" }) },
          select: { id: true, listing: { select: { whatsapp: true, phone: true, postcodeDistrict: true } } },
        })
      : null;
    if (!m) return reply.code(404).send({ error: "Not found." });
    const key = `housing-req:${m.id}`;
    const token = (req.query as { token?: unknown }).token;
    if (typeof token !== "string" || token === "") return { ready: false, retryAfterSeconds: CONTACT_COOLDOWN_MS / 1000, token: sign(key, Date.now()), banner: ANTI_SCAM_BANNER };
    const age = contactTokenAge(key, token);
    if (age === null) return reply.code(400).send({ error: "Please try again." });
    if (age < CONTACT_COOLDOWN_MS) return reply.code(425).send({ ready: false, retryAfterSeconds: Math.ceil((CONTACT_COOLDOWN_MS - age) / 1000), error: "Please wait a few seconds." });
    return { ready: true, whatsapp: m.listing.whatsapp, phone: m.listing.phone, draft: whatsappDraft(m.listing.postcodeDistrict) };
  });
};

export default housingRoutes;
