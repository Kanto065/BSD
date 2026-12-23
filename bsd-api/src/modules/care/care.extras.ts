import type { FastifyPluginAsync } from "fastify";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { openJson } from "../../common/care-crypto.js";
import { SCRUB_AFTER_DAYS } from "../../common/care-scrub.js";
import { processMarketImage } from "../../common/market-images.js";
import { ImageRejected } from "../../common/images.js";
import { sanitizeText } from "../../common/sanitize.js";
import { sensitiveFindings } from "../../common/voice.js";
import { idParams, invalid } from "../admin/admin.service.js";
import { notify } from "../../common/notify.js";
import { issueReferences } from "../impact/impact.routes.js";
import { MarketError, readMultipart } from "../market/market.listings.js";
import { CARE_CATEGORY_LIST, DELIVERY_CREDITS, gratitudeBadge, pinVisible, type Recipient, usePledge } from "./care.rules.js";

// C4 blind delivery (volunteer side), the gratitude wall and sponsorship pledges. Registered inside care.routes.ts.
// A volunteer sees a ticket, package, area, a masked contact hint and, only inside the delivery window, a map pin.
// Nothing here ever returns a name, a phone number or an address.

const DAY = 86_400_000;
const RECIPIENTS = ["STUDENT", "FAMILY", "NEWCOMER", "SPONSOR"] as const;

const LISTENING_LANGUAGES = ["English", "Bangla", "Sylheti"] as const; // CLIENT-REVIEW
const LISTENING_TIMES = ["Morning", "Afternoon", "Evening"] as const;

const gratitudeBody = z.object({
  message: z.string().trim().min(20, "Write at least 20 characters.").max(300, "Keep this to 300 characters."),
  recipient: z.enum(RECIPIENTS),
  sector: z.string().trim().toUpperCase().regex(/^[A-Z]{1,2}\d[A-Z\d]?$/, "Enter your postcode area such as SA1."),
  category: z.enum(CARE_CATEGORY_LIST).optional(),
}).strict();

