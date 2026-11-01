import type { FastifyPluginAsync } from "fastify";
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { rolesFrom } from "../../plugins/auth.js";
import { sanitizeText } from "../../common/sanitize.js";
import { publicUrl } from "../../common/storage.js";
import { audit, idParams, invalid, page, pageQuery } from "../admin/admin.service.js";

// MOD-008 admin side, mounted at /admin/events. Moderators and above. Every decision is audited.
// A declined event is stored as CANCELLED with the reason, which the organiser reads on their dashboard.

const reasonBody = z.object({ reason: z.string().trim().min(3, "Give a reason the organiser can read.").max(300) }).strict();

const adminEventsRoutes: FastifyPluginAsync = async (app) => {
  const moderator = { preHandler: app.requireRole(...rolesFrom("MODERATOR")) };
  app.addHook("onSend", async (_req, reply) => {
    reply.header("Cache-Control", "no-store");
  });

  app.get("/counts", moderator, async () => ({ pending: await app.prisma.event.count({ where: { status: "PENDING" } }) }));

  app.get("/queue", moderator, async (req, reply) => {
    const q = pageQuery.extend({ filter: z.enum(["pending", "published", "cancelled", "all"]).default("pending") }).safeParse(req.query);
    if (!q.success) return invalid(reply, q.error);
    const where: Prisma.EventWhereInput = q.data.filter === "all" ? {} : { status: q.data.filter.toUpperCase() as "PENDING" | "PUBLISHED" | "CANCELLED" };
    const [total, items] = await app.prisma.$transaction([
      app.prisma.event.count({ where }),
      app.prisma.event.findMany({
        where, orderBy: q.data.filter === "pending" ? { createdAt: "asc" } : { startsAt: "desc" }, ...page(q.data),
        select: {
          id: true, ref: true, title: true, description: true, category: true, status: true, startsAt: true, endsAt: true, venueName: true, postcode: true, capacity: true,
          organiserName: true, organiserWhatsapp: true, decisionReason: true, createdAt: true, imageThumbKey: true,
          organiser: { select: { id: true, name: true, email: true } },
          ticketTypes: { select: { kind: true, pricePence: true, discountPercent: true, quota: true } },
          _count: { select: { tickets: true } },
        },
      }),
    ]);
    return { items: items.map(({ imageThumbKey, ...e }) => ({ ...e, thumbUrl: imageThumbKey ? publicUrl(imageThumbKey) : null })), total, page: q.data.page, pageSize: q.data.pageSize };
  });

  const decide = (name: string, from: Array<"PENDING" | "PUBLISHED">, to: "PUBLISHED" | "CANCELLED", action: string, withReason: boolean) =>
    app.post(`/:id/${name}`, moderator, async (req, reply) => {
      const p = idParams.safeParse(req.params);
      const b = withReason ? reasonBody.safeParse(req.body) : null;
      if (!p.success) return reply.code(404).send({ error: "Not found" });
      if (b && !b.success) return invalid(reply, b.error);
      const e = await app.prisma.event.findFirst({ where: { id: p.data.id, status: { in: from } }, select: { id: true, status: true } });
      if (!e) return reply.code(404).send({ error: "Not found" });
      await app.prisma.$transaction([
        app.prisma.event.update({ where: { id: e.id }, data: { status: to, decisionReason: b?.success ? sanitizeText(b.data.reason) : null } }),
        audit(app.prisma, req.admin!.id, action, "Event", e.id, { from: e.status, ...(b?.success ? { reason: b.data.reason } : {}) }),
      ]);
      return { ok: true };
    });
  decide("approve", ["PENDING"], "PUBLISHED", "EVENT_APPROVE", false);
  decide("reject", ["PENDING"], "CANCELLED", "EVENT_REJECT", true);
  decide("cancel", ["PUBLISHED"], "CANCELLED", "EVENT_CANCEL", true);

  // ---- E5 heritage, member voices and the annual calendar ----

  const heritageBody = z.object({
    month: z.number().int().min(1).max(12), day: z.number().int().min(1).max(31), year: z.number().int().min(1000).max(2100).nullish(),
    title: z.string().trim().min(3).max(150), body: z.string().trim().min(10).max(2000),
  }).strict();
  const milestoneBody = z.object({
    title: z.string().trim().min(3).max(100), blurb: z.string().trim().max(300).nullish(), whenText: z.string().trim().max(60).nullish(),
    sortOrder: z.number().int().min(0).max(999).default(0), active: z.boolean().default(true),
  }).strict();
  const nf = (reply: { code: (n: number) => { send: (b: object) => unknown } }) => reply.code(404).send({ error: "Not found" });

  app.get("/heritage", moderator, async () => ({ items: await app.prisma.eventHeritage.findMany({ orderBy: [{ month: "asc" }, { day: "asc" }], take: 500 }) }));
  app.post("/heritage", moderator, async (req, reply) => {
    const b = heritageBody.safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    const row = await app.prisma.eventHeritage.create({ data: { month: b.data.month, day: b.data.day, year: b.data.year ?? null, title: sanitizeText(b.data.title), body: sanitizeText(b.data.body) } });
    await audit(app.prisma, req.admin!.id, "EVENT_HERITAGE_ADD", "EventHeritage", row.id);
    return reply.code(201).send({ ok: true, id: row.id });
  });
  app.delete("/heritage/:id", moderator, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const r = p.success ? await app.prisma.eventHeritage.deleteMany({ where: { id: p.data.id } }) : { count: 0 };
    if (!r.count || !p.success) return nf(reply);
    await audit(app.prisma, req.admin!.id, "EVENT_HERITAGE_DELETE", "EventHeritage", p.data.id);
    return { ok: true };
  });

  app.get("/voices", moderator, async () => ({
    items: await app.prisma.eventMemberVoice.findMany({ where: { status: "PENDING" }, orderBy: { createdAt: "asc" }, take: 100, select: { id: true, message: true, sector: true, createdAt: true } }),
  }));
  for (const [name, status] of [["approve", "APPROVED"], ["reject", "REJECTED"]] as const) {
    app.post(`/voices/:id/${name}`, moderator, async (req, reply) => {
      const p = idParams.safeParse(req.params);
      const r = p.success ? await app.prisma.eventMemberVoice.updateMany({ where: { id: p.data.id, status: "PENDING" }, data: { status } }) : { count: 0 };
      if (!r.count || !p.success) return nf(reply);
      await audit(app.prisma, req.admin!.id, `EVENT_VOICE_${name.toUpperCase()}`, "EventMemberVoice", p.data.id);
      return { ok: true };
    });
  }

  app.get("/milestones", moderator, async () => ({ items: await app.prisma.eventMilestone.findMany({ orderBy: [{ sortOrder: "asc" }, { title: "asc" }] }) }));
  app.post("/milestones", moderator, async (req, reply) => {
    const b = milestoneBody.safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    const row = await app.prisma.eventMilestone.create({ data: { title: sanitizeText(b.data.title), blurb: b.data.blurb ? sanitizeText(b.data.blurb) : null, whenText: b.data.whenText ? sanitizeText(b.data.whenText) : null, sortOrder: b.data.sortOrder, active: b.data.active } });
    await audit(app.prisma, req.admin!.id, "EVENT_MILESTONE_ADD", "EventMilestone", row.id);
    return reply.code(201).send({ ok: true, id: row.id });
  });
  app.delete("/milestones/:id", moderator, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const r = p.success ? await app.prisma.eventMilestone.deleteMany({ where: { id: p.data.id } }) : { count: 0 };
    if (!r.count || !p.success) return nf(reply);
    await audit(app.prisma, req.admin!.id, "EVENT_MILESTONE_DELETE", "EventMilestone", p.data.id);
    return { ok: true };
  });
};

export default adminEventsRoutes;
