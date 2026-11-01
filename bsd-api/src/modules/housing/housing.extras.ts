import { createHash, randomUUID } from "node:crypto";
import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { sanitizeText } from "../../common/sanitize.js";
import { ImageRejected } from "../../common/images.js";
import { processMarketImage } from "../../common/market-images.js";
import { DEFAULT_EPC, EPC_SETTING_KEY, VAULT_MAX_PHOTOS, VAULT_MAX_VAULTS, vaultStamp, type EpcSettings } from "../../common/housing.js";
import { idParams, invalid } from "../admin/admin.service.js";
import { MarketError, readMultipart } from "../market/market.listings.js";

// HS3 Move-In Vault, HS5 heating estimate settings and the emergency stay request. Registered inside housing.routes.ts,
// so paths are /housing/... A vault or photo that is not yours is a 404. Photos live in private storage with no public URL.

const labelBody = z.object({ label: z.string().trim().min(2, "Enter a name such as 12 Uplands Road.").max(80) }).strict();
const emergencyBody = z.object({ message: z.string().trim().min(10, "Tell us a little about your situation.").max(1000) }).strict();

export async function readEpcSettings(db: { siteSetting: { findUnique: (a: { where: { key: string } }) => Promise<{ value: unknown } | null> } }): Promise<EpcSettings> {
  const row = await db.siteSetting.findUnique({ where: { key: EPC_SETTING_KEY } });
  const v = row?.value as Partial<EpcSettings> | undefined;
  if (v?.kwhPerM2 && typeof v.pencePerKwh === "number") return { kwhPerM2: { ...DEFAULT_EPC.kwhPerM2, ...v.kwhPerM2 }, pencePerKwh: v.pencePerKwh };
  return DEFAULT_EPC;
}

