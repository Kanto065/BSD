import type { FastifyPluginAsync } from "fastify";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { sanitizeText } from "../../common/sanitize.js";
import { badQuery } from "../../common/public.js";
import { idParams, invalid } from "../admin/admin.service.js";
import { MAX_CLAIM_ATTEMPTS, checkChallenge, helpLink, IDEA_DRAFT_THRESHOLD } from "../../common/voice.js";
import { PUBLIC_STATUS, cardSelect, toCard } from "./voice.shared.js";

// V4 lost and found claims with a secret challenge and an in-app chat, V5 idea wall votes and the neighbourhood feed.
// Registered inside voice.routes.ts, so the paths are /voice/... and writing needs the HUB module.

const SECTOR = /^[A-Z]{1,2}\d[A-Z\d]?$/;
const refParams = z.object({ ref: z.coerce.number().int().min(1).max(2_000_000_000) });
const messageBody = z.object({ body: z.string().trim().min(1, "Write a message.").max(1000, "Keep this under 1000 characters.") }).strict();

const voiceExtras: FastifyPluginAsync = async (app) => {
  const member = app.requireModule("HUB");
  const db = app.prisma;

  // ---- V4 lost and found ----

  const foundPost = (ref: number) => db.voicePost.findFirst({ where: { ref, type: "FOUND", status: "ACTIVE" }, select: { id: true, authorId: true, challengeQuestion: true, challengeHash: true, title: true, ref: true } });

  app.get("/posts/:ref/challenge", async (req, reply) => {
    const p = refParams.safeParse(req.params);
    const post = p.success ? await foundPost(p.data.ref) : null;
    if (!post?.challengeQuestion) return reply.code(404).send({ error: "Not found." });
    return { question: post.challengeQuestion };
  });

  // The reclaimer answers the finder's secret question. Five wrong answers lock that claim for good.
  app.post("/posts/:ref/claim", { preHandler: member, config: { rateLimit: { max: 20, timeWindow: "1 hour" } } }, async (req, reply) => {
    const p = refParams.safeParse(req.params);
    const b = z.object({ answer: z.string().trim().min(1, "Enter your answer.").max(60) }).strict().safeParse(req.body);
    const post = p.success ? await foundPost(p.data.ref) : null;
    if (!post?.challengeHash) return reply.code(404).send({ error: "Not found." });
    if (!b.success) return invalid(reply, b.error);
    const userId = req.user!.id;
    if (post.authorId === userId) return reply.code(400).send({ error: "You posted this item." });
    const existing = await db.voiceClaim.findUnique({ where: { postId_claimerId: { postId: post.id, claimerId: userId } } });
    if (existing?.unlocked) return { ok: true, unlocked: true, claimId: existing.id };
    if (existing && existing.attempts >= MAX_CLAIM_ATTEMPTS) return reply.code(403).send({ error: "Too many wrong answers for this item. Please contact support if it is yours." });
    const correct = checkChallenge(post.challengeHash, b.data.answer);
    const claim = existing
      ? await db.voiceClaim.update({ where: { id: existing.id }, data: correct ? { unlocked: true } : { attempts: { increment: 1 } } })
      : await db.voiceClaim.create({ data: { postId: post.id, claimerId: userId, attempts: correct ? 0 : 1, unlocked: correct } });
    if (!correct) return reply.code(200).send({ ok: false, unlocked: false, attemptsLeft: Math.max(0, MAX_CLAIM_ATTEMPTS - claim.attempts) });
    return { ok: true, unlocked: true, claimId: claim.id };
  });

  // Claims the member made, and unlocked claims on the items they found.
  app.get("/claims", { preHandler: member }, async (req) => {
    const userId = req.user!.id;
    const rows = await db.voiceClaim.findMany({
      where: { OR: [{ claimerId: userId }, { unlocked: true, post: { authorId: userId } }] },
      orderBy: { createdAt: "desc" }, take: 100,
      select: { id: true, unlocked: true, status: true, attempts: true, claimerId: true, post: { select: { ref: true, title: true } } },
    });
    return { items: rows.map((c) => ({ id: c.id, ref: c.post.ref, title: c.post.title, role: c.claimerId === userId ? "owner" : "finder", unlocked: c.unlocked, status: c.status, attemptsLeft: Math.max(0, MAX_CLAIM_ATTEMPTS - c.attempts) })) };
  });

  /** The claim when the member is the finder or the reclaimer and the secret was answered correctly. */
  async function chatClaim(id: string, userId: string) {
    const c = await db.voiceClaim.findUnique({ where: { id }, select: { id: true, unlocked: true, status: true, claimerId: true, postId: true, post: { select: { authorId: true } } } });
    if (!c || !c.unlocked || (c.claimerId !== userId && c.post.authorId !== userId)) return null;
    return c;
  }

  app.get("/claims/:id/messages", { preHandler: member }, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const claim = p.success ? await chatClaim(p.data.id, req.user!.id) : null;
    if (!claim) return reply.code(404).send({ error: "Not found." });
    const rows = await db.voiceClaimMessage.findMany({ where: { claimId: claim.id }, orderBy: { createdAt: "asc" }, take: 200, select: { id: true, body: true, senderId: true, createdAt: true } });
    return { status: claim.status, items: rows.map((m) => ({ id: m.id, body: m.body, mine: m.senderId === req.user!.id, createdAt: m.createdAt })) };
  });

  app.post("/claims/:id/messages", { preHandler: member, config: { rateLimit: { max: 60, timeWindow: "1 hour" } } }, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const b = messageBody.safeParse(req.body);
    const claim = p.success ? await chatClaim(p.data.id, req.user!.id) : null;
    if (!claim) return reply.code(404).send({ error: "Not found." });
    if (!b.success) return invalid(reply, b.error);
    if (claim.status === "RETURNED") return reply.code(409).send({ error: "This item was already returned." });
    await db.voiceClaimMessage.create({ data: { claimId: claim.id, senderId: req.user!.id, body: sanitizeText(b.data.body) } });
    return reply.code(201).send({ ok: true });
  });

  // The finder confirms the item went back to its owner. The post is marked resolved.
  app.post("/claims/:id/returned", { preHandler: member }, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const claim = p.success ? await chatClaim(p.data.id, req.user!.id) : null;
    if (!claim || claim.post.authorId !== req.user!.id) return reply.code(404).send({ error: "Not found." });
    await db.$transaction([
      db.voiceClaim.update({ where: { id: claim.id }, data: { status: "RETURNED" } }),
      db.voicePost.updateMany({ where: { id: claim.postId, status: "ACTIVE" }, data: { status: "RESOLVED", resolvedAt: new Date() } }),
    ]);
    return { ok: true };
  });

  // ---- V5 idea wall ----

  const ideasQuery = z.object({ page: z.coerce.number().int().min(1).max(1000).default(1), limit: z.coerce.number().int().min(1).max(30).default(12) });

  app.get("/ideas", async (req, reply) => {
    const q = ideasQuery.safeParse(req.query);
    if (!q.success) return reply.code(400).send(badQuery(q.error));
    const where: Prisma.VoicePostWhereInput = { type: "IDEA", status: { in: [...PUBLIC_STATUS] } };
    const [total, rows] = await Promise.all([
      db.voicePost.count({ where }),
      db.voicePost.findMany({
        where, orderBy: [{ supports: { _count: "desc" } }, { createdAt: "desc" }], skip: (q.data.page - 1) * q.data.limit, take: q.data.limit,
        select: { ...cardSelect, draftFor: true, _count: { select: { answers: { where: { hidden: false } }, signatures: true, supports: true } } },
      }),
    ]);
    return {
      total, page: q.data.page, pageSize: q.data.limit, threshold: IDEA_DRAFT_THRESHOLD,
      items: rows.map(({ draftFor, ...r }) => ({ ...toCard(r), support: r._count.supports, draftFor })),
    };
  });

  app.get("/supports", { preHandler: member }, async (req) => {
    const rows = await db.voiceSupport.findMany({ where: { userId: req.user!.id }, select: { post: { select: { ref: true } } }, take: 500 });
    return { refs: rows.map((r) => r.post.ref) };
  });

  const ideaFor = (ref: number) => db.voicePost.findFirst({ where: { ref, type: "IDEA", status: "ACTIVE" }, select: { id: true } });
  app.put("/posts/:ref/support", { preHandler: member, config: { rateLimit: { max: 120, timeWindow: "1 hour" } } }, async (req, reply) => {
    const p = refParams.safeParse(req.params);
    const idea = p.success ? await ideaFor(p.data.ref) : null;
    if (!idea) return reply.code(404).send({ error: "Not found." });
    const key = { postId: idea.id, userId: req.user!.id };
    await db.voiceSupport.upsert({ where: { postId_userId: key }, create: key, update: {} });
    return { ok: true, supported: true, count: await db.voiceSupport.count({ where: { postId: idea.id } }) };
  });
  app.delete("/posts/:ref/support", { preHandler: member }, async (req, reply) => {
    const p = refParams.safeParse(req.params);
    const idea = p.success ? await ideaFor(p.data.ref) : null;
    if (!idea) return reply.code(404).send({ error: "Not found." });
    await db.voiceSupport.deleteMany({ where: { postId: idea.id, userId: req.user!.id } });
    return { ok: true, supported: false, count: await db.voiceSupport.count({ where: { postId: idea.id } }) };
  });

  // ---- V5 neighbourhood feed: admin typed alerts and neighbourly help ----

  app.get("/feed", async (req, reply) => {
    const q = z.object({ sector: z.string().trim().toUpperCase().regex(/^([A-Z]{1,2}\d[A-Z\d]?|SA14-SA34)$/).optional() }).safeParse(req.query);
    if (!q.success) return reply.code(400).send(badQuery(q.error));
    const now = new Date();
    // The last pill of Section 10 is a range, SA14 to SA34.
    const sectors = q.data.sector === "SA14-SA34" ? Array.from({ length: 21 }, (_, i) => `SA${i + 14}`) : [q.data.sector ?? ""];
    const sectorWhere = q.data.sector ? { sector: { in: [...sectors, "ALL"] } } : {};
    const [alerts, help] = await Promise.all([
      db.voiceAlert.findMany({ where: { ...sectorWhere, OR: [{ activeUntil: null }, { activeUntil: { gt: now } }] }, orderBy: { createdAt: "desc" }, take: 20, select: { id: true, kind: true, sector: true, text: true, createdAt: true } }),
      db.voicePost.findMany({ where: { type: "HELP", status: "ACTIVE", ...sectorWhere }, orderBy: { createdAt: "desc" }, take: 12, select: { ...cardSelect, helpKind: true } }),
    ]);
    return { alerts, help: help.map(({ helpKind, ...r }) => ({ ...toCard(r), helpKind, link: helpLink(`${r.title} ${r.body}`) })) };
  });
};

export default voiceExtras;
