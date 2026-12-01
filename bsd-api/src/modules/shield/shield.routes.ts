import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { publicWhere } from "../../common/public.js";
import { sanitizeText } from "../../common/sanitize.js";
import { notify, replyTitle } from "../../common/notify.js";
import { MAX_SHIELD_PER_DAY, MAX_SHIELD_PER_TARGET_PER_DAY, SHIELD_BANNER } from "../../common/shield.js";
import { idParams } from "../admin/admin.service.js";
import { CONTACT_COOLDOWN_MS, contactTokenAge, sign } from "../market/market.routes.js";

// Privacy Shield relay (Master Document, Directory and Marketplace). Mounted at /shield. A signed-in member sends a
// secure message or a contact request to a listing in Privacy First / Secure Mode. The owner sees it in their inbox
// and approves or declines. The raw number is released only after approval and the same 10 second fraud wait as
// Housing. Asynchronous only: no realtime chat. A target that is missing, not secure or not public is a 404.

const DAY = 24 * 60 * 60_000;
const slugParam = z.object({ target: z.enum(["directory", "market"]), slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]{1,100}$/) });
const sendBody = z
  .object({
    kind: z.enum(["MESSAGE", "CONTACT_REQUEST"]),
    body: z.string().trim().min(5, "Write at least 5 characters.").max(1000, "Keep this under 1000 characters."),
  })
  .strict();
const decideBody = z
  .object({ decision: z.enum(["approve", "decline"]).optional(), reply: z.string().trim().min(1).max(1000).optional() })
  .strict()
  .refine((v) => v.decision || v.reply, { message: "Send a decision or a reply." });

const select = {
  id: true, kind: true, body: true, status: true, reply: true, createdAt: true, decidedAt: true,
  business: { select: { name: true, slug: true } },
  marketListing: { select: { title: true, slug: true } },
} as const;

type Row = { business: { name: string; slug: string } | null; marketListing: { title: string; slug: string } | null };
/** One shape for both targets, so the web inbox needs no branching. */
const shape = <T extends Row>({ business, marketListing, ...r }: T) => ({
  ...r,
  target: business ? ("directory" as const) : ("market" as const),
  title: business?.name ?? marketListing?.title ?? "",
  slug: business?.slug ?? marketListing?.slug ?? "",
});

