import type { FastifyPluginAsync, FastifyRequest } from "fastify";
import { z } from "zod";
import { SESSION_COOKIE } from "../../common/tokens.js";
import { rolesFrom } from "../../plugins/auth.js";
import { sanitizeText } from "../../common/sanitize.js";
import {
  CONSENT_TEXT, DEFAULT_RATE_PENCE_PER_MILE, DESTINATIONS, DESTINATION_KEYS, LUGGAGE_LABEL, LUGGAGE_TIERS, MAX_ACTIVE_RIDES, MAX_MILES, MAX_SEATS, MAX_TOLLS_PENCE,
  SETTINGS_KEY, SPLIT_TICKET_OVER_PENCE, compareOptions, costCapPence, milesFor, rideRef, whatsappRideLink,
} from "../../common/travel.js";
import { fieldRules } from "../businesses/businesses.submit.js";
import { crud } from "../admin/admin.crud.js";
import { audit, idParams, invalid, page, pageQuery } from "../admin/admin.service.js";

// MOD-010 Travel & Mobility. Public guides and the ride list (no phone numbers in any public response), then the
// signed in member (HUB module) who posts rides and opens WhatsApp. Non-commercial cost sharing only: the server works
// out the cost cap per seat and refuses a higher price, and the database has the same check.

type Settings = { ratePencePerMile: number; nvrVerified: string; nvrFeeNote: string };
// CLIENT-REVIEW: NVR fees and the verified date are placeholders until the client supplies the figures.
export const SETTINGS_DEFAULT: Settings = {
  ratePencePerMile: DEFAULT_RATE_PENCE_PER_MILE,
  nvrVerified: "October 2026",
  nvrFeeNote: "Fees are set by the Bangladesh High Commission and change. Check the official High Commission website before you pay.",
};

export async function readTravelSettings(db: { siteSetting: { findUnique: (a: { where: { key: string } }) => Promise<{ value: unknown } | null> } }): Promise<Settings> {
  const row = await db.siteSetting.findUnique({ where: { key: SETTINGS_KEY } });
  const v = (row?.value ?? {}) as Partial<Settings>;
  return {
    ratePencePerMile: Number.isInteger(v.ratePencePerMile) && v.ratePencePerMile! > 0 ? v.ratePencePerMile! : SETTINGS_DEFAULT.ratePencePerMile,
    nvrVerified: typeof v.nvrVerified === "string" && v.nvrVerified ? v.nvrVerified : SETTINGS_DEFAULT.nvrVerified,
    nvrFeeNote: typeof v.nvrFeeNote === "string" && v.nvrFeeNote ? v.nvrFeeNote : SETTINGS_DEFAULT.nvrFeeNote,
  };
}

const refParams = z.object({ ref: z.string().trim().regex(/^BC-RIDE-\d{4}-\d{4}$/) });

const listQuery = z.object({
  to: z.enum(DESTINATION_KEYS).optional(),
  zone: z.string().trim().toUpperCase().regex(/^SA\d{1,2}$/).optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  dir: z.enum(["out", "in"]).optional(), // from South Wales, or back to it
  region: z.enum(["zone-1", "zone-2", "zone-3"]).optional(),
  verified: z.literal("true").optional(), // Community Verified Driver: holds a Resident or Student badge
  page: z.coerce.number().int().min(1).max(500).default(1),
});

const rideBody = z.object({
  destinationKey: z.enum(DESTINATION_KEYS),
  destinationName: z.string().trim().max(80).optional(),
  miles: z.number().int().min(1).max(MAX_MILES).optional(),
  inbound: z.boolean().default(false), // true: from the destination place to originZone
  originZone: z.string().trim().toUpperCase().regex(/^SA\d{1,2}$/, "Use your postcode sector such as SA1."),
  departureAt: z.coerce.date({ errorMap: () => ({ message: "Choose a departure date and time." }) }),
  totalSeats: z.number().int().min(1, "Offer at least one seat.").max(MAX_SEATS),
  tollsPence: z.number().int().min(0).max(MAX_TOLLS_PENCE).default(0),
  askedPence: z.number().int().min(0).max(100_000),
  luggage: z.enum(LUGGAGE_TIERS).default("MEDIUM_SUITCASE"),
  vehicle: z.string().trim().min(2).max(40).default("Car"),
  whatsapp: fieldRules.phone,
  consent: z.literal(true, { errorMap: () => ({ message: "Please tick this box to continue." }) }),
}).strict();

