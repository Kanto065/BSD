import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { sanitizeText } from "../../common/sanitize.js";

// My BayConnect (homepage spec section 4 and section 7), mounted at /me. Signed-in member only.
//   notifications   the bell: latest 50 plus the unread count, mark read
//   saved           one list across modules: SavedItem rows (Directory and others without a save table) plus the
//                   Market, Housing, Jobs and Voice save tables, and the active neighbourhood alerts for the member's area
//   postings        the member's own Marketplace items, Housing listings and ride shares
//   inbox           job applications plus Housing and Privacy Shield messages, sent and received
//   summary         counts for the homepage preview and the Overview tab
//   settings        email and push notification groups (stored only, nothing sends them yet)

export const SAVE_MODULES = ["directory", "events", "resources", "portal", "travel", "volunteer"] as const;
export const GROUPS = ["CARE_SOS", "JOBS_VISAS", "HOUSING_MARKET", "PASS_DEALS"] as const;

const saveBody = z
  .object({
    module: z.enum(SAVE_MODULES),
    refId: z.string().trim().min(1).max(120),
    title: z.string().trim().min(1).max(160),
    // Only our own paths or https links, so a stored link can never run script.
    href: z.string().trim().max(500).regex(/^(\/(?!\/)|https:\/\/)/, "Use a site path or an https link."),
  })
  .strict();
const keyParams = z.object({ module: z.enum(SAVE_MODULES), refId: z.string().min(1).max(120) });
const readBody = z.object({ ids: z.array(z.string().min(1).max(64)).max(100).optional() }).strict();
const settingsBody = z.object({ notifyEmail: z.array(z.enum(GROUPS)).max(4), notifyPush: z.array(z.enum(GROUPS)).max(4) }).strict();

const ACTIVE_APPS = ["SENT", "VIEWED", "SHORTLISTED"] as const;

