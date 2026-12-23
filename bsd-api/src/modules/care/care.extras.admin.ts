import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { sealJson } from "../../common/care-crypto.js";
import { sanitizeText } from "../../common/sanitize.js";
import { notify } from "../../common/notify.js";
import { audit, idParams, invalid } from "../admin/admin.service.js";
import { CARE_CATEGORY_LIST } from "./care.rules.js";

// Admin side of C4 blind dispatch, sponsorship packs and pledges, and the gratitude wall. Registered inside care.admin.ts.
//   dispatch, packs, pledges   SAFEGUARDING_LEAD and SUPER_ADMIN
//   job list                   leads and COORDINATOR (ticket, area, window and status only)
//   gratitude notes            leads
// Every call is audited. The map pin is typed in by the lead and sealed at once (AES-256-GCM), it is never logged.

const LEADS = ["SAFEGUARDING_LEAD", "SUPER_ADMIN"] as const;

const dispatchBody = z.object({
  volunteerEmail: z.string().trim().toLowerCase().email().max(200),
  windowStart: z.coerce.date(),
  windowEnd: z.coerce.date(),
  lat: z.number().min(49).max(61).optional(), // the UK
  lng: z.number().min(-9).max(3).optional(),
}).strict().refine((v) => (v.lat === undefined) === (v.lng === undefined), { message: "Send both latitude and longitude, or neither.", path: ["lat"] });

const packBody = z.object({
  category: z.enum(CARE_CATEGORY_LIST),
  title: z.string().trim().min(3).max(80),
  pricePence: z.number().int().min(100).max(100_000),
  target: z.number().int().min(1).max(100_000),
  active: z.boolean().default(true),
  sortOrder: z.number().int().min(0).max(999).default(0),
}).strict();