const careExtras: FastifyPluginAsync = async (app) => {
  const member = app.requireModule("HUB");
  const db = app.prisma;
  const nf = (reply: { code: (n: number) => { send: (b: object) => unknown } }) => reply.code(404).send({ error: "Not found." });

  // Proof photos go with the request details: 30 days after delivery, once the request itself was scrubbed.
  const purgeProofs = async () => {
    if (!app.storage) return;
    const due = await db.careJob.findMany({ where: { proofPhotoKey: { not: null }, request: { scrubbedAt: { not: null } } }, select: { id: true, proofPhotoKey: true }, take: 200 });
    for (const j of due) {
      try {
        await app.storage.delete(j.proofPhotoKey!, { private: true });
        await db.careJob.update({ where: { id: j.id }, data: { proofPhotoKey: null } });
      } catch {
        /* the next run tries again */
      }
    }
  };
  const timer = setInterval(() => void purgeProofs().catch(() => undefined), 15 * 60_000);
  timer.unref();
  app.addHook("onClose", async () => clearInterval(timer));

  // ---- gratitude wall ----

  app.get("/care/gratitude", async () => {
    const rows = await db.gratitudeNote.findMany({ where: { status: "APPROVED" }, orderBy: { createdAt: "desc" }, take: 12, select: { id: true, message: true, badge: true, packageName: true } });
    return { items: rows };
  });

  // Anonymous: no account, no name, no link to any request. It waits for a moderator before it shows.
  app.post("/care/gratitude", { config: { rateLimit: { max: 3, timeWindow: "1 hour" } } }, async (req, reply) => {
    const b = gratitudeBody.safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    const bad = sensitiveFindings(b.data.message);
    if (bad.length) return reply.code(400).send({ error: "Please check the highlighted fields.", fieldErrors: { message: `Please remove ${bad.join(", ")}. Notes stay anonymous.` } });
    await db.gratitudeNote.create({ data: { message: sanitizeText(b.data.message), badge: gratitudeBadge(b.data.recipient as Recipient, b.data.sector), packageName: b.data.category ? b.data.category : null } });
    return reply.code(201).send({ ok: true, held: true });
  });

  // ---- sponsorship ----

  app.get("/care/packs", async () => {
    const packs = await db.careSponsorPack.findMany({ where: { active: true }, orderBy: [{ sortOrder: "asc" }, { title: "asc" }], select: { id: true, title: true, category: true, pricePence: true, target: true, sponsorships: { where: { confirmed: true }, select: { quantity: true } } } });
    return { items: packs.map(({ sponsorships, ...p }) => ({ ...p, funded: sponsorships.reduce((n, s) => n + s.quantity, 0) })) };
  });

  // A pledge, not a payment. The team contacts the member by email and confirms once the gift has arrived outside the site.
  app.post("/care/pledges", { preHandler: member, config: { rateLimit: { max: 10, timeWindow: "1 day" } } }, async (req, reply) => {
    const b = z.object({ packId: z.string().min(1).max(64), quantity: z.number().int().min(1).max(20) }).strict().safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    const pack = await db.careSponsorPack.findFirst({ where: { id: b.data.packId, active: true }, select: { id: true } });
    if (!pack) return nf(reply);
    const open = await db.careSponsorship.count({ where: { userId: req.user!.id, confirmed: false } });
    if (open >= 10) return reply.code(409).send({ error: "You have several pledges waiting. We will be in touch about them first." });
    const row = await db.careSponsorship.create({ data: { packId: pack.id, userId: req.user!.id, quantity: b.data.quantity }, select: { id: true } });
    return reply.code(201).send({ ok: true, id: row.id });
  });

  app.get("/care/pledges/mine", { preHandler: member }, async (req) => {
    const rows = await db.careSponsorship.findMany({ where: { userId: req.user!.id }, orderBy: { createdAt: "desc" }, take: 50, select: { id: true, quantity: true, confirmed: true, createdAt: true, pack: { select: { title: true, pricePence: true } } } });
    return { items: rows };
  });

  // ---- listening chat: a member asks for one, a lead gets in touch by email. No reason is asked for or stored. ----

  app.get("/care/listening", { preHandler: member }, async (req) => ({ open: !!(await db.listeningRequest.findUnique({ where: { userId: req.user!.id }, select: { id: true } })) }));
  app.post("/care/listening", { preHandler: member, config: { rateLimit: { max: 5, timeWindow: "1 hour" } } }, async (req, reply) => {
    const b = z.object({ language: z.enum(LISTENING_LANGUAGES), bestTime: z.enum(LISTENING_TIMES) }).strict().safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    await db.listeningRequest.upsert({ where: { userId: req.user!.id }, create: { userId: req.user!.id, ...b.data }, update: b.data });
    return reply.code(201).send({ ok: true });
  });
  app.delete("/care/listening", { preHandler: member }, async (req) => {
    await db.listeningRequest.deleteMany({ where: { userId: req.user!.id } });
    return { ok: true };
  });

  // ---- C4 volunteer side ----

  const volunteer = async (req: { user?: { id: string } }, reply: { code: (n: number) => { send: (b: object) => unknown } }) => {
    const badge = await db.userBadge.findUnique({ where: { userId_badge: { userId: req.user!.id, badge: "VOLUNTEER" } }, select: { badge: true } });
    if (!badge) {
      reply.code(403).send({ error: "Delivery jobs are for verified BayConnect volunteers." });
      return false;
    }
    return true;
  };
  const mine = { preHandler: member };

  type JobRow = Awaited<ReturnType<typeof loadJob>>;
  const jobSelect = {
    id: true, status: true, windowStart: true, windowEnd: true, deliveredAt: true, pinCipher: true, pinIv: true, pinAuthTag: true, pinExpiresAt: true, proofPhotoKey: true,
    request: { select: { ticketNo: true, category: true, householdSize: true, dietary: true, sector: true, zone: true, contactHint: true } },
  } as const;
  const loadJob = (id: string, userId: string) => db.careJob.findFirst({ where: { id, volunteerId: userId, status: { not: "CANCELLED" } }, select: jobSelect });

  function view(j: NonNullable<JobRow>, now = new Date()) {
    let pin: { lat: number; lng: number } | null = null;
    if (j.pinCipher && j.pinIv && j.pinAuthTag && pinVisible(j, now)) {
      try {
        pin = openJson<{ lat: number; lng: number }>({ cipher: Buffer.from(j.pinCipher), iv: Buffer.from(j.pinIv), authTag: Buffer.from(j.pinAuthTag) });
      } catch {
        pin = null;
      }
    }
    return {
      id: j.id, ticket: `#HD-${j.request.ticketNo}`, status: j.status, category: j.request.category, householdSize: j.request.householdSize, dietary: j.request.dietary,
      zone: j.request.zone, area: j.request.sector, contact: j.request.contactHint, recipient: `Protected Member (#HD-${j.request.ticketNo})`,
      windowStart: j.windowStart, windowEnd: j.windowEnd, deliveredAt: j.deliveredAt, hasProof: !!j.proofPhotoKey, pin,
    };
  }

  app.get("/volunteer/care-jobs", mine, async (req, reply) => {
    if (!(await volunteer(req, reply))) return;
    const rows = await db.careJob.findMany({ where: { volunteerId: req.user!.id, status: { not: "CANCELLED" } }, orderBy: { createdAt: "desc" }, take: 50, select: jobSelect });
    return { items: rows.map((j) => view(j)) };
  });

  app.get("/volunteer/care-jobs/:id", mine, async (req, reply) => {
    if (!(await volunteer(req, reply))) return;
    const p = idParams.safeParse(req.params);
    const j = p.success ? await loadJob(p.data.id, req.user!.id) : null;
    return j ? view(j) : nf(reply);
  });

  // Door-step bag photo only. Kept in private storage until the request is scrubbed.
  app.post("/volunteer/care-jobs/:id/proof", { ...mine, config: { rateLimit: { max: 20, timeWindow: "1 hour" } } }, async (req, reply) => {
    if (!(await volunteer(req, reply))) return;
    const p = idParams.safeParse(req.params);
    const j = p.success ? await loadJob(p.data.id, req.user!.id) : null;
    if (!j) return nf(reply);
    if (!app.storage) return reply.code(503).send({ error: "Uploads are temporarily unavailable. Please try again later." });
    let raw;
    try {
      raw = await readMultipart(req);
    } catch (err) {
      if (err instanceof MarketError) return reply.code(err.status).send({ error: err.message, fieldErrors: err.fieldErrors });
      throw err;
    }
    const file = raw.files[0];
    if (!file) return reply.code(400).send({ error: "Choose a photo of the bag at the door." });
    let out;
    try {
      out = await processMarketImage(file.buffer, "BayConnect Hadiya");
    } catch (err) {
      if (err instanceof ImageRejected) return reply.code(400).send({ error: `${err.message}.` });
      throw err;
    }
    const key = `care/${j.id}/${randomUUID()}.webp`;
    await app.storage.put({ key, body: out.master, contentType: "image/webp", private: true });
    if (j.proofPhotoKey) await app.storage.delete(j.proofPhotoKey, { private: true }).catch(() => undefined);
    await db.careJob.update({ where: { id: j.id }, data: { proofPhotoKey: key } });
    return reply.code(201).send({ ok: true });
  });

  // Mark as delivered: the request closes, its details are scrubbed in 30 days, and the map pin is gone 15 minutes from now.
  app.post("/volunteer/care-jobs/:id/delivered", mine, async (req, reply) => {
    if (!(await volunteer(req, reply))) return;
    const p = idParams.safeParse(req.params);
    const j = p.success ? await loadJob(p.data.id, req.user!.id) : null;
    if (!j) return nf(reply);
    if (j.status === "DELIVERED") return reply.code(409).send({ error: "Already marked as delivered." });
    const now = new Date();
    const pledge = await db.$transaction(async (tx) => {
      const job = await tx.careJob.update({ where: { id: j.id }, data: { status: "DELIVERED", deliveredAt: now, pinExpiresAt: new Date(now.getTime() + 15 * 60_000) }, select: { requestId: true } });
      await tx.careRequest.update({ where: { id: job.requestId }, data: { status: "DELIVERED", scrubAt: new Date(now.getTime() + SCRUB_AFTER_DAYS * DAY) } });
      await tx.impactCreditLedger.createMany({ data: [{ userId: req.user!.id, credits: DELIVERY_CREDITS, reason: "CARE_DELIVERY", sourceId: j.id }], skipDuplicates: true });
      return usePledge(tx, job.requestId);
    });
    if (pledge) await notify(db, pledge.userId, pledge.note, req.log);
    await issueReferences(db, req.user!.id);
    return { ok: true, credits: DELIVERY_CREDITS, pinGoneAt: new Date(now.getTime() + 15 * 60_000) };
  });

};

export default careExtras;
