import type { FastifyPluginAsync } from "fastify";
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { rolesFrom } from "../../plugins/auth.js";
import { sanitizeText } from "../../common/sanitize.js";
import { NMW_KEY } from "../../common/nmw.js";
import { saveSetting } from "../site/site.service.js";
import { BADGES, TRAINING_CATEGORIES, readRates } from "../jobs/jobs.shared.js";
import { audit, idParams, invalid, page, pageQuery } from "./admin.service.js";

// Jobs hub admin, mounted at /admin/jobs. Moderators and above handle employers and vacancies. Admins edit the minimum
// wage rates, the term dates and the training directory. Every change is audited.

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use the date format YYYY-MM-DD.").refine((d) => !Number.isNaN(Date.parse(d)), "Not a real date.");
const rateBody = z.object({
  band: z.string().trim().regex(/^[A-Z0-9_]{1,30}$/, "Use capital letters, digits and underscores, for example 21_PLUS."),
  label: z.string().trim().min(2).max(60),
  minAge: z.number().int().min(0).max(120).nullable(),
  maxAge: z.number().int().min(0).max(120).nullable(),
  pence: z.number().int().min(1).max(10_000),
  effectiveFrom: date,
}).strict();
const nmwBody = z.object({ rates: z.array(rateBody).min(1).max(100) }).strict();

const termBody = z.object({ label: z.string().trim().min(2).max(80), startsOn: date, endsOn: date }).strict()
  .refine((t) => t.endsOn >= t.startsOn, { message: "The end date must not be before the start date.", path: ["endsOn"] });

