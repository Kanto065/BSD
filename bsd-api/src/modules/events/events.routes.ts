import { randomUUID } from "node:crypto";
import type { FastifyPluginAsync, FastifyReply, FastifyRequest } from "fastify";
import { Prisma, type PrismaClient } from "@prisma/client";
import { z } from "zod";
import { SESSION_COOKIE } from "../../common/tokens.js";
import { badQuery } from "../../common/public.js";
import { sanitizeText } from "../../common/sanitize.js";
import { notify } from "../../common/notify.js";
import { checkCoverage } from "../../common/postcode.js";
import { ImageRejected } from "../../common/images.js";
import { processMarketImage } from "../../common/market-images.js";
import { publicUrl, type ObjectStorage } from "../../common/storage.js";
import { makePassToken, passSecretConfigured, qrSeconds, slotAt, verifyPassToken, passTokenCardId } from "../../common/pass-token.js";
import {
  AMENITIES, CATEGORIES, FAMILY_MAX_ADULTS, FAMILY_MAX_CHILDREN, TICKET_KINDS, bookableUntil, buildIcs, claimedPercent, districtsNear, eligibility,
  eventRef, newSeed, normaliseCode, partyFor, priceFor, ticketCode, whatsappLink, windowFor, type Amenity, type TicketKind,
} from "../../common/events.js";
import { idParams } from "../admin/admin.service.js";
import { fieldRules } from "../businesses/businesses.submit.js";
import { MarketError, readMultipart } from "../market/market.listings.js";
import eventsExtras from "./events.extras.js";

// MOD-008 Events API. Public reads, then the signed in member (HUB module) who books tickets or organises events.
// No payments: prices are display only and the buyer pays the organiser. An event or ticket that is not yours is a 404.

const PAGE_SIZE = 12;
const MAX_NEW_PER_DAY = 5;
export const MAX_EVENT_DAYS_AHEAD = 540;
const DAY = 86_400_000;

export const upcoming = (now: Date): Prisma.EventWhereInput => ({
  status: "PUBLISHED",
  organiser: { deletedAt: null },
  OR: [{ endsAt: { gt: now } }, { endsAt: null, startsAt: { gt: new Date(now.getTime() - 3 * 3_600_000) } }],
});

const AMENITY_KEYS = Object.keys(AMENITIES) as Amenity[];
const amenityList = (e: Record<Amenity, boolean>) => AMENITY_KEYS.filter((k) => e[k]);

const listQuery = z.object({
  q: z.string().trim().max(100).optional(),
  category: z.enum(CATEGORIES).optional(),
  chip: z.enum(["week", "month", "free", "ticketed"]).optional(),
  near: z.string().trim().toUpperCase().regex(/^[A-Z]{1,2}\d[A-Z\d]?$/).optional(),
  amenities: z.string().trim().max(200).optional(),
  page: z.coerce.number().int().min(1).max(1000).default(1),
});

const ticketInput = z.object({
  kind: z.enum(TICKET_KINDS),
  pricePence: z.number().int().min(0).max(1_000_000).default(0),
  discountPercent: z.number().int().min(1).max(100).nullish(),
  quota: z.number().int().min(1).max(5000),
  maxAdults: z.number().int().min(1).max(FAMILY_MAX_ADULTS).nullish(),
  maxChildren: z.number().int().min(0).max(FAMILY_MAX_CHILDREN).nullish(),
});

