import { randomBytes } from "node:crypto";
import type { FastifyPluginAsync, FastifyReply, FastifyRequest } from "fastify";
import { Prisma, type PrismaClient } from "@prisma/client";
import { z } from "zod";
import { SESSION_COOKIE } from "../../common/tokens.js";
import { rolesFrom } from "../../plugins/auth.js";
import { sanitizeText } from "../../common/sanitize.js";
import { LOCKED_MESSAGE, londonDate, londonInstant, londonWeek, workedAtForDate } from "../../common/ukvi.js";
import {
  DEFAULT_STARTER_CREDITS, GEOFENCE_METRES, IMPACT_KEY, MAX_LOG_MINUTES, MAX_OPEN_TASKS, MIN_CHECKOUT_MINUTES, MONTH_TOP, TIERS, badgesFor, creditBalance, guardStatus, hoursOf, initials, metresBetween, nextTier,
  referenceCode, teamOf, tiersEarned, topTier,
} from "../../common/impact.js";
import { memberWeek } from "../jobs/jobs.shared.js";
import { shortName } from "../travel/travel.routes.js";
import { audit, idParams, invalid, page, pageQuery } from "../admin/admin.service.js";

// MOD-011 Impact & Volunteer Hub. Hours count only when approved: a QR spot check-in at a location (approved by the scan
// itself) or a manual claim an admin decides. References are issued at 10, 25 and 50 hours. The public verify route
// shows initials, tier, hours and date only. Time bank credits come from finished sessions (1 hour = 1 credit).

export class ImpactError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
  }
}

type Db = PrismaClient | Prisma.TransactionClient;

export async function starterCredits(db: Pick<PrismaClient, "siteSetting">): Promise<number> {
  const row = await db.siteSetting.findUnique({ where: { key: IMPACT_KEY } });
  const v = (row?.value as { starterCredits?: number } | undefined)?.starterCredits;
  return Number.isInteger(v) && v! >= 0 && v! <= 20 ? v! : DEFAULT_STARTER_CREDITS;
}

// Credits earned in Voice, Events and Care count as hours. Mentor points stay out until the client gives a rule.
const HOUR_REASONS = ["VOICE_BEST_SOLUTION", "EVENT_VOLUNTEER", "CARE_DELIVERY"] as const;
const r0 = (n: number | null) => n ?? 0;

export async function approvedMinutes(db: Db, userId: string): Promise<number> {
  const [logs, ledger] = await Promise.all([
    db.volLog.aggregate({ where: { userId, status: "APPROVED" }, _sum: { minutes: true } }),
    db.impactCreditLedger.aggregate({ where: { userId, reason: { in: [...HOUR_REASONS] } }, _sum: { credits: true } }),
  ]);
  return (r0(logs._sum.minutes) + Math.round(r0(ledger._sum.credits) * 0.6)); // 100 credits = 1 hour
}

/** Role badges per member, from approved tasks and Care deliveries. */
async function roleBadges(db: Db, userIds: string[]): Promise<Map<string, string[]>> {
  const [logs, care] = await Promise.all([
    db.volLog.findMany({ where: { userId: { in: userIds }, status: "APPROVED", opportunityId: { not: null } }, distinct: ["userId", "opportunityId"], select: { userId: true, opportunity: { select: { role: true } } } }),
    db.impactCreditLedger.findMany({ where: { userId: { in: userIds }, reason: "CARE_DELIVERY" }, distinct: ["userId"], select: { userId: true } }),
  ]);
  return new Map(userIds.map((id) => [id, badgesFor([...logs.filter((l) => l.userId === id).map((l) => l.opportunity?.role ?? ""), ...(care.some((c) => c.userId === id) ? ["care"] : [])])]));
}

const monthStart = (now = new Date()) => {
  const [y, m] = londonDate(now).split("-").map(Number);
  return { start: londonInstant(y!, m!, 1), month: `${y}-${String(m).padStart(2, "0")}` };
};

