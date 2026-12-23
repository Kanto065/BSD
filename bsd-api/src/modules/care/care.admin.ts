import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { openJson, type CarePii } from "../../common/care-crypto.js";
import { verifyPassword } from "../../common/passwords.js";
import { audit, idParams, invalid, page, pageQuery } from "../admin/admin.service.js";
import { notify } from "../../common/notify.js";
import { usePledge } from "./care.rules.js";
import { londonDate, londonInstant } from "../../common/ukvi.js";
import { SCRUB_AFTER_DAYS } from "../../common/care-scrub.js";
import { CARE_CATEGORIES } from "./care.routes.js";
import careExtrasAdmin from "./care.extras.admin.js";

// MOD-013 Community Care, admin side (the "Admin Vault").
//   SAFEGUARDING_LEAD and SUPER_ADMIN   the ledger with masked contact, and decrypting one request at a time
//   COORDINATOR                         ticket, outward code, package and status only, and may mark PACKED or DISPATCHED
// Decrypting needs the admin's password sent again and is written to the audit log every time, allowed or not.

const LEADS = ["SAFEGUARDING_LEAD", "SUPER_ADMIN"] as const;
const STATUSES = ["RECEIVED", "REVIEWED", "PACKED", "DISPATCHED", "DELIVERED", "CANCELLED"] as const;
const COORDINATOR_MAY = new Set<string>(["PACKED", "DISPATCHED"]);
const DAY = 24 * 60 * 60_000;

const listQuery = pageQuery.extend({
  status: z.enum(STATUSES).optional(),
  category: z.enum(CARE_CATEGORIES).optional(),
  sector: z.string().trim().max(10).optional(), // outward code, e.g. SA1
  q: z.string().trim().max(20).optional(), // ticket (#HD-104, HD-104, 104) or postcode
});
const decryptBody = z.object({ password: z.string().min(1).max(200) }).strict();
const statusBody = z.object({ status: z.enum(STATUSES) }).strict();

