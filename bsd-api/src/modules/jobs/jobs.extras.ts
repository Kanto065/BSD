import type { FastifyPluginAsync } from "fastify";
import type { PrismaClient } from "@prisma/client";
import { z } from "zod";
import { openJson, sealJson } from "../../common/care-crypto.js";
import { COVER_DAYS, MAX_ACTIVE_COVERS, cvSchema, cvScore, isNi, isShareCode, normaliseNi, normaliseShareCode, shareExpiry, type CvData } from "../../common/jobs-extras.js";
import { checkPay } from "../../common/nmw.js";
import { sanitizeText } from "../../common/sanitize.js";
import { LOCKED_MESSAGE, londonDate } from "../../common/ukvi.js";
import { idParams, invalid } from "../admin/admin.service.js";
import { approvedMinutes } from "../impact/impact.routes.js";
import { DAY, memberWeek, readRates } from "./jobs.shared.js";

// J3 CV builder, J4 right to work vault, J7 emergency shift cover. Registered inside jobs.routes.ts, paths are /jobs/...
// The NI number and share code are sealed with AES-256-GCM (the Community Care key). A saved share code is wiped after 24 hours.

/** Wipes every share code past its time. Safe to run twice. */
export async function purgeExpiredShareCodes(prisma: PrismaClient, now = new Date()): Promise<number> {
  const r = await prisma.jobVault.updateMany({
    where: { shareExpiresAt: { lte: now } },
    data: { shareCipher: null, shareIv: null, shareTag: null, shareExpiresAt: null },
  });
  return r.count;
}

const vaultBody = z.object({
  niNumber: z.string().trim().max(20).optional(),
  shareCode: z.string().trim().max(20).optional(),
}).strict().refine((v) => v.niNumber || v.shareCode, { message: "Enter an NI number or a share code." });

const coverBody = z.object({
  title: z.string().trim().min(3, "Enter what you need cover for.").max(100),
  note: z.string().trim().min(10, "Add a short note.").max(500),
  payPence: z.number().int().min(1, "Enter the pay per hour.").max(100_000),
  ageBand: z.string().trim().regex(/^[A-Z0-9_]{1,30}$/, "Choose the worker age band."),
  startsAt: z.coerce.date({ errorMap: () => ({ message: "Choose when cover starts." }) }),
  hours: z.number().min(0.5, "Enter the length of the shift.").max(16, "A shift cannot be longer than 16 hours.").optional(),
  rightToWork: z.boolean().default(true),
}).strict();

