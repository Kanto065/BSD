import type { FastifyPluginAsync } from "fastify";
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { badQuery } from "../../common/public.js";
import { DISTRICT_CENTRES, districtsWithin } from "../../common/geo.js";
import { cvSchema, cvScore } from "../../common/jobs-extras.js";
import { approvedMinutes } from "../impact/impact.routes.js";
import { checkPay, currentRates } from "../../common/nmw.js";
import { parsePostcode, INVALID_POSTCODE_MESSAGE } from "../../common/postcode.js";
import { sanitizeText } from "../../common/sanitize.js";
import { notify } from "../../common/notify.js";
import { LOCKED_MESSAGE, UKVI_DISCLAIMER, WEEKLY_LIMIT, londonDate, workedAtForDate } from "../../common/ukvi.js";
import { idParams, invalid } from "../admin/admin.service.js";
import {
  CATEGORIES, DAY, HIRING_NOW_DAYS, JOB_DAYS, MAX_ACTIVE_JOBS, TRACKS, TRAINING_CATEGORIES,
  fastResponders, jobListSelect, liveWhere, memberWeek, readRates, toJobItem,
} from "./jobs.shared.js";

// Jobs, Skills and Career API (MOD-006). Public reads, member routes (HUB module) and the employer routes.
// A job, application or log entry that belongs to someone else is a 404, never a 403.

const PAGE_SIZE = 20;
const slug = z.string().trim().toLowerCase().regex(/^[a-z0-9-]{1,100}$/);

const listQuery = z.object({
  track: z.enum(TRACKS).optional(),
  category: z.enum(CATEGORIES).optional(),
  zone: slug.optional(),
  district: z.string().trim().toUpperCase().regex(/^[A-Z]{1,2}\d[A-Z\d]?$/).optional(),
  from: z.string().trim().toUpperCase().regex(/^[A-Z]{1,2}\d[A-Z\d]?$/).optional(),
  miles: z.coerce.number().min(1).max(50).optional(),
  q: z.string().trim().max(100).optional(),
  visaSafe: z.enum(["true"]).optional(),
  hiringNow: z.enum(["true"]).optional(),
  trust: z.enum(["true"]).optional(),
  page: z.coerce.number().int().min(1).max(1000).default(1),
});

const employerBody = z.object({
  businessName: z.string().trim().min(2, "Enter the business name.").max(120),
  whatsapp: z.string().trim().regex(/^\+?[\d\s()-]{9,20}$/, "Enter a WhatsApp number such as 07700 900123."),
  postcode: z.string().trim().min(1, "Enter a postcode."),
}).strict();

const jobBody = z.object({
  title: z.string().trim().min(3, "Enter a job title.").max(100),
  description: z.string().trim().min(20, "Describe the job in at least 20 characters.").max(2000),
  track: z.enum(TRACKS),
  category: z.enum(CATEGORIES),
  payPence: z.number().int("Enter the pay per hour.").min(1, "Enter the pay per hour.").max(100_000),
  ageBand: z.string().trim().regex(/^[A-Z0-9_]{1,30}$/, "Choose the worker age band."),
  hoursPerWeek: z.number().min(1, "Enter the hours per week.").max(80, "Hours per week cannot be more than 80."),
  shiftText: z.string().trim().min(3, "Describe the shift, for example Weekend evenings.").max(120),
  postcode: z.string().trim().min(1, "Enter the job postcode."),
}).strict();

const hoursBody = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose the day you worked."),
  hours: z.number().min(0.25, "Enter the hours worked.").max(24, "A day has 24 hours.").refine((h) => Math.round(h * 4) === h * 4, "Use quarter hours, for example 6.25."),
  source: z.enum(["SELF", "VOLUNTEER"]).default("SELF"),
  note: z.string().trim().max(120).optional(),
}).strict();

import jobsExtras from "./jobs.extras.js";
import jobsSwap from "./jobs.swap.js";