const bool = z.string().optional().transform((v) => v?.trim().toLowerCase() === "true");
const createSchema = z.object({
  title: z.string().trim().min(5, "The title must be at least 5 characters.").max(120),
  description: z.string().trim().min(20, "The description must be at least 20 characters.").max(2000),
  category: z.enum(CATEGORIES, { errorMap: () => ({ message: "Choose a category." }) }),
  startsAt: z.coerce.date({ errorMap: () => ({ message: "Choose a start date and time." }) }),
  endsAt: z.string().optional().transform((v) => (v ? new Date(v) : undefined)),
  venueName: z.string().trim().min(2, "Enter the venue.").max(120),
  postcode: z.string().trim().min(1, "Enter the venue postcode.").max(12),
  capacity: z.coerce.number().int().min(1, "Capacity must be at least 1.").max(5000),
  organiserName: z.string().trim().min(2, "Enter the organiser name.").max(100),
  organiserWhatsapp: fieldRules.phone,
  prayerRoom: bool, halalCatering: bool, familyFriendly: bool, wheelchairAccess: bool, pramFriendly: bool, separateSeating: bool, newcomerFriendly: bool, studentFriendly: bool,
  tickets: z.string().transform((v, ctx) => {
    try {
      return JSON.parse(v) as unknown;
    } catch {
      ctx.addIssue({ code: "custom", message: "Add at least one ticket type." });
      return z.NEVER;
    }
  }).pipe(z.array(ticketInput).min(1, "Add at least one ticket type.").max(TICKET_KINDS.length)),
  legalAcknowledged: z.string().optional().refine((v) => v?.trim().toLowerCase() === "true", { message: "Please tick this box to continue." }),
});

export const LEGAL_TEXT = "I confirm this is a genuine community event, that tickets are free to book on BayConnect, and that any price shown is paid to me directly.";

function zodErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of error.issues) {
    const k = String(i.path[0] ?? "form");
    if (!out[k]) out[k] = i.message === "Required" || i.message.startsWith("Expected") ? "This field is required." : i.message;
  }
  return out;
}

const imageOf = (e: { imageKey: string | null; imageThumbKey: string | null; imageWidth: number | null; imageHeight: number | null }) =>
  e.imageKey && e.imageThumbKey ? { url: publicUrl(e.imageKey), thumbUrl: publicUrl(e.imageThumbKey), width: e.imageWidth, height: e.imageHeight } : null;

const baseSelect = {
  id: true, ref: true, title: true, category: true, startsAt: true, endsAt: true, venueName: true, postcode: true, postcodeDistrict: true, capacity: true, status: true,
  prayerRoom: true, halalCatering: true, familyFriendly: true, wheelchairAccess: true, pramFriendly: true, separateSeating: true, newcomerFriendly: true, studentFriendly: true,
  imageKey: true, imageThumbKey: true, imageWidth: true, imageHeight: true,
  ticketTypes: { select: { id: true, kind: true, pricePence: true, discountPercent: true, quota: true, maxAdults: true, maxChildren: true } },
  _count: { select: { volunteerRoles: true } },
} satisfies Prisma.EventSelect;
type BaseRow = Prisma.EventGetPayload<{ select: typeof baseSelect }>;

/** Seats taken per event (adults + children over every ticket), read from the real tickets. */
async function claimedFor(prisma: PrismaClient, eventIds: string[]): Promise<Map<string, number>> {
  const rows = eventIds.length ? await prisma.eventTicket.groupBy({ by: ["eventId"], where: { eventId: { in: eventIds } }, _sum: { adults: true, children: true } }) : [];
  return new Map(rows.map((r) => [r.eventId, (r._sum.adults ?? 0) + (r._sum.children ?? 0)]));
}

function toItem(e: BaseRow, claimed: number) {
  const prices = e.ticketTypes.map(priceFor);
  const paid = e.ticketTypes.some((t) => t.pricePence > 0);
  return {
    ref: e.ref, title: e.title, category: e.category, status: e.status, startsAt: e.startsAt, endsAt: e.endsAt, venueName: e.venueName, postcode: e.postcode, postcodeDistrict: e.postcodeDistrict,
    image: imageOf(e), amenities: amenityList(e),
    capacity: e.capacity, claimed, left: Math.max(0, e.capacity - claimed), percent: claimedPercent(claimed, e.capacity),
    volunteerCredits: e._count.volunteerRoles > 0,
    free: !paid, fromPence: prices.length ? Math.min(...prices) : 0,
  };
}