const courseBody = z.object({
  title: z.string().trim().min(3).max(140),
  provider: z.string().trim().min(2).max(120),
  summary: z.string().trim().min(10).max(400),
  eligibility: z.string().trim().max(300).nullable().optional(),
  category: z.enum(TRAINING_CATEGORIES),
  applyUrl: z.string().trim().url().max(500).refine((u) => /^https:\/\//i.test(u), "The apply link must start with https://"),
  open: z.boolean().default(true),
  published: z.boolean().default(true),
  sortOrder: z.number().int().min(0).max(10_000).default(0),
}).strict();

const reason = z.string().trim().min(3, "Give a reason the employer can read.").max(300);

const adminJobsRoutes: FastifyPluginAsync = async (app) => {
  const moderator = { preHandler: app.requireRole(...rolesFrom("MODERATOR")) };
  const admins = { preHandler: app.requireRole(...rolesFrom("ADMIN")) };
  app.addHook("onSend", async (_req, reply) => {
    reply.header("Cache-Control", "no-store");
  });
  const notFound = (reply: { code: (n: number) => { send: (b: object) => unknown } }) => reply.code(404).send({ error: "Not found" });

  // ---- employers and badge levels ----

  app.get("/employers", moderator, async (req, reply) => {
    const q = pageQuery.extend({ q: z.string().trim().max(100).optional() }).safeParse(req.query);
    if (!q.success) return invalid(reply, q.error);
    const where: Prisma.EmployerProfileWhereInput = q.data.q ? { OR: [{ businessName: { contains: q.data.q, mode: "insensitive" } }, { user: { email: { contains: q.data.q, mode: "insensitive" } } }] } : {};
    const [total, items] = await app.prisma.$transaction([
      app.prisma.employerProfile.count({ where }),
      app.prisma.employerProfile.findMany({
        where, orderBy: { createdAt: "desc" }, ...page(q.data),
        select: { id: true, businessName: true, badge: true, postcode: true, whatsapp: true, createdAt: true, user: { select: { name: true, email: true } }, _count: { select: { jobs: true } } },
      }),
    ]);
    return { items, total, page: q.data.page, pageSize: q.data.pageSize, badges: BADGES };
  });

  app.patch("/employers/:id/badge", moderator, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const b = z.object({ badge: z.enum(BADGES) }).strict().safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    const e = p.success ? await app.prisma.employerProfile.findUnique({ where: { id: p.data.id }, select: { id: true, badge: true } }) : null;
    if (!e) return notFound(reply);
    await app.prisma.$transaction([
      app.prisma.employerProfile.update({ where: { id: e.id }, data: { badge: b.data.badge } }),
      audit(app.prisma, req.admin!.id, "EMPLOYER_BADGE", "EmployerProfile", e.id, { from: e.badge, to: b.data.badge }),
    ]);
    return { ok: true };
  });

  // ---- vacancies ----

  app.get("/vacancies", moderator, async (req, reply) => {
    const q = pageQuery.extend({ status: z.enum(["ACTIVE", "CLOSED", "REMOVED"]).optional() }).safeParse(req.query);
    if (!q.success) return invalid(reply, q.error);
    const where: Prisma.JobWhereInput = q.data.status ? { status: q.data.status } : {};
    const [total, items] = await app.prisma.$transaction([
      app.prisma.job.count({ where }),
      app.prisma.job.findMany({
        where, orderBy: { createdAt: "desc" }, ...page(q.data),
        select: {
          id: true, title: true, track: true, payPence: true, ageBand: true, hoursPerWeek: true, status: true, removalReason: true, postcode: true, createdAt: true,
          employer: { select: { businessName: true, badge: true, user: { select: { email: true } } } }, _count: { select: { applications: true } },
        },
      }),
    ]);
    return { items, total, page: q.data.page, pageSize: q.data.pageSize };
  });

  app.post("/vacancies/:id/remove", moderator, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const b = z.object({ reason }).strict().safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    const j = p.success ? await app.prisma.job.findFirst({ where: { id: p.data.id, status: { not: "REMOVED" } }, select: { id: true, status: true } }) : null;
    if (!j) return notFound(reply);
    await app.prisma.$transaction([
      app.prisma.job.update({ where: { id: j.id }, data: { status: "REMOVED", removalReason: sanitizeText(b.data.reason) } }),
      audit(app.prisma, req.admin!.id, "JOB_REMOVE", "Job", j.id, { from: j.status, reason: b.data.reason }),
    ]);
    return { ok: true };
  });

  // ---- National Minimum Wage rates (SiteSetting "nmw") ----

  app.get("/nmw", admins, async () => ({ rates: await readRates(app.prisma) }));

  app.put("/nmw", admins, async (req, reply) => {
    const b = nmwBody.safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    const keys = b.data.rates.map((r) => `${r.band}|${r.effectiveFrom}`);
    if (new Set(keys).size !== keys.length) return reply.code(400).send({ error: "Please check the highlighted fields.", fieldErrors: { rates: "Each age band can have only one rate for each effective date." } });
    await app.prisma.$transaction(async (tx) => {
      await saveSetting(tx, NMW_KEY, { rates: b.data.rates }, req.admin!.id);
      await audit(tx, req.admin!.id, "UPDATE_NMW", "SiteSetting", NMW_KEY, { rates: b.data.rates.length });
    });
    return { rates: await readRates(app.prisma) };
  });

  // ---- term dates ----

  app.get("/terms", admins, async () => ({
    items: (await app.prisma.termPeriod.findMany({ orderBy: { startsOn: "asc" } })).map((t) => ({ id: t.id, label: t.label, startsOn: t.startsOn.toISOString().slice(0, 10), endsOn: t.endsOn.toISOString().slice(0, 10) })),
  }));

  app.post("/terms", admins, async (req, reply) => {
    const b = termBody.safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    const t = await app.prisma.termPeriod.create({ data: { label: sanitizeText(b.data.label), startsOn: new Date(b.data.startsOn), endsOn: new Date(b.data.endsOn) }, select: { id: true } });
    await audit(app.prisma, req.admin!.id, "TERM_CREATE", "TermPeriod", t.id, b.data);
    return reply.code(201).send({ ok: true, id: t.id });
  });

  app.delete("/terms/:id", admins, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const t = p.success ? await app.prisma.termPeriod.findUnique({ where: { id: p.data.id }, select: { id: true, label: true } }) : null;
    if (!t) return notFound(reply);
    await app.prisma.$transaction([
      app.prisma.termPeriod.delete({ where: { id: t.id } }),
      audit(app.prisma, req.admin!.id, "TERM_DELETE", "TermPeriod", t.id, { label: t.label }),
    ]);
    return { ok: true };
  });

  // ---- training directory ----

  app.get("/training", admins, async () => ({ items: await app.prisma.trainingCourse.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }] }), categories: TRAINING_CATEGORIES }));

  const clean = (d: z.infer<typeof courseBody>) => ({
    ...d, title: sanitizeText(d.title), provider: sanitizeText(d.provider), summary: sanitizeText(d.summary), eligibility: d.eligibility ? sanitizeText(d.eligibility) : null,
  });

  app.post("/training", admins, async (req, reply) => {
    const b = courseBody.safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    const c = await app.prisma.trainingCourse.create({ data: clean(b.data), select: { id: true } });
    await audit(app.prisma, req.admin!.id, "TRAINING_CREATE", "TrainingCourse", c.id, { title: b.data.title });
    return reply.code(201).send({ ok: true, id: c.id });
  });

  app.put("/training/:id", admins, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const b = courseBody.safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    const c = p.success ? await app.prisma.trainingCourse.findUnique({ where: { id: p.data.id }, select: { id: true } }) : null;
    if (!c) return notFound(reply);
    await app.prisma.$transaction([
      app.prisma.trainingCourse.update({ where: { id: c.id }, data: clean(b.data) }),
      audit(app.prisma, req.admin!.id, "TRAINING_UPDATE", "TrainingCourse", c.id, { title: b.data.title }),
    ]);
    return { ok: true };
  });

  app.delete("/training/:id", admins, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const c = p.success ? await app.prisma.trainingCourse.findUnique({ where: { id: p.data.id }, select: { id: true, title: true } }) : null;
    if (!c) return notFound(reply);
    await app.prisma.$transaction([
      app.prisma.trainingCourse.delete({ where: { id: c.id } }),
      audit(app.prisma, req.admin!.id, "TRAINING_DELETE", "TrainingCourse", c.id, { title: c.title }),
    ]);
    return { ok: true };
  });
};

export default adminJobsRoutes;
