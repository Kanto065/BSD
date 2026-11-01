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
};

export default adminEventsRoutes;
