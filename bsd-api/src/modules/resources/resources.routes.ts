import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { rolesFrom } from "../../plugins/auth.js";
import { sanitizeText } from "../../common/sanitize.js";
import { WEEKDAYS, dropInState } from "../../common/resources.js";
import { crud } from "../admin/admin.crud.js";

// MOD-009 Resources & Heritage. Public reads of admin edited content, plus a download counter. The admin side is
// mounted at /admin/resources (see resourcesAdminRoutes below). No member account is needed to read anything here.

const slug = z.string().trim().regex(/^[a-z0-9-]{2,80}$/, "Use lower case letters, digits and hyphens.");
const time = z.string().trim().regex(/^([01]?\d|2[0-3]):[0-5]\d$/, "Use HH:MM.").nullish().transform((v) => v || null);
const link = z.string().trim().max(500).refine((u) => /^https?:\/\//i.test(u) || u.startsWith("/"), "Use a link that starts with https:// or /").nullish().transform((v) => v || null);

const dropInBody = z.object({
  name: z.string().trim().min(3).max(120),
  location: z.string().trim().min(2).max(160),
  district: z.string().trim().toUpperCase().regex(/^SA\d{1,2}$/, "Use an SA district such as SA2."),
  weekday: z.number().int().min(0).max(6).nullish().transform((v) => v ?? null),
  opensAt: time,
  closesAt: time,
  services: z.string().trim().min(5).max(400),
  mapUrl: link,
  active: z.boolean().default(true),
  sortOrder: z.number().int().min(0).max(10_000).default(0),
}).strict();

const itemBody = z.object({
  kind: z.enum(["HERITAGE", "GUIDE", "DOWNLOAD"]),
  slug,
  title: z.string().trim().min(3).max(160),
  summary: z.string().trim().min(5).max(500),
  body: z.string().trim().max(20_000).default(""),
  fileUrl: link,
  published: z.boolean().default(true),
  sortOrder: z.number().int().min(0).max(10_000).default(0),
}).strict();

const resourcesRoutes: FastifyPluginAsync = async (app) => {
  app.addHook("onSend", async (_req, reply) => {
    if (!reply.hasHeader("cache-control")) reply.header("Cache-Control", "no-store");
  });

  // The weekly timetable with a live open / not open state worked out on the server in London time.
  app.get("/dropins", async () => {
    const rows = await app.prisma.dropInSession.findMany({ where: { active: true }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] });
    const now = new Date();
    return { items: rows.map((r) => ({ ...r, weekdayName: r.weekday == null ? null : WEEKDAYS[r.weekday], state: dropInState(r, now) })) };
  });

  app.get("/items", async (req) => {
    const q = z.object({ kind: z.enum(["HERITAGE", "GUIDE", "DOWNLOAD"]).optional() }).safeParse(req.query);
    const rows = await app.prisma.resourceItem.findMany({
      where: { published: true, ...(q.success && q.data.kind ? { kind: q.data.kind } : {}) },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }], take: 200,
      select: { slug: true, kind: true, title: true, summary: true, fileUrl: true, downloads: true },
    });
    return { items: rows };
  });

  app.get("/items/:slug", async (req, reply) => {
    const p = z.object({ slug }).safeParse(req.params);
    const row = p.success ? await app.prisma.resourceItem.findFirst({ where: { slug: p.data.slug, published: true } }) : null;
    if (!row) return reply.code(404).send({ error: "Not found." });
    return { slug: row.slug, kind: row.kind, title: row.title, summary: row.summary, body: row.body, fileUrl: row.fileUrl, downloads: row.downloads };
  });

  // Counts one open or download. Real counter, rate limited per address so it cannot be inflated by a loop.
  app.post("/items/:slug/download", { config: { rateLimit: { max: 20, timeWindow: "1 hour" } } }, async (req, reply) => {
    const p = z.object({ slug }).safeParse(req.params);
    const row = p.success ? await app.prisma.resourceItem.findFirst({ where: { slug: p.data.slug, published: true }, select: { id: true } }) : null;
    if (!row) return reply.code(404).send({ error: "Not found." });
    const r = await app.prisma.resourceItem.update({ where: { id: row.id }, data: { downloads: { increment: 1 } }, select: { downloads: true } });
    return { ok: true, downloads: r.downloads };
  });

  app.get("/summary", async () => {
    const [items, downloads, sessions] = await Promise.all([
      app.prisma.resourceItem.count({ where: { published: true } }),
      app.prisma.resourceItem.aggregate({ where: { published: true }, _sum: { downloads: true } }),
      app.prisma.dropInSession.count({ where: { active: true } }),
    ]);
    return { items, downloads: downloads._sum.downloads ?? 0, sessions };
  });
};

export default resourcesRoutes;

export const resourcesAdminRoutes: FastifyPluginAsync = async (app) => {
  app.addHook("onSend", async (_req, reply) => {
    reply.header("Cache-Control", "no-store");
  });
  const guard = app.requireRole(...rolesFrom("MODERATOR"));
  crud(app, {
    path: "/dropins", entity: "DropInSession", model: app.prisma.dropInSession as never, schema: dropInBody, guard, orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    clean: (d) => ({ ...d, name: sanitizeText(d.name), location: sanitizeText(d.location), services: sanitizeText(d.services) }),
  });
  crud(app, {
    path: "/items", entity: "ResourceItem", model: app.prisma.resourceItem as never, schema: itemBody, guard, orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    clean: (d) => ({ ...d, title: sanitizeText(d.title), summary: sanitizeText(d.summary), body: sanitizeText(d.body) }),
  });
};
