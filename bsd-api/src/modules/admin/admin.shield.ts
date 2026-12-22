import type { FastifyPluginAsync } from "fastify";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { rolesFrom } from "../../plugins/auth.js";
import { BUSINESS_STRUCTURES, LANGUAGES } from "../../common/shield.js";
import { hoursSchema, parseHours } from "../../common/hours.js";
import { attrFields } from "../../common/listing-attrs.js";
import { audit, diff, idParams, invalid, page, pageQuery } from "./admin.service.js";

// Admin side of the Privacy Shield and the Directory model upgrade, mounted at /admin/shield. Moderators and above.
// A business keeps its communication mode, structure, languages and hours here; a Marketplace listing only its contact
// mode (view and override). Every change is audited with before and after.

const listQuery = pageQuery.extend({ q: z.string().trim().max(100).optional() });
const businessBody = z
  .object({
    communicationMode: z.enum(["COMMERCIAL_PUBLIC", "PRIVACY_SECURE"]),
    structure: z.union([z.enum(BUSINESS_STRUCTURES), z.null()]),
    languages: z.array(z.enum(LANGUAGES)).max(3),
    hoursJson: z.union([hoursSchema, z.null()]),
    ...attrFields,
  })
  .partial()
  .strict();
const marketBody = z.object({ contactMode: z.enum(["COMMERCIAL_PUBLIC", "PRIVACY_SECURE"]) }).strict();

const bizSelect = { id: true, slug: true, name: true, status: true, ownerUserId: true, communicationMode: true, structure: true, languages: true, hoursJson: true, paymentMethods: true, amenities: true, facebook: true, instagram: true, tiktok: true } as const;

const adminShieldRoutes: FastifyPluginAsync = async (app) => {
  const moderator = { preHandler: app.requireRole(...rolesFrom("MODERATOR")) };
  app.addHook("onSend", async (_req, reply) => {
    reply.header("Cache-Control", "no-store");
  });
  const notFound = (reply: { code: (n: number) => { send: (b: object) => unknown } }) => reply.code(404).send({ error: "Not found" });

  app.get("/businesses", moderator, async (req, reply) => {
    const q = listQuery.safeParse(req.query);
    if (!q.success) return invalid(reply, q.error);
    const where: Prisma.BusinessWhereInput = q.data.q ? { name: { contains: q.data.q, mode: "insensitive" } } : {};
    const [total, rows] = await app.prisma.$transaction([
      app.prisma.business.count({ where }),
      app.prisma.business.findMany({ where, orderBy: [{ name: "asc" }, { id: "asc" }], ...page(q.data), select: bizSelect }),
    ]);
    return { items: rows.map(({ ownerUserId, ...r }) => ({ ...r, hasOwner: !!ownerUserId, hours: parseHours(r.hoursJson) })), total, page: q.data.page, pageSize: q.data.pageSize };
  });

  app.patch("/businesses/:id", moderator, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const b = businessBody.safeParse(req.body);
    if (!p.success) return notFound(reply);
    if (!b.success) return invalid(reply, b.error);
    const before = await app.prisma.business.findUnique({ where: { id: p.data.id }, select: bizSelect });
    if (!before) return notFound(reply);
    const { hoursJson, ...rest } = b.data;
    const hours = hoursJson === undefined ? undefined : parseHours(hoursJson);
    const data: Prisma.BusinessUpdateInput = { ...rest, ...(hoursJson === undefined ? {} : { hoursJson: hours ?? Prisma.DbNull }) };
    const changes = diff({ ...before }, { ...rest, ...(hoursJson === undefined ? {} : { hoursJson: hours }) });
    if (Object.keys(changes).length === 0) return { ok: true, changed: false };
    await app.prisma.$transaction([
      app.prisma.business.update({ where: { id: before.id }, data }),
      audit(app.prisma, req.admin!.id, "SHIELD_BUSINESS_EDIT", "Business", before.id, changes as never),
    ]);
    return { ok: true, changed: true };
  });

  app.get("/market", moderator, async (req, reply) => {
    const q = listQuery.extend({ mode: z.enum(["COMMERCIAL_PUBLIC", "PRIVACY_SECURE"]).optional() }).safeParse(req.query);
    if (!q.success) return invalid(reply, q.error);
    const where: Prisma.MarketListingWhereInput = {
      ...(q.data.q ? { title: { contains: q.data.q, mode: "insensitive" } } : {}),
      ...(q.data.mode ? { contactMode: q.data.mode } : {}),
    };
    const [total, items] = await app.prisma.$transaction([
      app.prisma.marketListing.count({ where }),
      app.prisma.marketListing.findMany({
        where, orderBy: [{ createdAt: "desc" }, { id: "asc" }], ...page(q.data),
        select: { id: true, slug: true, title: true, status: true, contactMode: true, owner: { select: { name: true } } },
      }),
    ]);
    return { items, total, page: q.data.page, pageSize: q.data.pageSize };
  });

  app.patch("/market/:id", moderator, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const b = marketBody.safeParse(req.body);
    if (!p.success) return notFound(reply);
    if (!b.success) return invalid(reply, b.error);
    const before = await app.prisma.marketListing.findUnique({ where: { id: p.data.id }, select: { id: true, contactMode: true } });
    if (!before) return notFound(reply);
    if (before.contactMode === b.data.contactMode) return { ok: true, changed: false };
    await app.prisma.$transaction([
      app.prisma.marketListing.update({ where: { id: before.id }, data: { contactMode: b.data.contactMode } }),
      audit(app.prisma, req.admin!.id, "SHIELD_MARKET_OVERRIDE", "MarketListing", before.id, { contactMode: { from: before.contactMode, to: b.data.contactMode } }),
    ]);
    return { ok: true, changed: true };
  });
};

export default adminShieldRoutes;
