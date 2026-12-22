import type { FastifyPluginAsync } from "fastify";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { rolesFrom } from "../../plugins/auth.js";
import { sanitizeText } from "../../common/sanitize.js";
import { slugify } from "../../common/slug.js";
import { GUIDE_CATEGORIES } from "../../common/portal.js";
import { audit, idParams, invalid, page, pageQuery } from "../admin/admin.service.js";

// MOD-004 admin. ADMIN edits guides and the checklist. MODERATOR and above work the two request queues, which are
// matched by hand: nothing is assigned automatically.

const STATUSES = ["NEW", "ASSIGNED", "COMPLETED", "DECLINED"] as const;
const text = (max: number) => z.string().trim().min(1, "This is required.").max(max).transform(sanitizeText);
const optText = (max: number) => z.string().trim().max(max).transform((v) => (v ? sanitizeText(v) : null)).nullable().optional();

const guideFields = z.object({
  title: text(160),
  titleBn: optText(160),
  summary: text(300),
  summaryBn: optText(300),
  body: text(20_000),
  bodyBn: optText(20_000),
  category: z.enum(GUIDE_CATEGORIES),
  zoneSlug: z.string().trim().max(60).nullable().optional().transform((v) => v || null),
  tags: z.array(z.string().trim().toLowerCase().min(1).max(40)).max(12).default([]),
  published: z.boolean().default(false),
});
const guideCreate = guideFields.extend({ slug: z.string().trim().max(120).optional() }).strict();
const guidePatch = guideFields.partial().strict();

const itemFields = z.object({
  day: z.number().int().min(1).max(30),
  sortOrder: z.number().int().min(0).max(1000).default(0),
  title: text(200),
  titleBn: optText(200),
  detail: optText(1000),
  active: z.boolean().default(true),
});
const itemPatch = itemFields.partial().strict();

const queueQuery = pageQuery.extend({ status: z.enum(STATUSES).optional(), kind: z.enum(["HOST_MEAL", "ARRIVAL_BUDDY"]).optional() });
const queuePatch = z
  .object({ status: z.enum(STATUSES), assignedTo: optText(120), adminNote: optText(500) })
  .strict();

export const MENTOR_CREDITS = 10; // CLIENT-REVIEW: the document does not say how many points a mentor earns

