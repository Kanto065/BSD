import type { FastifyPluginAsync } from "fastify";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { sanitizeText } from "../../common/sanitize.js";
import { badQuery } from "../../common/public.js";
import { idParams, invalid } from "../admin/admin.service.js";
import {
  BEST_SOLUTION_CREDITS, POST_TYPES_MEMBER, REPORTS_TO_HIDE, REPORT_REASONS, VOICE_CATEGORIES, badgesFor, creditsToHours, hashChallenge, initialStatus, refLabel, sensitiveFindings,
  type VoiceCategoryKey,
} from "../../common/voice.js";
import voiceExtras from "./voice.extras.js";
import { PUBLIC_STATUS, cardSelect, petitionSelect, searchWhere, toAuthor, toCard, toPetition, withBadges } from "./voice.shared.js";
import { issueReferences } from "../impact/impact.routes.js";

// Community Voice API (MOD-007). Reading is public. Writing needs a signed-in member who has joined the hub (HUB).
// A post owned by someone else is never shown while it is held, and an anonymous post never shows its author.

const SECTOR = /^[A-Z]{1,2}\d[A-Z\d]?$/;
const refParams = z.object({ ref: z.coerce.number().int().min(1).max(2_000_000_000) });

const listQuery = z.object({
  type: z.enum(["QUESTION", "HELP", "LOST", "FOUND", "IDEA"]).optional(),
  category: z.enum(VOICE_CATEGORIES).optional(),
  sector: z.string().trim().toUpperCase().regex(SECTOR).optional(),
  q: z.string().trim().max(100).optional(),
  unanswered: z.enum(["true", "false"]).optional(),
  guides: z.literal("true").optional(), // only threads moderators converted to guides
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(30).default(10),
});

const postBody = z
  .object({
    type: z.enum(POST_TYPES_MEMBER),
    category: z.enum(VOICE_CATEGORIES),
    sector: z.string().trim().toUpperCase().regex(SECTOR, "Enter a postcode area such as SA1.").optional(),
    title: z.string().trim().min(10, "Write at least 10 characters.").max(200, "Keep the title under 200 characters."),
    body: z.string().trim().min(10, "Write at least 10 characters.").max(4000, "Keep this under 4000 characters."),
    anonymous: z.boolean().default(false),
    helpKind: z.enum(["OFFER", "REQUEST"]).optional(),
    challengeQuestion: z.string().trim().min(5, "Write at least 5 characters.").max(120, "Keep this under 120 characters.").optional(),
    challengeAnswer: z.string().trim().min(1, "Enter the answer.").max(60, "Keep this under 60 characters.").optional(),
  })
  .strict()
  .superRefine((v, ctx) => {
    const add = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
    if (v.type === "FOUND" && (!v.challengeQuestion || !v.challengeAnswer)) add("challengeQuestion", "Add a secret question only the owner can answer, for example the colour of the lining.");
    if (v.type === "LOST" || v.type === "FOUND") {
      const bad = sensitiveFindings(`${v.title} ${v.body} ${v.challengeQuestion ?? ""}`);
      if (bad.length) add("body", `Please remove ${bad.join(", ")}. Never post personal numbers; the owner proves it with your secret question instead.`);
    }
  });

const petitionBody = z
  .object({
    title: z.string().trim().min(10, "Write at least 10 characters.").max(200),
    body: z.string().trim().min(30, "Explain the concern in at least 30 characters.").max(4000),
    sector: z.string().trim().toUpperCase().regex(SECTOR, "Enter a postcode area such as SA1.").optional(),
    scopeAck: z.literal(true, { errorMap: () => ({ message: "Please confirm the petition is about a community or civic matter." }) }),
  })
  .strict();

const answerBody = z.object({ body: z.string().trim().min(5, "Write at least 5 characters.").max(4000, "Keep this under 4000 characters.") }).strict();
const reportBody = z.object({ reason: z.enum(REPORT_REASONS), note: z.string().trim().max(500).optional() }).strict();

