import type { FastifyPluginAsync } from "fastify";
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { rolesFrom } from "../../plugins/auth.js";
import { sanitizeText } from "../../common/sanitize.js";
import { ADMIN_BADGES, EPC_SETTING_KEY, HOUSING_LISTING_DAYS, SETTING_KEY } from "../../common/housing.js";
import { readEpcSettings } from "../housing/housing.extras.js";
import { depositCapWeeks } from "../housing/housing.routes.js";
import { audit, idParams, invalid, page, pageQuery } from "./admin.service.js";

// Housing admin, mounted at /admin/housing. Moderators review listings and award badges; admins edit the deposit cap
// weeks and the council tax reference. Every change is audited. Admins see the full postcode and the owner.

const DAY = 24 * 60 * 60_000;
const reason = z.string().trim().min(3, "Give a reason the member can read.").max(300);
const reasonBody = z.object({ reason }).strict();
const districtParams = z.object({ district: z.string().trim().toUpperCase().regex(/^[A-Z]{1,2}\d[A-Z\d]?$/, "Enter a postcode district such as SA1.") });
const taxBody = z.object({
  authority: z.string().trim().min(2).max(100),
  band: z.string().trim().toUpperCase().regex(/^[A-H]$/, "Choose a band from A to H."),
  monthlyPounds: z.number().min(0).max(2000).nullable().optional(),
  note: z.string().trim().max(200).nullable().optional(),
}).strict();

