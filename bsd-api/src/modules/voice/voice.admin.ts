import type { FastifyPluginAsync } from "fastify";
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { rolesFrom } from "../../plugins/auth.js";
import { sanitizeText } from "../../common/sanitize.js";
import { DRAFT_TARGETS, IDEA_DRAFT_THRESHOLD, PETITION_DAYS, refLabel } from "../../common/voice.js";
import { audit, idParams, invalid, page, pageQuery } from "../admin/admin.service.js";

// Voice moderation, mounted at /admin/voice. Moderators and above; the Trusted Contributor flag is ADMIN. Every change
// is audited. An anonymous post shows no author here either: revealing it is its own call, and that call is audited.

const reason = z.string().trim().min(3, "Give a reason the member can read.").max(300);
const DAY = 24 * 60 * 60_000;

const adminVoiceRoutes: FastifyPluginAsync = async (app) => {
  const moderator = { preHandler: app.requireRole(...rolesFrom("MODERATOR")) };
  const admin = { preHandler: app.requireRole(...rolesFrom("ADMIN")) };
  const db = app.prisma;
  app.addHook("onSend", async (_req, reply) => {
    reply.header("Cache-Control", "no-store");
  });
  const notFound = (reply: { code: (n: number) => { send: (b: object) => unknown } }) => reply.code(404).send({ error: "Not found" });

  app.get("/counts", moderator, async () => {
    const [pending, reported, reportedAnswers] = await Promise.all([
      db.voicePost.count({ where: { status: "PENDING" } }),
      db.voicePost.count({ where: { reportCount: { gt: 0 }, status: { notIn: ["REJECTED", "PENDING"] } } }),
      db.voiceAnswer.count({ where: { reportCount: { gt: 0 } } }),
    ]);
    return { pending, reported, reportedAnswers };
  });

  app.get("/queue", moderator, async (req, reply) => {
    const q = pageQuery.extend({ filter: z.enum(["pending", "reported", "live"]).default("pending") }).safeParse(req.query);
    if (!q.success) return invalid(reply, q.error);
    const where: Prisma.VoicePostWhereInput =
      q.data.filter === "pending" ? { status: "PENDING" }
      : q.data.filter === "reported" ? { reportCount: { gt: 0 }, status: { not: "REJECTED" } }
      : { status: { in: ["ACTIVE", "RESOLVED"] } };
    const [total, rows] = await db.$transaction([
      db.voicePost.count({ where }),
      db.voicePost.findMany({
        where, orderBy: q.data.filter === "live" ? [{ pinned: "desc" }, { createdAt: "desc" }] : { createdAt: "asc" }, ...page(q.data),
        select: {
          id: true, ref: true, type: true, category: true, sector: true, title: true, body: true, anonymous: true, status: true, pinned: true,
          reportCount: true, createdAt: true, bestAnswerId: true, rejectReason: true,
          author: { select: { name: true, email: true } },
          reports: { orderBy: { createdAt: "asc" }, select: { reason: true, note: true, createdAt: true } },
          _count: { select: { answers: true, signatures: true } },
        },
      }),
    ]);
    // The author of an anonymous post is not in this list. Use GET /posts/:id/author, which is audited.
    const items = rows.map(({ author, ...r }) => ({ ...r, refLabel: refLabel(r.ref), author: r.anonymous ? null : author }));
    return { items, total, page: q.data.page, pageSize: q.data.pageSize };
  });

  app.get("/posts/:id/author", moderator, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const post = p.success ? await db.voicePost.findUnique({ where: { id: p.data.id }, select: { id: true, anonymous: true, author: { select: { id: true, name: true, email: true } } } }) : null;
    if (!post) return notFound(reply);
    await audit(db, req.admin!.id, "VOICE_REVEAL_AUTHOR", "VoicePost", post.id, { anonymous: post.anonymous });
    return { anonymous: post.anonymous, author: post.author };
  });

  const act = (name: string, from: Prisma.VoicePostWhereInput["status"], action: string, body: z.ZodTypeAny | null, data: (b: any, p: { bestAnswerId: string | null; type: string }) => Prisma.VoicePostUpdateInput) =>
    app.post(`/posts/:id/${name}`, moderator, async (req, reply) => {
      const p = idParams.safeParse(req.params);
      const b = body ? body.safeParse(req.body) : null;
      if (!p.success) return notFound(reply);
      if (b && !b.success) return invalid(reply, b.error);
      const post = await db.voicePost.findFirst({ where: { id: p.data.id, ...(from ? { status: from } : {}) }, select: { id: true, status: true, bestAnswerId: true, type: true } });
      if (!post) return notFound(reply);
      await db.$transaction([
        db.voicePost.update({ where: { id: post.id }, data: data(b?.data, post) }),
        audit(db, req.admin!.id, action, "VoicePost", post.id, { from: post.status, ...(b?.data?.reason ? { reason: b.data.reason } : {}) }),
      ]);
      return { ok: true };
    });

  // Approve clears the reports so the same three people cannot hold it again with the old reports. A petition gets its
  // closing date when it goes public.
  act("approve", "PENDING", "VOICE_APPROVE", null, (_b, p) => ({
    status: p.bestAnswerId ? "RESOLVED" : "ACTIVE", reportCount: 0, rejectReason: null,
    ...(p.type === "PETITION" ? { closesAt: new Date(Date.now() + PETITION_DAYS * DAY) } : {}),
    reports: { deleteMany: {} },
  }));
  act("reject", { in: ["PENDING", "ACTIVE", "RESOLVED"] }, "VOICE_REJECT", z.object({ reason }).strict(), (b) => ({ status: "REJECTED", rejectReason: sanitizeText(b.reason), pinned: false }));
  act("pin", { in: ["ACTIVE", "RESOLVED"] }, "VOICE_PIN", z.object({ pinned: z.boolean() }).strict(), (b) => ({ pinned: b.pinned }));
  // Guide placeholder: the thread is marked as converted and listed in the knowledge base. The Resources hub article comes later.
  act("convert", { in: ["ACTIVE", "RESOLVED"] }, "VOICE_CONVERT", null, () => ({ status: "CONVERTED", convertedAt: new Date(), pinned: false }));

  // ---- answers ----

  app.get("/answers", moderator, async (req, reply) => {
    const q = pageQuery.safeParse(req.query);
    if (!q.success) return invalid(reply, q.error);
    const where = { reportCount: { gt: 0 } };
    const [total, items] = await db.$transaction([
      db.voiceAnswer.count({ where }),
      db.voiceAnswer.findMany({
        where, orderBy: { createdAt: "asc" }, ...page(q.data),
        select: { id: true, body: true, hidden: true, reportCount: true, verified: true, post: { select: { ref: true, title: true } }, author: { select: { name: true, email: true } }, reports: { select: { reason: true, note: true } } },
      }),
    ]);
    return { items, total, page: q.data.page, pageSize: q.data.pageSize };
  });

  const answerAct = (name: string, action: string, body: z.ZodTypeAny, data: (b: any) => Prisma.VoiceAnswerUpdateInput) =>
    app.post(`/answers/:id/${name}`, moderator, async (req, reply) => {
      const p = idParams.safeParse(req.params);
      const b = body.safeParse(req.body);
      if (!p.success) return notFound(reply);
      if (!b.success) return invalid(reply, b.error);
      const a = await db.voiceAnswer.findUnique({ where: { id: p.data.id }, select: { id: true } });
      if (!a) return notFound(reply);
      await db.$transaction([
        db.voiceAnswer.update({ where: { id: a.id }, data: data(b.data) }),
        audit(db, req.admin!.id, action, "VoiceAnswer", a.id, b.data as Prisma.InputJsonValue),
      ]);
      return { ok: true };
    });
  answerAct("verify", "VOICE_VERIFY_ANSWER", z.object({ verified: z.boolean() }).strict(), (b) => ({ verified: b.verified, verifiedById: b.verified ? "admin" : null, verifiedAt: b.verified ? new Date() : null }));
  // Showing an answer again clears its reports; hiding it keeps them as the record.
  answerAct("hide", "VOICE_HIDE_ANSWER", z.object({ hidden: z.boolean() }).strict(), (b) => ({ hidden: b.hidden, ...(b.hidden ? {} : { reportCount: 0, reports: { deleteMany: {} } }) }));

  // ---- trusted contributors ----

  app.get("/contributors", admin, async () => {
    const rows = await db.voiceProfile.findMany({ where: { trusted: true }, select: { user: { select: { id: true, name: true, email: true } } } });
    return { items: rows.map((r) => r.user) };
  });

  app.put("/contributors", admin, async (req, reply) => {
    const b = z.object({ email: z.string().trim().toLowerCase().email().max(200), trusted: z.boolean() }).strict().safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    const user = await db.user.findFirst({ where: { email: b.data.email, deletedAt: null }, select: { id: true } });
    if (!user) return reply.code(404).send({ error: "No member with that email." });
    await db.$transaction([
      db.voiceProfile.upsert({ where: { userId: user.id }, create: { userId: user.id, trusted: b.data.trusted }, update: { trusted: b.data.trusted } }),
      audit(db, req.admin!.id, b.data.trusted ? "VOICE_TRUST_GRANT" : "VOICE_TRUST_REVOKE", "User", user.id),
    ]);
    return { ok: true };
  });

  // ---- V5 neighbourhood alerts and the idea wall ----

  const alertBody = z.object({
    kind: z.enum(["BIN", "ROAD", "OTHER"]),
    sector: z.string().trim().toUpperCase().regex(/^(ALL|[A-Z]{1,2}\d[A-Z\d]?)$/, "Use ALL or a postcode area such as SA1."),
    text: z.string().trim().min(5).max(300),
    days: z.number().int().min(1).max(60).optional(),
  }).strict();

  app.get("/alerts", moderator, async () => ({ items: await db.voiceAlert.findMany({ orderBy: { createdAt: "desc" }, take: 100 }) }));
  app.post("/alerts", moderator, async (req, reply) => {
    const b = alertBody.safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    const row = await db.voiceAlert.create({ data: { kind: b.data.kind, sector: b.data.sector, text: sanitizeText(b.data.text), activeUntil: b.data.days ? new Date(Date.now() + b.data.days * DAY) : null } });
    await audit(db, req.admin!.id, "VOICE_ALERT_ADD", "VoiceAlert", row.id);
    return reply.code(201).send({ ok: true, id: row.id });
  });
  app.delete("/alerts/:id", moderator, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    if (!p.success) return notFound(reply);
    const r = await db.voiceAlert.deleteMany({ where: { id: p.data.id } });
    if (r.count === 0) return notFound(reply);
    await audit(db, req.admin!.id, "VOICE_ALERT_DELETE", "VoiceAlert", p.data.id);
    return { ok: true };
  });

  // Ideas ranked by support. Once an idea passes the threshold an admin can start a project draft for Events, Care or Impact.
  app.get("/ideas", moderator, async () => {
    const rows = await db.voicePost.findMany({
      where: { type: "IDEA", status: "ACTIVE" }, orderBy: [{ supports: { _count: "desc" } }, { createdAt: "desc" }], take: 100,
      select: { id: true, ref: true, title: true, body: true, sector: true, draftFor: true, _count: { select: { supports: true } } },
    });
    return { threshold: IDEA_DRAFT_THRESHOLD, items: rows.map(({ _count, ...r }) => ({ ...r, support: _count.supports, ready: _count.supports >= IDEA_DRAFT_THRESHOLD })) };
  });
  app.post("/ideas/:id/draft", moderator, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const b = z.object({ target: z.enum(DRAFT_TARGETS).nullable() }).strict().safeParse(req.body);
    if (!p.success) return notFound(reply);
    if (!b.success) return invalid(reply, b.error);
    const r = await db.voicePost.updateMany({ where: { id: p.data.id, type: "IDEA" }, data: { draftFor: b.data.target } });
    if (r.count === 0) return notFound(reply);
    await audit(db, req.admin!.id, "VOICE_IDEA_DRAFT", "VoicePost", p.data.id, { target: b.data.target });
    return { ok: true };
  });
};

export default adminVoiceRoutes;