const meRoutes: FastifyPluginAsync = async (app) => {
  const db = app.prisma;
  const member = { preHandler: app.requireUser() };
  app.addHook("onSend", async (_req, reply) => {
    reply.header("Cache-Control", "no-store");
  });

  // ---- notifications ----

  app.get("/notifications", member, async (req) => {
    const userId = req.user!.id;
    const [items, unread] = await Promise.all([
      db.notification.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 50, select: { id: true, group: true, title: true, body: true, href: true, readAt: true, createdAt: true } }),
      db.notification.count({ where: { userId, readAt: null } }),
    ]);
    return { items, unread };
  });

  // No ids marks everything read.
  app.post("/notifications/read", member, async (req, reply) => {
    const b = readBody.safeParse(req.body ?? {});
    if (!b.success) return reply.code(400).send({ error: "Send a list of notification ids." });
    await db.notification.updateMany({ where: { userId: req.user!.id, readAt: null, ...(b.data.ids ? { id: { in: b.data.ids } } : {}) }, data: { readAt: new Date() } });
    return { ok: true, unread: await db.notification.count({ where: { userId: req.user!.id, readAt: null } }) };
  });

  // ---- saved items ----

  async function alertsFor(userId: string) {
    const u = await db.user.findUnique({ where: { id: userId }, select: { postcodeDistrict: true } });
    return db.voiceAlert.findMany({
      where: { sector: { in: [u?.postcodeDistrict ?? "-", "ALL"] }, OR: [{ activeUntil: null }, { activeUntil: { gt: new Date() } }] },
      orderBy: { createdAt: "desc" }, take: 10, select: { id: true, kind: true, sector: true, text: true, createdAt: true },
    });
  }

  app.get("/saved", member, async (req) => {
    const userId = req.user!.id;
    const [own, market, housing, jobs, voice, alerts] = await Promise.all([
      db.savedItem.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 200, select: { module: true, refId: true, title: true, href: true, createdAt: true } }),
      db.marketSave.findMany({ where: { userId, listing: { status: "ACTIVE" } }, orderBy: { createdAt: "desc" }, take: 100, select: { createdAt: true, listing: { select: { slug: true, title: true } } } }),
      db.housingSave.findMany({ where: { userId, listing: { status: "ACTIVE" } }, orderBy: { createdAt: "desc" }, take: 100, select: { createdAt: true, listing: { select: { slug: true, title: true } } } }),
      db.jobSave.findMany({ where: { userId, job: { status: "ACTIVE" } }, orderBy: { createdAt: "desc" }, take: 100, select: { createdAt: true, job: { select: { id: true, title: true } } } }),
      db.voiceSave.findMany({ where: { userId, post: { status: { in: ["ACTIVE", "RESOLVED"] } } }, orderBy: { createdAt: "desc" }, take: 100, select: { createdAt: true, post: { select: { ref: true, type: true, title: true } } } }),
      alertsFor(userId),
    ]);
    const items = [
      ...own.map((s) => ({ ...s, href: s.href as string | null })),
      ...market.map((s) => ({ module: "market", refId: s.listing.slug, title: s.listing.title, href: null, createdAt: s.createdAt })),
      ...housing.map((s) => ({ module: "housing", refId: s.listing.slug, title: s.listing.title, href: null, createdAt: s.createdAt })),
      ...jobs.map((s) => ({ module: "jobs", refId: s.job.id, title: s.job.title, href: null, createdAt: s.createdAt })),
      ...voice.map((s) => ({ module: s.post.type === "PETITION" ? "petition" : "voice", refId: String(s.post.ref), title: s.post.title, href: null, createdAt: s.createdAt })),
    ].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return { items, alerts };
  });

  app.put("/saved", member, async (req, reply) => {
    const b = saveBody.safeParse(req.body);
    if (!b.success) return reply.code(400).send({ error: "Please check the item." });
    const userId = req.user!.id;
    const { module, refId } = b.data;
    const data = { title: sanitizeText(b.data.title), href: b.data.href };
    await db.savedItem.upsert({ where: { userId_module_refId: { userId, module, refId } }, create: { userId, module, refId, ...data }, update: data });
    return { ok: true, saved: true };
  });

  // Moves the saves a member made on this device before signing in. Existing rows are left as they are.
  app.post("/saved/sync", { ...member, config: { rateLimit: { max: 20, timeWindow: "1 hour" } } }, async (req, reply) => {
    const b = z.object({ items: z.array(saveBody).max(200) }).strict().safeParse(req.body);
    if (!b.success) return reply.code(400).send({ error: "Please check the items." });
    const userId = req.user!.id;
    const r = await db.savedItem.createMany({ data: b.data.items.map((i) => ({ ...i, title: sanitizeText(i.title), userId })), skipDuplicates: true });
    return { ok: true, added: r.count };
  });

  app.delete("/saved/:module/:refId", member, async (req, reply) => {
    const p = keyParams.safeParse(req.params);
    if (!p.success) return reply.code(404).send({ error: "Not found." });
    await db.savedItem.deleteMany({ where: { userId: req.user!.id, module: p.data.module, refId: p.data.refId } });
    return { ok: true, saved: false };
  });

  // ---- postings and inbox ----

  app.get("/postings", member, async (req) => {
    const userId = req.user!.id;
    const [market, housing, rides] = await Promise.all([
      db.marketListing.findMany({ where: { ownerUserId: userId, status: { not: "REMOVED" } }, orderBy: { createdAt: "desc" }, take: 100, select: { id: true, slug: true, title: true, status: true, createdAt: true } }),
      db.housingListing.findMany({ where: { ownerUserId: userId, status: { not: "REMOVED" } }, orderBy: { createdAt: "desc" }, take: 100, select: { id: true, slug: true, title: true, status: true, createdAt: true } }),
      db.travelRide.findMany({ where: { driverId: userId }, orderBy: { createdAt: "desc" }, take: 50, select: { id: true, ref: true, originZone: true, destinationName: true, departureAt: true, status: true, createdAt: true } }),
    ]);
    return {
      items: [
        ...market.map((l) => ({ module: "market", id: l.id, refId: l.slug, title: l.title, status: l.status, createdAt: l.createdAt })),
        ...housing.map((l) => ({ module: "housing", id: l.id, refId: l.slug, title: l.title, status: l.status, createdAt: l.createdAt })),
        ...rides.map((r) => ({ module: "ride", id: r.id, refId: r.ref, title: `${r.originZone} to ${r.destinationName}`, status: r.status, createdAt: r.createdAt })),
      ].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()),
    };
  });

  app.get("/inbox", member, async (req) => {
    const userId = req.user!.id;
    const msgSel = { id: true, kind: true, status: true, reply: true, createdAt: true, fromUserId: true } as const;
    const [apps, housing, shield] = await Promise.all([
      db.jobApplication.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 50, select: { id: true, status: true, createdAt: true, job: { select: { id: true, title: true, employer: { select: { businessName: true } } } } } }),
      db.housingMessage.findMany({ where: { OR: [{ fromUserId: userId }, { toUserId: userId }] }, orderBy: { createdAt: "desc" }, take: 50, select: { ...msgSel, listing: { select: { slug: true, title: true } } } }),
      db.shieldMessage.findMany({ where: { OR: [{ fromUserId: userId }, { toUserId: userId }] }, orderBy: { createdAt: "desc" }, take: 50, select: { ...msgSel, business: { select: { name: true, slug: true } }, marketListing: { select: { title: true, slug: true } } } }),
    ]);
    const msg = (m: { id: string; kind: string; status: string; reply: string | null; createdAt: Date; fromUserId: string }, module: string, refId: string, title: string) => ({
      id: m.id, module, refId, title, kind: m.kind, status: m.status, replied: !!m.reply, createdAt: m.createdAt, direction: m.fromUserId === userId ? ("sent" as const) : ("received" as const),
    });
    return {
      applications: apps.map((a) => ({ id: a.id, status: a.status, createdAt: a.createdAt, jobId: a.job.id, title: a.job.title, employer: a.job.employer.businessName })),
      messages: [
        ...housing.map((m) => msg(m, "housing", m.listing.slug, m.listing.title)),
        ...shield.map((m) => (m.business ? msg(m, "directory", m.business.slug, m.business.name) : msg(m, "market", m.marketListing?.slug ?? "", m.marketListing?.title ?? ""))),
      ].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()),
    };
  });

  // ---- counts for the homepage preview and the Overview tab ----

  app.get("/summary", member, async (req) => {
    const userId = req.user!.id;
    const pendingIn = { toUserId: userId, kind: "CONTACT_REQUEST" as const, status: "PENDING" as const };
    const [own, market, housing, jobs, voice, alerts, unread, applications, hMsgs, sMsgs, card, jobAlerts] = await Promise.all([
      db.savedItem.count({ where: { userId } }),
      db.marketSave.count({ where: { userId, listing: { status: "ACTIVE" } } }),
      db.housingSave.count({ where: { userId, listing: { status: "ACTIVE" } } }),
      db.jobSave.count({ where: { userId, job: { status: "ACTIVE" } } }),
      db.voiceSave.count({ where: { userId, post: { status: { in: ["ACTIVE", "RESOLVED"] } } } }),
      alertsFor(userId),
      db.notification.count({ where: { userId, readAt: null } }),
      db.jobApplication.count({ where: { userId, status: { in: [...ACTIVE_APPS] } } }),
      db.housingMessage.count({ where: pendingIn }),
      db.shieldMessage.count({ where: pendingIn }),
      db.privilegeCard.findUnique({ where: { userId }, select: { cardNumber: true, level: true, status: true } }),
      db.notification.count({ where: { userId, readAt: null, group: { in: ["JOBS_VISAS", "HOUSING_MARKET"] } } }),
    ]);
    return {
      saved: own + market + housing + jobs + voice,
      alerts: alerts.length + jobAlerts, // area alerts plus unread housing and job updates
      unread,
      applications,
      messages: hMsgs + sMsgs, // contact requests waiting for the member's answer
      pass: card,
    };
  });

  // ---- notification settings ----

  app.get("/settings", member, async (req) => db.user.findUniqueOrThrow({ where: { id: req.user!.id }, select: { notifyEmail: true, notifyPush: true } }));
  app.put("/settings", member, async (req, reply) => {
    const b = settingsBody.safeParse(req.body);
    if (!b.success) return reply.code(400).send({ error: "Please check your choices." });
    const data = { notifyEmail: [...new Set(b.data.notifyEmail)], notifyPush: [...new Set(b.data.notifyPush)] };
    return db.user.update({ where: { id: req.user!.id }, data, select: { notifyEmail: true, notifyPush: true } });
  });
};

export default meRoutes;