const publicRide = (r: { ref: string; inbound: boolean; originZone: string; destinationKey: string; destinationName: string; departureAt: Date; totalSeats: number; seatsAvailable: number; capPence: number; askedPence: number; luggage: string; vehicle: string; status: string; driver: { name: string; badges: { badge: string }[] } }) => ({
  ref: r.ref, inbound: r.inbound, originZone: r.originZone, destinationKey: r.destinationKey, destinationName: r.destinationName, departureAt: r.departureAt, totalSeats: r.totalSeats,
  seatsAvailable: r.seatsAvailable, capPence: r.capPence, askedPence: r.askedPence, luggage: r.luggage, luggageLabel: LUGGAGE_LABEL[r.luggage as keyof typeof LUGGAGE_LABEL],
  vehicle: r.vehicle, status: r.status,
  // First name and initial only, and the badges the driver holds. Never a phone number or an email.
  // resident: the MEMBER badge (Resident Verified, Travel to Pass link MOD-010 to MOD-001).
  driver: { name: shortName(r.driver.name), student: r.driver.badges.some((b) => b.badge === "STUDENT"), volunteer: r.driver.badges.some((b) => b.badge === "VOLUNTEER"), resident: r.driver.badges.some((b) => b.badge === "MEMBER") },
});
const rideSelect = {
  ref: true, inbound: true, originZone: true, destinationKey: true, destinationName: true, departureAt: true, totalSeats: true, seatsAvailable: true, capPence: true, askedPence: true, luggage: true, vehicle: true, status: true,
  driver: { select: { name: true, badges: { select: { badge: true } } } },
} as const;

/** "Md Alamgir Hossain" becomes "Md Alamgir H." */
export function shortName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return parts[0] ?? "Member";
  return `${parts.slice(0, -1).join(" ")} ${parts.at(-1)![0]!.toUpperCase()}.`;
}