const careExtrasAdmin: FastifyPluginAsync = async (app) => {
  const db = app.prisma;
  const leads = { preHandler: app.requireRole(...LEADS) };
  const staff = { preHandler: app.requireRole(...LEADS, "COORDINATOR") };
  const nf = (reply: { code: (n: number) => { send: (b: object) => unknown } }) => reply.code(404).send({ error: "Not found" });

  // ---- blind dispatch ----

  app.post("/requests/:id/dispatch", leads, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const b = dispatchBody.safeParse(req.body);
    if (!p.success) return nf(reply);
    if (!b.success) return invalid(reply, b.error);
    if (b.data.windowEnd <= b.data.windowStart) return reply.code(400).send({ error: "Please check the highlighted fields.", fieldErrors: { windowEnd: "The window must end after it starts." } });
    const request = await db.careRequest.findUnique({ where: { id: p.data.id }, select: { id: true, ticketNo: true, status: true, scrubbedAt: true, job: { select: { id: true } } } });
    if (!request || request.scrubbedAt) return nf(reply);
    if (request.job) return reply.code(409).send({ error: "This request already has a delivery job." });
    if (request.status === "DELIVERED" || request.status === "CANCELLED") return reply.code(409).send({ error: "This request is closed." });
    const vol = await db.user.findFirst({ where: { email: b.data.volunteerEmail, deletedAt: null, badges: { some: { badge: "VOLUNTEER" } } }, select: { id: true } });
    if (!vol) return reply.code(400).send({ error: "Please check the highlighted fields.", fieldErrors: { volunteerEmail: "No verified volunteer has that email." } });
    const pin = b.data.lat !== undefined ? sealJson({ lat: b.data.lat, lng: b.data.lng }) : null;
    await db.$transaction(async (tx) => {
      await tx.careJob.create({
        data: {
          requestId: request.id, coordinatorId: req.admin!.id, volunteerId: vol.id, windowStart: b.data.windowStart, windowEnd: b.data.windowEnd, status: "ASSIGNED",
          pinExpiresAt: b.data.windowEnd, ...(pin ? { pinCipher: pin.cipher, pinIv: pin.iv, pinAuthTag: pin.authTag } : {}),
        },
      });
      await tx.careRequest.update({ where: { id: request.id }, data: { status: "DISPATCHED" } });
      await audit(tx, req.admin!.id, "CARE_DISPATCH", "CareRequest", request.id, { ticket: request.ticketNo }); // never the pin
    });
    await notify(db, vol.id, { group: "CARE_SOS", title: "New care delivery job", body: `Ticket #HD-${request.ticketNo} has been assigned to you.`, href: "/care/volunteer-jobs" }, req.log);
    return reply.code(201).send({ ok: true });
  });

  app.get("/jobs", staff, async () => {
    const rows = await db.careJob.findMany({ orderBy: { createdAt: "desc" }, take: 100, select: { id: true, status: true, windowStart: true, windowEnd: true, deliveredAt: true, proofPhotoKey: true, request: { select: { ticketNo: true, sector: true, category: true } } } });
    return { items: rows.map(({ request, proofPhotoKey, ...j }) => ({ ...j, ticket: `#HD-${request.ticketNo}`, sector: request.sector.split(" ")[0], category: request.category, hasProof: !!proofPhotoKey })) };
  });

  // The lead can look at a door-step photo to confirm the delivery. Audited like a decrypt.
  app.get("/jobs/:id/proof", leads, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const j = p.success ? await db.careJob.findUnique({ where: { id: p.data.id }, select: { id: true, proofPhotoKey: true } }) : null;
    const obj = j?.proofPhotoKey && app.storage ? await app.storage.get(j.proofPhotoKey, { private: true }) : null;
    if (!j || !obj) return nf(reply);
    await audit(db, req.admin!.id, "CARE_PROOF_VIEW", "CareJob", j.id);
    return reply.header("Content-Type", obj.contentType).header("Cache-Control", "private, no-store").send(obj.body);
  });

  app.post("/jobs/:id/cancel", leads, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const j = p.success ? await db.careJob.findFirst({ where: { id: p.data.id, status: { in: ["ASSIGNED", "IN_PROGRESS"] } }, select: { id: true, requestId: true } }) : null;
    if (!j) return nf(reply);
    await db.$transaction(async (tx) => {
      await tx.careJob.update({ where: { id: j.id }, data: { status: "CANCELLED", pinCipher: null, pinIv: null, pinAuthTag: null } });
      await tx.careRequest.update({ where: { id: j.requestId }, data: { status: "PACKED" } });
      await audit(tx, req.admin!.id, "CARE_JOB_CANCEL", "CareJob", j.id);
    });
    return { ok: true };
  });

  // ---- sponsorship packs and pledges ----

  app.get("/packs", leads, async () => ({ items: await db.careSponsorPack.findMany({ orderBy: [{ sortOrder: "asc" }, { title: "asc" }] }) }));
  app.post("/packs", leads, async (req, reply) => {
    const b = packBody.safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    const row = await db.careSponsorPack.create({ data: { ...b.data, title: sanitizeText(b.data.title) }, select: { id: true } });
    await audit(db, req.admin!.id, "CARE_PACK_ADD", "CareSponsorPack", row.id);
    return reply.code(201).send({ ok: true, id: row.id });
  });
  app.put("/packs/:id", leads, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const b = packBody.safeParse(req.body);
    if (!p.success) return nf(reply);
    if (!b.success) return invalid(reply, b.error);
    const r = await db.careSponsorPack.updateMany({ where: { id: p.data.id }, data: { ...b.data, title: sanitizeText(b.data.title) } });
    if (!r.count) return nf(reply);
    await audit(db, req.admin!.id, "CARE_PACK_EDIT", "CareSponsorPack", p.data.id);
    return { ok: true };
  });

  app.get("/pledges", leads, async () => {
    const rows = await db.careSponsorship.findMany({ orderBy: [{ confirmed: "asc" }, { createdAt: "desc" }], take: 200, select: { id: true, quantity: true, confirmed: true, createdAt: true, pack: { select: { title: true, pricePence: true } }, user: { select: { name: true, email: true } } } });
    return { items: rows };
  });
  app.post("/pledges/:id/confirm", leads, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const r = p.success ? await db.careSponsorship.updateMany({ where: { id: p.data.id, confirmed: false }, data: { confirmed: true, confirmedAt: new Date() } }) : { count: 0 };
    if (!r.count || !p.success) return nf(reply);
    await audit(db, req.admin!.id, "CARE_PLEDGE_CONFIRM", "CareSponsorship", p.data.id);
    const s = await db.careSponsorship.findUnique({ where: { id: p.data.id }, select: { userId: true, pack: { select: { title: true } } } });
    await notify(db, s?.userId, { group: "CARE_SOS", title: "Sponsorship confirmed", body: `Thank you. Your ${s?.pack.title ?? "pack"} sponsorship is confirmed.`, href: "/care/sponsor" }, req.log);
    return { ok: true };
  });

  // ---- listening chats ----

  app.get("/listening", leads, async () => ({ items: await db.listeningRequest.findMany({ orderBy: { createdAt: "asc" }, take: 100, select: { id: true, language: true, bestTime: true, createdAt: true, user: { select: { name: true, email: true } } } }) }));
  // Contacted: the row goes, so no list of people who asked for support builds up.
  app.post("/listening/:id/done", leads, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const r = p.success ? await db.listeningRequest.deleteMany({ where: { id: p.data.id } }) : { count: 0 };
    if (!r.count) return nf(reply);
    await audit(db, req.admin!.id, "CARE_LISTENING_DONE", "ListeningRequest", p.data!.id);
    return { ok: true };
  });

  // ---- gratitude wall ----

  app.get("/gratitude", leads, async () => ({ items: await db.gratitudeNote.findMany({ where: { status: "PENDING" }, orderBy: { createdAt: "asc" }, take: 100 }) }));
  for (const [name, status] of [["approve", "APPROVED"], ["reject", "REJECTED"]] as const) {
    app.post(`/gratitude/:id/${name}`, leads, async (req, reply) => {
      const p = idParams.safeParse(req.params);
      const r = p.success ? await db.gratitudeNote.updateMany({ where: { id: p.data.id, status: "PENDING" }, data: { status, decidedAt: new Date() } }) : { count: 0 };
      if (!r.count || !p.success) return nf(reply);
      await audit(db, req.admin!.id, `CARE_GRATITUDE_${name.toUpperCase()}`, "GratitudeNote", p.data.id);
      return { ok: true };
    });
  }
};

export default careExtrasAdmin;