const portalAdminRoutes: FastifyPluginAsync = async (app) => {
  const editors = { preHandler: app.requireRole(...rolesFrom("ADMIN")) };
  const staff = { preHandler: app.requireRole(...rolesFrom("MODERATOR")) };
  const dup = (e: unknown) => e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002";

  // Guides
  app.get("/guides", editors, async (req, reply) => {
    const q = pageQuery.safeParse(req.query);
    if (!q.success) return invalid(reply, q.error);
    const [total, items] = await Promise.all([
      app.prisma.guideArticle.count(),
      app.prisma.guideArticle.findMany({ orderBy: { updatedAt: "desc" }, ...page(q.data) }),
    ]);
    return { total, page: q.data.page, pageSize: q.data.pageSize, items };
  });

  app.post("/guides", editors, async (req, reply) => {
    const b = guideCreate.safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    const slug = slugify(b.data.slug || b.data.title);
    if (!slug) return reply.code(400).send({ error: "Please check the highlighted fields.", fieldErrors: { slug: "Enter a web address name." } });
    if (await app.prisma.guideArticle.findUnique({ where: { slug }, select: { id: true } })) return reply.code(409).send({ error: "Please check the highlighted fields.", fieldErrors: { slug: "A guide with that web address already exists." } });
    try {
      const { slug: _s, ...rest } = b.data;
      const row = await app.prisma.guideArticle.create({ data: { ...rest, slug, titleBn: rest.titleBn ?? null, summaryBn: rest.summaryBn ?? null, bodyBn: rest.bodyBn ?? null } });
      await audit(app.prisma, req.admin!.id, "GUIDE_CREATE", "GuideArticle", row.id, { slug });
      return reply.code(201).send(row);
    } catch (e) {
      if (dup(e)) return reply.code(409).send({ error: "Please check the highlighted fields.", fieldErrors: { slug: "A guide with that web address already exists." } });
      throw e;
    }
  });

  app.patch("/guides/:id", editors, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const b = guidePatch.safeParse(req.body);
    if (!p.success) return reply.code(404).send({ error: "Not found" });
    if (!b.success) return invalid(reply, b.error);
    if (!(await app.prisma.guideArticle.findUnique({ where: { id: p.data.id }, select: { id: true } }))) return reply.code(404).send({ error: "Not found" });
    const row = await app.prisma.guideArticle.update({ where: { id: p.data.id }, data: b.data });
    await audit(app.prisma, req.admin!.id, "GUIDE_UPDATE", "GuideArticle", row.id, { fields: Object.keys(b.data) });
    return row;
  });

  app.delete("/guides/:id", editors, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    if (!p.success) return reply.code(404).send({ error: "Not found" });
    const r = await app.prisma.guideArticle.deleteMany({ where: { id: p.data.id } });
    if (!r.count) return reply.code(404).send({ error: "Not found" });
    await audit(app.prisma, req.admin!.id, "GUIDE_DELETE", "GuideArticle", p.data.id);
    return { ok: true };
  });

  // Checklist items (all 30 days, including empty ones)
  app.get("/checklist", editors, async () => ({
    items: await app.prisma.checklistItem.findMany({ orderBy: [{ day: "asc" }, { sortOrder: "asc" }, { title: "asc" }] }),
  }));

  app.post("/checklist", editors, async (req, reply) => {
    const b = itemFields.strict().safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    const row = await app.prisma.checklistItem.create({ data: { ...b.data, titleBn: b.data.titleBn ?? null, detail: b.data.detail ?? null } });
    await audit(app.prisma, req.admin!.id, "CHECKLIST_CREATE", "ChecklistItem", row.id, { day: row.day });
    return reply.code(201).send(row);
  });

  app.patch("/checklist/:id", editors, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const b = itemPatch.safeParse(req.body);
    if (!p.success) return reply.code(404).send({ error: "Not found" });
    if (!b.success) return invalid(reply, b.error);
    if (!(await app.prisma.checklistItem.findUnique({ where: { id: p.data.id }, select: { id: true } }))) return reply.code(404).send({ error: "Not found" });
    const row = await app.prisma.checklistItem.update({ where: { id: p.data.id }, data: b.data });
    await audit(app.prisma, req.admin!.id, "CHECKLIST_UPDATE", "ChecklistItem", row.id, { fields: Object.keys(b.data) });
    return row;
  });

  // Deleting also removes the ticks of every member (cascade). Turn an item off instead to keep them.
  app.delete("/checklist/:id", editors, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    if (!p.success) return reply.code(404).send({ error: "Not found" });
    const r = await app.prisma.checklistItem.deleteMany({ where: { id: p.data.id } });
    if (!r.count) return reply.code(404).send({ error: "Not found" });
    await audit(app.prisma, req.admin!.id, "CHECKLIST_DELETE", "ChecklistItem", p.data.id);
    return { ok: true };
  });

  // The two queues. The requester's contact details are shown to staff so they can match and reply by hand.
  const user = { select: { name: true, email: true, phone: true, postcode: true } } as const;

  app.get("/mentor-requests", staff, async (req, reply) => {
    const q = queueQuery.safeParse(req.query);
    if (!q.success) return invalid(reply, q.error);
    const where = q.data.status ? { status: q.data.status } : {};
    const [total, items] = await Promise.all([
      app.prisma.mentorRequest.count({ where }),
      app.prisma.mentorRequest.findMany({ where, orderBy: { createdAt: "desc" }, include: { user }, ...page(q.data) }),
    ]);
    return { total, page: q.data.page, pageSize: q.data.pageSize, items };
  });

  // Host meal and Arrival Buddy. For a buddy request, cohort counts the other open requests from the same area and
  // arrival month, so the team can pair newcomers by hand.
  app.get("/extra-requests", staff, async (req, reply) => {
    const q = queueQuery.safeParse(req.query);
    if (!q.success) return invalid(reply, q.error);
    const where = { ...(q.data.status ? { status: q.data.status } : {}), ...(q.data.kind ? { kind: q.data.kind } : {}) };
    const [total, rows] = await Promise.all([
      app.prisma.portalExtraRequest.count({ where }),
      app.prisma.portalExtraRequest.findMany({ where, orderBy: { createdAt: "desc" }, include: { user }, ...page(q.data) }),
    ]);
    const items = await Promise.all(
      rows.map(async (r) => ({
        ...r,
        cohort: r.kind === "ARRIVAL_BUDDY" && r.arrivalMonth
          ? await app.prisma.portalExtraRequest.count({ where: { kind: "ARRIVAL_BUDDY", area: r.area, arrivalMonth: r.arrivalMonth, status: { in: ["NEW", "ASSIGNED"] }, id: { not: r.id } } })
          : 0,
        // Suggested pairs: newcomers from the same area who arrive in the same month.
        matches: r.kind === "ARRIVAL_BUDDY" && r.arrivalMonth
          ? (await app.prisma.portalExtraRequest.findMany({ where: { kind: "ARRIVAL_BUDDY", area: r.area, arrivalMonth: r.arrivalMonth, status: { in: ["NEW", "ASSIGNED"] }, id: { not: r.id }, userId: { not: r.userId } }, orderBy: { createdAt: "asc" }, take: 3, select: { id: true, language: true, user: { select: { name: true, email: true } } } }))
          : [],
      }))
    );
    return { total, page: q.data.page, pageSize: q.data.pageSize, items };
  });

  app.patch("/extra-requests/:id", staff, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const b = queuePatch.omit({ assignedTo: true }).safeParse(req.body);
    if (!p.success) return reply.code(404).send({ error: "Not found" });
    if (!b.success) return invalid(reply, b.error);
    if (!(await app.prisma.portalExtraRequest.findUnique({ where: { id: p.data.id }, select: { id: true } }))) return reply.code(404).send({ error: "Not found" });
    const row = await app.prisma.portalExtraRequest.update({ where: { id: p.data.id }, data: { status: b.data.status, adminNote: b.data.adminNote ?? null } });
    await audit(app.prisma, req.admin!.id, "PORTAL_EXTRA_UPDATE", "PortalExtraRequest", row.id, { status: row.status, kind: row.kind });
    return row;
  });

  app.get("/welcome-pack-requests", staff, async (req, reply) => {
    const q = queueQuery.safeParse(req.query);
    if (!q.success) return invalid(reply, q.error);
    const where = q.data.status ? { status: q.data.status } : {};
    const [total, items] = await Promise.all([
      app.prisma.welcomePackRequest.count({ where }),
      app.prisma.welcomePackRequest.findMany({ where, orderBy: { createdAt: "desc" }, include: { user }, ...page(q.data) }),
    ]);
    return { total, page: q.data.page, pageSize: q.data.pageSize, items };
  });

  app.patch("/mentor-requests/:id", staff, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const b = queuePatch.safeParse(req.body);
    if (!p.success) return reply.code(404).send({ error: "Not found" });
    if (!b.success) return invalid(reply, b.error);
    if (!(await app.prisma.mentorRequest.findUnique({ where: { id: p.data.id }, select: { id: true } }))) return reply.code(404).send({ error: "Not found" });
    const row = await app.prisma.mentorRequest.update({ where: { id: p.data.id }, data: { status: b.data.status, assignedTo: b.data.assignedTo ?? null, adminNote: b.data.adminNote ?? null } });
    // Community Contribution Points: when the helper is named by their BayConnect email, a completed request earns them
    // points once. The unique key on the ledger stops a second award.
    let points = 0;
    if (row.status === "COMPLETED" && row.assignedTo?.includes("@")) {
      const helper = await app.prisma.user.findFirst({ where: { email: row.assignedTo.trim().toLowerCase(), deletedAt: null }, select: { id: true } });
      if (helper && helper.id !== row.userId) {
        points = (await app.prisma.impactCreditLedger.createMany({ data: [{ userId: helper.id, credits: MENTOR_CREDITS, reason: "MENTOR_HELP", sourceId: row.id }], skipDuplicates: true })).count * MENTOR_CREDITS;
      }
    }
    await audit(app.prisma, req.admin!.id, "MENTOR_REQUEST_UPDATE", "MentorRequest", row.id, { status: row.status, points });
    return { ...row, pointsAwarded: points };
  });

  app.patch("/welcome-pack-requests/:id", staff, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const b = queuePatch.omit({ assignedTo: true }).safeParse(req.body);
    if (!p.success) return reply.code(404).send({ error: "Not found" });
    if (!b.success) return invalid(reply, b.error);
    if (!(await app.prisma.welcomePackRequest.findUnique({ where: { id: p.data.id }, select: { id: true } }))) return reply.code(404).send({ error: "Not found" });
    const row = await app.prisma.welcomePackRequest.update({ where: { id: p.data.id }, data: { status: b.data.status, adminNote: b.data.adminNote ?? null } });
    await audit(app.prisma, req.admin!.id, "WELCOME_PACK_UPDATE", "WelcomePackRequest", row.id, { status: row.status });
    return row;
  });

  app.get("/counts", staff, async () => {
    const [mentor, pack, extra] = await Promise.all([
      app.prisma.mentorRequest.count({ where: { status: "NEW" } }),
      app.prisma.welcomePackRequest.count({ where: { status: "NEW" } }),
      app.prisma.portalExtraRequest.count({ where: { status: "NEW" } }),
    ]);
    return { mentor, pack, extra };
  });
};

export default portalAdminRoutes;