const voiceRoutes: FastifyPluginAsync = async (app) => {
  app.addHook("onSend", async (_req, reply) => {
    reply.header("Cache-Control", "no-store");
  });
  const member = app.requireModule("HUB");
  const db = app.prisma;

  const visible = (ref: number): Prisma.VoicePostWhereInput => ({ ref, status: { in: [...PUBLIC_STATUS] }, type: { not: "PETITION" } });

  await app.register(voiceExtras);

  // ---- public ----

  // Real counts from the database, never the document's sample numbers.
  app.get("/pulse", async () => {
    const open: Prisma.VoicePostWhereInput = { type: { notIn: ["PETITION", "IDEA"] } };
    const solved = (category: VoiceCategoryKey) => db.voicePost.count({ where: { status: "RESOLVED", category, type: { in: ["QUESTION", "HELP"] } } });
    const [discussions, answered, student, housing, jobs, contributors] = await Promise.all([
      db.voicePost.count({ where: { ...open, status: "ACTIVE" } }),
      db.voicePost.count({ where: { type: "QUESTION", status: { in: [...PUBLIC_STATUS] }, answers: { some: { hidden: false } } } }),
      solved("STUDENT_LIFE"), solved("HOUSING"), solved("JOBS"),
      // ponytail: groups all answer authors in memory-light SQL, add a cached counter if the table grows past ~1M rows
      db.voiceAnswer.groupBy({ by: ["authorId"], where: { hidden: false } }).then((r) => r.length),
    ]);
    return { discussions, answered, studentSolved: student, housingSolved: housing, jobsSolved: jobs, contributors };
  });

  app.get("/posts", async (req, reply) => {
    const q = listQuery.safeParse(req.query);
    if (!q.success) return reply.code(400).send(badQuery(q.error));
    const f = q.data;
    const and: Prisma.VoicePostWhereInput[] = [{ status: { in: [...PUBLIC_STATUS] }, type: f.type ?? { not: "PETITION" } }];
    if (f.category) and.push({ category: f.category });
    if (f.sector) and.push({ sector: f.sector });
    if (f.guides) and.push({ status: "CONVERTED" });
    if (f.unanswered === "true") and.push({ answers: { none: { hidden: false } } });
    if (f.q) {
      const w = await searchWhere(db, f.q);
      if (w) and.push(w);
      else and.push({ id: { in: [] } });
    }
    const where: Prisma.VoicePostWhereInput = { AND: and };
    const [total, rows] = await Promise.all([
      db.voicePost.count({ where }),
      db.voicePost.findMany({ where, select: cardSelect, orderBy: [{ pinned: "desc" }, { createdAt: "desc" }], skip: (f.page - 1) * f.limit, take: f.limit }),
    ]);
    return { total, page: f.page, pageSize: f.limit, items: await withBadges(db, rows, rows.map(toCard)) };
  });

  app.get("/posts/:ref", async (req, reply) => {
    const p = refParams.safeParse(req.params);
    if (!p.success) return reply.code(404).send({ error: "Not found." });
    const post = await db.voicePost.findFirst({
      where: visible(p.data.ref),
      select: {
        ...cardSelect,
        body: true,
        answers: {
          where: { hidden: false },
          orderBy: { createdAt: "asc" },
          take: 200,
          select: {
            id: true, body: true, verified: true, createdAt: true,
            author: { select: { name: true, postcodeDistrict: true, voiceProfile: { select: { trusted: true } }, badges: { where: { badge: "STUDENT" }, select: { badge: true } } } },
            _count: { select: { helpful: true } },
          },
        },
      },
    });
    if (!post) return reply.code(404).send({ error: "Not found." });
    const { answers, ...rest } = post;
    const [card] = await withBadges(db, [post], [toCard({ ...rest, answers: [] })]);
    const list = answers
      .map((a) => ({
        id: a.id,
        body: a.body,
        verified: a.verified,
        best: post.bestAnswerId === a.id,
        helpful: a._count.helpful,
        createdAt: a.createdAt,
        author: toAuthor(a.author, false),
      }))
      // The best solution first, then verified answers, then the rest in time order.
      .sort((x, y) => Number(y.best) - Number(x.best) || Number(y.verified) - Number(x.verified));
    return { ...card, body: post.body, answerCount: list.length, answers: list };
  });

  // The page calls this once when a person opens a thread, so crawlers and server renders are not counted.
  app.post("/posts/:ref/view", { config: { rateLimit: { max: 60, timeWindow: "1 minute" } } }, async (req, reply) => {
    const p = refParams.safeParse(req.params);
    const r = p.success ? await db.voicePost.updateMany({ where: visible(p.data.ref), data: { viewCount: { increment: 1 } } }) : { count: 0 };
    return r.count ? { ok: true } : reply.code(404).send({ error: "Not found." });
  });

  app.get("/petitions", async () => {
    const rows = await db.voicePost.findMany({ where: { type: "PETITION", status: "ACTIVE" }, select: petitionSelect, orderBy: [{ pinned: "desc" }, { createdAt: "desc" }], take: 50 });
    const items = rows.map(toPetition);
    return { items, spotlight: items.filter((i) => i.spotlight && !i.closed) };
  });

  app.get("/petitions/:ref", async (req, reply) => {
    const p = refParams.safeParse(req.params);
    const row = p.success ? await db.voicePost.findFirst({ where: { ref: p.data.ref, type: "PETITION", status: "ACTIVE" }, select: { ...petitionSelect, body: true } }) : null;
    if (!row) return reply.code(404).send({ error: "Not found." });
    return { ...toPetition(row), body: row.body };
  });

  // Champions: only members who opted in. Shown as "<sector> Resident" with credits and volunteer hours, never a name.
  app.get("/champions", async () => {
    const sums = await db.impactCreditLedger.groupBy({
      by: ["userId"],
      where: { user: { voiceProfile: { leaderboard: true }, deletedAt: null } },
      _sum: { credits: true },
      orderBy: { _sum: { credits: "desc" } },
      take: 10,
    });
    const ids = sums.map((s) => s.userId);
    if (ids.length === 0) return { items: [] };
    const [users, bests] = await Promise.all([
      db.user.findMany({ where: { id: { in: ids } }, select: { id: true, postcodeDistrict: true, badges: { select: { badge: true } } } }),
      db.voicePost.findMany({ where: { bestAnswerId: { not: null }, creditsAwarded: { gt: 0 } }, select: { bestAnswerId: true, category: true } }),
    ]);
    const answers = await db.voiceAnswer.findMany({ where: { authorId: { in: ids }, id: { in: bests.map((b) => b.bestAnswerId!) } }, select: { id: true, authorId: true } });
    const items = sums.map((s, i) => {
      const u = users.find((x) => x.id === s.userId)!;
      const byCat: Partial<Record<VoiceCategoryKey, number>> = {};
      for (const a of answers.filter((x) => x.authorId === s.userId)) {
        const c = bests.find((b) => b.bestAnswerId === a.id)?.category;
        if (c) byCat[c] = (byCat[c] ?? 0) + 1;
      }
      const credits = s._sum.credits ?? 0;
      return {
        rank: i + 1,
        label: `${u.postcodeDistrict} Resident`,
        credits,
        hours: creditsToHours(credits),
        badges: badgesFor({ studentVerified: u.badges.some((b) => b.badge === "STUDENT"), volunteer: u.badges.some((b) => b.badge === "VOLUNTEER"), bestByCategory: byCat, topRank: i === 0 }),
      };
    });
    return { items };
  });

  // ---- member ----

  const me = async (id: string) => db.user.findUniqueOrThrow({ where: { id }, select: { id: true, name: true, postcodeDistrict: true } });

  app.get("/me", { preHandler: member }, async (req) => {
    const userId = req.user!.id;
    const [sum, profile] = await Promise.all([
      db.impactCreditLedger.aggregate({ where: { userId }, _sum: { credits: true } }),
      db.voiceProfile.findUnique({ where: { userId } }),
    ]);
    const credits = sum._sum.credits ?? 0;
    return { credits, hours: creditsToHours(credits), leaderboard: profile?.leaderboard ?? false, trusted: profile?.trusted ?? false };
  });

  app.patch("/me", { preHandler: member }, async (req, reply) => {
    const b = z.object({ leaderboard: z.boolean() }).strict().safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    await db.voiceProfile.upsert({ where: { userId: req.user!.id }, create: { userId: req.user!.id, leaderboard: b.data.leaderboard }, update: { leaderboard: b.data.leaderboard } });
    return { ok: true, leaderboard: b.data.leaderboard };
  });

  app.get("/mine", { preHandler: member }, async (req) => {
    const rows = await db.voicePost.findMany({ where: { authorId: req.user!.id }, orderBy: { createdAt: "desc" }, take: 100, select: { ...cardSelect, rejectReason: true } });
    return { items: rows.map(({ rejectReason, ...r }) => ({ ...toCard(r), rejectReason })) };
  });

  app.get("/saved", { preHandler: member }, async (req) => {
    const rows = await db.voiceSave.findMany({
      where: { userId: req.user!.id, post: { status: { in: [...PUBLIC_STATUS] } } },
      orderBy: { createdAt: "desc" }, take: 100, select: { post: { select: cardSelect } },
    });
    return { items: rows.map((r) => toCard(r.post)) };
  });

  app.post("/posts", { preHandler: member, config: { rateLimit: { max: 10, timeWindow: "1 hour" } } }, async (req, reply) => {
    const b = postBody.safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    const user = await me(req.user!.id);
    const sector = b.data.sector ?? user.postcodeDistrict;
    const earlier = await db.voicePost.count({ where: { authorId: user.id, type: { in: ["QUESTION", "HELP"] }, status: { not: "REJECTED" } } });
    const status = initialStatus(b.data.type, earlier);
    const post = await db.voicePost.create({
      data: {
        authorId: user.id, type: b.data.type, category: b.data.category, sector, title: sanitizeText(b.data.title), body: sanitizeText(b.data.body), anonymous: b.data.anonymous, status,
        ...(b.data.type === "HELP" ? { helpKind: b.data.helpKind ?? "REQUEST" } : {}),
        ...(b.data.type === "FOUND" ? { challengeQuestion: sanitizeText(b.data.challengeQuestion!), challengeHash: hashChallenge(b.data.challengeAnswer!) } : {}),
      },
      select: { ref: true, status: true },
    });
    return reply.code(201).send({ ok: true, ref: post.ref, refLabel: refLabel(post.ref), held: post.status === "PENDING" });
  });

  app.post("/petitions", { preHandler: member, config: { rateLimit: { max: 3, timeWindow: "1 day" } } }, async (req, reply) => {
    const b = petitionBody.safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    const user = await me(req.user!.id);
    const sector = b.data.sector ?? user.postcodeDistrict;
    const zone = await db.coverageZone.findFirst({ where: { postcodeDistricts: { has: sector } }, select: { id: true } });
    if (!zone) return reply.code(400).send({ error: "Please check the highlighted fields.", fieldErrors: { sector: "That postcode area is outside South Wales (SA1 to SA34)." } });
    const post = await db.voicePost.create({
      data: { authorId: user.id, type: "PETITION", category: "LOCAL_ADVICE", sector, title: sanitizeText(b.data.title), body: sanitizeText(b.data.body), status: "PENDING" },
      select: { ref: true },
    });
    return reply.code(201).send({ ok: true, ref: post.ref, refLabel: refLabel(post.ref), held: true });
  });

  // What the signed-in member has done on one post: saved, helpful marks, signature, whether it is their own.
  app.get("/posts/:ref/me", { preHandler: member }, async (req, reply) => {
    const p = refParams.safeParse(req.params);
    const post = p.success ? await db.voicePost.findFirst({ where: { ref: p.data.ref, status: { in: [...PUBLIC_STATUS] } }, select: { id: true, authorId: true } }) : null;
    if (!post) return reply.code(404).send({ error: "Not found." });
    const userId = req.user!.id;
    const [saved, helpful, signed, profile] = await Promise.all([
      db.voiceSave.findUnique({ where: { userId_postId: { userId, postId: post.id } }, select: { postId: true } }),
      db.voiceHelpful.findMany({ where: { userId, answer: { postId: post.id } }, select: { answerId: true } }),
      db.voiceSignature.findUnique({ where: { postId_userId: { postId: post.id, userId } }, select: { id: true } }),
      db.voiceProfile.findUnique({ where: { userId }, select: { trusted: true } }),
    ]);
    return { saved: !!saved, helpful: helpful.map((h) => h.answerId), signed: !!signed, isAuthor: post.authorId === userId, trusted: profile?.trusted ?? false };
  });

  app.post("/posts/:ref/answers", { preHandler: member, config: { rateLimit: { max: 20, timeWindow: "1 hour" } } }, async (req, reply) => {
    const p = refParams.safeParse(req.params);
    const b = answerBody.safeParse(req.body);
    const post = p.success ? await db.voicePost.findFirst({ where: { ...visible(p.data.ref), status: { in: ["ACTIVE", "RESOLVED"] } }, select: { id: true } }) : null;
    if (!post) return reply.code(404).send({ error: "Not found." });
    if (!b.success) return invalid(reply, b.error);
    const a = await db.voiceAnswer.create({ data: { postId: post.id, authorId: req.user!.id, body: sanitizeText(b.data.body) }, select: { id: true } });
    return reply.code(201).send({ ok: true, id: a.id });
  });

  // Helpful is a toggle. An answer's own author cannot mark it.
  app.post("/answers/:id/helpful", { preHandler: member, config: { rateLimit: { max: 120, timeWindow: "1 hour" } } }, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const a = p.success ? await db.voiceAnswer.findFirst({ where: { id: p.data.id, hidden: false, post: { status: { in: [...PUBLIC_STATUS] } } }, select: { id: true, authorId: true } }) : null;
    if (!a) return reply.code(404).send({ error: "Not found." });
    if (a.authorId === req.user!.id) return reply.code(400).send({ error: "You cannot mark your own answer as helpful." });
    const key = { userId: req.user!.id, answerId: a.id };
    const existing = await db.voiceHelpful.findUnique({ where: { userId_answerId: key }, select: { userId: true } });
    if (existing) await db.voiceHelpful.delete({ where: { userId_answerId: key } });
    else await db.voiceHelpful.create({ data: key });
    return { ok: true, helpful: !existing, count: await db.voiceHelpful.count({ where: { answerId: a.id } }) };
  });

  // Best Solution: the question's author picks one answer, once. +50 impact credits to the answer's author.
  app.post("/posts/:ref/best", { preHandler: member }, async (req, reply) => {
    const p = refParams.safeParse(req.params);
    const b = z.object({ answerId: z.string().min(1).max(64) }).strict().safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    const post = p.success ? await db.voicePost.findFirst({ where: { ...visible(p.data.ref), type: { in: ["QUESTION", "HELP"] } }, select: { id: true, authorId: true, bestAnswerId: true } }) : null;
    if (!post || post.authorId !== req.user!.id) return reply.code(404).send({ error: "Not found." });
    if (post.bestAnswerId) return reply.code(409).send({ error: "A Best Solution was already chosen for this question." });
    const answer = await db.voiceAnswer.findFirst({ where: { id: b.data.answerId, postId: post.id, hidden: false }, select: { id: true, authorId: true } });
    if (!answer) return reply.code(404).send({ error: "That answer could not be found." });
    if (answer.authorId === req.user!.id) return reply.code(400).send({ error: "You cannot choose your own answer as the Best Solution." });
    const won = await db.$transaction(async (tx) => {
      const r = await tx.voicePost.updateMany({
        where: { id: post.id, bestAnswerId: null },
        data: { bestAnswerId: answer.id, status: "RESOLVED", resolvedAt: new Date(), creditsAwarded: BEST_SOLUTION_CREDITS },
      });
      if (r.count === 0) return false;
      await tx.impactCreditLedger.create({ data: { userId: answer.authorId, credits: BEST_SOLUTION_CREDITS, reason: "VOICE_BEST_SOLUTION", sourceId: post.id } });
      return true;
    });
    if (!won) return reply.code(409).send({ error: "A Best Solution was already chosen for this question." });
    await issueReferences(db, answer.authorId);
    return { ok: true, credits: BEST_SOLUTION_CREDITS };
  });

  // A Trusted Contributor (flag granted by an admin) can stamp another member's answer as verified.
  app.post("/answers/:id/verify", { preHandler: member }, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const profile = await db.voiceProfile.findUnique({ where: { userId: req.user!.id }, select: { trusted: true } });
    if (!profile?.trusted) return reply.code(403).send({ error: "Only Trusted Contributors can verify answers." });
    const a = p.success ? await db.voiceAnswer.findFirst({ where: { id: p.data.id, hidden: false, post: { status: { in: [...PUBLIC_STATUS] } } }, select: { id: true, authorId: true } }) : null;
    if (!a) return reply.code(404).send({ error: "Not found." });
    if (a.authorId === req.user!.id) return reply.code(400).send({ error: "You cannot verify your own answer." });
    await db.voiceAnswer.update({ where: { id: a.id }, data: { verified: true, verifiedById: req.user!.id, verifiedAt: new Date() } });
    return { ok: true };
  });

  const savePost = async (userId: string, ref: number) => db.voicePost.findFirst({ where: { ref, status: { in: [...PUBLIC_STATUS] } }, select: { id: true } }).then((x) => x && { userId, postId: x.id });
  app.put("/posts/:ref/save", { preHandler: member, config: { rateLimit: { max: 120, timeWindow: "1 hour" } } }, async (req, reply) => {
    const p = refParams.safeParse(req.params);
    const key = p.success ? await savePost(req.user!.id, p.data.ref) : null;
    if (!key) return reply.code(404).send({ error: "Not found." });
    await db.voiceSave.upsert({ where: { userId_postId: key }, create: key, update: {} });
    return { ok: true, saved: true };
  });
  app.delete("/posts/:ref/save", { preHandler: member }, async (req, reply) => {
    const p = refParams.safeParse(req.params);
    const key = p.success ? await savePost(req.user!.id, p.data.ref) : null;
    if (!key) return reply.code(404).send({ error: "Not found." });
    await db.voiceSave.deleteMany({ where: key });
    return { ok: true, saved: false };
  });

  // Reports. A second report from the same person is a no-op. The third distinct report holds a post (back to review)
  // or hides an answer until a moderator decides.
  async function report(userId: string, target: { postId?: string; answerId?: string }, body: z.infer<typeof reportBody>) {
    const targetKey = target.postId ? `P:${target.postId}` : `A:${target.answerId}`;
    if (await db.voiceReport.findUnique({ where: { userId_targetKey: { userId, targetKey } }, select: { id: true } })) return { already: true, underReview: false };
    try {
      const underReview = await db.$transaction(async (tx) => {
        await tx.voiceReport.create({ data: { userId, targetKey, ...target, reason: body.reason, note: body.note ? sanitizeText(body.note) : null } });
        const count = await tx.voiceReport.count({ where: target });
        const flip = count >= REPORTS_TO_HIDE;
        if (target.postId) {
          await tx.voicePost.update({ where: { id: target.postId }, data: { reportCount: count } });
          if (flip) await tx.voicePost.updateMany({ where: { id: target.postId, status: { in: ["ACTIVE", "RESOLVED"] } }, data: { status: "PENDING" } });
        } else {
          await tx.voiceAnswer.update({ where: { id: target.answerId! }, data: { reportCount: count, ...(flip ? { hidden: true } : {}) } });
        }
        return flip;
      });
      return { already: false, underReview };
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") return { already: true, underReview: false };
      throw err;
    }
  }
  const reportLimit = { rateLimit: { max: 30, timeWindow: "1 hour" } };

  app.post("/posts/:ref/report", { preHandler: member, config: reportLimit }, async (req, reply) => {
    const p = refParams.safeParse(req.params);
    const b = reportBody.safeParse(req.body);
    const post = p.success ? await db.voicePost.findFirst({ where: { ref: p.data.ref, status: { in: ["ACTIVE", "RESOLVED"] } }, select: { id: true, authorId: true } }) : null;
    if (!post) return reply.code(404).send({ error: "Not found." });
    if (post.authorId === req.user!.id) return reply.code(400).send({ error: "You cannot report your own post." });
    if (!b.success) return invalid(reply, b.error);
    return reply.code(201).send({ ok: true, ...(await report(req.user!.id, { postId: post.id }, b.data)) });
  });

  app.post("/answers/:id/report", { preHandler: member, config: reportLimit }, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const b = reportBody.safeParse(req.body);
    const a = p.success ? await db.voiceAnswer.findFirst({ where: { id: p.data.id, hidden: false, post: { status: { in: [...PUBLIC_STATUS] } } }, select: { id: true, authorId: true } }) : null;
    if (!a) return reply.code(404).send({ error: "Not found." });
    if (a.authorId === req.user!.id) return reply.code(400).send({ error: "You cannot report your own answer." });
    if (!b.success) return invalid(reply, b.error);
    return reply.code(201).send({ ok: true, ...(await report(req.user!.id, { answerId: a.id }, b.data)) });
  });

  // One signature per member (unique in the database). The signer's postcode area comes from their account.
  app.post("/petitions/:ref/sign", { preHandler: member, config: { rateLimit: { max: 30, timeWindow: "1 hour" } } }, async (req, reply) => {
    const p = refParams.safeParse(req.params);
    const post = p.success ? await db.voicePost.findFirst({ where: { ref: p.data.ref, type: "PETITION", status: "ACTIVE" }, select: { id: true, closesAt: true } }) : null;
    if (!post) return reply.code(404).send({ error: "Not found." });
    if (post.closesAt && post.closesAt.getTime() < Date.now()) return reply.code(409).send({ error: "This petition is closed to new signatures." });
    const user = await me(req.user!.id);
    if (await db.voiceSignature.findUnique({ where: { postId_userId: { postId: post.id, userId: user.id } }, select: { id: true } })) {
      return reply.code(409).send({ error: "You have already signed this petition." });
    }
    try {
      await db.voiceSignature.create({ data: { postId: post.id, userId: user.id, sector: user.postcodeDistrict } });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") return reply.code(409).send({ error: "You have already signed this petition." });
      throw err;
    }
    return reply.code(201).send({ ok: true, count: await db.voiceSignature.count({ where: { postId: post.id } }) });
  });
};

export default voiceRoutes;
