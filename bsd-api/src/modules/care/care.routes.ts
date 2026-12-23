import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { sanitizeText } from "../../common/sanitize.js";
import { OUTSIDE_COVERAGE_MESSAGE } from "../../common/postcode.js";
import { hashStatusToken, maskPhone, newStatusToken, sameHash, sealJson, type CarePii } from "../../common/care-crypto.js";
import { invalid } from "../admin/admin.service.js";

// MOD-013 Community Care, public side. A person asks for a Hadiya without an account. Name, phone and address go
// straight into AES-256-GCM and never into a log, a response or a plain column. The requester gets a ticket (#HD-104)
// and a one-time status token, and can later see only one of three coarse stages, never any personal detail.

export const CARE_CATEGORIES = ["RAMADAN_IFTAR", "EID_FESTIVITY", "STUDENT_EXAM", "WINTER_WARMTH", "NEWCOMER_KITCHEN", "FAMILY_SCHOOL"] as const;
export const HOUSEHOLD_SIZES = ["SINGLE", "COUPLE", "SMALL_FAMILY", "LARGE_FAMILY"] as const;
export const CONTACT_MODES = ["CHAT_RELAY", "WHATSAPP_CALL", "WHATSAPP_VOICE"] as const;
export const DIETARY = ["HALAL", "VEGETARIAN", "ALLERGY_BABY"] as const;

// "SA1" or "SA1 2": the outward code, optionally with the first digit of the inward code. Nothing finer is accepted.
const SECTOR = /^([A-Z]{1,2}\d[A-Z\d]?)(?: (\d))?$/;
const PHONE = /^\+?[\d\s()-]{7,20}$/;

const submitBody = z
  .object({
    category: z.enum(CARE_CATEGORIES),
    householdSize: z.enum(HOUSEHOLD_SIZES),
    dietary: z.array(z.enum(DIETARY)).max(3).default([]),
    sector: z.string().trim().max(10).transform((s) => s.toUpperCase().replace(/\s+/g, " ")).pipe(z.string().regex(SECTOR, "Enter your postcode area only, for example SA1 or SA1 2.")),
    contactMode: z.enum(CONTACT_MODES),
    name: z.string().trim().min(2, "Enter your name.").max(100),
    phone: z.string().trim().regex(PHONE, "Enter a phone number we can reach you on."),
    address: z.string().trim().min(5, "Enter your address so a volunteer can find you.").max(300),
    note: z.string().trim().max(200).optional(),
    consent: z.literal(true, { errorMap: () => ({ message: "Please agree to the privacy notice to continue." }) }),
  })
  .strict();

const statusQuery = z.object({ ticket: z.string().trim().max(20), token: z.string().trim().min(10).max(100) });

// Three coarse stages. REVIEWED still reads as "Received & Encrypted"; DELIVERED reads as the last stage.
const STAGES = [
  { stage: 1, label: "Received & Encrypted" },
  { stage: 2, label: "Packed with Love" },
  { stage: 3, label: "Out for Delivery" },
] as const;
const STAGE_OF = { RECEIVED: 0, REVIEWED: 0, PACKED: 1, DISPATCHED: 2, DELIVERED: 2 } as const;

import careExtras from "./care.extras.js";

const careRoutes: FastifyPluginAsync = async (app) => {
  await app.register(careExtras);
  app.addHook("onSend", async (_req, reply) => {
    reply.header("Cache-Control", "no-store");
  });

  app.post("/hadiya/submit", { config: { rateLimit: { max: 5, timeWindow: "1 minute" } } }, async (req, reply) => {
    const body = submitBody.safeParse(req.body);
    if (!body.success) return invalid(reply, body.error);
    const b = body.data;
    const outward = b.sector.split(" ")[0]!;
    const zone = await app.prisma.coverageZone.findFirst({ where: { postcodeDistricts: { has: outward } }, select: { name: true } });
    if (!zone) return reply.code(400).send({ error: "Please check the highlighted fields.", fieldErrors: { sector: OUTSIDE_COVERAGE_MESSAGE } });

    const pii: CarePii = { name: sanitizeText(b.name), phone: b.phone, address: sanitizeText(b.address), ...(b.note ? { note: sanitizeText(b.note) } : {}) };
    const sealed = sealJson(pii);
    const token = newStatusToken();
    const row = await app.prisma.careRequest.create({
      data: {
        category: b.category,
        householdSize: b.householdSize,
        dietary: b.dietary,
        zone: zone.name,
        sector: b.sector,
        contactMode: b.contactMode,
        contactHint: maskPhone(b.phone),
        piiCipher: sealed.cipher,
        piiIv: sealed.iv,
        authTag: sealed.authTag,
        consentAt: new Date(),
        statusTokenHash: hashStatusToken(token),
      },
      select: { ticketNo: true },
    });
    return reply.code(201).send({
      ticket: `#HD-${row.ticketNo}`,
      statusToken: token, // shown once, only its hash is kept
      message: `Request Encrypted & Submitted (#HD-${row.ticketNo}). Save your reference and token to track progress anonymously.`,
    });
  });

  // One answer for "no such ticket", "wrong token" and "closed", so the endpoint cannot be used to probe tickets.
  app.get("/hadiya/status", { config: { rateLimit: { max: 30, timeWindow: "1 minute" } } }, async (req, reply) => {
    const q = statusQuery.safeParse(req.query);
    const m = q.success ? /^#?(?:HD-)?(\d{1,9})$/i.exec(q.data.ticket) : null;
    const notFound = () => reply.code(404).send({ error: "We could not find that request. Check the reference and token." });
    if (!q.success || !m) return notFound();
    const row = await app.prisma.careRequest.findUnique({ where: { ticketNo: Number(m[1]) }, select: { status: true, statusTokenHash: true, sector: true } });
    if (!row || !sameHash(row.statusTokenHash, hashStatusToken(q.data.token)) || row.status === "CANCELLED") return notFound();
    const s = STAGES[STAGE_OF[row.status]]!;
    return s.stage === 3 ? { ...s, zone: row.sector.split(" ")[0] } : s; // the outward code only
  });

  app.get("/care/warm-hubs", async () => {
    const hubs = await app.prisma.warmHub.findMany({ where: { active: true }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: { name: true, location: true, district: true, services: true } });
    return { hubs };
  });

  // Real counts only. Aggregate numbers, no personal data, no per-request detail.
  app.get("/care/counters", async () => {
    const [delivered, studentKits, volunteers, funded, target, sponsors] = await Promise.all([
      app.prisma.careRequest.count({ where: { status: "DELIVERED" } }),
      app.prisma.careRequest.count({ where: { status: "DELIVERED", category: "STUDENT_EXAM" } }),
      app.prisma.careJob.findMany({ where: { status: "DELIVERED", volunteerId: { not: null } }, distinct: ["volunteerId"], select: { volunteerId: true } }),
      app.prisma.careSponsorship.aggregate({ where: { confirmed: true }, _sum: { quantity: true } }),
      app.prisma.careSponsorPack.aggregate({ where: { active: true }, _sum: { target: true } }),
      app.prisma.careSponsorship.findMany({ where: { confirmed: true, userId: { not: null } }, distinct: ["userId"], select: { userId: true } }),
    ]);
    // One delivered request is one household, so the two client counters come from the same count.
    return { sponsors: sponsors.length, householdsSupported: delivered, packsShared: delivered, studentKits, volunteers: volunteers.length, packsFunded: funded._sum.quantity ?? 0, packsTarget: target._sum.target ?? 0 };
  });
};

export default careRoutes;
