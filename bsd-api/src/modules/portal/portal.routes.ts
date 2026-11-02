import { randomInt } from "node:crypto";
import type { FastifyPluginAsync } from "fastify";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { sanitizeText } from "../../common/sanitize.js";
import { cleanWord, expandedFrom } from "../../common/search.js";
import { OUTSIDE_COVERAGE_MESSAGE } from "../../common/postcode.js";
import { GUIDE_CATEGORIES, MENTOR_HELP, PACK_ITEMS, REF_TOPICS, applyFloor, binLink, refCode, whatsappText } from "../../common/portal.js";
import { invalid, idParams } from "../admin/admin.service.js";

// MOD-004 Student & Newcomer Portal. Guides, the checklist and the counters are public. Saved progress, the WhatsApp
// reference and the two request wizards need a signed in member who has joined the hub.

const PAGE_SIZE = 12;
const searchQuery = z.object({
  q: z.string().trim().max(120).optional(),
  category: z.enum(GUIDE_CATEGORIES).optional(),
  zone: z.string().trim().max(60).optional(),
  page: z.coerce.number().int().min(1).max(500).default(1),
});
const area = z
  .string()
  .trim()
  .max(10)
  .transform((s) => s.toUpperCase().replace(/\s+/g, ""))
  .pipe(z.string().regex(/^[A-Z]{1,2}\d[A-Z\d]?$/, "Enter the first part of your postcode, for example SA1."));
const note = z.string().trim().max(300).optional();

const mentorBody = z
  .object({
    help: z.array(z.enum(MENTOR_HELP)).min(1, "Choose at least one kind of help.").max(3),
    arrivalDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a date.").optional(),
    area,
    language: z.string().trim().max(40).optional(),
    note,
  })
  .strict();
const packBody = z
  .object({
    items: z.array(z.enum(PACK_ITEMS)).min(1, "Choose at least one item.").max(3),
    householdSize: z.coerce.number().int().min(1, "Enter how many people.").max(12),
    area,
    note,
  })
  .strict();

const extraBody = z
  .object({
    kind: z.enum(["HOST_MEAL", "ARRIVAL_BUDDY"]),
    area,
    arrivalMonth: z.string().trim().regex(/^[0-9]{4}-(0[1-9]|1[0-2])$/, "Choose a month.").optional(),
    language: z.string().trim().max(40).optional(),
    note,
  })
  .strict()
  .refine((v) => v.kind !== "ARRIVAL_BUDDY" || !!v.arrivalMonth, { message: "Choose the month you arrived or arrive.", path: ["arrivalMonth"] });