const travelRoutes: FastifyPluginAsync = async (app) => {
  app.addHook("onSend", async (_req, reply) => {
    if (!reply.hasHeader("cache-control")) reply.header("Cache-Control", "no-store");
  });
  const member = app.requireModule("HUB");
  const perSession = { keyGenerator: (req: FastifyRequest) => req.cookies?.[SESSION_COOKIE] ?? req.ip };
  const upcoming = () => ({ status: "ACTIVE" as const, departureAt: { gt: new Date() }, driver: { deletedAt: null } });

  app.get("/settings", async () => {
    const s = await readTravelSettings(app.prisma);
    return {
      ratePencePerMile: s.ratePencePerMile, nvrVerified: s.nvrVerified, nvrFeeNote: s.nvrFeeNote, consent: CONSENT_TEXT, maxSeats: MAX_SEATS, maxMiles: MAX_MILES,
      destinations: DESTINATIONS, luggage: LUGGAGE_TIERS.map((k) => ({ value: k, label: LUGGAGE_LABEL[k] })), splitTicketOverPence: SPLIT_TICKET_OVER_PENCE,
    };
  });

  // Real counts only. Downloads are the opens of the downloadable guides in Resources.
  app.get("/summary", async () => {
    const [rides, posted, downloads, byDest] = await Promise.all([
      app.prisma.travelRide.count({ where: upcoming() }),
      app.prisma.travelRide.count({ where: { status: { not: "HIDDEN" } } }),
      app.prisma.resourceItem.aggregate({ where: { published: true, kind: "DOWNLOAD" }, _sum: { downloads: true } }),
      app.prisma.travelRide.groupBy({ by: ["destinationKey"], where: upcoming(), _count: { _all: true } }),
    ]);
    return { activeRides: rides, ridesPosted: posted, guideDownloads: downloads._sum.downloads ?? 0, byDestination: Object.fromEntries(byDest.map((d) => [d.destinationKey, d._count._all])) };
  });

  app.get("/rides", async (req, reply) => {
    const q = listQuery.safeParse(req.query);
    if (!q.success) return reply.code(400).send({ error: "Check the filters and try again." });
    const f = q.data;
    const region = f.region && !f.zone ? await app.prisma.coverageZone.findUnique({ where: { slug: f.region }, select: { postcodeDistricts: true } }) : null;
    const where = {
      ...upcoming(),
      ...(f.dir ? { inbound: f.dir === "in" } : {}),
      ...(region ? { originZone: { in: region.postcodeDistricts } } : {}),
      ...(f.verified ? { driver: { deletedAt: null, badges: { some: { badge: { in: ["MEMBER" as const, "STUDENT" as const] } } } } } : {}),
      ...(f.to ? { destinationKey: f.to } : {}),
      ...(f.zone ? { originZone: f.zone } : {}),
      ...(f.date ? { departureAt: { gte: new Date(`${f.date}T00:00:00Z`), lt: new Date(new Date(`${f.date}T00:00:00Z`).getTime() + 86_400_000 * 1.2) } } : {}),
    };
    const size = 12;
    const [total, rows] = await Promise.all([
      app.prisma.travelRide.count({ where }),
      app.prisma.travelRide.findMany({ where, select: rideSelect, orderBy: { departureAt: "asc" }, skip: (f.page - 1) * size, take: size }),
    ]);
    return { total, page: f.page, pageSize: size, items: rows.map(publicRide) };
  });

  app.get("/routes", async (req) => {
    const q = z.object({ mode: z.enum(["COACH", "TRAIN"]).optional() }).safeParse(req.query);
    const items = await app.prisma.transitRoute.findMany({
      where: { active: true, ...(q.success && q.data.mode ? { mode: q.data.mode } : {}) }, orderBy: [{ sortOrder: "asc" }, { origin: "asc" }],
    });
    return { items };
  });

  // Student savings calculator: coach and rail fares from the admin table with the discount cards, against the ride cap.
  app.get("/savings", async (req, reply) => {
    const q = z.object({ to: z.enum(DESTINATION_KEYS) }).safeParse(req.query);
    if (!q.success || q.data.to === "OTHER") return reply.code(400).send({ error: "Choose a destination." });
    const dest = DESTINATIONS.find((d) => d.key === q.data.to)!;
    const s = await readTravelSettings(app.prisma);
    const routes = await app.prisma.transitRoute.findMany({
      where: { active: true, destination: { contains: dest.name.replace("London ", "").replace(" T5", "").replace(" T2/T3", ""), mode: "insensitive" } },
    });
    const options = compareOptions(routes, costCapPence(dest.miles, 0, 3, s.ratePencePerMile));
    const trainOver = routes.some((r) => r.mode === "TRAIN" && (r.farePence ?? 0) > SPLIT_TICKET_OVER_PENCE);
    return { destination: dest.name, options, splitTicketTip: trainOver };
  });

  // ---------------- signed in member ----------------

  app.get("/checklist", { preHandler: member }, async (req) => {
    const row = await app.prisma.travelChecklist.findUnique({ where: { userId: req.user!.id } });
    return { days: row?.days ?? [] };
  });

  app.put("/checklist", { preHandler: member }, async (req, reply) => {
    const b = z.object({ days: z.array(z.number().int().min(1).max(7)).max(7) }).strict().safeParse(req.body);
    if (!b.success) return reply.code(400).send({ error: "Check the days." });
    const days = [...new Set(b.data.days)].sort();
    await app.prisma.travelChecklist.upsert({ where: { userId: req.user!.id }, create: { userId: req.user!.id, days }, update: { days } });
    return { days };
  });

  app.get("/rides/mine", { preHandler: member }, async (req) => {
    const rows = await app.prisma.travelRide.findMany({ where: { driverId: req.user!.id }, orderBy: { departureAt: "desc" }, take: 50, select: { ...rideSelect, hideReason: true } });
    return { items: rows.map((r) => ({ ...publicRide(r), hideReason: r.hideReason })) };
  });

  app.post("/rides", { preHandler: member, config: { rateLimit: { max: 10, timeWindow: "1 hour", ...perSession } } }, async (req, reply) => {
    const b = rideBody.safeParse(req.body);
    if (!b.success) {
      const fieldErrors: Record<string, string> = {};
      for (const i of b.error.issues) fieldErrors[String(i.path[0] ?? "form")] ??= i.message === "Required" || i.message.startsWith("Expected") ? "This field is required." : i.message;
      return reply.code(400).send({ ok: false, error: "Please check the highlighted fields.", fieldErrors });
    }
    const d = b.data;
    const now = new Date();
    const fail = (field: string, message: string) => reply.code(400).send({ ok: false, error: message, fieldErrors: { [field]: message } });
    if (d.departureAt.getTime() < now.getTime() + 30 * 60_000) return fail("departureAt", "Choose a departure at least 30 minutes from now.");
    if (d.departureAt.getTime() > now.getTime() + 120 * 86_400_000) return fail("departureAt", "Rides can be posted up to 120 days ahead.");
    if (d.destinationKey === "OTHER" && (!d.miles || !d.destinationName)) return fail("destinationName", "Enter the destination and the miles for an other destination.");
    const miles = milesFor(d.destinationKey, d.miles);
    const rate = (await readTravelSettings(app.prisma)).ratePencePerMile;
    const cap = costCapPence(miles, d.tollsPence, d.totalSeats, rate);
    if (d.askedPence > cap) return fail("askedPence", `The most you can ask per seat is £${(cap / 100).toFixed(2)}. This is cost sharing for fuel and tolls only.`);
    const active = await app.prisma.travelRide.count({ where: { driverId: req.user!.id, status: "ACTIVE", departureAt: { gt: now } } });
    if (active >= MAX_ACTIVE_RIDES) return fail("form", `You can have ${MAX_ACTIVE_RIDES} active rides at a time.`);
    const name = d.destinationKey === "OTHER" ? sanitizeText(d.destinationName!) : DESTINATIONS.find((x) => x.key === d.destinationKey)!.name;
    const ride = await app.prisma.travelRide.create({
      data: {
        ref: rideRef(now), driverId: req.user!.id, inbound: d.inbound, originZone: d.originZone, destinationKey: d.destinationKey, destinationName: name, departureAt: d.departureAt,
        totalSeats: d.totalSeats, seatsAvailable: d.totalSeats, miles, tollsPence: d.tollsPence, capPence: cap, askedPence: d.askedPence, luggage: d.luggage,
        vehicle: sanitizeText(d.vehicle), whatsapp: d.whatsapp, consentAt: now,
      },
      select: { ref: true, capPence: true },
    });
    return reply.code(201).send({ ok: true, ref: ride.ref, capPence: ride.capPence });
  });

  // The driver changes seats left or closes the ride. Seats left can never exceed the seats offered.
  app.patch("/rides/:ref", { preHandler: member }, async (req, reply) => {
    const p = refParams.safeParse(req.params);
    const b = z.object({ seatsAvailable: z.number().int().min(0).max(MAX_SEATS).optional(), status: z.enum(["COMPLETED", "CANCELLED"]).optional() }).strict().safeParse(req.body);
    if (!p.success || !b.success) return reply.code(400).send({ error: "Check the details." });
    const ride = await app.prisma.travelRide.findFirst({ where: { ref: p.data.ref, driverId: req.user!.id }, select: { id: true, totalSeats: true, status: true } });
    if (!ride) return reply.code(404).send({ error: "Not found." });
    if (ride.status === "HIDDEN") return reply.code(409).send({ error: "A moderator has taken this ride down." });
    if (b.data.seatsAvailable != null && b.data.seatsAvailable > ride.totalSeats) return reply.code(400).send({ error: "You cannot have more seats left than you offered." });
    await app.prisma.travelRide.update({ where: { id: ride.id }, data: b.data });
    return { ok: true };
  });

  // The only place a phone number leaves the server, and only to a signed in member. Logged by rate limit, not stored.
  app.get("/rides/:ref/contact", { preHandler: member, config: { rateLimit: { max: 30, timeWindow: "1 hour", ...perSession } } }, async (req, reply) => {
    const p = refParams.safeParse(req.params);
    const ride = p.success ? await app.prisma.travelRide.findFirst({ where: { ref: p.data.ref, ...upcoming() }, select: { ref: true, whatsapp: true, inbound: true, originZone: true, destinationName: true, driverId: true } }) : null;
    if (!ride) return reply.code(404).send({ error: "Not found." });
    if (ride.driverId === req.user!.id) return reply.code(400).send({ error: "This is your own ride." });
    const link = whatsappRideLink(ride, req.user!.name.split(/\s+/)[0] ?? "a member");
    if (!link) return reply.code(409).send({ error: "This driver has no usable WhatsApp number." });
    return { link };
  });
};