/** Makes sure every reference tier the member has reached exists, and gives the VOLUNTEER badge from the first approved hour. */
export async function issueReferences(db: PrismaClient, userId: string): Promise<void> {
  const minutes = await approvedMinutes(db, userId);
  if (minutes <= 0) return;
  await db.userBadge.upsert({ where: { userId_badge: { userId, badge: "VOLUNTEER" } }, create: { userId, badge: "VOLUNTEER" }, update: {} });
  for (const tier of tiersEarned(minutes)) {
    const have = await db.volReference.findUnique({ where: { userId_tier: { userId, tier } }, select: { id: true } });
    if (have) continue;
    for (let i = 0; i < 6; i++) {
      try {
        await db.volReference.create({ data: { userId, tier, minutes, code: referenceCode() } });
        break;
      } catch (e) {
        if (!(e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")) throw e;
        if (await db.volReference.findUnique({ where: { userId_tier: { userId, tier } }, select: { id: true } })) break; // another request issued it
      }
    }
  }
}

/** The member's UKVI week: Jobs hub hours plus approved field volunteering, one total. */
export async function weekGuard(db: PrismaClient, userId: string, now = new Date()) {
  const ws = await memberWeek(db, userId, now);
  const week = londonWeek(now);
  const v = await db.volLog.aggregate({
    where: { userId, status: "APPROVED", opportunity: { fieldTask: true }, endedAt: { gte: week.start, lt: week.end } },
    _sum: { minutes: true },
  });
  // ponytail: volunteering the member also typed into the Jobs hour log is counted twice (the safe side).
  const g = guardStatus(ws.tracked, ws.hours, (v._sum.minutes ?? 0) / 60);
  return { ...g, tracked: ws.tracked, jobHours: ws.hours, volunteerHours: Math.round(((v._sum.minutes ?? 0) / 60) * 100) / 100, limit: ws.limit };
}

async function skillBalance(db: PrismaClient, userId: string) {
  const [starter, given, received, held] = await Promise.all([
    starterCredits(db),
    db.skillSession.count({ where: { providerId: userId, status: "DONE" } }),
    db.skillSession.count({ where: { learnerId: userId, status: "DONE" } }),
    db.skillSession.count({ where: { learnerId: userId, status: "ACCEPTED" } }), // agreed, not yet done: held back
  ]);
  const balance = creditBalance(starter, given, received);
  return { balance, held, available: balance - held, given, received };
}

const zoneRule = z.string().trim().toUpperCase().regex(/^SA\d{1,2}$/, "Use a postcode sector such as SA1.");
const refParams = z.object({ code: z.string().trim().toUpperCase().regex(/^BC-VOL-\d{4}-\d{4}$/) });
const oppSelect = {
  id: true, title: true, pathway: true, role: true, microTask: true, zone: true, organisation: true, task: true, requirements: true, creditMinutes: true, fieldTask: true, buddy: true, createdAt: true, lat: true,
} as const;

const impactRoutes: FastifyPluginAsync = async (app) => {
  app.addHook("onSend", async (_req, reply) => {
    if (!reply.hasHeader("cache-control")) reply.header("Cache-Control", "no-store");
  });
  const member = app.requireModule("HUB");
  const perSession = { keyGenerator: (req: FastifyRequest) => req.cookies?.[SESSION_COOKIE] ?? req.ip };
  const fail = (reply: FastifyReply, e: unknown) => {
    if (e instanceof ImpactError) return reply.code(e.status).send({ ok: false, error: e.message });
    throw e;
  };
  const joined = async (userId: string) => {
    const p = await app.prisma.volunteerProfile.findUnique({ where: { userId } });
    if (!p) throw new ImpactError(409, "Join as a volunteer first.");
    return p;
  };
  const assertNotLocked = async (userId: string, fieldTask: boolean) => {
    if (!fieldTask) return;
    const g = await weekGuard(app.prisma, userId);
    if (g.status === "LOCKED") throw new ImpactError(409, `${LOCKED_MESSAGE}. New field tasks are locked until next week so your student visa limit stays safe.`);
  };

  // ---------------- public ----------------

  // Real numbers from the database. Care packs come from delivered Care requests (a count, nothing else).
  app.get("/metrics", async () => {
    const since = new Date(Date.now() - 90 * 86_400_000);
    const [mins, packs, businesses, refs, students, active, openFieldTasks] = await Promise.all([
      app.prisma.volLog.aggregate({ where: { status: "APPROVED" }, _sum: { minutes: true } }),
      app.prisma.careRequest.count({ where: { status: "DELIVERED" } }),
      app.prisma.business.count({ where: { status: "APPROVED" } }),
      app.prisma.volReference.count({ where: { revokedAt: null } }),
      app.prisma.userBadge.count({ where: { badge: "STUDENT" } }),
      app.prisma.volLog.findMany({ where: { status: "APPROVED", createdAt: { gte: since } }, distinct: ["userId"], select: { userId: true } }),
      app.prisma.volOpportunity.count({ where: { open: true, fieldTask: true } }),
    ]);
    return { openFieldTasks, hours: hoursOf(mins._sum.minutes ?? 0), carePacks: packs, businesses, references: refs, students, activeVolunteers: active.length };
  });

  app.get("/opportunities", async (req, reply) => {
    const q = z.object({
      q: z.string().trim().max(100).optional(), zone: zoneRule.optional(), role: z.enum(["logistics", "dropin", "digital", "mentor", "survey", "care"]).optional(),
      pathway: z.enum(["COMMUNITY", "DIGITAL", "CARE", "STUDENT"]).optional(), micro: z.enum(["true"]).optional(), buddy: z.enum(["true"]).optional(),
    }).safeParse(req.query);
    if (!q.success) return reply.code(400).send({ error: "Check the filters." });
    const f = q.data;
    const rows = await app.prisma.volOpportunity.findMany({
      where: {
        open: true,
        ...(f.zone ? { zone: f.zone } : {}), ...(f.role ? { role: f.role } : {}), ...(f.pathway ? { pathway: f.pathway } : {}),
        ...(f.micro ? { microTask: true } : {}), ...(f.buddy ? { buddy: true } : {}),
        ...(f.q ? { OR: [{ title: { contains: f.q, mode: "insensitive" } }, { task: { contains: f.q, mode: "insensitive" } }, { zone: { equals: f.q.toUpperCase() } }] } : {}),
      },
      select: oppSelect, orderBy: { createdAt: "desc" }, take: 60,
    });
    return { items: rows.map(({ lat, ...o }) => ({ ...o, geo: lat !== null })) };
  });

  // Monthly board: only members who opted in, shown as zone and hours, never a name.
  app.get("/leaderboard", async () => {
    const { start, month } = monthStart();
    const grouped = await app.prisma.volLog.groupBy({
      by: ["userId"], where: { status: "APPROVED", endedAt: { gte: start }, user: { volunteerProfile: { leaderboard: true }, deletedAt: null } }, _sum: { minutes: true },
      orderBy: { _sum: { minutes: "desc" } }, take: MONTH_TOP,
    });
    const profiles = await app.prisma.volunteerProfile.findMany({ where: { userId: { in: grouped.map((g) => g.userId) } }, select: { userId: true, zone: true } });
    const zoneOf = new Map(profiles.map((p) => [p.userId, p.zone]));
    const badges = await roleBadges(app.prisma, grouped.map((g) => g.userId));
    const teams = await app.prisma.volunteerProfile.findMany({ select: { zone: true } });
    const counts = { SA1: 0, SA8: 0, SA14: 0 };
    for (const t of teams) {
      const k = teamOf(t.zone);
      if (k) counts[k]++;
    }
    return { month, top: grouped.map((g, i) => ({ rank: i + 1, label: `${zoneOf.get(g.userId) ?? "SA"} Volunteer`, hours: hoursOf(g._sum.minutes ?? 0), badges: badges.get(g.userId) ?? [] })), teams: counts };
  });

  // Care sync: approved, moderated thank you notes. No names, set by the Care module.
  app.get("/gratitude", async () => ({
    items: await app.prisma.gratitudeNote.findMany({ where: { status: "APPROVED" }, orderBy: { decidedAt: "desc" }, take: 6, select: { id: true, message: true, badge: true, packageName: true } }),
  }));

  // Live Small Community Impact Wall: what happened, never who. A welcome pack names the outward code,
  // everything else is one general line. Entries wait a day, so a neighbour cannot match one to a delivery they just saw.
  app.get("/wall", async () => {
    const window = { gte: new Date(Date.now() - 60 * 86_400_000), lte: new Date(Date.now() - 86_400_000) };
    const [jobs, mentors] = await Promise.all([
      app.prisma.careJob.findMany({ where: { status: "DELIVERED", deliveredAt: window }, orderBy: { deliveredAt: "desc" }, take: 6, select: { deliveredAt: true, request: { select: { category: true, sector: true } } } }),
      app.prisma.mentorRequest.findMany({ where: { status: { in: ["ASSIGNED", "COMPLETED"] }, updatedAt: window }, orderBy: { updatedAt: "desc" }, take: 3, select: { updatedAt: true } }),
    ]);
    const lines = [
      ...jobs.map((j) => ({
        at: j.deliveredAt!, text: j.request.category === "NEWCOMER_KITCHEN"
          ? `Welcome Pack Delivered to ${j.request.sector.split(" ")[0]} Newcomer` : "Community Care Package Shared",
      })),
      ...mentors.map((m) => ({ at: m.updatedAt, text: "Newcomer Mentor Assigned" })), // CLIENT-REVIEW: the document says "Academic Mentor", ours help newcomers
    ].sort((a, b) => b.at.getTime() - a.at.getTime());
    return { items: lines.map((l) => l.text) };
  });

  app.get("/verify/:code", { config: { rateLimit: { max: 30, timeWindow: "1 minute" } } }, async (req, reply) => {
    const p = refParams.safeParse(req.params);
    const ref = p.success
      ? await app.prisma.volReference.findUnique({ where: { code: p.data.code }, select: { code: true, tier: true, minutes: true, issuedAt: true, revokedAt: true, userId: true, user: { select: { name: true, volunteerProfile: { select: { publicName: true } } } } } })
      : null;
    if (!ref) return reply.code(404).send({ error: "No credential with that ID was found." });
    const badges = (await roleBadges(app.prisma, [ref.userId])).get(ref.userId) ?? [];
    return { badges, name: ref.user.volunteerProfile?.publicName ? ref.user.name : null, code: ref.code, valid: !ref.revokedAt, tier: ref.tier, hours: hoursOf(ref.minutes), issuedAt: ref.issuedAt, initials: initials(ref.user.name), issuer: "BayConnect Management Panel" };
  });

  app.get("/skills", async (req) => {
    const q = z.object({ kind: z.enum(["OFFER", "REQUEST"]).optional() }).safeParse(req.query);
    const rows = await app.prisma.skillPost.findMany({
      where: { status: "OPEN", user: { deletedAt: null }, ...(q.success && q.data.kind ? { kind: q.data.kind } : {}) }, orderBy: { createdAt: "desc" }, take: 60,
      select: { id: true, kind: true, title: true, description: true, createdAt: true, user: { select: { id: true, name: true } } },
    });
    return { items: rows.map(({ user, ...r }) => ({ ...r, owner: shortName(user.name), ownerId: user.id })) };
  });

  // ---------------- signed in member ----------------

  app.get("/me", { preHandler: member }, async (req) => {
    const uid = req.user!.id;
    const { start } = monthStart();
    const [profile, minutes, guard, refs, bal, logs, badges, month] = await Promise.all([
      app.prisma.volunteerProfile.findUnique({ where: { userId: uid } }),
      approvedMinutes(app.prisma, uid),
      weekGuard(app.prisma, uid),
      app.prisma.volReference.findMany({ where: { userId: uid, revokedAt: null }, orderBy: { issuedAt: "asc" }, select: { code: true, tier: true, minutes: true, issuedAt: true } }),
      skillBalance(app.prisma, uid),
      app.prisma.volLog.findMany({
        where: { userId: uid }, orderBy: { createdAt: "desc" }, take: 30,
        select: { id: true, status: true, source: true, startedAt: true, endedAt: true, minutes: true, note: true, decisionNote: true, createdAt: true, opportunity: { select: { id: true, title: true, lat: true } } },
      }),
      roleBadges(app.prisma, [uid]),
      app.prisma.volLog.aggregate({ where: { userId: uid, status: "APPROVED", endedAt: { gte: start } }, _sum: { minutes: true } }),
    ]);
    // The member's own place this month, for their eyes only. Same rule as the board: approved time by its end date.
    const mine = month._sum.minutes ?? 0;
    const ahead = mine ? await app.prisma.volLog.groupBy({ by: ["userId"], where: { status: "APPROVED", endedAt: { gte: start }, user: { deletedAt: null } }, _sum: { minutes: true }, having: { minutes: { _sum: { gt: mine } } } }) : [];
    const items = logs.map(({ opportunity: o, ...l }) => ({ ...l, opportunity: o && { id: o.id, title: o.title, geo: o.lat !== null } }));
    const nt = nextTier(minutes);
    return {
      joined: !!profile, zone: profile?.zone ?? null, leaderboard: profile?.leaderboard ?? false, publicName: profile?.publicName ?? false, badges: badges.get(uid) ?? [], month: { hours: hoursOf(mine), rank: mine ? ahead.length + 1 : null }, minutes, hours: hoursOf(minutes), tier: topTier(minutes),
      next: nt ? { tier: nt.tier, remainingHours: hoursOf(nt.remainingMinutes) } : null, guard, references: refs.map((r) => ({ ...r, hours: hoursOf(r.minutes) })), timeBank: bal,
      openSession: items.find((l) => l.startedAt && !l.endedAt && l.status === "ACCEPTED") ?? null, logs: items,
    };
  });

  app.post("/join", { preHandler: member }, async (req, reply) => {
    const b = z.object({ zone: zoneRule.optional() }).strict().safeParse(req.body ?? {});
    if (!b.success) return reply.code(400).send({ error: "Use a postcode sector such as SA1." });
    const u = await app.prisma.user.findUnique({ where: { id: req.user!.id }, select: { postcodeDistrict: true } });
    const zone = b.data.zone ?? (/^SA\d/.test(u?.postcodeDistrict ?? "") ? u!.postcodeDistrict : "SA1");
    await app.prisma.volunteerProfile.upsert({ where: { userId: req.user!.id }, create: { userId: req.user!.id, zone }, update: {} });
    return { ok: true };
  });

  app.patch("/me", { preHandler: member }, async (req, reply) => {
    const b = z.object({ leaderboard: z.boolean().optional(), publicName: z.boolean().optional(), zone: zoneRule.optional() }).strict().safeParse(req.body);
    if (!b.success) return reply.code(400).send({ error: "Check the details." });
    try {
      await joined(req.user!.id);
    } catch (e) {
      return fail(reply, e);
    }
    await app.prisma.volunteerProfile.update({ where: { userId: req.user!.id }, data: b.data });
    return { ok: true };
  });

  app.post("/opportunities/:id/accept", { preHandler: member }, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    try {
      await joined(req.user!.id);
      const opp = p.success ? await app.prisma.volOpportunity.findFirst({ where: { id: p.data.id, open: true }, select: { id: true, fieldTask: true } }) : null;
      if (!opp) throw new ImpactError(404, "Not found.");
      await assertNotLocked(req.user!.id, opp.fieldTask);
      const open = await app.prisma.volLog.count({ where: { userId: req.user!.id, status: "ACCEPTED" } });
      if (open >= MAX_OPEN_TASKS) throw new ImpactError(409, `You can hold ${MAX_OPEN_TASKS} open tasks at a time.`);
      const dup = await app.prisma.volLog.findFirst({ where: { userId: req.user!.id, opportunityId: opp.id, status: "ACCEPTED" }, select: { id: true } });
      if (dup) throw new ImpactError(409, "You have already accepted this task.");
      const log = await app.prisma.volLog.create({ data: { userId: req.user!.id, opportunityId: opp.id, status: "ACCEPTED", source: "QR" }, select: { id: true } });
      return reply.code(201).send({ ok: true, id: log.id });
    } catch (e) {
      return fail(reply, e);
    }
  });

  // One check-in starts the visit, the next one ends it and logs the time. A QR scan at both ends is the verification.
  // A phone can report any location, so a visit that used the location at either end waits for an admin like a manual claim.
  async function visit(uid: string, opp: { id: string; title: string; fieldTask: boolean }, via: "QR" | "MANUAL") {
    const now = new Date();
    const running = await app.prisma.volLog.findFirst({ where: { userId: uid, opportunityId: opp.id, status: "ACCEPTED", startedAt: { not: null }, endedAt: null } });
    if (running && now.getTime() - running.startedAt!.getTime() <= MAX_LOG_MINUTES * 60_000) {
      const mins = Math.floor((now.getTime() - running.startedAt!.getTime()) / 60_000);
      if (mins < MIN_CHECKOUT_MINUTES) throw new ImpactError(409, `You checked in ${mins} minute${mins === 1 ? "" : "s"} ago. Scan again to finish after at least ${MIN_CHECKOUT_MINUTES} minutes.`);
      const approved = via === "QR" && running.source === "QR";
      await app.prisma.volLog.update({ where: { id: running.id }, data: { endedAt: now, minutes: mins, status: approved ? "APPROVED" : "PENDING", source: approved ? "QR" : "MANUAL", ...(approved ? {} : { note: "Location check-in" }) } });
      if (approved) await issueReferences(app.prisma, uid);
      return { ok: true, action: "OUT", minutes: mins, title: opp.title, pending: !approved };
    }
    if (running) await app.prisma.volLog.update({ where: { id: running.id }, data: { status: "REJECTED", decisionNote: "Never checked out." } }); // stale visit
    await assertNotLocked(uid, opp.fieldTask);
    const fresh = await app.prisma.volLog.findFirst({ where: { userId: uid, opportunityId: opp.id, status: "ACCEPTED", startedAt: null }, select: { id: true } });
    if (fresh) await app.prisma.volLog.update({ where: { id: fresh.id }, data: { startedAt: now, source: via } });
    else await app.prisma.volLog.create({ data: { userId: uid, opportunityId: opp.id, status: "ACCEPTED", source: via, startedAt: now } });
    return { ok: true, action: "IN", title: opp.title };
  }
  const checkinLimit = { preHandler: member, config: { rateLimit: { max: 20, timeWindow: "1 minute", ...perSession } } };

  app.post("/checkin", checkinLimit, async (req, reply) => {
    const b = z.object({ token: z.string().trim().min(8).max(80) }).strict().safeParse(req.body);
    if (!b.success) return reply.code(400).send({ error: "That QR code is not valid." });
    try {
      await joined(req.user!.id);
      const opp = await app.prisma.volOpportunity.findFirst({ where: { qrToken: b.data.token, open: true }, select: { id: true, title: true, fieldTask: true } });
      if (!opp) throw new ImpactError(404, "That QR code is not valid or the task is closed.");
      return await visit(req.user!.id, opp, "QR");
    } catch (e) {
      return fail(reply, e);
    }
  });

  // 1-Tap Geo-fencing: only for a task the volunteer already accepted. The point is compared here and never stored or logged.
  app.post("/checkin/location", checkinLimit, async (req, reply) => {
    const b = z.object({ opportunityId: z.string().min(1).max(64), lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) }).strict().safeParse(req.body);
    if (!b.success) return reply.code(400).send({ error: "We could not read your location." });
    try {
      const uid = req.user!.id;
      await joined(uid);
      const opp = await app.prisma.volOpportunity.findFirst({
        where: { id: b.data.opportunityId, open: true, lat: { not: null }, lng: { not: null }, logs: { some: { userId: uid, status: "ACCEPTED" } } }, select: { id: true, title: true, fieldTask: true, lat: true, lng: true },
      });
      if (!opp) throw new ImpactError(404, "Accept the task first, or scan the QR code at the location.");
      if (metresBetween(b.data, { lat: opp.lat!, lng: opp.lng! }) > GEOFENCE_METRES) throw new ImpactError(409, `You need to be within ${GEOFENCE_METRES} metres of the task location. You can scan the QR code there instead.`);
      return await visit(uid, opp, "MANUAL");
    } catch (e) {
      return fail(reply, e);
    }
  });

  // A manual claim for hours done without a QR code. An admin decides it.
  app.post("/logs", { preHandler: member, config: { rateLimit: { max: 10, timeWindow: "1 hour", ...perSession } } }, async (req, reply) => {
    const b = z.object({
      opportunityId: z.string().min(1).max(64).optional(), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date."),
      minutes: z.number().int().min(MIN_CHECKOUT_MINUTES, "At least 5 minutes.").max(MAX_LOG_MINUTES, "At most 12 hours in one entry."), note: z.string().trim().max(300).optional(),
    }).strict().safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    try {
      const uid = req.user!.id;
      await joined(uid);
      const day = workedAtForDate(b.data.date);
      if (Number.isNaN(day.getTime()) || day.getTime() > Date.now() || day.getTime() < Date.now() - 60 * 86_400_000) throw new ImpactError(400, "Choose a date from the last 60 days.");
      if ((await app.prisma.volLog.count({ where: { userId: uid, status: "PENDING" } })) >= 10) throw new ImpactError(409, "You have 10 claims waiting. Please wait for them to be reviewed.");
      let opportunityId: string | undefined;
      if (b.data.opportunityId) {
        const o = await app.prisma.volOpportunity.findUnique({ where: { id: b.data.opportunityId }, select: { id: true } });
        if (!o) throw new ImpactError(404, "Task not found.");
        opportunityId = o.id;
      }
      await app.prisma.volLog.create({
        data: { userId: uid, opportunityId, status: "PENDING", source: "MANUAL", startedAt: day, endedAt: new Date(day.getTime() + b.data.minutes * 60_000), minutes: b.data.minutes, note: b.data.note ? sanitizeText(b.data.note) : null },
      });
      return reply.code(201).send({ ok: true });
    } catch (e) {
      return fail(reply, e);
    }
  });

  app.delete("/logs/:id", { preHandler: member }, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const r = p.success ? await app.prisma.volLog.deleteMany({ where: { id: p.data.id, userId: req.user!.id, status: { in: ["ACCEPTED", "PENDING"] } } }) : { count: 0 };
    return r.count ? { ok: true } : reply.code(404).send({ error: "Not found." });
  });

  // The printable letter or certificate data. Owner only: the full name is here, so it is never public.
  app.get("/references/:code/letter", { preHandler: member }, async (req, reply) => {
    const p = refParams.safeParse(req.params);
    const ref = p.success ? await app.prisma.volReference.findFirst({ where: { code: p.data.code, userId: req.user!.id, revokedAt: null }, include: { user: { select: { name: true } } } }) : null;
    if (!ref) return reply.code(404).send({ error: "Not found." });
    const t = TIERS.find((x) => x.tier === ref.tier)!;
    return { code: ref.code, tier: ref.tier, tierLabel: t.label, document: t.doc, name: ref.user.name, hours: hoursOf(ref.minutes), issuedAt: ref.issuedAt };
  });

  // ---- skill exchange and time bank ----

  app.post("/skills", { preHandler: member, config: { rateLimit: { max: 10, timeWindow: "1 hour", ...perSession } } }, async (req, reply) => {
    const b = z.object({ kind: z.enum(["OFFER", "REQUEST"]), title: z.string().trim().min(5, "At least 5 characters.").max(100), description: z.string().trim().min(10, "At least 10 characters.").max(500) }).strict().safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    if ((await app.prisma.skillPost.count({ where: { userId: req.user!.id, status: "OPEN" } })) >= 5) return reply.code(409).send({ ok: false, error: "You can have 5 open posts at a time." });
    const post = await app.prisma.skillPost.create({ data: { userId: req.user!.id, kind: b.data.kind, title: sanitizeText(b.data.title), description: sanitizeText(b.data.description) }, select: { id: true } });
    return reply.code(201).send({ ok: true, id: post.id });
  });

  app.post("/skills/:id/close", { preHandler: member }, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const r = p.success ? await app.prisma.skillPost.updateMany({ where: { id: p.data.id, userId: req.user!.id, status: "OPEN" }, data: { status: "CLOSED" } }) : { count: 0 };
    return r.count ? { ok: true } : reply.code(404).send({ error: "Not found." });
  });

  app.post("/skills/:id/sessions", { preHandler: member, config: { rateLimit: { max: 20, timeWindow: "1 hour", ...perSession } } }, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const uid = req.user!.id;
    const post = p.success ? await app.prisma.skillPost.findFirst({ where: { id: p.data.id, status: "OPEN", user: { deletedAt: null } }, select: { id: true, kind: true, userId: true } }) : null;
    if (!post) return reply.code(404).send({ error: "Not found." });
    if (post.userId === uid) return reply.code(400).send({ error: "This is your own post." });
    const providerId = post.kind === "OFFER" ? post.userId : uid;
    const learnerId = post.kind === "OFFER" ? uid : post.userId;
    const dup = await app.prisma.skillSession.findFirst({ where: { postId: post.id, providerId, learnerId, status: { in: ["REQUESTED", "ACCEPTED"] } }, select: { id: true } });
    if (dup) return reply.code(409).send({ error: "You already have a session open for this post." });
    if (learnerId === uid && (await skillBalance(app.prisma, uid)).available < 1) return reply.code(409).send({ error: "You need 1 Time Bank Credit to receive a session. Give an hour to someone first." });
    const s = await app.prisma.skillSession.create({ data: { postId: post.id, providerId, learnerId }, select: { id: true } });
    return reply.code(201).send({ ok: true, id: s.id });
  });

  app.get("/sessions/mine", { preHandler: member }, async (req) => {
    const uid = req.user!.id;
    const rows = await app.prisma.skillSession.findMany({
      where: { OR: [{ providerId: uid }, { learnerId: uid }] }, orderBy: { createdAt: "desc" }, take: 50,
      select: { id: true, status: true, createdAt: true, doneAt: true, providerId: true, learnerId: true, post: { select: { title: true, userId: true } }, provider: { select: { name: true } }, learner: { select: { name: true } } },
    });
    return {
      items: rows.map((s) => ({
        id: s.id, status: s.status, createdAt: s.createdAt, doneAt: s.doneAt, title: s.post.title, role: s.providerId === uid ? "PROVIDER" : "LEARNER",
        other: shortName(s.providerId === uid ? s.learner.name : s.provider.name),
        canRespond: s.status === "REQUESTED" && s.post.userId === uid, canApprove: s.status === "ACCEPTED" && s.learnerId === uid,
      })),
    };
  });

  // accept / decline (the post owner), cancel (either side), done (the learner approves, which moves the credit).
  const session = (name: "accept" | "decline" | "cancel" | "done") =>
    app.post(`/sessions/:id/${name}`, { preHandler: member }, async (req, reply) => {
      const p = idParams.safeParse(req.params);
      const uid = req.user!.id;
      const s = p.success ? await app.prisma.skillSession.findUnique({ where: { id: p.data.id }, select: { id: true, status: true, providerId: true, learnerId: true, post: { select: { userId: true } } } }) : null;
      if (!s || (s.providerId !== uid && s.learnerId !== uid)) return reply.code(404).send({ error: "Not found." });
      const bad = (m: string) => reply.code(409).send({ ok: false, error: m });
      if (name === "accept" || name === "decline") {
        if (s.post.userId !== uid || s.status !== "REQUESTED") return bad("This request cannot be answered.");
        if (name === "accept" && (await skillBalance(app.prisma, s.learnerId)).available < 1) return bad("The learner has no Time Bank Credit available right now.");
        await app.prisma.skillSession.update({ where: { id: s.id }, data: { status: name === "accept" ? "ACCEPTED" : "DECLINED" } });
      } else if (name === "cancel") {
        if (s.status !== "REQUESTED" && s.status !== "ACCEPTED") return bad("This session is already finished.");
        await app.prisma.skillSession.update({ where: { id: s.id }, data: { status: "CANCELLED" } });
      } else {
        if (s.learnerId !== uid || s.status !== "ACCEPTED") return bad("Only the person receiving the session can approve it, after it was accepted.");
        const bal = await skillBalance(app.prisma, uid);
        if (bal.balance < 1) return bad("You have no Time Bank Credit to transfer.");
        await app.prisma.skillSession.update({ where: { id: s.id }, data: { status: "DONE", doneAt: new Date() } });
      }
      return { ok: true };
    });
  for (const n of ["accept", "decline", "cancel", "done"] as const) session(n);
};