const shieldRoutes: FastifyPluginAsync = async (app) => {
  const member = { preHandler: app.requireUser("Please sign in to send a message.") };
  app.addHook("onSend", async (_req, reply) => {
    reply.header("Cache-Control", "no-store");
  });

  app.post("/:target/:slug/messages", { ...member, config: { rateLimit: { max: 30, timeWindow: "1 hour" } } }, async (req, reply) => {
    const p = slugParam.safeParse(req.params);
    const me = req.user!.id;
    let t: { ownerUserId: string; key: "businessId" | "marketListingId"; id: string } | null = null;
    if (p.success && p.data.target === "directory") {
      const b = await app.prisma.business.findFirst({
        where: publicWhere({ slug: p.data.slug, communicationMode: "PRIVACY_SECURE", ownerUserId: { not: null } }),
        select: { id: true, ownerUserId: true },
      });
      if (b) t = { ownerUserId: b.ownerUserId!, key: "businessId", id: b.id };
    } else if (p.success) {
      const m = await app.prisma.marketListing.findFirst({ where: { slug: p.data.slug, status: "ACTIVE", contactMode: "PRIVACY_SECURE" }, select: { id: true, ownerUserId: true } });
      if (m) t = { ownerUserId: m.ownerUserId, key: "marketListingId", id: m.id };
    }
    if (!t) return reply.code(404).send({ error: "Not found." });
    if (t.ownerUserId === me) return reply.code(400).send({ error: "This is your own listing." });
    const body = sendBody.safeParse(req.body);
    if (!body.success) return reply.code(400).send({ error: "Please check the highlighted fields.", fieldErrors: { body: body.error.issues[0]?.message ?? "Check the message." } });

    const since = new Date(Date.now() - DAY);
    if ((await app.prisma.shieldMessage.count({ where: { fromUserId: me, createdAt: { gte: since } } })) >= MAX_SHIELD_PER_DAY) {
      return reply.code(429).send({ error: `You can send up to ${MAX_SHIELD_PER_DAY} messages a day. Please try again tomorrow.` });
    }
    if ((await app.prisma.shieldMessage.count({ where: { fromUserId: me, [t.key]: t.id, createdAt: { gte: since } } })) >= MAX_SHIELD_PER_TARGET_PER_DAY) {
      return reply.code(429).send({ error: "You have already written here today. Please wait for a reply." });
    }
    if (body.data.kind === "CONTACT_REQUEST" && (await app.prisma.shieldMessage.findFirst({ where: { fromUserId: me, [t.key]: t.id, kind: "CONTACT_REQUEST", status: { in: ["PENDING", "APPROVED"] } }, select: { id: true } }))) {
      return reply.code(409).send({ error: "You already have a contact request here." });
    }
    const msg = await app.prisma.shieldMessage.create({
      data: { [t.key]: t.id, fromUserId: me, toUserId: t.ownerUserId, kind: body.data.kind, body: sanitizeText(body.data.body) },
      select,
    });
    const sent = shape(msg);
    await notify(app.prisma, t.ownerUserId, { group: "HOUSING_MARKET", title: body.data.kind === "CONTACT_REQUEST" ? "New contact request" : "New message", body: `About ${sent.title}.`, href: "/me?tab=applications" }, req.log);
    return reply.code(201).send({ ok: true, message: sent, banner: SHIELD_BANNER });
  });

  // What the member sent (with the owner's answer) and what arrived for the member as an owner.
  app.get("/messages/sent", member, async (req) => ({
    items: (await app.prisma.shieldMessage.findMany({ where: { fromUserId: req.user!.id }, orderBy: { createdAt: "desc" }, take: 100, select })).map(shape),
  }));
  app.get("/messages/received", member, async (req) => {
    const rows = await app.prisma.shieldMessage.findMany({ where: { toUserId: req.user!.id }, orderBy: { createdAt: "desc" }, take: 100, select: { ...select, from: { select: { name: true } } } });
    return { items: rows.map(shape), pending: rows.filter((r) => r.status === "PENDING" && r.kind === "CONTACT_REQUEST").length };
  });

  // The owner approves or declines a contact request and may leave one written reply on any message.
  app.post("/messages/:id/decide", member, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const body = decideBody.safeParse(req.body);
    const m = p.success ? await app.prisma.shieldMessage.findFirst({ where: { id: p.data.id, toUserId: req.user!.id }, select: { id: true, kind: true, status: true, fromUserId: true } }) : null;
    if (!m) return reply.code(404).send({ error: "Not found." });
    if (!body.success) return reply.code(400).send({ error: "Send a decision or a reply." });
    if (body.data.decision && (m.kind !== "CONTACT_REQUEST" || m.status !== "PENDING")) return reply.code(409).send({ error: "That is not possible for this message." });
    const updated = await app.prisma.shieldMessage.update({
      where: { id: m.id },
      data: {
        ...(body.data.decision ? { status: body.data.decision === "approve" ? "APPROVED" : "DECLINED", decidedAt: new Date() } : {}),
        ...(body.data.reply ? { reply: sanitizeText(body.data.reply) } : {}),
      },
      select,
    });
    const out = shape(updated);
    await notify(app.prisma, m.fromUserId, { group: "HOUSING_MARKET", title: replyTitle(body.data.decision), body: `About ${out.title}.`, href: "/me?tab=applications" }, req.log);
    return { ok: true, message: out };
  });

  // The number only after approval, and only after the 10 second warning (same signed-token wait as Housing).
  app.get("/messages/:id/contact", { ...member, config: { rateLimit: { max: 20, timeWindow: "1 minute" } } }, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const m = p.success
      ? await app.prisma.shieldMessage.findFirst({
          where: { id: p.data.id, fromUserId: req.user!.id, kind: "CONTACT_REQUEST", status: "APPROVED" },
          select: {
            id: true,
            business: { select: { name: true, phone: true, whatsapp: true } },
            marketListing: { select: { title: true, phone: true, whatsapp: true } },
          },
        })
      : null;
    if (!m || !(m.business ?? m.marketListing)) return reply.code(404).send({ error: "Not found." });
    const key = `shield-req:${m.id}`;
    const token = (req.query as { token?: unknown }).token;
    if (typeof token !== "string" || token === "") return { ready: false, retryAfterSeconds: CONTACT_COOLDOWN_MS / 1000, token: sign(key, Date.now()), banner: SHIELD_BANNER };
    const age = contactTokenAge(key, token);
    if (age === null) return reply.code(400).send({ error: "Please try again." });
    if (age < CONTACT_COOLDOWN_MS) return reply.code(425).send({ ready: false, retryAfterSeconds: Math.ceil((CONTACT_COOLDOWN_MS - age) / 1000), error: "Please wait a few seconds." });
    const name = m.business?.name ?? m.marketListing!.title;
    const t = (m.business ?? m.marketListing)!;
    return { ready: true, whatsapp: t.whatsapp, phone: t.phone, draft: `Hi, I contacted you through BayConnect about "${name}".` };
  });
};

export default shieldRoutes;