export default travelRoutes;

const routeBody = z.object({
  origin: z.string().trim().min(2).max(80),
  destination: z.string().trim().min(2).max(80),
  mode: z.enum(["COACH", "TRAIN"]),
  operator: z.string().trim().min(2).max(80),
  service: z.string().trim().min(1).max(80),
  departures: z.string().trim().min(3).max(300),
  durationMin: z.number().int().min(5).max(1440),
  farePence: z.number().int().min(0).max(100_000).nullish().transform((v) => v ?? null),
  note: z.string().trim().max(300).nullish().transform((v) => v || null),
  bookUrl: z.string().trim().max(500).refine((u) => /^https:\/\//i.test(u), "The link must start with https://").nullish().transform((v) => v || null),
  active: z.boolean().default(true),
  sortOrder: z.number().int().min(0).max(10_000).default(0),
}).strict();

const settingsBody = z.object({
  ratePencePerMile: z.number().int().min(1).max(200),
  nvrVerified: z.string().trim().min(3).max(60),
  nvrFeeNote: z.string().trim().min(3).max(500),
}).strict();

export const travelAdminRoutes: FastifyPluginAsync = async (app) => {
  app.addHook("onSend", async (_req, reply) => {
    reply.header("Cache-Control", "no-store");
  });
  const moderator = { preHandler: app.requireRole(...rolesFrom("MODERATOR")) };
  const admins = { preHandler: app.requireRole(...rolesFrom("ADMIN")) };

  app.get("/rides", moderator, async (req, reply) => {
    const q = pageQuery.extend({ filter: z.enum(["active", "hidden", "all"]).default("active") }).safeParse(req.query);
    if (!q.success) return invalid(reply, q.error);
    const where = q.data.filter === "all" ? {} : q.data.filter === "hidden" ? { status: "HIDDEN" as const } : { status: "ACTIVE" as const };
    const [total, items] = await app.prisma.$transaction([
      app.prisma.travelRide.count({ where }),
      app.prisma.travelRide.findMany({
        where, orderBy: { createdAt: "desc" }, ...page(q.data),
        select: { id: true, ref: true, inbound: true, originZone: true, destinationName: true, departureAt: true, totalSeats: true, seatsAvailable: true, capPence: true, askedPence: true, status: true, hideReason: true, createdAt: true, driver: { select: { name: true, email: true } } },
      }),
    ]);
    return { items, total, page: q.data.page, pageSize: q.data.pageSize };
  });

  const setHidden = (name: string, to: "HIDDEN" | "ACTIVE", from: "ACTIVE" | "HIDDEN") =>
    app.post(`/rides/:id/${name}`, moderator, async (req, reply) => {
      const p = idParams.safeParse(req.params);
      const b = to === "HIDDEN" ? z.object({ reason: z.string().trim().min(3, "Give a reason the driver can read.").max(300) }).strict().safeParse(req.body) : null;
      if (b && !b.success) return invalid(reply, b.error);
      const ride = p.success ? await app.prisma.travelRide.findFirst({ where: { id: p.data.id, status: from }, select: { id: true } }) : null;
      if (!ride) return reply.code(404).send({ error: "Not found" });
      await app.prisma.$transaction([
        app.prisma.travelRide.update({ where: { id: ride.id }, data: { status: to, hideReason: b?.success ? sanitizeText(b.data.reason) : null } }),
        audit(app.prisma, req.admin!.id, to === "HIDDEN" ? "RIDE_HIDE" : "RIDE_RESTORE", "TravelRide", ride.id, b?.success ? { reason: b.data.reason } : undefined),
      ]);
      return { ok: true };
    });
  setHidden("hide", "HIDDEN", "ACTIVE");
  setHidden("restore", "ACTIVE", "HIDDEN");

  crud(app, {
    path: "/routes", entity: "TransitRoute", model: app.prisma.transitRoute as never, schema: routeBody, guard: moderator.preHandler, orderBy: [{ sortOrder: "asc" }, { origin: "asc" }],
    clean: (d) => ({ ...d, origin: sanitizeText(d.origin), destination: sanitizeText(d.destination), operator: sanitizeText(d.operator), service: sanitizeText(d.service), departures: sanitizeText(d.departures), note: d.note ? sanitizeText(d.note) : null }),
  });

  app.get("/settings", admins, async () => readTravelSettings(app.prisma));
  app.put("/settings", admins, async (req, reply) => {
    const b = settingsBody.safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    const value = { ...b.data, nvrVerified: sanitizeText(b.data.nvrVerified), nvrFeeNote: sanitizeText(b.data.nvrFeeNote) };
    await app.prisma.$transaction([
      app.prisma.siteSetting.upsert({ where: { key: SETTINGS_KEY }, create: { key: SETTINGS_KEY, value, updatedById: req.admin!.id }, update: { value, updatedById: req.admin!.id } }),
      audit(app.prisma, req.admin!.id, "TRAVEL_SETTINGS", "SiteSetting", SETTINGS_KEY, value),
    ]);
    return { ok: true, ...value };
  });
};