const portalRoutes: FastifyPluginAsync = async (app) => {
  const hub = { preHandler: app.requireModule("HUB") };

  async function zoneOk(outward: string) {
    return !!(await app.prisma.coverageZone.findFirst({ where: { postcodeDistricts: { has: outward } }, select: { id: true } }));
  }

  // Real database counts, each hidden (null) until it passes the floor.
  app.get("/counters", async () => {
    const [views, newcomers, mentors, active] = await Promise.all([
      app.prisma.guideArticle.aggregate({ _sum: { viewCount: true } }),
      app.prisma.user.count({ where: { persona: { in: ["NEWCOMER", "FAMILY"] }, deletedAt: null } }),
      app.prisma.mentorRequest.count({ where: { status: "COMPLETED" } }),
      app.prisma.checklistItem.count({ where: { active: true } }),
    ]);
    // Members who have ticked every active checklist item.
    const ticks = active ? await app.prisma.checklistProgress.groupBy({ by: ["userId"], where: { item: { active: true } }, _count: { _all: true } }) : [];
    const finished = ticks.filter((t) => t._count._all === active).length;
    return {
      guidesViewed: applyFloor(views._sum.viewCount ?? 0),
      newcomersSupported: applyFloor(newcomers),
      studentSettlements: applyFloor(finished),
      mentorRequestsCompleted: applyFloor(mentors),
    };
  });

  // Search runs over published guides. The admin synonym table (Banglish, Bangla) adds words, any word may match, and
  // a guide that matches more of the words comes first. ponytail: ranks the first 200 matches in memory, add a search index if guides pass that.
  app.get("/guides", async (req, reply) => {
    const q = searchQuery.safeParse(req.query);
    if (!q.success) return invalid(reply, q.error);
    const { category, zone, page } = q.data;
    const words = (q.data.q ?? "").split(/\s+/).map((w) => cleanWord(w).toLowerCase()).filter((w) => w.length >= 2).slice(0, 8);
    const extra = q.data.q ? (await expandedFrom(app.prisma, q.data.q)).flatMap((h) => h.expansions.map((e) => e.toLowerCase())) : [];
    const terms = [...new Set([...words, ...extra])];
    const fields = (t: string): Prisma.GuideArticleWhereInput[] => [
      { title: { contains: t, mode: "insensitive" } },
      { summary: { contains: t, mode: "insensitive" } },
      { body: { contains: t, mode: "insensitive" } },
      { titleBn: { contains: t, mode: "insensitive" } },
      { tags: { has: t } },
    ];
    const where: Prisma.GuideArticleWhereInput = {
      published: true,
      ...(category ? { category } : {}),
      ...(zone ? { OR: [{ zoneSlug: zone }, { zoneSlug: null }] } : {}),
      ...(q.data.q ? { AND: [{ OR: terms.length ? terms.flatMap(fields) : [{ id: { in: [] } }] }] } : {}),
    };
    const rows = await app.prisma.guideArticle.findMany({
      where,
      orderBy: { title: "asc" },
      take: 200,
      select: { slug: true, title: true, titleBn: true, summary: true, summaryBn: true, category: true, zoneSlug: true, tags: true, body: true },
    });
    const score = (r: (typeof rows)[number]) => terms.filter((t) => `${r.title} ${r.summary} ${r.body} ${r.tags.join(" ")}`.toLowerCase().includes(t)).length;
    const ordered = terms.length ? rows.map((r) => [score(r), r] as const).sort((a, b) => b[0] - a[0]).map((x) => x[1]) : rows;
    const ranked = ordered.map(({ body: _b, ...r }) => r);
    return { total: ranked.length, page, pageSize: PAGE_SIZE, items: ranked.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE) };
  });

  app.get("/guides/:slug", async (req, reply) => {
    const slug = z.string().trim().min(1).max(120).safeParse((req.params as { slug?: string }).slug);
    if (!slug.success) return reply.code(404).send({ error: "Not found" });
    const g = await app.prisma.guideArticle.findFirst({ where: { slug: slug.data, published: true } });
    if (!g) return reply.code(404).send({ error: "Not found" });
    void app.prisma.guideArticle.update({ where: { id: g.id }, data: { viewCount: { increment: 1 } } }).catch(() => undefined);
    const { id: _i, published: _p, viewCount: _v, ...pub } = g;
    return pub;
  });

  app.get("/checklist", async () => ({
    items: await app.prisma.checklistItem.findMany({
      where: { active: true },
      orderBy: [{ day: "asc" }, { sortOrder: "asc" }, { title: "asc" }],
      select: { id: true, day: true, title: true, titleBn: true, detail: true },
    }),
  }));

  app.get("/bin-link", async (req, reply) => {
    const r = binLink(String((req.query as { postcode?: string }).postcode ?? ""));
    return r.ok ? r : reply.code(400).send({ error: r.message });
  });

  app.get("/checklist/progress", hub, async (req) => ({
    done: (await app.prisma.checklistProgress.findMany({ where: { userId: req.user!.id }, select: { itemId: true } })).map((p) => p.itemId),
  }));

  app.put("/checklist/progress/:itemId", hub, async (req, reply) => {
    const itemId = idParams.safeParse({ id: (req.params as { itemId?: string }).itemId });
    const body = z.object({ done: z.boolean() }).strict().safeParse(req.body);
    if (!itemId.success || !body.success) return reply.code(400).send({ error: "Please try again." });
    const userId = req.user!.id;
    const item = await app.prisma.checklistItem.findFirst({ where: { id: itemId.data.id, active: true }, select: { id: true } });
    if (!item) return reply.code(404).send({ error: "Not found" });
    if (body.data.done) await app.prisma.checklistProgress.upsert({ where: { userId_itemId: { userId, itemId: item.id } }, create: { userId, itemId: item.id }, update: {} });
    else await app.prisma.checklistProgress.deleteMany({ where: { userId, itemId: item.id } });
    return { ok: true };
  });

  // One reference per member and topic, so a merchant can count repeat contacts. The text is the client's sentence.
  app.post("/ref", hub, async (req, reply) => {
    const body = z.object({ topic: z.enum(REF_TOPICS), label: z.string().trim().min(1).max(60).optional() }).strict().safeParse(req.body);
    if (!body.success) return invalid(reply, body.error);
    const userId = req.user!.id;
    const mine = () => app.prisma.portalRef.findUnique({ where: { userId_topic: { userId, topic: body.data.topic } } });
    let row = await mine();
    for (let i = 0; !row && i < 20; i++) {
      const code = refCode(randomInt(0, 10_000));
      if (await app.prisma.portalRef.findUnique({ where: { code }, select: { id: true } })) continue;
      try {
        row = await app.prisma.portalRef.create({ data: { userId, topic: body.data.topic, code } });
      } catch (e) {
        if (!(e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")) throw e;
        row = await mine(); // same code taken by someone else (try again) or this topic created in parallel (use it)
      }
    }
    if (!row) return reply.code(503).send({ error: "Please try again." });
    return { ref: row.code, text: whatsappText(sanitizeText(body.data.label ?? body.data.topic), row.code) };
  });

  const open = { in: ["NEW", "ASSIGNED"] as ("NEW" | "ASSIGNED")[] };

  app.post("/mentor-requests", { ...hub, config: { rateLimit: { max: 5, timeWindow: "1 hour" } } }, async (req, reply) => {
    const b = mentorBody.safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    const userId = req.user!.id;
    if (!(await zoneOk(b.data.area))) return reply.code(400).send({ error: "Please check the highlighted fields.", fieldErrors: { area: OUTSIDE_COVERAGE_MESSAGE } });
    if (await app.prisma.mentorRequest.findFirst({ where: { userId, status: open }, select: { id: true } })) return reply.code(409).send({ error: "You already have an open mentor request. We will be in touch." });
    const row = await app.prisma.mentorRequest.create({
      data: {
        userId, help: b.data.help, area: b.data.area,
        ...(b.data.arrivalDate ? { arrivalDate: new Date(b.data.arrivalDate) } : {}),
        ...(b.data.language ? { language: sanitizeText(b.data.language) } : {}),
        ...(b.data.note ? { note: sanitizeText(b.data.note) } : {}),
      },
      select: { id: true },
    });
    return reply.code(201).send({ id: row.id });
  });

  app.get("/mentor-requests", hub, async (req) => ({
    items: await app.prisma.mentorRequest.findMany({ where: { userId: req.user!.id }, orderBy: { createdAt: "desc" }, take: 20, select: { id: true, help: true, area: true, status: true, createdAt: true } }),
  }));

  // Host Family meal and Arrival Buddy. Matched by hand by the team, one open request per kind.
  app.post("/extra-requests", { ...hub, config: { rateLimit: { max: 5, timeWindow: "1 hour" } } }, async (req, reply) => {
    const b = extraBody.safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    const userId = req.user!.id;
    if (!(await zoneOk(b.data.area))) return reply.code(400).send({ error: "Please check the highlighted fields.", fieldErrors: { area: OUTSIDE_COVERAGE_MESSAGE } });
    if (await app.prisma.portalExtraRequest.findFirst({ where: { userId, kind: b.data.kind, status: open }, select: { id: true } })) return reply.code(409).send({ error: "You already have an open request here. We will be in touch." });
    const row = await app.prisma.portalExtraRequest.create({
      data: {
        userId, kind: b.data.kind, area: b.data.area,
        ...(b.data.kind === "ARRIVAL_BUDDY" ? { arrivalMonth: b.data.arrivalMonth } : {}),
        ...(b.data.language ? { language: sanitizeText(b.data.language) } : {}),
        ...(b.data.note ? { note: sanitizeText(b.data.note) } : {}),
      },
      select: { id: true },
    });
    return reply.code(201).send({ id: row.id });
  });

  app.get("/extra-requests", hub, async (req) => ({
    items: await app.prisma.portalExtraRequest.findMany({ where: { userId: req.user!.id }, orderBy: { createdAt: "desc" }, take: 20, select: { id: true, kind: true, area: true, arrivalMonth: true, status: true, createdAt: true } }),
  }));

  app.post("/welcome-pack-requests", { ...hub, config: { rateLimit: { max: 5, timeWindow: "1 hour" } } }, async (req, reply) => {
    const b = packBody.safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    const userId = req.user!.id;
    if (!(await zoneOk(b.data.area))) return reply.code(400).send({ error: "Please check the highlighted fields.", fieldErrors: { area: OUTSIDE_COVERAGE_MESSAGE } });
    if (await app.prisma.welcomePackRequest.findFirst({ where: { userId, status: open }, select: { id: true } })) return reply.code(409).send({ error: "You already have an open welcome pack request. We will be in touch." });
    const row = await app.prisma.welcomePackRequest.create({
      data: { userId, items: b.data.items, householdSize: b.data.householdSize, area: b.data.area, ...(b.data.note ? { note: sanitizeText(b.data.note) } : {}) },
      select: { id: true },
    });
    return reply.code(201).send({ id: row.id });
  });

  app.get("/welcome-pack-requests", hub, async (req) => ({
    items: await app.prisma.welcomePackRequest.findMany({ where: { userId: req.user!.id }, orderBy: { createdAt: "desc" }, take: 20, select: { id: true, items: true, area: true, status: true, createdAt: true } }),
  }));
};

export default portalRoutes;