async function loadTypesLeft(prisma: PrismaClient, eventId: string) {
  const rows = await prisma.eventTicket.groupBy({ by: ["typeId"], where: { eventId }, _count: { _all: true } });
  return new Map(rows.map((r) => [r.typeId, r._count._all]));
}

const refParams = z.object({ id: z.string().trim().regex(/^BC-EVT-\d{4}-\d{4}$/) });

class BookingError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
  }
}

const eventsRoutes: FastifyPluginAsync = async (app) => {
  app.addHook("onSend", async (_req, reply) => {
    if (!reply.hasHeader("cache-control")) reply.header("Cache-Control", "no-store");
  });
  const member = app.requireModule("HUB");
  const perSession = { keyGenerator: (req: FastifyRequest) => req.cookies?.[SESSION_COOKIE] ?? req.ip };
  const notFound = (reply: FastifyReply) => reply.code(404).send({ error: "Not found." });

  await app.register(eventsExtras);

  // ---------------- public ----------------

  app.get("/", async (req, reply) => {
    const q = listQuery.safeParse(req.query);
    if (!q.success) return reply.code(400).send(badQuery(q.error));
    const f = q.data;
    const now = new Date();
    const and: Prisma.EventWhereInput[] = [upcoming(now)];
    if (f.category) and.push({ category: f.category });
    if (f.q) and.push({ OR: [{ title: { contains: f.q, mode: "insensitive" } }, { venueName: { contains: f.q, mode: "insensitive" } }, { description: { contains: f.q, mode: "insensitive" } }] });
    if (f.chip === "week" || f.chip === "month") and.push({ startsAt: { lt: windowFor(f.chip, now).to } });
    if (f.chip === "free") and.push({ ticketTypes: { none: { pricePence: { gt: 0 } } } });
    if (f.chip === "ticketed") and.push({ ticketTypes: { some: { pricePence: { gt: 0 } } } });
    if (f.near) and.push({ postcodeDistrict: { in: districtsNear(f.near) } });
    for (const k of (f.amenities ?? "").split(",")) if ((AMENITY_KEYS as string[]).includes(k)) and.push({ [k]: true });
    const where: Prisma.EventWhereInput = { AND: and };
    const [total, rows] = await Promise.all([
      app.prisma.event.count({ where }),
      app.prisma.event.findMany({ where, select: baseSelect, orderBy: { startsAt: "asc" }, skip: (f.page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
    ]);
    const claimed = await claimedFor(app.prisma, rows.map((r) => r.id));
    return { total, page: f.page, pageSize: PAGE_SIZE, items: rows.map((r) => toItem(r, claimed.get(r.id) ?? 0)) };
  });

  // The featured carousel: the upcoming events that are filling fastest, then the soonest. All numbers come from tickets.
  app.get("/featured", async () => {
    const rows = await app.prisma.event.findMany({ where: upcoming(new Date()), select: baseSelect, orderBy: { startsAt: "asc" }, take: 50 });
    const claimed = await claimedFor(app.prisma, rows.map((r) => r.id));
    const items = rows.map((r) => toItem(r, claimed.get(r.id) ?? 0)).sort((a, b) => b.percent - a.percent || +new Date(a.startsAt) - +new Date(b.startsAt));
    return { items: items.slice(0, 5) };
  });

  // Fixed paths before /:id so they are never read as a reference.
  app.get("/mine", { preHandler: member }, async (req) => {
    const rows = await app.prisma.event.findMany({ where: { organiserId: req.user!.id }, select: { ...baseSelect, decisionReason: true }, orderBy: { createdAt: "desc" }, take: 100 });
    const claimed = await claimedFor(app.prisma, rows.map((r) => r.id));
    const checked = await app.prisma.eventTicket.groupBy({ by: ["eventId"], where: { eventId: { in: rows.map((r) => r.id) }, status: "CHECKED_IN" }, _count: { _all: true } });
    const checkedBy = new Map(checked.map((c) => [c.eventId, c._count._all]));
    return { items: rows.map((r) => ({ id: r.id, decisionReason: r.decisionReason, checkedIn: checkedBy.get(r.id) ?? 0, ...toItem(r, claimed.get(r.id) ?? 0) })) };
  });

  app.get("/tickets/mine", { preHandler: member }, async (req) => {
    const rows = await app.prisma.eventTicket.findMany({
      where: { userId: req.user!.id }, orderBy: { event: { startsAt: "asc" } }, take: 200,
      select: { id: true, code: true, adults: true, children: true, status: true, type: { select: { kind: true } }, event: { select: { ref: true, title: true, startsAt: true, endsAt: true, venueName: true, postcode: true, status: true } } },
    });
    return { items: rows.map((t) => ({ id: t.id, code: t.code, adults: t.adults, children: t.children, status: t.status, kind: t.type.kind, event: t.event })) };
  });

  const ownTicket = async (req: FastifyRequest, reply: FastifyReply) => {
    const p = idParams.safeParse(req.params);
    const t = p.success
      ? await app.prisma.eventTicket.findFirst({
          where: { id: p.data.id, userId: req.user!.id },
          include: { type: true, event: { select: { id: true, ref: true, title: true, description: true, startsAt: true, endsAt: true, venueName: true, postcode: true, status: true, organiserName: true, organiserWhatsapp: true } } },
        })
      : null;
    if (!t) {
      notFound(reply);
      return null;
    }
    return t;
  };

  app.get("/tickets/:id", { preHandler: member }, async (req, reply) => {
    const t = await ownTicket(req, reply);
    if (!t) return;
    const { organiserWhatsapp, ...event } = t.event;
    return {
      id: t.id, code: t.code, adults: t.adults, children: t.children, status: t.status, checkedInAt: t.checkedInAt, kind: t.type.kind,
      event: { ...event, whatsappLink: whatsappLink({ ...t.event, organiserWhatsapp }) },
    };
  });

  // The rotating QR. Same token logic as the Privilege Pass with the ticket as the "card" and its own seed as the secret.
  app.get("/tickets/:id/token", { preHandler: member, config: { rateLimit: { max: 40, timeWindow: "1 minute", ...perSession } } }, async (req, reply) => {
    const t = await ownTicket(req, reply);
    if (!t) return;
    if (t.event.status === "CANCELLED") return reply.code(409).send({ error: "This event was cancelled." });
    if (t.status === "CHECKED_IN") return reply.code(409).send({ error: "This ticket has been used.", checkedIn: true });
    if (!passSecretConfigured()) return reply.code(503).send({ error: "Tickets are not available right now." });
    const now = Date.now();
    const interval = qrSeconds();
    return { token: makePassToken({ id: t.id, secret: t.seed, deviceHash: null }, now), expiresInSeconds: interval - (Math.floor(now / 1000) % interval), serverTime: now };
  });

  app.delete("/tickets/:id", { preHandler: member }, async (req, reply) => {
    const t = await ownTicket(req, reply);
    if (!t) return;
    if (t.status !== "ISSUED" || t.event.startsAt <= new Date()) return reply.code(409).send({ error: "This ticket can no longer be cancelled." });
    await app.prisma.eventTicket.delete({ where: { id: t.id } });
    return { ok: true };
  });

  app.get("/:id", async (req, reply) => {
    const p = refParams.safeParse(req.params);
    if (!p.success) return notFound(reply);
    const e = await app.prisma.event.findFirst({
      where: { ref: p.data.id, status: { in: ["PUBLISHED", "CANCELLED"] }, organiser: { deletedAt: null } },
      select: { ...baseSelect, description: true, organiserName: true, organiserWhatsapp: true, decisionReason: true },
    });
    if (!e) return notFound(reply);
    const [claimed, perType] = await Promise.all([claimedFor(app.prisma, [e.id]), loadTypesLeft(app.prisma, e.id)]);
    const { organiserWhatsapp, description, organiserName, decisionReason, ...rest } = e;
    return {
      ...toItem(rest, claimed.get(e.id) ?? 0), description, organiserName, cancelReason: e.status === "CANCELLED" ? decisionReason : null,
      bookableUntil: bookableUntil(e), whatsappLink: whatsappLink({ organiserName, organiserWhatsapp, title: e.title, ref: e.ref }),
      ticketTypes: e.ticketTypes.map((t) => ({
        id: t.id, kind: t.kind, pricePence: t.pricePence, discountPercent: t.discountPercent, price: priceFor(t), quota: t.quota, left: Math.max(0, t.quota - (perType.get(t.id) ?? 0)),
        maxAdults: t.kind === "FAMILY" ? Math.min(t.maxAdults ?? FAMILY_MAX_ADULTS, FAMILY_MAX_ADULTS) : null,
        maxChildren: t.kind === "FAMILY" ? Math.min(t.maxChildren ?? FAMILY_MAX_CHILDREN, FAMILY_MAX_CHILDREN) : null,
      })),
    };
  });

  app.get("/:id/calendar.ics", async (req, reply) => {
    const p = refParams.safeParse(req.params);
    const e = p.success ? await app.prisma.event.findFirst({ where: { ref: p.data.id, status: "PUBLISHED" }, select: { ref: true, title: true, description: true, startsAt: true, endsAt: true, venueName: true, postcode: true } }) : null;
    if (!e) return notFound(reply);
    reply.header("Content-Type", "text/calendar; charset=utf-8").header("Content-Disposition", `attachment; filename="${e.ref}.ics"`);
    return buildIcs(e);
  });

  // ---------------- member: booking ----------------

  const bookBody = z.object({ typeId: z.string().min(1).max(64), adults: z.number().int().optional(), children: z.number().int().optional() }).strict();

  app.post("/:id/tickets", { preHandler: member, config: { rateLimit: { max: 20, timeWindow: "1 hour", ...perSession } } }, async (req, reply) => {
    const p = refParams.safeParse(req.params);
    const b = bookBody.safeParse(req.body);
    if (!p.success) return notFound(reply);
    if (!b.success) return reply.code(400).send({ error: "Choose a ticket type." });
    const userId = req.user!.id;
    const e = await app.prisma.event.findFirst({ where: { ref: p.data.id, status: "PUBLISHED" }, include: { ticketTypes: true } });
    if (!e) return notFound(reply);
    const type = e.ticketTypes.find((t) => t.id === b.data.typeId);
    if (!type) return reply.code(400).send({ error: "Choose a ticket type from the list." });
    if (bookableUntil(e) <= new Date()) return reply.code(409).send({ error: "This event has finished." });

    const [badges, card] = await Promise.all([
      app.prisma.userBadge.findMany({ where: { userId }, select: { badge: true } }),
      app.prisma.privilegeCard.findUnique({ where: { userId }, select: { status: true } }),
    ]);
    const kinds = new Set(badges.map((x) => x.badge));
    const denied = eligibility(type.kind as TicketKind, { studentVerified: kinds.has("STUDENT"), volunteer: kinds.has("VOLUNTEER"), passActive: card?.status === "ACTIVE" });
    if (denied) return reply.code(403).send({ error: denied });
    const party = partyFor(type as { kind: TicketKind; maxAdults: number | null; maxChildren: number | null }, b.data);
    if (!party.ok) return reply.code(400).send({ error: party.error });
    const seats = party.party.adults + party.party.children;

    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const ticket = await app.prisma.$transaction(async (tx) => {
          // The row lock makes concurrent bookings of one event take turns, so capacity and quota cannot be passed.
          await tx.$queryRaw`SELECT id FROM "Event" WHERE id = ${e.id} FOR UPDATE`;
          if (await tx.eventTicket.findUnique({ where: { eventId_userId: { eventId: e.id, userId } }, select: { id: true } })) throw new BookingError(409, "You already have a ticket for this event.");
          const sum = await tx.eventTicket.aggregate({ where: { eventId: e.id }, _sum: { adults: true, children: true } });
          if ((sum._sum.adults ?? 0) + (sum._sum.children ?? 0) + seats > e.capacity) throw new BookingError(409, "Sorry, this event does not have enough places left.");
          if ((await tx.eventTicket.count({ where: { typeId: type.id } })) >= type.quota) throw new BookingError(409, "Sorry, this ticket type is sold out.");
          return tx.eventTicket.create({ data: { code: ticketCode(), eventId: e.id, typeId: type.id, userId, seed: newSeed(), adults: party.party.adults, children: party.party.children }, select: { id: true, code: true } });
        }, { maxWait: 15_000, timeout: 15_000 });
        await notify(app.prisma, userId, { group: "PASS_DEALS", title: "Ticket booked", body: `${e.title}: your ticket code is ${ticket.code}.`, href: `/me/tickets/${ticket.id}` }, req.log);
        return reply.code(201).send({ ok: true, ticketId: ticket.id, code: ticket.code });
      } catch (err) {
        if (err instanceof BookingError) return reply.code(err.status).send({ error: err.message });
        // A clash on the short code (very rare) is retried with a new one. A clash on event + member is a double tap.
        if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
          if (JSON.stringify(err.meta?.target ?? "").includes("userId")) return reply.code(409).send({ error: "You already have a ticket for this event." });
          continue;
        }
        throw err;
      }
    }
    return reply.code(503).send({ error: "Could not book right now. Please try again." });
  });

  // ---------------- member: organiser ----------------

  async function createEvent(userId: string, storage: ObjectStorage | null, raw: Awaited<ReturnType<typeof readMultipart>>) {
    const parsed = createSchema.safeParse(raw.fields);
    if (!parsed.success) throw new MarketError(400, zodErrors(parsed.error));
    const s = parsed.data;
    const errors: Record<string, string> = {};
    const now = new Date();
    const zones = await app.prisma.coverageZone.findMany({ select: { postcodeDistricts: true } });
    const coverage = checkCoverage(s.postcode, zones);
    if (!coverage.ok) errors.postcode = coverage.message;
    if (s.startsAt <= now) errors.startsAt = "The start must be in the future.";
    else if (s.startsAt.getTime() > now.getTime() + MAX_EVENT_DAYS_AHEAD * DAY) errors.startsAt = "Events can be listed up to 18 months ahead.";
    if (s.endsAt && (Number.isNaN(+s.endsAt) || s.endsAt <= s.startsAt)) errors.endsAt = "The end must be after the start.";
    const kinds = new Set<string>();
    for (const t of s.tickets) {
      if (kinds.has(t.kind)) errors.tickets = "Use each ticket type once.";
      kinds.add(t.kind);
      if (t.quota > s.capacity) errors.tickets = "A ticket type cannot have more places than the event capacity.";
      if (t.kind === "PASS" && (!t.discountPercent || t.pricePence <= 0)) errors.tickets = "A Privilege Pass ticket needs a price and a discount percent.";
      if (t.kind !== "PASS" && t.discountPercent) errors.tickets = "Only the Privilege Pass ticket has a discount.";
      if ((t.kind === "FREE" || t.kind === "VOLUNTEER") && t.pricePence > 0) errors.tickets = "Free and volunteer tickets cannot have a price.";
      if (t.kind !== "FAMILY" && (t.maxAdults || t.maxChildren)) errors.tickets = "Only the family ticket has party limits.";
    }
    let image: Awaited<ReturnType<typeof processMarketImage>> | null = null;
    const file = raw.files[0];
    if (file) {
      try {
        image = await processMarketImage(file.buffer, "bayconnect.uk");
      } catch (err) {
        if (!(err instanceof ImageRejected)) throw err;
        errors.images = `${file.filename || "The image"}: ${err.message}.`;
      }
    }
    if (image && !storage) throw new MarketError(503, { images: "Image uploads are temporarily unavailable. Please try without a banner or try later." });
    if (Object.keys(errors).length) throw new MarketError(400, errors);
    if (!coverage.ok) throw new Error("unreachable");
    if ((await app.prisma.event.count({ where: { organiserId: userId, createdAt: { gte: new Date(now.getTime() - DAY) } } })) >= MAX_NEW_PER_DAY) {
      throw new MarketError(429, {}, `You can submit up to ${MAX_NEW_PER_DAY} events in 24 hours. Please try again later.`);
    }

    const folder = `events/${randomUUID()}`;
    const stored: string[] = [];
    try {
      let keys: { imageKey: string; imageThumbKey: string; imageWidth: number; imageHeight: number } | null = null;
      if (image) {
        const id = randomUUID();
        const key = `${folder}/${id}.webp`;
        const thumbKey = `${folder}/${id}-thumb.webp`;
        await storage!.put({ key, body: image.master, contentType: "image/webp" });
        stored.push(key);
        await storage!.put({ key: thumbKey, body: image.thumb, contentType: "image/webp" });
        stored.push(thumbKey);
        keys = { imageKey: key, imageThumbKey: thumbKey, imageWidth: image.width, imageHeight: image.height };
      }
      const data = {
        organiserId: userId, title: sanitizeText(s.title), description: sanitizeText(s.description), category: s.category, startsAt: s.startsAt, endsAt: s.endsAt ?? null,
        venueName: sanitizeText(s.venueName), postcode: coverage.postcode, postcodeDistrict: coverage.outward, capacity: s.capacity,
        organiserName: sanitizeText(s.organiserName), organiserWhatsapp: s.organiserWhatsapp,
        ...Object.fromEntries(AMENITY_KEYS.map((k) => [k, s[k]])),
        ...keys,
        ticketTypes: { create: s.tickets.map((t) => ({ kind: t.kind, pricePence: t.pricePence, discountPercent: t.discountPercent ?? null, quota: t.quota, maxAdults: t.kind === "FAMILY" ? (t.maxAdults ?? FAMILY_MAX_ADULTS) : null, maxChildren: t.kind === "FAMILY" ? (t.maxChildren ?? FAMILY_MAX_CHILDREN) : null })) },
      };
      for (let i = 0; i < 6; i++) {
        try {
          return await app.prisma.event.create({ data: { ...data, ref: eventRef(now) }, select: { id: true, ref: true, status: true } });
        } catch (err) {
          if (!(err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002" && i < 5)) throw err;
        }
      }
      throw new Error("unreachable");
    } catch (err) {
      await Promise.allSettled(stored.map((k) => storage!.delete(k)));
      throw err;
    }
  }

  app.post("/", { preHandler: member, config: { rateLimit: { max: 10, timeWindow: "1 hour", ...perSession } } }, async (req, reply) => {
    try {
      const event = await createEvent(req.user!.id, app.storage, await readMultipart(req));
      return reply.code(201).send({ ok: true, event });
    } catch (err) {
      if (err instanceof MarketError) return reply.code(err.status).send({ ok: false, error: err.message, fieldErrors: err.fieldErrors });
      throw err;
    }
  });

  const ownEvent = async (req: FastifyRequest, reply: FastifyReply) => {
    const p = idParams.safeParse(req.params);
    const e = p.success ? await app.prisma.event.findFirst({ where: { id: p.data.id, organiserId: req.user!.id }, select: { id: true, ref: true, title: true, status: true, startsAt: true, endsAt: true } }) : null;
    if (!e) {
      notFound(reply);
      return null;
    }
    return e;
  };

  app.post("/:id/cancel", { preHandler: member }, async (req, reply) => {
    const e = await ownEvent(req, reply);
    if (!e) return;
    const b = z.object({ reason: z.string().trim().min(3).max(300).optional() }).strict().safeParse(req.body ?? {});
    if (!b.success) return reply.code(400).send({ error: "Give a short reason." });
    if (e.status === "CANCELLED") return reply.code(409).send({ error: "This event is already cancelled." });
    await app.prisma.event.update({ where: { id: e.id }, data: { status: "CANCELLED", decisionReason: b.data.reason ? sanitizeText(b.data.reason) : "Cancelled by the organiser." } });
    return { ok: true };
  });

  app.get("/:id/attendance", { preHandler: member }, async (req, reply) => {
    const e = await ownEvent(req, reply);
    if (!e) return;
    const rows = await app.prisma.eventTicket.findMany({
      where: { eventId: e.id }, orderBy: [{ status: "asc" }, { createdAt: "asc" }], take: 5000,
      select: { id: true, code: true, adults: true, children: true, status: true, checkedInAt: true, type: { select: { kind: true } }, user: { select: { name: true } } },
    });
    const seats = (r: { adults: number; children: number }) => r.adults + r.children;
    const done = rows.filter((r) => r.status === "CHECKED_IN");
    return {
      event: { id: e.id, ref: e.ref, title: e.title, status: e.status, startsAt: e.startsAt },
      counts: { tickets: rows.length, seats: rows.reduce((n, r) => n + seats(r), 0), checkedIn: done.length, checkedInSeats: done.reduce((n, r) => n + seats(r), 0) },
      tickets: rows.map((r) => ({ id: r.id, code: r.code, name: r.user.name, kind: r.type.kind, adults: r.adults, children: r.children, status: r.status, checkedInAt: r.checkedInAt })),
    };
  });

  const scanBody = z.discriminatedUnion("type", [
    z.object({ type: z.literal("qr"), token: z.string().min(1).max(200) }),
    z.object({ type: z.literal("code"), code: z.string().trim().min(1).max(30) }),
  ]);

  // One scan checks the ticket in. The conditional update means two scanners racing on one ticket admit only one.
  app.post("/:id/scan", { preHandler: member, config: { rateLimit: { max: 120, timeWindow: "1 minute", ...perSession } } }, async (req, reply) => {
    const e = await ownEvent(req, reply);
    if (!e) return;
    const b = scanBody.safeParse(req.body);
    if (!b.success) return reply.code(400).send({ error: "Scan a ticket or type its code." });
    if (e.status !== "PUBLISHED") return { result: "event_closed" };

    const include = { user: { select: { name: true } }, type: { select: { kind: true } } } as const;
    let ticket;
    if (b.data.type === "code") {
      ticket = await app.prisma.eventTicket.findUnique({ where: { code: normaliseCode(b.data.code) }, include });
    } else {
      const id = passTokenCardId(b.data.token);
      ticket = id ? await app.prisma.eventTicket.findUnique({ where: { id }, include }) : null;
      if (ticket) {
        const key = { id: ticket.id, secret: ticket.seed, deviceHash: null };
        if (!verifyPassToken(b.data.token, key)) {
          // Right ticket, right secret, but an old slot: the screenshot case. Anything else is not a ticket of ours.
          const slot = Number(b.data.token.split(".")[1]);
          const wasValid = Number.isSafeInteger(slot) && verifyPassToken(b.data.token, key, slot * qrSeconds() * 1000 + 1);
          return { result: wasValid && slotAt(Date.now()) > slot ? "expired" : "invalid" };
        }
      }
    }
    if (!ticket) return { result: "invalid" };
    if (ticket.eventId !== e.id) return { result: "wrong_event" };
    const attendee = { name: ticket.user.name, kind: ticket.type.kind, adults: ticket.adults, children: ticket.children, code: ticket.code };
    const now = new Date();
    const changed = await app.prisma.eventTicket.updateMany({ where: { id: ticket.id, status: "ISSUED" }, data: { status: "CHECKED_IN", checkedInAt: now } });
    if (changed.count === 1) return { result: "checked_in", attendee, checkedInAt: now };
    const again = await app.prisma.eventTicket.findUnique({ where: { id: ticket.id }, select: { checkedInAt: true } });
    return { result: "already", attendee, checkedInAt: again?.checkedInAt ?? null };
  });
};

export default eventsRoutes;
