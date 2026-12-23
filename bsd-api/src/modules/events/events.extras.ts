import type { FastifyPluginAsync, FastifyReply, FastifyRequest } from "fastify";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { sanitizeText } from "../../common/sanitize.js";
import { creditsForMinutes, normaliseVolunteerCode, onThisDay, volunteerCode } from "../../common/events.js";
import { sensitiveFindings } from "../../common/voice.js";
import { makePassToken, passSecretConfigured, passTokenCardId, qrSeconds, verifyPassToken } from "../../common/pass-token.js";
import { issueReferences } from "../impact/impact.routes.js";
import { idParams, invalid } from "../admin/admin.service.js";

// E4 event volunteers (roles, sign up, check in that credits hours) and E5 heritage (on this day, member voices, annual
// calendar). Registered inside events.routes.ts, so paths are /events/... Writing needs the HUB module.

const refParams = z.object({ id: z.string().trim().regex(/^BC-EVT-\d{4}-\d{4}$/) });
const roleBody = z.object({
  title: z.string().trim().min(3, "Enter the role.").max(80),
  details: z.string().trim().max(300).optional(),
  slots: z.number().int().min(1).max(200),
  minutes: z.number().int().min(15, "At least 15 minutes.").max(720),
}).strict();

const eventsExtras: FastifyPluginAsync = async (app) => {
  const member = app.requireModule("HUB");
  const db = app.prisma;
  const notFound = (reply: FastifyReply) => reply.code(404).send({ error: "Not found." });
  const live = () => ({ status: "PUBLISHED" as const, organiser: { deletedAt: null }, startsAt: { gt: new Date(Date.now() - 12 * 3_600_000) } });

  const roleView = (r: { id: string; title: string; details: string | null; slots: number; minutes: number; _count: { signups: number } }) =>
    ({ id: r.id, title: r.title, details: r.details, slots: r.slots, left: Math.max(0, r.slots - r._count.signups), minutes: r.minutes });

  // ---- E4 ----

  // Section 7 "Browse Volunteer Roles": open roles on upcoming published events.
  app.get("/volunteer/roles", async () => {
    const rows = await db.eventVolunteerRole.findMany({
      where: { event: { status: "PUBLISHED", organiser: { deletedAt: null }, startsAt: { gt: new Date() } } },
      orderBy: { event: { startsAt: "asc" } }, take: 60,
      select: { id: true, title: true, details: true, slots: true, minutes: true, _count: { select: { signups: true } }, event: { select: { ref: true, title: true, startsAt: true, venueName: true, postcodeDistrict: true } } },
    });
    return { items: rows.map((r) => ({ ...roleView(r), event: r.event })).filter((r) => r.left > 0) };
  });

  app.get("/:id/volunteer-roles", async (req, reply) => {
    const p = refParams.safeParse(req.params);
    const e = p.success ? await db.event.findFirst({ where: { ref: p.data.id, status: "PUBLISHED" }, select: { id: true } }) : null;
    if (!e) return notFound(reply);
    const rows = await db.eventVolunteerRole.findMany({ where: { eventId: e.id }, orderBy: { createdAt: "asc" }, select: { id: true, title: true, details: true, slots: true, minutes: true, _count: { select: { signups: true } } } });
    return { items: rows.map(roleView) };
  });

  const ownEvent = async (req: FastifyRequest, reply: FastifyReply) => {
    const p = idParams.safeParse(req.params);
    const e = p.success ? await db.event.findFirst({ where: { id: p.data.id, organiserId: req.user!.id }, select: { id: true, status: true } }) : null;
    if (!e) {
      notFound(reply);
      return null;
    }
    return e;
  };

  // "Request Event Volunteers": the organiser adds a role.
  app.post("/:id/volunteer-roles", { preHandler: member, config: { rateLimit: { max: 30, timeWindow: "1 hour" } } }, async (req, reply) => {
    const e = await ownEvent(req, reply);
    if (!e) return;
    const b = roleBody.safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    if (e.status === "CANCELLED") return reply.code(409).send({ error: "This event is cancelled." });
    if ((await db.eventVolunteerRole.count({ where: { eventId: e.id } })) >= 12) return reply.code(409).send({ error: "An event can have up to 12 volunteer roles." });
    const row = await db.eventVolunteerRole.create({ data: { eventId: e.id, title: sanitizeText(b.data.title), details: b.data.details ? sanitizeText(b.data.details) : null, slots: b.data.slots, minutes: b.data.minutes }, select: { id: true } });
    return reply.code(201).send({ ok: true, id: row.id });
  });

  app.delete("/volunteer-roles/:id", { preHandler: member }, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const role = p.success ? await db.eventVolunteerRole.findFirst({ where: { id: p.data.id, event: { organiserId: req.user!.id } }, select: { id: true, _count: { select: { signups: true } } } }) : null;
    if (!role) return notFound(reply);
    if (role._count.signups > 0) return reply.code(409).send({ error: "Volunteers have already signed up for this role." });
    await db.eventVolunteerRole.delete({ where: { id: role.id } });
    return { ok: true };
  });

  // The organiser sees who signed up and who has been checked in.
  app.get("/:id/volunteers", { preHandler: member }, async (req, reply) => {
    const e = await ownEvent(req, reply);
    if (!e) return;
    const roles = await db.eventVolunteerRole.findMany({
      where: { eventId: e.id }, orderBy: { createdAt: "asc" },
      select: { id: true, title: true, slots: true, minutes: true, signups: { orderBy: { createdAt: "asc" }, select: { id: true, checkedInAt: true, user: { select: { name: true } } } } },
    });
    return { roles: roles.map((r) => ({ id: r.id, title: r.title, slots: r.slots, minutes: r.minutes, signups: r.signups.map((s) => ({ id: s.id, name: s.user.name, checkedIn: !!s.checkedInAt })) })) };
  });

  app.post("/volunteer-roles/:id/signup", { preHandler: member, config: { rateLimit: { max: 30, timeWindow: "1 hour" } } }, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const role = p.success ? await db.eventVolunteerRole.findFirst({ where: { id: p.data.id, event: live() }, select: { id: true, slots: true, event: { select: { organiserId: true } } } }) : null;
    if (!role) return notFound(reply);
    const userId = req.user!.id;
    if (role.event.organiserId === userId) return reply.code(400).send({ error: "You are the organiser of this event." });
    try {
      const signup = await db.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM "EventVolunteerRole" WHERE id = ${role.id} FOR UPDATE`;
        if (await tx.eventVolunteerSignup.findUnique({ where: { roleId_userId: { roleId: role.id, userId } }, select: { id: true } })) return "already" as const;
        if ((await tx.eventVolunteerSignup.count({ where: { roleId: role.id } })) >= role.slots) return "full" as const;
        return tx.eventVolunteerSignup.create({ data: { roleId: role.id, userId, code: volunteerCode() }, select: { code: true } });
      });
      if (signup === "already") return reply.code(409).send({ error: "You already signed up for this role." });
      if (signup === "full") return reply.code(409).send({ error: "Sorry, all places for this role are taken." });
      return reply.code(201).send({ ok: true, code: signup.code });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") return reply.code(409).send({ error: "You already signed up for this role." });
      throw err;
    }
  });

  app.delete("/volunteer-roles/:id/signup", { preHandler: member }, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    if (!p.success) return notFound(reply);
    const r = await db.eventVolunteerSignup.deleteMany({ where: { roleId: p.data.id, userId: req.user!.id, checkedInAt: null } });
    return r.count ? { ok: true } : notFound(reply);
  });

  // My roles, the code to show the organiser, and the hours credited so far.
  app.get("/volunteer/mine", { preHandler: member }, async (req) => {
    const userId = req.user!.id;
    const [rows, sum] = await Promise.all([
      db.eventVolunteerSignup.findMany({
        where: { userId }, orderBy: { createdAt: "desc" }, take: 100,
        select: { id: true, roleId: true, code: true, checkedInAt: true, role: { select: { title: true, minutes: true, event: { select: { ref: true, title: true, startsAt: true, status: true } } } } },
      }),
      db.impactCreditLedger.aggregate({ where: { userId, reason: "EVENT_VOLUNTEER" }, _sum: { credits: true } }),
    ]);
    const credits = sum._sum.credits ?? 0;
    return { credits, hours: Math.round((credits / 100) * 10) / 10, items: rows.map((r) => ({ id: r.id, roleId: r.roleId, code: r.code, checkedIn: !!r.checkedInAt, role: r.role.title, minutes: r.role.minutes, event: r.role.event })) };
  });

  /** Checks a volunteer in and credits the hours, once. */
  async function creditSignup(s: { id: string; userId: string; minutes: number }) {
    const credits = creditsForMinutes(s.minutes);
    const won = await db.$transaction(async (tx) => {
      const r = await tx.eventVolunteerSignup.updateMany({ where: { id: s.id, checkedInAt: null }, data: { checkedInAt: new Date() } });
      if (r.count === 0) return false;
      await tx.impactCreditLedger.create({ data: { userId: s.userId, credits, reason: "EVENT_VOLUNTEER", sourceId: s.id } });
      return true;
    });
    if (won) await issueReferences(db, s.userId);
    return won ? credits : null;
  }

  // "Scan Event Volunteer QR": the organiser shows a QR that changes every 30 seconds, the volunteer scans it. The event id
  // is the card and the server secret signs it, so a photo of an old code does not work.
  const qrCard = (id: string) => ({ id, secret: `event-volunteer:${id}`, deviceHash: null });
  app.get("/:id/volunteer-qr", { preHandler: member, config: { rateLimit: { max: 40, timeWindow: "1 minute" } } }, async (req, reply) => {
    const e = await ownEvent(req, reply);
    if (!e) return;
    if (e.status !== "PUBLISHED") return reply.code(409).send({ error: "This event is not published." });
    if (!passSecretConfigured()) return reply.code(503).send({ error: "Check in is not available right now." });
    const now = Date.now();
    return { token: makePassToken(qrCard(e.id), now), expiresInSeconds: qrSeconds() - (Math.floor(now / 1000) % qrSeconds()) };
  });

  app.post("/volunteer/scan", { preHandler: member, config: { rateLimit: { max: 20, timeWindow: "1 minute" } } }, async (req, reply) => {
    const b = z.object({ token: z.string().min(10).max(200) }).strict().safeParse(req.body);
    const id = b.success ? passTokenCardId(b.data.token) : null;
    if (!id || !verifyPassToken(b.data!.token, qrCard(id))) return reply.code(400).send({ error: "That code has expired or is not a volunteer code. Scan the organiser's screen again." });
    const near = Date.now();
    const rows = await db.eventVolunteerSignup.findMany({
      where: { userId: req.user!.id, role: { event: { id, status: "PUBLISHED", startsAt: { gt: new Date(near - 24 * 3_600_000), lt: new Date(near + 3 * 3_600_000) } } } }, orderBy: { createdAt: "asc" },
      select: { id: true, userId: true, checkedInAt: true, role: { select: { title: true, minutes: true } } },
    });
    if (!rows.length) return reply.code(409).send({ error: "You have no volunteer role at this event today. Sign up for a role first." });
    const next = rows.find((r) => !r.checkedInAt);
    const credits = next ? await creditSignup({ id: next.id, userId: next.userId, minutes: next.role.minutes }) : null;
    return credits === null ? { result: "already" } : { result: "checked_in", role: next!.role.title, minutes: next!.role.minutes, credits };
  });

  // The organiser types the volunteer's code on the day. The conditional update credits the hours once.
  app.post("/:id/volunteer-checkin", { preHandler: member, config: { rateLimit: { max: 120, timeWindow: "1 minute" } } }, async (req, reply) => {
    const e = await ownEvent(req, reply);
    if (!e) return;
    const b = z.object({ code: z.string().trim().min(3).max(20) }).strict().safeParse(req.body);
    if (!b.success) return reply.code(400).send({ error: "Type the volunteer's code." });
    const s = await db.eventVolunteerSignup.findUnique({ where: { code: normaliseVolunteerCode(b.data.code) }, select: { id: true, userId: true, user: { select: { name: true } }, role: { select: { title: true, minutes: true, eventId: true } } } });
    if (!s) return { result: "invalid" };
    if (s.role.eventId !== e.id) return { result: "wrong_event" };
    const who = { name: s.user.name, role: s.role.title, minutes: s.role.minutes };
    const credits = await creditSignup({ id: s.id, userId: s.userId, minutes: s.role.minutes });
    return credits !== null ? { result: "checked_in", who, credits } : { result: "already", who };
  });

  // ---- E5 heritage ----

  app.get("/heritage", async () => {
    const all = await db.eventHeritage.findMany({ orderBy: [{ month: "asc" }, { day: "asc" }], take: 400, select: { id: true, month: true, day: true, year: true, title: true, body: true } });
    const today = onThisDay(all);
    return { items: today.length ? today : all.slice(-6).reverse(), showingToday: today.length > 0 };
  });

  app.get("/voices", async () => {
    const rows = await db.eventMemberVoice.findMany({ where: { status: "APPROVED", user: { deletedAt: null } }, orderBy: { createdAt: "desc" }, take: 12, select: { id: true, message: true, sector: true } });
    return { items: rows };
  });

  app.post("/voices", { preHandler: member, config: { rateLimit: { max: 3, timeWindow: "1 day" } } }, async (req, reply) => {
    const b = z.object({ message: z.string().trim().min(20, "Write at least 20 characters.").max(400, "Keep this under 400 characters.") }).strict().safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    const bad = sensitiveFindings(b.data.message);
    if (bad.length) return reply.code(400).send({ error: "Please check the highlighted fields.", fieldErrors: { message: `Please remove ${bad.join(", ")}.` } });
    const u = await db.user.findUniqueOrThrow({ where: { id: req.user!.id }, select: { postcodeDistrict: true } });
    await db.eventMemberVoice.create({ data: { userId: req.user!.id, message: sanitizeText(b.data.message), sector: u.postcodeDistrict } });
    return reply.code(201).send({ ok: true, held: true });
  });

  app.get("/milestones", async () => ({ items: await db.eventMilestone.findMany({ where: { active: true }, orderBy: [{ sortOrder: "asc" }, { title: "asc" }], select: { id: true, title: true, blurb: true, whenText: true } }) }));
};

export default eventsExtras;