export default impactRoutes;

// ---------------------------------------------------------------------------------------------------------------

const oppBody = z.object({
  title: z.string().trim().min(5).max(120),
  pathway: z.enum(["COMMUNITY", "DIGITAL", "CARE", "STUDENT"]),
  role: z.enum(["logistics", "dropin", "digital", "mentor", "survey", "care"]),
  microTask: z.boolean().default(false),
  zone: zoneRule,
  organisation: z.string().trim().min(2).max(120),
  task: z.string().trim().min(10).max(600),
  requirements: z.string().trim().max(300).nullish().transform((v) => v || null),
  creditMinutes: z.number().int().min(15).max(480),
  fieldTask: z.boolean().default(true),
  buddy: z.boolean().default(false),
  open: z.boolean().default(true),
  lat: z.number().min(49).max(61).nullish().transform((v) => v ?? null), // the UK
  lng: z.number().min(-9).max(3).nullish().transform((v) => v ?? null),
}).strict().refine((v) => (v.lat === null) === (v.lng === null), { message: "Enter both latitude and longitude, or neither.", path: ["lat"] });

const reason = z.string().trim().min(3, "Give a reason the volunteer can read.").max(300);
const newToken = () => randomBytes(18).toString("base64url");

export const impactAdminRoutes: FastifyPluginAsync = async (app) => {
  app.addHook("onSend", async (_req, reply) => {
    reply.header("Cache-Control", "no-store");
  });
  const moderator = { preHandler: app.requireRole(...rolesFrom("MODERATOR")) };
  const admins = { preHandler: app.requireRole(...rolesFrom("ADMIN")) };
  const nf = (reply: FastifyReply) => reply.code(404).send({ error: "Not found" });
  const clean = (d: z.infer<typeof oppBody>) => ({ ...d, title: sanitizeText(d.title), organisation: sanitizeText(d.organisation), task: sanitizeText(d.task), requirements: d.requirements ? sanitizeText(d.requirements) : null });

  app.get("/counts", moderator, async () => ({ pending: await app.prisma.volLog.count({ where: { status: "PENDING" } }) }));

  app.get("/opportunities", moderator, async () => ({ items: await app.prisma.volOpportunity.findMany({ orderBy: { createdAt: "desc" }, take: 200, include: { _count: { select: { logs: true } } } }) }));
  app.post("/opportunities", moderator, async (req, reply) => {
    const b = oppBody.safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    const o = await app.prisma.volOpportunity.create({ data: { ...clean(b.data), qrToken: newToken() }, select: { id: true } });
    await audit(app.prisma, req.admin!.id, "VOL_OPP_CREATE", "VolOpportunity", o.id, { title: b.data.title });
    return reply.code(201).send({ ok: true, id: o.id });
  });
  app.put("/opportunities/:id", moderator, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const b = oppBody.safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    const o = p.success ? await app.prisma.volOpportunity.findUnique({ where: { id: p.data.id }, select: { id: true } }) : null;
    if (!o) return nf(reply);
    await app.prisma.$transaction([
      app.prisma.volOpportunity.update({ where: { id: o.id }, data: clean(b.data) }),
      audit(app.prisma, req.admin!.id, "VOL_OPP_UPDATE", "VolOpportunity", o.id, { title: b.data.title }),
    ]);
    return { ok: true };
  });
  // A new QR token makes every printed poster stop working, so a photographed code cannot be reused for ever.
  app.post("/opportunities/:id/rotate", moderator, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const o = p.success ? await app.prisma.volOpportunity.findUnique({ where: { id: p.data.id }, select: { id: true } }) : null;
    if (!o) return nf(reply);
    const qrToken = newToken();
    await app.prisma.$transaction([
      app.prisma.volOpportunity.update({ where: { id: o.id }, data: { qrToken } }),
      audit(app.prisma, req.admin!.id, "VOL_OPP_ROTATE_QR", "VolOpportunity", o.id),
    ]);
    return { ok: true, qrToken };
  });

  app.get("/logs", moderator, async (req, reply) => {
    const q = pageQuery.extend({ filter: z.enum(["pending", "approved", "rejected"]).default("pending") }).safeParse(req.query);
    if (!q.success) return invalid(reply, q.error);
    const where = { status: q.data.filter.toUpperCase() as "PENDING" | "APPROVED" | "REJECTED" };
    const [total, items] = await app.prisma.$transaction([
      app.prisma.volLog.count({ where }),
      app.prisma.volLog.findMany({
        where, orderBy: { createdAt: q.data.filter === "pending" ? "asc" : "desc" }, ...page(q.data),
        select: { id: true, status: true, source: true, startedAt: true, endedAt: true, minutes: true, note: true, decisionNote: true, createdAt: true, user: { select: { name: true, email: true } }, opportunity: { select: { title: true } } },
      }),
    ]);
    return { items, total, page: q.data.page, pageSize: q.data.pageSize };
  });
  for (const [name, to] of [["approve", "APPROVED"], ["reject", "REJECTED"]] as const) {
    app.post(`/logs/:id/${name}`, moderator, async (req, reply) => {
      const p = idParams.safeParse(req.params);
      const b = to === "REJECTED" ? z.object({ reason }).strict().safeParse(req.body) : null;
      if (b && !b.success) return invalid(reply, b.error);
      const log = p.success ? await app.prisma.volLog.findFirst({ where: { id: p.data.id, status: "PENDING" }, select: { id: true, userId: true } }) : null;
      if (!log) return nf(reply);
      await app.prisma.$transaction([
        app.prisma.volLog.update({ where: { id: log.id }, data: { status: to, decisionNote: b?.success ? sanitizeText(b.data.reason) : null } }),
        audit(app.prisma, req.admin!.id, to === "APPROVED" ? "VOL_LOG_APPROVE" : "VOL_LOG_REJECT", "VolLog", log.id, b?.success ? { reason: b.data.reason } : undefined),
      ]);
      if (to === "APPROVED") await issueReferences(app.prisma, log.userId);
      return { ok: true };
    });
  }

  app.get("/references", moderator, async (req, reply) => {
    const q = pageQuery.safeParse(req.query);
    if (!q.success) return invalid(reply, q.error);
    const [total, items] = await app.prisma.$transaction([
      app.prisma.volReference.count(),
      app.prisma.volReference.findMany({ orderBy: { issuedAt: "desc" }, ...page(q.data), select: { id: true, code: true, tier: true, minutes: true, issuedAt: true, revokedAt: true, user: { select: { name: true, email: true } } } }),
    ]);
    return { items, total, page: q.data.page, pageSize: q.data.pageSize };
  });
  app.post("/references/:id/revoke", moderator, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const b = z.object({ reason }).strict().safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    const r = p.success ? await app.prisma.volReference.findFirst({ where: { id: p.data.id, revokedAt: null }, select: { id: true } }) : null;
    if (!r) return nf(reply);
    await app.prisma.$transaction([
      app.prisma.volReference.update({ where: { id: r.id }, data: { revokedAt: new Date() } }),
      audit(app.prisma, req.admin!.id, "VOL_REF_REVOKE", "VolReference", r.id, { reason: b.data.reason }),
    ]);
    return { ok: true };
  });

  app.get("/skills", moderator, async () => ({
    items: await app.prisma.skillPost.findMany({ orderBy: { createdAt: "desc" }, take: 100, select: { id: true, kind: true, title: true, description: true, status: true, createdAt: true, user: { select: { name: true, email: true } } } }),
  }));
  app.post("/skills/:id/hide", moderator, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const s = p.success ? await app.prisma.skillPost.findFirst({ where: { id: p.data.id, status: { not: "HIDDEN" } }, select: { id: true } }) : null;
    if (!s) return nf(reply);
    await app.prisma.$transaction([
      app.prisma.skillPost.update({ where: { id: s.id }, data: { status: "HIDDEN" } }),
      audit(app.prisma, req.admin!.id, "SKILL_POST_HIDE", "SkillPost", s.id),
    ]);
    return { ok: true };
  });

  app.get("/settings", admins, async () => ({ starterCredits: await starterCredits(app.prisma) }));
  app.put("/settings", admins, async (req, reply) => {
    const b = z.object({ starterCredits: z.number().int().min(0).max(20) }).strict().safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    await app.prisma.$transaction([
      app.prisma.siteSetting.upsert({ where: { key: IMPACT_KEY }, create: { key: IMPACT_KEY, value: b.data, updatedById: req.admin!.id }, update: { value: b.data, updatedById: req.admin!.id } }),
      audit(app.prisma, req.admin!.id, "IMPACT_SETTINGS", "SiteSetting", IMPACT_KEY, b.data),
    ]);
    return { ok: true, ...b.data };
  });
};
