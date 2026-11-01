import type { FastifyInstance, FastifyReply } from "fastify";
import type { z } from "zod";
import { audit, idParams, invalid } from "./admin.service.js";

// A small list / create / update / delete set for admin edited content tables (drop-in sessions, resources, transit
// routes). Every change is audited in the same transaction. The delegate is the Prisma model, passed in loosely because
// the generated delegates share no common type.

type Delegate = {
  findMany: (a: object) => Promise<unknown[]>;
  findUnique: (a: object) => Promise<{ id: string } | null>;
  create: (a: object) => Promise<{ id: string }>;
  update: (a: object) => Promise<unknown>;
  delete: (a: object) => Promise<unknown>;
};

export function crud<S extends z.ZodTypeAny>(
  app: FastifyInstance,
  o: { path: string; entity: string; model: Delegate; schema: S; guard: ReturnType<FastifyInstance["requireRole"]>; orderBy: object; clean?: (d: z.infer<S>) => object },
) {
  const notFound = (reply: FastifyReply) => reply.code(404).send({ error: "Not found" });
  const prep = (d: z.infer<S>) => (o.clean ? o.clean(d) : (d as object));
  // A name or slug that already exists is a 409, not a 500.
  const dupe = (reply: FastifyReply) => (e: unknown) => {
    if ((e as { code?: string }).code === "P2002") {
      void reply.code(409).send({ error: "That name or address is already used." });
      return null;
    }
    throw e;
  };
  const upper = o.entity.toUpperCase();

  app.get(o.path, { preHandler: o.guard }, async () => ({ items: await o.model.findMany({ orderBy: o.orderBy, take: 500 }) }));

  app.post(o.path, { preHandler: o.guard }, async (req, reply) => {
    const b = o.schema.safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    const row = await o.model.create({ data: prep(b.data), select: { id: true } }).catch(dupe(reply));
    if (!row) return;
    await audit(app.prisma, req.admin!.id, `${upper}_CREATE`, o.entity, row.id);
    return reply.code(201).send({ ok: true, id: row.id });
  });

  app.put(`${o.path}/:id`, { preHandler: o.guard }, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const b = o.schema.safeParse(req.body);
    if (!b.success) return invalid(reply, b.error);
    const row = p.success ? await o.model.findUnique({ where: { id: p.data.id }, select: { id: true } }) : null;
    if (!row) return notFound(reply);
    const done = await o.model.update({ where: { id: row.id }, data: prep(b.data) }).catch(dupe(reply));
    if (!done) return;
    await audit(app.prisma, req.admin!.id, `${upper}_UPDATE`, o.entity, row.id);
    return { ok: true };
  });

  app.delete(`${o.path}/:id`, { preHandler: o.guard }, async (req, reply) => {
    const p = idParams.safeParse(req.params);
    const row = p.success ? await o.model.findUnique({ where: { id: p.data.id }, select: { id: true } }) : null;
    if (!row) return notFound(reply);
    await o.model.delete({ where: { id: row.id } });
    await audit(app.prisma, req.admin!.id, `${upper}_DELETE`, o.entity, row.id);
    return { ok: true };
  });
}
