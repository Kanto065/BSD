import fp from "fastify-plugin";
import type { FastifyPluginAsync, FastifyReply, FastifyRequest } from "fastify";
import type { AdminRole, SiteModule } from "@prisma/client";
import { SESSION_COOKIE, verifyToken } from "../common/tokens.js";

// Admin authentication and role checks. The real security boundary: the admin web pages only hide links.
//
// Every admin request carries a short-lived access token. It is checked, then the admin is loaded from the database on
// every request, so a disabled account, a role change or a password change takes effect immediately.

export type AuthedAdmin = { id: string; name: string; email: string; role: AdminRole; mustChangePassword: boolean };

export type AuthedUser = { id: string; name: string; email: string };

declare module "fastify" {
  interface FastifyInstance {
    /** preHandler: requires a signed-in member (the shared login). */
    requireUser: (message?: string) => (req: FastifyRequest, reply: FastifyReply) => Promise<void>;
    /** preHandler: requireUser, then the person must have joined this module (a UserModule row), else 403. */
    requireModule: (module: SiteModule) => (req: FastifyRequest, reply: FastifyReply) => Promise<void>;
    /** preHandler: requires a signed-in admin with one of these roles. No roles means any admin. */
    requireRole: (...roles: AdminRole[]) => (req: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
  interface FastifyRequest {
    admin?: AuthedAdmin;
    user?: AuthedUser;
  }
  interface FastifyContextConfig {
    /** Routes a person with a temporary password may still use (to see who they are and change it). */
    allowWithTemporaryPassword?: boolean;
  }
}

// What each role may do. A higher role can do everything a lower one can.
// The Community Care roles rank 0: below every minimum, so rolesFrom() never includes them and they get no existing
// admin screen. They are allowed only where a route names them explicitly (requireRole("SAFEGUARDING_LEAD", ...)).
const RANK: Record<AdminRole, number> = { SAFEGUARDING_LEAD: 0, COORDINATOR: 0, VOLUNTEER: 1, MODERATOR: 2, ADMIN: 3, SUPER_ADMIN: 4 };
export const atLeast = (role: AdminRole, minimum: AdminRole) => RANK[role] >= RANK[minimum];

const authPlugin: FastifyPluginAsync = async (app) => {
  app.decorate("requireUser", (message = "Please sign in.") => async (req: FastifyRequest, reply: FastifyReply) => {
    const claims = verifyToken(req.cookies[SESSION_COOKIE] ?? "", "session");
    const user = claims ? await app.prisma.user.findUnique({ where: { id: claims.sub }, select: { id: true, name: true, email: true, tokenVersion: true, deletedAt: true } }) : null;
    if (!claims || !user || user.deletedAt || user.tokenVersion !== claims.tv) return reply.code(401).send({ error: message });
    req.user = { id: user.id, name: user.name, email: user.email };
  });

  const MODULE_MESSAGE: Record<SiteModule, string> = {
    DIRECTORY: "Join the Directory to use this.",
    CARD: "Join Privilege Pass to use this.",
    MARKETPLACE: "Join the Marketplace to use this.",
    HUB: "Join BayConnect to use this.", // CLIENT-REVIEW
  };
  app.decorate("requireModule", (module: SiteModule) => {
    const signedIn = app.requireUser();
    return async (req: FastifyRequest, reply: FastifyReply) => {
      await signedIn(req, reply);
      if (reply.sent) return;
      const joined = await app.prisma.userModule.findUnique({ where: { userId_module: { userId: req.user!.id, module } }, select: { module: true } });
      if (!joined) return reply.code(403).send({ error: MODULE_MESSAGE[module] });
    };
  });

  app.decorate("requireRole", (...roles: AdminRole[]) => {
    return async (req: FastifyRequest, reply: FastifyReply) => {
      const header = req.headers.authorization;
      const claims = header?.startsWith("Bearer ") ? verifyToken(header.slice(7), "access") : null;
      if (!claims) return reply.code(401).send({ error: "Please sign in." });

      const admin = await app.prisma.adminUser.findUnique({
        where: { id: claims.sub },
        select: { id: true, name: true, email: true, role: true, active: true, tokenVersion: true, mustChangePassword: true },
      });
      if (!admin || !admin.active || admin.tokenVersion !== claims.tv) {
        return reply.code(401).send({ error: "Your session has ended. Please sign in again." });
      }
      if (admin.mustChangePassword && !req.routeOptions.config?.allowWithTemporaryPassword) {
        return reply.code(403).send({ error: "Please set a new password first.", code: "password_change_required" });
      }
      if (roles.length && !roles.some((r) => admin.role === r)) {
        return reply.code(403).send({ error: "You do not have permission to do that." });
      }
      req.admin = { id: admin.id, name: admin.name, email: admin.email, role: admin.role, mustChangePassword: admin.mustChangePassword };
    };
  });
};

/** Roles at or above the given one, for requireRole(...rolesFrom("MODERATOR")). */
export function rolesFrom(minimum: AdminRole): AdminRole[] {
  return (Object.keys(RANK) as AdminRole[]).filter((r) => atLeast(r, minimum));
}

export default fp(authPlugin);