const adminHousingRoutes: FastifyPluginAsync = async (app) => {
  const moderator = { preHandler: app.requireRole(...rolesFrom("MODERATOR")) };
  const admin = { preHandler: app.requireRole(...rolesFrom("ADMIN")) };
  app.addHook("onSend", async (_req, reply) => {
    reply.header("Cache-Control", "no-store");
  });
  const notFound = (reply: { code: (n: number) => { send: (b: object) => unknown } }) => reply.code(404).send({ error: "Not found" });

  app.get("/counts", moderator, async () => {
    const [pending, reported] = await Promise.all([
      app.prisma.housingListing.count({ where: { status: "PENDING" } }),
      app.prisma.housingListing.count({ where: { reportCount: { gt: 0 }, status: { not: "REMOVED" } } }),
    ]);
    return { pending, reported };
  });

  app.get("/queue", moderator, async (req, reply) => {
    const q = pageQuery.extend({ filter: z.enum(["pending", "reported", "live", "all"]).default("all") }).safeParse(req.query);
    if (!q.success) return invalid(reply, q.error);
    const where: Prisma.HousingListingWhereInput =
      q.data.filter === "pending" ? { status: "PENDING" }
      : q.data.filter === "reported" ? { reportCount: { gt: 0 }, status: { not: "REMOVED" } }
      : q.data.filter === "live" ? { status: { in: ["ACTIVE", "LET"] } }
      : { OR: [{ status: "PENDING" }, { reportCount: { gt: 0 }, status: { not: "REMOVED" } }] };
    const [total, items] = await app.prisma.$transaction([
      app.prisma.housingListing.count({ where }),
      app.prisma.housingListing.findMany({
        where, orderBy: { createdAt: "asc" }, ...page(q.data),
        select: {
          id: true, slug: true, title: true, description: true, kind: true, term: true, status: true, rentPence: true, rentPeriod: true,
          postcode: true, postcodeDistrict: true, hideFullAddress: true, contactMode: true, reportCount: true, createdAt: true, removalReason: true,
          owner: { select: { id: true, name: true, email: true } },
          badges: { select: { badge: true } },
          reports: { orderBy: { createdAt: "asc" }, select: { reason: true, note: true, createdAt: true } },
        },
      }),
    ]);
    return { items, total, page: q.data.page, pageSize: q.data.pageSize };
  });

  // Approve clears the reports so the same three people cannot hide it again with the old reports.
  const decide = (name: string, from: Prisma.HousingListingWhereInput["status"], act: string, body: z.ZodTypeAny | null, data: (b: any, l: { expiresAt: Date }) => Prisma.HousingListingUpdateInput, clearReports = false) =>
    app.post(`/listings/:id/${name}`, moderator, async (req, reply) => {
      const p = idParams.safeParse(req.params);
      const b = body ? body.safeParse(req.body) : null;
      if (!p.success) return notFound(reply);
      if (b && !b.success) return invalid(reply, b.error);
      const l = await app.prisma.housingListing.findFirst({ where: { id: p.data.id, status: from }, select: { id: true, status: true, expiresAt: true } });
      if (!l) return notFound(reply);
      await app.prisma.$transaction([
        app.prisma.housingListing.update({ where: { id: l.id }, data: data(b?.data, l) }),
        ...(clearReports ? [app.prisma.housingReport.deleteMany({ where: { listingId: l.id } })] : []),
        audit(app.prisma, req.admin!.id, act, "HousingListing", l.id, { from: l.status, ...(b ? { reason: b.data.reason } : {}) }),
      ]);
      return { ok: true };
    });
  decide("approve", "PENDING", "HOUSING_APPROVE", null, () => ({ status: "ACTIVE", reportCount: 0, removalReason: null, closedAt: null }), true);
  decide("remove", { in: ["PENDING", "ACTIVE", "LET", "ARCHIVED"] }, "HOUSING_REMOVE", reasonBody,
    (b) => ({ status: "REMOVED", removalReason: sanitizeText(b.reason), closedAt: new Date() }));
  decide("restore", "REMOVED", "HOUSING_RESTORE", null, (_b, l) => ({
    status: "ACTIVE", removalReason: null, closedAt: null, reportCount: 0,
    ...(l.expiresAt.getTime() < Date.now() ? { expiresAt: new Date(Date.now() + HOUSING_LISTING_DAYS * DAY) } : {}),
  }), true);

  // Award or take away one of the three admin badges. RESIDENT_VERIFIED is automatic and cannot be set here.
  const badgeBody = z.object({ badge: z.enum(ADMIN_BADGES), on: z.boolean() }).strict();
  app.post("/listings/:id/badges", moderator, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const b = badgeBody.safeParse(req.body);
    if (!p.success || !(await app.prisma.housingListing.findUnique({ where: { id: p.data.id }, select: { id: true } }))) return notFound(reply);
    if (!b.success) return invalid(reply, b.error);
    const key = { listingId_badge: { listingId: p.data.id, badge: b.data.badge } };
    await app.prisma.$transaction([
      b.data.on
        ? app.prisma.housingListingBadge.upsert({ where: key, create: { listingId: p.data.id, badge: b.data.badge, awardedBy: req.admin!.id }, update: {} })
        : app.prisma.housingListingBadge.deleteMany({ where: { listingId: p.data.id, badge: b.data.badge } }),
      audit(app.prisma, req.admin!.id, b.data.on ? "HOUSING_BADGE_AWARD" : "HOUSING_BADGE_REVOKE", "HousingListing", p.data.id, { badge: b.data.badge }),
    ]);
    return { ok: true };
  });

  // ---- settings: deposit cap weeks (CLIENT-REVIEW, Welsh rules differ) ----

  app.get("/settings", admin, async () => ({ depositCapWeeks: await depositCapWeeks(app.prisma) }));
  app.put("/settings", admin, async (req, reply) => {
    const b = z.object({ depositCapWeeks: z.number().int().min(1).max(52) }).strict().safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    await app.prisma.$transaction([
      app.prisma.siteSetting.upsert({ where: { key: SETTING_KEY }, create: { key: SETTING_KEY, value: b.data, updatedById: req.admin!.id }, update: { value: b.data, updatedById: req.admin!.id } }),
      audit(app.prisma, req.admin!.id, "HOUSING_SETTINGS", "SiteSetting", SETTING_KEY, b.data),
    ]);
    return { ok: true, ...b.data };
  });

  // ---- HS5 heating estimate coefficients (CLIENT-REVIEW placeholders) ----

  app.get("/epc-settings", admin, async () => readEpcSettings(app.prisma));
  app.put("/epc-settings", admin, async (req, reply) => {
    const rate = z.number().min(1).max(5000);
    const b = z.object({ kwhPerM2: z.object({ A: rate, B: rate, C: rate, D: rate, E: rate, F: rate, G: rate }).strict(), pencePerKwh: z.number().min(0.1).max(200) }).strict().safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    await app.prisma.$transaction([
      app.prisma.siteSetting.upsert({ where: { key: EPC_SETTING_KEY }, create: { key: EPC_SETTING_KEY, value: b.data, updatedById: req.admin!.id }, update: { value: b.data, updatedById: req.admin!.id } }),
      audit(app.prisma, req.admin!.id, "HOUSING_EPC_SETTINGS", "SiteSetting", EPC_SETTING_KEY, b.data),
    ]);
    return { ok: true };
  });

  // ---- council tax reference ----

  app.get("/council-tax", admin, async () => ({ rows: await app.prisma.councilTaxBandRef.findMany({ orderBy: { district: "asc" } }) }));
  app.put("/council-tax/:district", admin, async (req, reply) => {
    const p = districtParams.safeParse(req.params);
    const b = taxBody.safeParse(req.body);
    if (!p.success) return notFound(reply);
    if (!b.success) return invalid(reply, b.error);
    const data = {
      authority: sanitizeText(b.data.authority), band: b.data.band,
      monthlyPence: b.data.monthlyPounds == null ? null : Math.round(b.data.monthlyPounds * 100),
      note: b.data.note ? sanitizeText(b.data.note) : null,
    };
    const row = await app.prisma.councilTaxBandRef.upsert({ where: { district: p.data.district }, create: { district: p.data.district, ...data }, update: data });
    await audit(app.prisma, req.admin!.id, "COUNCIL_TAX_SET", "CouncilTaxBandRef", p.data.district, { band: data.band });
    return { ok: true, row };
  });
  app.delete("/council-tax/:district", admin, async (req, reply) => {
    const p = districtParams.safeParse(req.params);
    if (!p.success) return notFound(reply);
    const res = await app.prisma.councilTaxBandRef.deleteMany({ where: { district: p.data.district } });
    if (!res.count) return notFound(reply);
    await audit(app.prisma, req.admin!.id, "COUNCIL_TAX_DELETE", "CouncilTaxBandRef", p.data.district);
    return { ok: true };
  });
};

export default adminHousingRoutes;
