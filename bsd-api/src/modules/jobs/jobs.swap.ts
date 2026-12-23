import { randomBytes } from "node:crypto";
import type { FastifyPluginAsync } from "fastify";
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { notify } from "../../common/notify.js";
import { sanitizeText } from "../../common/sanitize.js";
import { shortName } from "../../common/voice.js";
import { LOCKED_MESSAGE } from "../../common/ukvi.js";
import { idParams, invalid } from "../admin/admin.service.js";
import { DAY, memberWeek } from "./jobs.shared.js";

// Section 2.9: the internal shift swap between staff of one employer, and the in-app relay chat used by swaps and by the
// open cover requests. A swap names a person, a workplace and a time, so only registered staff of that workplace see it.
// Registered staff: the owner, anyone hired through BayConnect, and anyone who entered the workplace's staff code.

const MAX_OPEN_SWAPS = 5;
const MAX_SWAP_DAYS = 60;

const swapBody = z.object({
  employerId: z.string().min(1).max(64),
  shiftAt: z.coerce.date({ errorMap: () => ({ message: "Choose when your shift starts." }) }),
  shiftText: z.string().trim().min(3, "Describe the shift, for example 8:00 AM to 2:00 PM.").max(120),
  wish: z.string().trim().min(5, "Say which shift you would like instead.").max(300),
}).strict();
const messageBody = z.object({ body: z.string().trim().min(1, "Write a message.").max(1000, "Keep this under 1000 characters.") }).strict();