const jobsExtras: FastifyPluginAsync = async (app) => {
  const member = app.requireModule("HUB");
  const db = app.prisma;
  const nf = (reply: { code: (n: number) => { send: (b: object) => unknown } }) => reply.code(404).send({ error: "Not found." });

  const timer = setInterval(() => void purgeExpiredShareCodes(db).catch(() => undefined), 15 * 60_000);
  timer.unref();
  app.addHook("onClose", async () => clearInterval(timer));

  // ---- J3 CV ----

  app.get("/cv", { preHandler: member }, async (req) => {
    const userId = req.user!.id;
    const [row, minutes] = await Promise.all([
      db.jobCv.findUnique({ where: { userId } }),
      approvedMinutes(db, userId),
    ]);
    const parsed = row ? cvSchema.safeParse(row.data) : null;
    return { data: parsed?.success ? parsed.data : null, ...(parsed?.success ? cvScore(parsed.data) : { score: 0, tips: [] as string[] }), volunteerHours: Math.round((minutes / 60) * 10) / 10 };
  });

  app.put("/cv", { preHandler: member }, async (req, reply) => {
    const b = cvSchema.safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    const clean: CvData = JSON.parse(JSON.stringify(b.data), (_k, v) => (typeof v === "string" ? sanitizeText(v) : v));
    await db.jobCv.upsert({ where: { userId: req.user!.id }, create: { userId: req.user!.id, data: clean }, update: { data: clean } });
    return { ok: true, ...cvScore(clean) };
  });

  // ---- J4 vault ----

  app.get("/vault", { preHandler: member }, async (req) => {
    await purgeExpiredShareCodes(db);
    const v = await db.jobVault.findUnique({ where: { userId: req.user!.id } });
    return { ni: { set: !!v?.niCipher, hint: v?.niHint ?? null }, shareCode: { set: !!v?.shareCipher, expiresAt: v?.shareExpiresAt ?? null } };
  });

  app.put("/vault", { preHandler: member, config: { rateLimit: { max: 20, timeWindow: "1 hour" } } }, async (req, reply) => {
    const b = vaultBody.safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    const errors: Record<string, string> = {};
    if (b.data.niNumber && !isNi(b.data.niNumber)) errors.niNumber = "That does not look like a National Insurance number, for example AB123456C.";
    if (b.data.shareCode && !isShareCode(b.data.shareCode)) errors.shareCode = "A share code has 9 letters and numbers, for example W12 345 678.";
    if (Object.keys(errors).length) return reply.code(400).send({ error: "Please check the highlighted fields.", fieldErrors: errors });
    const data: Record<string, unknown> = {};
    if (b.data.niNumber) {
      const ni = normaliseNi(b.data.niNumber);
      const s = sealJson({ v: ni });
      Object.assign(data, { niCipher: s.cipher, niIv: s.iv, niTag: s.authTag, niHint: ni.slice(-2) });
    }
    if (b.data.shareCode) {
      const s = sealJson({ v: normaliseShareCode(b.data.shareCode) });
      Object.assign(data, { shareCipher: s.cipher, shareIv: s.iv, shareTag: s.authTag, shareExpiresAt: shareExpiry() });
    }
    await db.jobVault.upsert({ where: { userId: req.user!.id }, create: { userId: req.user!.id, ...data }, update: data });
    return { ok: true };
  });

  app.post("/vault/reveal", { preHandler: member, config: { rateLimit: { max: 20, timeWindow: "1 hour" } } }, async (req, reply) => {
    const b = z.object({ field: z.enum(["ni", "shareCode"]) }).strict().safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    await purgeExpiredShareCodes(db);
    const v = await db.jobVault.findUnique({ where: { userId: req.user!.id } });
    const s = b.data.field === "ni" ? (v?.niCipher && v.niIv && v.niTag ? { cipher: v.niCipher, iv: v.niIv, authTag: v.niTag } : null) : v?.shareCipher && v.shareIv && v.shareTag ? { cipher: v.shareCipher, iv: v.shareIv, authTag: v.shareTag } : null;
    if (!s) return nf(reply);
    const { v: value } = openJson<{ v: string }>({ cipher: Buffer.from(s.cipher), iv: Buffer.from(s.iv), authTag: Buffer.from(s.authTag) });
    return { value, showForSeconds: 30 };
  });

  app.delete("/vault", { preHandler: member }, async (req) => {
    await db.jobVault.deleteMany({ where: { userId: req.user!.id } });
    return { ok: true };
  });

  // ---- J7 emergency shift cover ----

  app.get("/cover", async () => {
    const now = new Date();
    const rows = await db.jobCover.findMany({
      where: { status: "OPEN", expiresAt: { gt: now } }, orderBy: { createdAt: "desc" }, take: 50,
      select: { id: true, title: true, note: true, payPence: true, startsAt: true, postcodeDistrict: true, createdAt: true, hours: true, rightToWork: true, employer: { select: { businessName: true, badge: true } }, _count: { select: { applies: true } } },
    });
    return { items: rows.map(({ employer, _count, ...r }) => ({ ...r, employer: { name: employer.businessName, badge: employer.badge }, applicants: _count.applies })) };
  });

  app.post("/cover", { preHandler: member, config: { rateLimit: { max: 10, timeWindow: "1 hour" } } }, async (req, reply) => {
    const profile = await db.employerProfile.findUnique({ where: { userId: req.user!.id }, select: { id: true, postcodeDistrict: true } });
    if (!profile) return reply.code(409).send({ error: "Add your business details first.", code: "employer_profile_required" });
    const b = coverBody.safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    const pay = checkPay(await readRates(db), b.data.ageBand, b.data.payPence, londonDate(new Date()));
    if (!pay.ok) return reply.code(422).send({ error: pay.message, code: "below_minimum_wage", minimumPence: pay.minimumPence, fieldErrors: { payPence: pay.message } });
    if (b.data.startsAt.getTime() < Date.now() - 3_600_000) return reply.code(400).send({ error: "Please check the highlighted fields.", fieldErrors: { startsAt: "Cover must start from now on." } });
    const now = new Date();
    if ((await db.jobCover.count({ where: { employerId: profile.id, status: "OPEN", expiresAt: { gt: now } } })) >= MAX_ACTIVE_COVERS) return reply.code(409).send({ error: `You can have up to ${MAX_ACTIVE_COVERS} open cover requests.` });
    const row = await db.jobCover.create({
      data: { employerId: profile.id, title: sanitizeText(b.data.title), note: sanitizeText(b.data.note), payPence: b.data.payPence, startsAt: b.data.startsAt, hours: b.data.hours ?? null, rightToWork: b.data.rightToWork, postcodeDistrict: profile.postcodeDistrict, expiresAt: new Date(now.getTime() + COVER_DAYS * DAY) },
      select: { id: true },
    });
    return reply.code(201).send({ ok: true, id: row.id });
  });

  app.get("/cover/mine", { preHandler: member }, async (req) => {
    const rows = await db.jobCover.findMany({
      where: { employer: { userId: req.user!.id } }, orderBy: { createdAt: "desc" }, take: 50,
      select: { id: true, title: true, status: true, startsAt: true, expiresAt: true, applies: { orderBy: { createdAt: "asc" }, select: { user: { select: { name: true, badges: { where: { badge: "STUDENT" }, select: { badge: true } }, jobVault: { select: { shareExpiresAt: true } } } } } } },
    });
    const now = new Date();
    return {
      items: rows.map(({ applies, ...r }) => ({
        ...r, applicants: applies.map((a) => a.user.name),
        // The employer sees whether a share code is ready, never the code. The applicant shares it in the chat or in person.
        people: applies.map(({ user }) => ({ name: user.name, student: user.badges.length > 0, shareCodeReady: !!user.jobVault?.shareExpiresAt && user.jobVault.shareExpiresAt > now })),
      })),
    };
  });

  // What the signed in member did on the open requests, and whether the UKVI lock is on before they tap Apply.
  app.get("/cover/state", { preHandler: member }, async (req) => {
    const userId = req.user!.id;
    const cover = { status: "OPEN", expiresAt: { gt: new Date() } };
    const [saves, applies, week] = await Promise.all([
      db.jobCoverSave.findMany({ where: { userId, cover }, select: { coverId: true } }),
      db.jobCoverApply.findMany({ where: { userId, cover }, select: { coverId: true } }),
      memberWeek(db, userId),
    ]);
    return { saved: saves.map((s) => s.coverId), applied: applies.map((a) => a.coverId), locked: week.status === "LOCKED" };
  });

  app.post("/cover/:id/save", { preHandler: member }, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const cover = p.success ? await db.jobCover.findFirst({ where: { id: p.data.id, status: "OPEN" }, select: { id: true } }) : null;
    if (!cover) return nf(reply);
    await db.jobCoverSave.createMany({ data: [{ coverId: cover.id, userId: req.user!.id }], skipDuplicates: true });
    return { ok: true };
  });
  app.delete("/cover/:id/save", { preHandler: member }, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    if (!p.success) return nf(reply);
    await db.jobCoverSave.deleteMany({ where: { coverId: p.data.id, userId: req.user!.id } });
    return { ok: true };
  });

  app.post("/cover/:id/status", { preHandler: member }, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const b = z.object({ status: z.enum(["FILLED", "CLOSED"]) }).strict().safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    const r = p.success ? await db.jobCover.updateMany({ where: { id: p.data.id, status: "OPEN", employer: { userId: req.user!.id } }, data: { status: b.data.status } }) : { count: 0 };
    return r.count ? { ok: true } : nf(reply);
  });

  // The UKVI rule is enforced here: a student at 19.5 hours or more this week cannot apply, whatever the button shows.
  app.post("/cover/:id/apply", { preHandler: member, config: { rateLimit: { max: 30, timeWindow: "1 hour" } } }, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const cover = p.success ? await db.jobCover.findFirst({ where: { id: p.data.id, status: "OPEN", expiresAt: { gt: new Date() } }, select: { id: true, employer: { select: { userId: true } } } }) : null;
    if (!cover) return nf(reply);
    const userId = req.user!.id;
    if (cover.employer.userId === userId) return reply.code(409).send({ error: "You cannot apply to your own cover request." });
    if ((await memberWeek(db, userId)).status === "LOCKED") return reply.code(409).send({ error: LOCKED_MESSAGE, code: "ukvi_locked" });
    const r = await db.jobCoverApply.createMany({ data: [{ coverId: cover.id, userId }], skipDuplicates: true });
    return r.count ? reply.code(201).send({ ok: true }) : reply.code(409).send({ error: "You have already applied.", code: "already_applied" });
  });
};

export default jobsExtras;