const careAdminRoutes: FastifyPluginAsync = async (app) => {
  app.addHook("onSend", async (_req, reply) => {
    reply.header("Cache-Control", "no-store");
  });
  await app.register(careExtrasAdmin);
  const staff = { preHandler: app.requireRole(...LEADS, "COORDINATOR") };
  const leads = { preHandler: app.requireRole(...LEADS) };

  app.get("/requests", staff, async (req, reply) => {
    const q = listQuery.safeParse(req.query);
    if (!q.success) return invalid(reply, q.error);
    const lead = (LEADS as readonly string[]).includes(req.admin!.role);
    const ticket = /^#?(?:HD-)?(\d{1,9})$/i.exec(q.data.q ?? "");
    const where: Prisma.CareRequestWhereInput = {
      ...(ticket ? { ticketNo: Number(ticket[1]) } : q.data.q ? { sector: { startsWith: q.data.q.toUpperCase() } } : {}),
      ...(q.data.status ? { status: q.data.status } : {}),
      ...(q.data.category ? { category: q.data.category } : {}),
      ...(q.data.sector ? { sector: { startsWith: q.data.sector.toUpperCase() } } : {}),
    };
    const [total, rows] = await Promise.all([
      app.prisma.careRequest.count({ where }),
      app.prisma.careRequest.findMany({ where, orderBy: { ticketNo: "desc" }, ...page(q.data) }),
    ]);
    const items = rows.map((r) => {
      const base = { id: r.id, ticket: `#HD-${r.ticketNo}`, sector: r.sector.split(" ")[0]!, category: r.category, status: r.status };
      if (!lead) return base; // coordinators: outward code and package only
      return { ...base, zone: r.zone, fullSector: r.sector, householdSize: r.householdSize, dietary: r.dietary, contactMode: r.contactMode, contact: r.contactHint, createdAt: r.createdAt, scrubbed: r.scrubbedAt !== null };
    });
    return { total, page: q.data.page, items };
  });

  app.get("/counts", staff, async () => {
    const [y, m] = londonDate(new Date()).split("-").map(Number);
    // scrubAt is set to the delivery time plus the retention, and is the only delivery date every request has.
    const since = new Date(londonInstant(y!, m!, 1).getTime() + SCRUB_AFTER_DAYS * DAY);
    const [pending, enRoute, deliveredMonth] = await Promise.all([
      app.prisma.careRequest.count({ where: { status: "RECEIVED" } }),
      app.prisma.careRequest.count({ where: { status: "DISPATCHED" } }),
      app.prisma.careRequest.count({ where: { status: "DELIVERED", scrubAt: { gte: since } } }),
    ]);
    return { pending, enRoute, deliveredMonth };
  });

  app.post("/requests/:id/decrypt", { ...leads, config: { rateLimit: { max: 10, timeWindow: "1 minute" } } }, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const body = decryptBody.safeParse(req.body);
    if (!p.success) return reply.code(404).send({ error: "Not found." });
    if (!body.success) return reply.code(400).send({ error: "Enter your password to open this request." });
    const me = await app.prisma.adminUser.findUnique({ where: { id: req.admin!.id }, select: { passwordHash: true } });
    const row = await app.prisma.careRequest.findUnique({ where: { id: p.data.id } });
    if (!row) return reply.code(404).send({ error: "Not found." });

    if (!(await verifyPassword(body.data.password, me?.passwordHash))) {
      await audit(app.prisma, req.admin!.id, "CARE_DECRYPT_DENIED", "CareRequest", row.id, { ticket: row.ticketNo, reason: "wrong password" });
      return reply.code(403).send({ error: "That password is not correct." });
    }
    if (!row.piiCipher || !row.piiIv || !row.authTag) return reply.code(410).send({ error: "The personal details were removed after the retention period." });
    let pii: CarePii;
    try {
      pii = openJson<CarePii>({ cipher: Buffer.from(row.piiCipher), iv: Buffer.from(row.piiIv), authTag: Buffer.from(row.authTag) });
    } catch {
      await audit(app.prisma, req.admin!.id, "CARE_DECRYPT_FAILED", "CareRequest", row.id, { ticket: row.ticketNo });
      return reply.code(500).send({ error: "These details could not be decrypted. Check the server key." });
    }
    await audit(app.prisma, req.admin!.id, "CARE_DECRYPT", "CareRequest", row.id, { ticket: row.ticketNo }); // never the details themselves
    return { ticket: `#HD-${row.ticketNo}`, name: pii.name, phone: pii.phone, address: pii.address, note: pii.note ?? null, showForSeconds: 60 };
  });

  app.patch("/requests/:id/status", staff, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const body = statusBody.safeParse(req.body);
    if (!p.success) return reply.code(404).send({ error: "Not found." });
    if (!body.success) return invalid(reply, body.error);
    const lead = (LEADS as readonly string[]).includes(req.admin!.role);
    if (!lead && !COORDINATOR_MAY.has(body.data.status)) return reply.code(403).send({ error: "You do not have permission to do that." });
    const row = await app.prisma.careRequest.findUnique({ where: { id: p.data.id }, select: { id: true, status: true, ticketNo: true, scrubbedAt: true } });
    if (!row) return reply.code(404).send({ error: "Not found." });
    const closing = body.data.status === "DELIVERED" || body.data.status === "CANCELLED";
    const pledge = await app.prisma.$transaction(async (tx) => {
      await tx.careRequest.update({
        where: { id: row.id },
        data: { status: body.data.status, scrubAt: closing ? new Date(Date.now() + SCRUB_AFTER_DAYS * DAY) : null },
      });
      await audit(tx, req.admin!.id, "CARE_STATUS", "CareRequest", row.id, { ticket: row.ticketNo, from: row.status, to: body.data.status });
      return body.data.status === "DELIVERED" ? usePledge(tx, row.id) : null;
    });
    if (pledge) await notify(app.prisma, pledge.userId, pledge.note, req.log);
    return { ok: true, status: body.data.status };
  });
};

export default careAdminRoutes;