const housingExtras: FastifyPluginAsync = async (app) => {
  const member = app.requireModule("HUB");
  const db = app.prisma;
  const nf = (reply: { code: (n: number) => { send: (b: object) => unknown } }) => reply.code(404).send({ error: "Not found." });

  app.get("/epc-settings", async () => ({ ...(await readEpcSettings(db)), note: "Estimate only, based on typical figures for each EPC band." }));

  // ---- vault ----

  app.get("/vaults", { preHandler: member }, async (req) => {
    const rows = await db.housingVault.findMany({ where: { userId: req.user!.id }, orderBy: { createdAt: "desc" }, select: { id: true, label: true, createdAt: true, _count: { select: { photos: true } } } });
    return { items: rows.map(({ _count, ...r }) => ({ ...r, photos: _count.photos })) };
  });

  app.post("/vaults", { preHandler: member, config: { rateLimit: { max: 20, timeWindow: "1 hour" } } }, async (req, reply) => {
    const b = labelBody.safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    if ((await db.housingVault.count({ where: { userId: req.user!.id } })) >= VAULT_MAX_VAULTS) return reply.code(409).send({ error: `You can keep up to ${VAULT_MAX_VAULTS} vaults.` });
    const v = await db.housingVault.create({ data: { userId: req.user!.id, label: sanitizeText(b.data.label) }, select: { id: true } });
    return reply.code(201).send({ ok: true, id: v.id });
  });

  const ownVault = (id: string, userId: string) => db.housingVault.findFirst({ where: { id, userId }, select: { id: true, label: true, createdAt: true } });

  app.get("/vaults/:id", { preHandler: member }, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const v = p.success ? await ownVault(p.data.id, req.user!.id) : null;
    if (!v) return nf(reply);
    const photos = await db.housingVaultPhoto.findMany({ where: { vaultId: v.id }, orderBy: { takenAt: "asc" }, select: { id: true, room: true, note: true, sha256: true, takenAt: true } });
    return { ...v, photos };
  });

  app.delete("/vaults/:id", { preHandler: member }, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const v = p.success ? await ownVault(p.data.id, req.user!.id) : null;
    if (!v) return nf(reply);
    const photos = await db.housingVaultPhoto.findMany({ where: { vaultId: v.id }, select: { key: true } });
    for (const ph of photos) await app.storage?.delete(ph.key, { private: true }).catch(() => undefined);
    await db.housingVault.delete({ where: { id: v.id } });
    return { ok: true };
  });

  app.post("/vaults/:id/photos", { preHandler: member, config: { rateLimit: { max: 60, timeWindow: "1 hour" } } }, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const v = p.success ? await ownVault(p.data.id, req.user!.id) : null;
    if (!v) return nf(reply);
    if (!app.storage) return reply.code(503).send({ error: "Uploads are temporarily unavailable. Please try again later." });
    let raw;
    try {
      raw = await readMultipart(req);
    } catch (err) {
      if (err instanceof MarketError) return reply.code(err.status).send({ error: err.message, fieldErrors: err.fieldErrors });
      throw err;
    }
    const room = sanitizeText(raw.fields.room ?? "").slice(0, 60);
    const note = raw.fields.note ? sanitizeText(raw.fields.note).slice(0, 300) : null;
    const file = raw.files[0];
    if (!room) return reply.code(400).send({ error: "Please check the highlighted fields.", fieldErrors: { room: "Enter the room, for example Kitchen." } });
    if (!file) return reply.code(400).send({ error: "Please check the highlighted fields.", fieldErrors: { photo: "Choose a photo." } });
    if ((await db.housingVaultPhoto.count({ where: { vaultId: v.id } })) >= VAULT_MAX_PHOTOS) return reply.code(409).send({ error: `A vault holds up to ${VAULT_MAX_PHOTOS} photos.` });
    let out;
    try {
      out = await processMarketImage(file.buffer, vaultStamp());
    } catch (err) {
      if (err instanceof ImageRejected) return reply.code(400).send({ error: "Please check the highlighted fields.", fieldErrors: { photo: `${err.message}.` } });
      throw err;
    }
    const key = `vault/${req.user!.id}/${randomUUID()}.webp`;
    await app.storage.put({ key, body: out.master, contentType: "image/webp", private: true });
    const row = await db.housingVaultPhoto.create({
      data: { vaultId: v.id, room, note, key, sha256: createHash("sha256").update(out.master).digest("hex"), width: out.width, height: out.height },
      select: { id: true, takenAt: true, sha256: true },
    });
    return reply.code(201).send({ ok: true, photo: { id: row.id, takenAt: row.takenAt, sha256: row.sha256, room, note } });
  });

  app.get("/vault-photos/:id/image", { preHandler: member }, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const ph = p.success ? await db.housingVaultPhoto.findFirst({ where: { id: p.data.id, vault: { userId: req.user!.id } }, select: { key: true } }) : null;
    const obj = ph && app.storage ? await app.storage.get(ph.key, { private: true }) : null;
    if (!obj) return nf(reply);
    return reply.header("Content-Type", obj.contentType).header("Cache-Control", "private, no-store").send(obj.body);
  });

  app.delete("/vault-photos/:id", { preHandler: member }, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const ph = p.success ? await db.housingVaultPhoto.findFirst({ where: { id: p.data.id, vault: { userId: req.user!.id } }, select: { id: true, key: true } }) : null;
    if (!ph) return nf(reply);
    await app.storage?.delete(ph.key, { private: true }).catch(() => undefined);
    await db.housingVaultPhoto.delete({ where: { id: ph.id } });
    return { ok: true };
  });

  // ---- HS5 emergency stay request: becomes a support ticket the team answers ----

  app.post("/emergency", { preHandler: member, config: { rateLimit: { max: 3, timeWindow: "1 day" } } }, async (req, reply) => {
    const b = emergencyBody.safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    const [{ n }] = await db.$queryRaw<{ n: bigint }[]>`SELECT nextval('support_ticket_seq') AS n`;
    const t = await db.supportTicket.create({ data: { number: `#BC-${String(n).padStart(4, "0")}`, userId: req.user!.id, category: "HOUSING_EMERGENCY", message: sanitizeText(b.data.message) }, select: { number: true } });
    return reply.code(201).send({ ok: true, ticket: t.number });
  });
};

export default housingExtras;