const jobsSwap: FastifyPluginAsync = async (app) => {
  const member = app.requireModule("HUB");
  const db = app.prisma;
  const nf = (reply: { code: (n: number) => { send: (b: object) => unknown } }) => reply.code(404).send({ error: "Not found." });

  const staffOf = (userId: string): Prisma.EmployerProfileWhereInput => ({
    OR: [{ userId }, { staff: { some: { userId } } }, { jobs: { some: { applications: { some: { userId, status: "HIRED" } } } } }],
  });

  // ---- workplaces ----

  app.get("/staff", { preHandler: member }, async (req) => {
    const userId = req.user!.id;
    const rows = await db.employerProfile.findMany({ where: staffOf(userId), take: 20, select: { id: true, userId: true, businessName: true, postcodeDistrict: true, staffCode: true } });
    // Only the owner sees the staff code.
    return { items: rows.map((r) => ({ id: r.id, name: r.businessName, area: r.postcodeDistrict, owner: r.userId === userId, ...(r.userId === userId ? { staffCode: r.staffCode } : {}) })) };
  });

  // A new code replaces the old one, so a code that was passed around can be stopped.
  app.post("/staff/code", { preHandler: member, config: { rateLimit: { max: 10, timeWindow: "1 hour" } } }, async (req, reply) => {
    const code = `STAFF-${randomBytes(4).toString("hex").toUpperCase()}`;
    const r = await db.employerProfile.updateMany({ where: { userId: req.user!.id }, data: { staffCode: code } });
    return r.count ? { ok: true, staffCode: code } : reply.code(409).send({ error: "Add your business details first.", code: "employer_profile_required" });
  });

  app.post("/staff/join", { preHandler: member, config: { rateLimit: { max: 10, timeWindow: "1 hour" } } }, async (req, reply) => {
    const b = z.object({ code: z.string().trim().toUpperCase().min(6, "Enter the staff code.").max(20) }).strict().safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    const e = await db.employerProfile.findUnique({ where: { staffCode: b.data.code }, select: { id: true, businessName: true } });
    if (!e) return reply.code(404).send({ error: "That staff code was not recognised. Ask your manager for the current one." });
    await db.jobStaff.createMany({ data: [{ employerId: e.id, userId: req.user!.id }], skipDuplicates: true });
    return { ok: true, name: e.businessName };
  });

  // ---- swaps ----

  app.get("/swaps", { preHandler: member }, async (req) => {
    const userId = req.user!.id;
    const rows = await db.jobSwap.findMany({
      where: { status: "OPEN", shiftAt: { gt: new Date() }, employer: staffOf(userId), user: { deletedAt: null } }, orderBy: { shiftAt: "asc" }, take: 50,
      select: {
        id: true, userId: true, shiftAt: true, shiftText: true, wish: true, createdAt: true, user: { select: { name: true } }, employer: { select: { businessName: true, postcodeDistrict: true } },
        chats: { select: { id: true, memberId: true, offeredAt: true, member: { select: { name: true } } } },
      },
    });
    return {
      items: rows.map(({ chats, user, userId: owner, employer, ...r }) => ({
        ...r, workplace: employer.businessName, area: employer.postcodeDistrict, by: shortName(user.name), mine: owner === userId,
        offered: chats.some((c) => c.memberId === userId && c.offeredAt),
        offers: owner === userId ? chats.filter((c) => c.offeredAt).map((c) => ({ chatId: c.id, name: shortName(c.member.name) })) : [],
      })),
    };
  });

  app.post("/swaps", { preHandler: member, config: { rateLimit: { max: 10, timeWindow: "1 hour" } } }, async (req, reply) => {
    const b = swapBody.safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    const userId = req.user!.id;
    const at = b.data.shiftAt.getTime();
    if (at < Date.now() || at > Date.now() + MAX_SWAP_DAYS * DAY) return reply.code(400).send({ error: "Please check the highlighted fields.", fieldErrors: { shiftAt: `Choose a shift in the next ${MAX_SWAP_DAYS} days.` } });
    const e = await db.employerProfile.findFirst({ where: { AND: [{ id: b.data.employerId }, staffOf(userId)] }, select: { id: true } });
    if (!e) return reply.code(403).send({ error: "You must be a registered staff member at this workplace." });
    if ((await db.jobSwap.count({ where: { userId, status: "OPEN", shiftAt: { gt: new Date() } } })) >= MAX_OPEN_SWAPS) return reply.code(409).send({ error: `You can have up to ${MAX_OPEN_SWAPS} open swap requests.` });
    const row = await db.jobSwap.create({ data: { employerId: e.id, userId, shiftAt: b.data.shiftAt, shiftText: sanitizeText(b.data.shiftText), wish: sanitizeText(b.data.wish) }, select: { id: true } });
    return reply.code(201).send({ ok: true, id: row.id });
  });

  const openSwap = (id: string, userId: string) => db.jobSwap.findFirst({ where: { id, status: "OPEN", shiftAt: { gt: new Date() }, employer: staffOf(userId), user: { deletedAt: null } }, select: { id: true, userId: true, shiftText: true } });

  // "Has your store manager approved this swap?" The answer is required by the server too.
  app.post("/swaps/:id/offer", { preHandler: member, config: { rateLimit: { max: 30, timeWindow: "1 hour" } } }, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const b = z.object({ managerApproved: z.literal(true, { errorMap: () => ({ message: "Your store manager must approve the swap first." }) }) }).strict().safeParse(req.body);
    const userId = req.user!.id;
    const swap = p.success ? await openSwap(p.data.id, userId) : null;
    if (!swap) return nf(reply);
    if (!b.success) return invalid(reply, b.error);
    if (swap.userId === userId) return reply.code(409).send({ error: "This is your own swap request." });
    if ((await memberWeek(db, userId)).status === "LOCKED") return reply.code(409).send({ error: LOCKED_MESSAGE, code: "ukvi_locked" });
    const key = { swapId: swap.id, memberId: userId };
    const chat = await db.jobChat.upsert({ where: { swapId_memberId: key }, create: { ...key, offeredAt: new Date() }, update: { offeredAt: new Date() }, select: { id: true } });
    await notify(db, swap.userId, { group: "JOBS_VISAS", title: "New swap offer", body: `A colleague offered to swap for your shift: ${swap.shiftText}.`, href: "/jobs/cover#swaps" }, req.log);
    return reply.code(201).send({ ok: true, chatId: chat.id });
  });

  app.post("/swaps/:id/accept", { preHandler: member }, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const b = z.object({ chatId: z.string().min(1).max(64) }).strict().safeParse(req.body);
    if (!p.success || !b.success) return nf(reply);
    const chat = await db.jobChat.findFirst({ where: { id: b.data.chatId, swapId: p.data.id, offeredAt: { not: null }, swap: { userId: req.user!.id } }, select: { id: true, memberId: true, swap: { select: { shiftText: true } } } });
    const r = chat ? await db.jobSwap.updateMany({ where: { id: p.data.id, status: "OPEN" }, data: { status: "SWAPPED" } }) : { count: 0 };
    if (!r.count) return nf(reply);
    await notify(db, chat!.memberId, { group: "JOBS_VISAS", title: "Swap accepted", body: `Your swap was accepted: ${chat!.swap!.shiftText}. Tell your manager who is working which shift.`, href: `/jobs/chat/${chat!.id}` }, req.log);
    return { ok: true };
  });

  app.post("/swaps/:id/close", { preHandler: member }, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const r = p.success ? await db.jobSwap.updateMany({ where: { id: p.data.id, userId: req.user!.id, status: "OPEN" }, data: { status: "CLOSED" } }) : { count: 0 };
    return r.count ? { ok: true } : nf(reply);
  });

  // ---- in-app relay ----

  app.post("/swaps/:id/chat", { preHandler: member, config: { rateLimit: { max: 30, timeWindow: "1 hour" } } }, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const swap = p.success ? await openSwap(p.data.id, req.user!.id) : null;
    if (!swap) return nf(reply);
    if (swap.userId === req.user!.id) return reply.code(409).send({ error: "This is your own swap request." });
    const key = { swapId: swap.id, memberId: req.user!.id };
    return { chatId: (await db.jobChat.upsert({ where: { swapId_memberId: key }, create: key, update: {}, select: { id: true } })).id };
  });

  app.post("/cover/:id/chat", { preHandler: member, config: { rateLimit: { max: 30, timeWindow: "1 hour" } } }, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const cover = p.success ? await db.jobCover.findFirst({ where: { id: p.data.id, status: "OPEN", expiresAt: { gt: new Date() } }, select: { id: true, employer: { select: { userId: true } } } }) : null;
    if (!cover) return nf(reply);
    if (cover.employer.userId === req.user!.id) return reply.code(409).send({ error: "This is your own cover request." });
    const key = { coverId: cover.id, memberId: req.user!.id };
    return { chatId: (await db.jobChat.upsert({ where: { coverId_memberId: key }, create: key, update: {}, select: { id: true } })).id };
  });

  const chatSelect = {
    id: true, memberId: true, member: { select: { name: true } },
    cover: { select: { title: true, employer: { select: { userId: true, businessName: true } } } },
    swap: { select: { userId: true, shiftText: true, user: { select: { name: true } } } },
  } satisfies Prisma.JobChatSelect;
  const mine = (userId: string): Prisma.JobChatWhereInput => ({ OR: [{ memberId: userId }, { cover: { employer: { userId } } }, { swap: { userId } }] });
  const view = (c: Prisma.JobChatGetPayload<{ select: typeof chatSelect }>, userId: string) => ({
    id: c.id, title: c.cover?.title ?? c.swap?.shiftText ?? "", kind: c.cover ? "COVER" : "SWAP",
    with: c.memberId !== userId ? shortName(c.member.name) : c.cover ? c.cover.employer.businessName : shortName(c.swap?.user.name ?? ""),
  });

  app.get("/chats", { preHandler: member }, async (req) => {
    const rows = await db.jobChat.findMany({ where: { AND: [mine(req.user!.id), { OR: [{ messages: { some: {} } }, { offeredAt: { not: null } }] }] }, orderBy: { createdAt: "desc" }, take: 50, select: chatSelect });
    return { items: rows.map((c) => view(c, req.user!.id)) };
  });

  const ownChat = (id: string, userId: string) => db.jobChat.findFirst({ where: { AND: [{ id }, mine(userId)] }, select: chatSelect });

  app.get("/chats/:id", { preHandler: member }, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const chat = p.success ? await ownChat(p.data.id, req.user!.id) : null;
    if (!chat) return nf(reply);
    const rows = await db.jobChatMessage.findMany({ where: { chatId: chat.id }, orderBy: { createdAt: "desc" }, take: 200, select: { id: true, body: true, senderId: true, createdAt: true } });
    return { ...view(chat, req.user!.id), items: rows.reverse().map(({ senderId, ...m }) => ({ ...m, mine: senderId === req.user!.id })) };
  });

  app.post("/chats/:id", { preHandler: member, config: { rateLimit: { max: 60, timeWindow: "1 hour" } } }, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const b = messageBody.safeParse(req.body);
    const userId = req.user!.id;
    const chat = p.success ? await ownChat(p.data.id, userId) : null;
    if (!chat) return nf(reply);
    if (!b.success) return invalid(reply, b.error);
    await db.jobChatMessage.create({ data: { chatId: chat.id, senderId: userId, body: sanitizeText(b.data.body) } });
    const to = chat.memberId !== userId ? chat.memberId : chat.cover?.employer.userId ?? chat.swap?.userId;
    await notify(db, to, { group: "JOBS_VISAS", title: "New message", body: `About: ${view(chat, userId).title}`, href: `/jobs/chat/${chat.id}` }, req.log);
    return reply.code(201).send({ ok: true });
  });
};

export default jobsSwap;