const jobsRoutes: FastifyPluginAsync = async (app) => {
  await app.register(jobsExtras);
  await app.register(jobsSwap);
  app.addHook("onSend", async (_req, reply) => {
    reply.header("Cache-Control", "no-store");
  });
  const member = app.requireModule("HUB");
  const notFound = (reply: { code: (n: number) => { send: (b: object) => unknown } }) => reply.code(404).send({ error: "Not found." });

  // ---- public ----

  // Real counts only. "Verified employers" are employers the team has given a badge.
  app.get("/meta", async () => {
    const [opportunities, verifiedEmployers] = await Promise.all([
      app.prisma.job.count({ where: liveWhere() }),
      app.prisma.employerProfile.count({ where: { badge: { not: "NONE" } } }),
    ]);
    return { opportunities, verifiedEmployers, coverage: "SA1–SA34" };
  });

  // The rates employers are checked against, so the wizard can show the minimum before it is submitted.
  app.get("/nmw", async () => ({ rates: currentRates(await readRates(app.prisma), londonDate(new Date())) }));

  app.get("/training", async (req, reply) => {
    const q = z.object({ category: z.enum(TRAINING_CATEGORIES).optional() }).safeParse(req.query);
    if (!q.success) return reply.code(400).send(badQuery(q.error));
    const items = await app.prisma.trainingCourse.findMany({
      where: { published: true, ...(q.data.category ? { category: q.data.category } : {}) },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      select: { id: true, title: true, provider: true, summary: true, eligibility: true, category: true, applyUrl: true, open: true },
    });
    return { items };
  });

  // Suggestions while typing: job titles, employers, then courses. Real rows only.
  app.get("/suggest", { config: { rateLimit: { max: 120, timeWindow: "1 minute" } } }, async (req, reply) => {
    const q = z.object({ q: z.string().trim().min(2).max(60) }).safeParse(req.query);
    if (!q.success) return reply.code(400).send(badQuery(q.error));
    const has = { contains: q.data.q, mode: "insensitive" as const };
    const [jobs, employers, courses] = await Promise.all([
      app.prisma.job.findMany({ where: { AND: [liveWhere(), { OR: [{ title: has }, { postcodeDistrict: q.data.q.toUpperCase() }] }] }, orderBy: { createdAt: "desc" }, take: 5, select: { id: true, title: true, postcodeDistrict: true } }),
      app.prisma.employerProfile.findMany({ where: { businessName: has, jobs: { some: liveWhere() } }, take: 3, select: { businessName: true } }),
      app.prisma.trainingCourse.findMany({ where: { published: true, OR: [{ title: has }, { provider: has }] }, orderBy: { sortOrder: "asc" }, take: 3, select: { title: true, category: true } }),
    ]);
    return {
      items: jobs.map((j) => ({ slug: j.id, name: j.title, area: j.postcodeDistrict })),
      categories: [
        ...employers.map((e) => ({ name: e.businessName, slug: `/jobs?q=${encodeURIComponent(e.businessName)}#feed`, note: "Employer" })),
        ...courses.map((c) => ({ name: c.title, slug: `/jobs/training?category=${c.category}`, note: "Course" })),
      ],
    };
  });

  app.get("/", async (req, reply) => {
    const q = listQuery.safeParse(req.query);
    if (!q.success) return reply.code(400).send(badQuery(q.error));
    const f = q.data;
    const now = new Date();
    const and: Prisma.JobWhereInput[] = [liveWhere(now)];
    if (f.track) and.push({ track: f.track });
    if (f.category) and.push({ category: f.category });
    if (f.district) and.push({ postcodeDistrict: f.district });
    if (f.zone) {
      const zone = await app.prisma.coverageZone.findUnique({ where: { slug: f.zone }, select: { postcodeDistricts: true } });
      and.push({ postcodeDistrict: { in: zone?.postcodeDistricts ?? [] } });
    }
    const centre = f.from ? DISTRICT_CENTRES[f.from] : undefined;
    if (centre && f.miles) and.push({ postcodeDistrict: { in: districtsWithin(centre[0], centre[1], f.miles) } });
    if (f.visaSafe) and.push({ visaSafe: true });
    if (f.hiringNow) and.push({ createdAt: { gte: new Date(now.getTime() - HIRING_NOW_DAYS * DAY) } });
    if (f.trust) and.push({ employer: { badge: { not: "NONE" } } });
    if (f.q) {
      and.push({ OR: [
        { title: { contains: f.q, mode: "insensitive" } },
        { description: { contains: f.q, mode: "insensitive" } },
        { employer: { businessName: { contains: f.q, mode: "insensitive" } } },
        { postcodeDistrict: f.q.toUpperCase() },
      ] });
    }
    const where: Prisma.JobWhereInput = { AND: and };
    const [total, rows] = await Promise.all([
      app.prisma.job.count({ where }),
      app.prisma.job.findMany({ where, select: jobListSelect, orderBy: { createdAt: "desc" }, skip: (f.page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
    ]);
    const fast = await fastResponders(app.prisma, [...new Set(rows.map((r) => r.employer.id))], now);
    return { total, page: f.page, pageSize: PAGE_SIZE, items: rows.map((r) => toJobItem(r, fast)) };
  });

  // ---- member: static paths first ----

  app.get("/me", { preHandler: member }, async (req) => {
    const userId = req.user!.id;
    const now = new Date();
    const [user, badge, employer, applications, saved, week, cvRow, vault, minutes, applied, hired] = await Promise.all([
      app.prisma.user.findUnique({ where: { id: userId }, select: { postcodeDistrict: true } }),
      app.prisma.userBadge.findUnique({ where: { userId_badge: { userId, badge: "STUDENT" } }, select: { badge: true } }),
      app.prisma.employerProfile.findUnique({ where: { userId }, select: { id: true, businessName: true, badge: true } }),
      app.prisma.jobApplication.count({ where: { userId, status: { in: ["SENT", "VIEWED", "SHORTLISTED"] } } }),
      app.prisma.jobSave.count({ where: { userId } }),
      memberWeek(app.prisma, userId, now),
      app.prisma.jobCv.findUnique({ where: { userId }, select: { data: true } }),
      app.prisma.jobVault.findUnique({ where: { userId }, select: { niHint: true, shareExpiresAt: true } }),
      approvedMinutes(app.prisma, userId),
      app.prisma.jobApplication.count({ where: { userId } }),
      app.prisma.jobApplication.count({ where: { userId, status: "HIRED" } }),
    ]);
    const cv = cvRow ? cvSchema.safeParse(cvRow.data) : null;
    const share = !!vault?.shareExpiresAt && vault.shareExpiresAt > now;
    const personas: ("STUDENT" | "RESIDENT" | "EMPLOYER")[] = [badge ? "STUDENT" : "RESIDENT"];
    const out: Record<string, unknown> = {
      personas, activeApplications: applications, saved,
      cvScore: cv?.success ? cvScore(cv.data).score : null, niReady: !!vault?.niHint, shareCodeReady: share, volunteerHours: Math.round((minutes / 60) * 10) / 10,
      // Section 2.2, in the order of the journey: CV, profile, opportunities, apply, skills, grow. Each is read from what the member did.
      journey: [!!cv?.success, !!badge || !!vault?.niHint || share, saved > 0 || applied > 0, applied > 0, minutes > 0, hired > 0],
    };
    if (badge) out.student = { week, limit: WEEKLY_LIMIT, disclaimer: UKVI_DISCLAIMER };
    else {
      out.resident = {
        newLocalJobs: await app.prisma.job.count({
          where: { AND: [liveWhere(now), { postcodeDistrict: user?.postcodeDistrict ?? "-" }, { createdAt: { gte: new Date(now.getTime() - HIRING_NOW_DAYS * DAY) } }] },
        }),
      };
    }
    if (employer) {
      personas.push("EMPLOYER");
      const [activeVacancies, totalApplicants, fast] = await Promise.all([
        app.prisma.job.count({ where: { AND: [liveWhere(now), { employerId: employer.id }] } }),
        app.prisma.jobApplication.count({ where: { job: { employerId: employer.id } } }),
        fastResponders(app.prisma, [employer.id], now),
      ]);
      out.employer = { businessName: employer.businessName, badge: employer.badge, activeVacancies, totalApplicants, fastResponder: fast.has(employer.id) };
    }
    return out;
  });

  app.get("/saved", { preHandler: member }, async (req) => {
    const rows = await app.prisma.jobSave.findMany({
      where: { userId: req.user!.id, job: liveWhere() }, orderBy: { createdAt: "desc" }, take: 100, select: { job: { select: jobListSelect } },
    });
    const fast = await fastResponders(app.prisma, [...new Set(rows.map((r) => r.job.employer.id))]);
    return { items: rows.map((r) => toJobItem(r.job, fast)) };
  });

  app.get("/applications", { preHandler: member }, async (req) => {
    const rows = await app.prisma.jobApplication.findMany({
      where: { userId: req.user!.id }, orderBy: { createdAt: "desc" }, take: 100,
      select: { id: true, status: true, createdAt: true, job: { select: { id: true, title: true, employer: { select: { businessName: true } } } } },
    });
    return { items: rows.map((r) => ({ id: r.id, status: r.status, createdAt: r.createdAt, jobId: r.job.id, title: r.job.title, employer: r.job.employer.businessName })) };
  });

  // ---- member: UKVI hours tracker (self-reported) ----

  app.get("/hours", { preHandler: member }, async (req) => {
    const entries = await app.prisma.workHourLog.findMany({
      where: { userId: req.user!.id }, orderBy: { workedAt: "desc" }, take: 60, select: { id: true, workedAt: true, hours: true, source: true, note: true },
    });
    return { week: await memberWeek(app.prisma, req.user!.id), entries, disclaimer: UKVI_DISCLAIMER };
  });

  app.post("/hours", { preHandler: member, config: { rateLimit: { max: 60, timeWindow: "1 hour" } } }, async (req, reply) => {
    const b = hoursBody.safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    const today = londonDate(new Date());
    const oldest = londonDate(new Date(Date.now() - 180 * DAY));
    if (b.data.date > today) return reply.code(400).send({ error: "Please check the highlighted fields.", fieldErrors: { date: "You cannot log hours for a future day." } });
    if (b.data.date < oldest) return reply.code(400).send({ error: "Please check the highlighted fields.", fieldErrors: { date: "That day is too long ago to log." } });
    const row = await app.prisma.workHourLog.create({
      data: { userId: req.user!.id, workedAt: workedAtForDate(b.data.date), hours: b.data.hours, source: b.data.source, note: b.data.note ? sanitizeText(b.data.note) : null },
      select: { id: true },
    });
    return reply.code(201).send({ ok: true, id: row.id, week: await memberWeek(app.prisma, req.user!.id) });
  });

  app.delete("/hours/:id", { preHandler: member }, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const row = p.success ? await app.prisma.workHourLog.findFirst({ where: { id: p.data.id, userId: req.user!.id }, select: { id: true } }) : null;
    if (!row) return notFound(reply);
    await app.prisma.workHourLog.delete({ where: { id: row.id } });
    return { ok: true, week: await memberWeek(app.prisma, req.user!.id) };
  });

  // ---- employer ----

  app.get("/employer", { preHandler: member }, async (req) => {
    const profile = await app.prisma.employerProfile.findUnique({ where: { userId: req.user!.id }, select: { businessName: true, whatsapp: true, postcode: true, badge: true } });
    return { profile };
  });

  app.put("/employer", { preHandler: member }, async (req, reply) => {
    const b = employerBody.safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    const pc = parsePostcode(b.data.postcode);
    if (!pc.ok) return reply.code(400).send({ error: "Please check the highlighted fields.", fieldErrors: { postcode: INVALID_POSTCODE_MESSAGE } });
    const data = { businessName: sanitizeText(b.data.businessName), whatsapp: b.data.whatsapp, postcode: pc.postcode, postcodeDistrict: pc.outward };
    // badge is never taken from the request. Only the admin routes set it.
    const profile = await app.prisma.employerProfile.upsert({
      where: { userId: req.user!.id }, create: { userId: req.user!.id, ...data }, update: data,
      select: { businessName: true, whatsapp: true, postcode: true, badge: true },
    });
    return { profile };
  });

  app.post("/employer/jobs", { preHandler: member, config: { rateLimit: { max: 10, timeWindow: "1 hour" } } }, async (req, reply) => {
    const profile = await app.prisma.employerProfile.findUnique({ where: { userId: req.user!.id }, select: { id: true } });
    if (!profile) return reply.code(409).send({ error: "Add your business details first.", code: "employer_profile_required" });
    const b = jobBody.safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    const pc = parsePostcode(b.data.postcode);
    if (!pc.ok) return reply.code(400).send({ error: "Please check the highlighted fields.", fieldErrors: { postcode: INVALID_POSTCODE_MESSAGE } });
    // The National Minimum Wage rule. The rates come from the admin-edited setting, never from code.
    const pay = checkPay(await readRates(app.prisma), b.data.ageBand, b.data.payPence, londonDate(new Date()));
    if (!pay.ok) return reply.code(422).send({ error: pay.message, code: "below_minimum_wage", minimumPence: pay.minimumPence, fieldErrors: { payPence: pay.message } });
    const active = await app.prisma.job.count({ where: { AND: [liveWhere(), { employerId: profile.id }] } });
    if (active >= MAX_ACTIVE_JOBS) return reply.code(409).send({ error: `You can have up to ${MAX_ACTIVE_JOBS} open vacancies. Close one first.` });
    const job = await app.prisma.job.create({
      data: {
        employerId: profile.id, title: sanitizeText(b.data.title), description: sanitizeText(b.data.description), track: b.data.track, category: b.data.category,
        payPence: b.data.payPence, ageBand: b.data.ageBand, hoursPerWeek: b.data.hoursPerWeek, shiftText: sanitizeText(b.data.shiftText),
        postcode: pc.postcode, postcodeDistrict: pc.outward, visaSafe: b.data.hoursPerWeek <= WEEKLY_LIMIT,
        expiresAt: new Date(Date.now() + JOB_DAYS * DAY),
      },
      select: { id: true, visaSafe: true },
    });
    return reply.code(201).send({ ok: true, id: job.id, visaSafe: job.visaSafe });
  });

  app.get("/employer/jobs", { preHandler: member }, async (req) => {
    const rows = await app.prisma.job.findMany({
      where: { employer: { userId: req.user!.id } }, orderBy: { createdAt: "desc" }, take: 100,
      select: { id: true, title: true, status: true, payPence: true, createdAt: true, expiresAt: true, removalReason: true, _count: { select: { applications: true } } },
    });
    return { items: rows.map((r) => ({ id: r.id, title: r.title, status: r.status === "ACTIVE" && r.expiresAt <= new Date() ? "EXPIRED" : r.status, payPence: r.payPence, createdAt: r.createdAt, expiresAt: r.expiresAt, removalReason: r.removalReason, applicants: r._count.applications })) };
  });

  const ownJob = async (userId: string, id: string) =>
    app.prisma.job.findFirst({ where: { id, employer: { userId } }, select: { id: true, status: true } });

  app.post("/employer/jobs/:id/close", { preHandler: member }, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const job = p.success ? await ownJob(req.user!.id, p.data.id) : null;
    if (!job) return notFound(reply);
    if (job.status === "ACTIVE") await app.prisma.job.update({ where: { id: job.id }, data: { status: "CLOSED" } });
    return { ok: true };
  });

  // Opening the list counts as the employer's first response (it marks new applications as viewed).
  app.get("/employer/jobs/:id/applicants", { preHandler: member }, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const job = p.success ? await ownJob(req.user!.id, p.data.id) : null;
    if (!job) return notFound(reply);
    await app.prisma.jobApplication.updateMany({ where: { jobId: job.id, status: "SENT" }, data: { status: "VIEWED", respondedAt: new Date() } });
    const rows = await app.prisma.jobApplication.findMany({
      where: { jobId: job.id }, orderBy: { createdAt: "desc" }, take: 200,
      select: {
        id: true, status: true, note: true, createdAt: true,
        user: { select: { name: true, email: true, phone: true, postcodeDistrict: true, badges: { select: { badge: true } } } },
      },
    });
    return {
      items: rows.map((r) => ({
        id: r.id, status: r.status, note: r.note, createdAt: r.createdAt, name: r.user.name, email: r.user.email, phone: r.user.phone,
        postcodeDistrict: r.user.postcodeDistrict, studentVerified: r.user.badges.some((x) => x.badge === "STUDENT"),
      })),
    };
  });

  app.patch("/employer/applications/:id", { preHandler: member }, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const b = z.object({ status: z.enum(["SHORTLISTED", "REJECTED", "HIRED"]) }).strict().safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    const row = p.success ? await app.prisma.jobApplication.findFirst({ where: { id: p.data.id, job: { employer: { userId: req.user!.id } } }, select: { id: true, respondedAt: true, userId: true, job: { select: { title: true } } } }) : null;
    if (!row) return notFound(reply);
    await app.prisma.jobApplication.update({ where: { id: row.id }, data: { status: b.data.status, respondedAt: row.respondedAt ?? new Date() } });
    const word = { SHORTLISTED: "shortlisted", REJECTED: "not taken forward", HIRED: "successful" }[b.data.status];
    await notify(app.prisma, row.userId, { group: "JOBS_VISAS", title: "Application update", body: `Your application for ${row.job.title} was ${word}.`, href: "/me?tab=applications" }, req.log);
    return { ok: true };
  });

  // ---- member: one job (after the static paths) ----

  const liveJob = async (id: string) => app.prisma.job.findFirst({ where: { AND: [liveWhere(), { id }] }, select: { id: true, employer: { select: { userId: true } } } });

  app.get("/:id", async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const row = p.success
      ? await app.prisma.job.findFirst({
          where: { AND: [liveWhere(), { id: p.data.id }] },
          select: { ...jobListSelect, description: true, ageBand: true },
        })
      : null;
    if (!row) return notFound(reply);
    const fast = await fastResponders(app.prisma, [row.employer.id]);
    return { ...toJobItem(row, fast), description: row.description, ageBand: row.ageBand, expiresAt: row.expiresAt };
  });

  // The employer's WhatsApp number is for signed in members only.
  app.get("/:id/contact", { preHandler: member }, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const row = p.success ? await app.prisma.job.findFirst({ where: { AND: [liveWhere(), { id: p.data.id }] }, select: { employer: { select: { whatsapp: true } } } }) : null;
    if (!row) return notFound(reply);
    return { whatsapp: row.employer.whatsapp };
  });

  app.get("/:id/state", { preHandler: member }, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    if (!p.success) return notFound(reply);
    const [saved, applied, week] = await Promise.all([
      app.prisma.jobSave.findUnique({ where: { userId_jobId: { userId: req.user!.id, jobId: p.data.id } }, select: { jobId: true } }),
      app.prisma.jobApplication.findUnique({ where: { jobId_userId: { jobId: p.data.id, userId: req.user!.id } }, select: { id: true } }),
      memberWeek(app.prisma, req.user!.id),
    ]);
    return { saved: !!saved, applied: !!applied, locked: week.status === "LOCKED", lockedMessage: week.status === "LOCKED" ? LOCKED_MESSAGE : null };
  });

  app.post("/:id/save", { preHandler: member }, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const job = p.success ? await liveJob(p.data.id) : null;
    if (!job) return notFound(reply);
    await app.prisma.jobSave.upsert({ where: { userId_jobId: { userId: req.user!.id, jobId: job.id } }, create: { userId: req.user!.id, jobId: job.id }, update: {} });
    return { ok: true };
  });

  app.delete("/:id/save", { preHandler: member }, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    if (!p.success) return notFound(reply);
    await app.prisma.jobSave.deleteMany({ where: { userId: req.user!.id, jobId: p.data.id } });
    return { ok: true };
  });

  // 1-tap apply with the member's profile. A student at or over 19.5 hours in a term-time week is stopped here, on the
  // server, whatever the button looks like.
  app.post("/:id/apply", { preHandler: member, config: { rateLimit: { max: 30, timeWindow: "1 hour" } } }, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const b = z.object({ note: z.string().trim().max(500).optional() }).strict().safeParse(req.body ?? {});
    if (!p.success || !b.success) return notFound(reply);
    const job = await liveJob(p.data.id);
    if (!job) return notFound(reply);
    if (job.employer.userId === req.user!.id) return reply.code(409).send({ error: "You cannot apply to your own vacancy." });
    const week = await memberWeek(app.prisma, req.user!.id);
    if (week.status === "LOCKED") return reply.code(409).send({ error: LOCKED_MESSAGE, code: "ukvi_locked" });
    const already = await app.prisma.jobApplication.findUnique({ where: { jobId_userId: { jobId: job.id, userId: req.user!.id } }, select: { id: true } });
    if (already) return reply.code(409).send({ error: "You have already applied.", code: "already_applied" });
    try {
      await app.prisma.jobApplication.create({ data: { jobId: job.id, userId: req.user!.id, note: b.data.note ? sanitizeText(b.data.note) : null } });
    } catch (err) {
      if ((err as { code?: string }).code === "P2002") return reply.code(409).send({ error: "You have already applied.", code: "already_applied" });
      throw err;
    }
    return reply.code(201).send({ ok: true });
  });
};

export default jobsRoutes;
