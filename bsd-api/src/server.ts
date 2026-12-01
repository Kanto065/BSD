import Fastify from "fastify";
import cors from "@fastify/cors";
import rateLimit from "@fastify/rate-limit";
import multipart from "@fastify/multipart";
import cookie from "@fastify/cookie";
import prismaPlugin from "./plugins/prisma.js";
import authPlugin from "./plugins/auth.js";
import healthRoutes from "./modules/health/health.routes.js";
import categoriesRoutes from "./modules/categories/categories.routes.js";
import businessesRoutes from "./modules/businesses/businesses.routes.js";
import adminRoutes from "./modules/admin/admin.routes.js";
import membersRoutes from "./modules/members/members.routes.js";
import studentRoutes from "./modules/members/members.student.js";
import claimsRoutes from "./modules/members/members.claims.js";
import passRoutes from "./modules/members/members.pass.js";
import passMerchantRoutes from "./modules/members/pass.merchant.js";
import passVerifyRoutes from "./modules/members/pass.verify.js";
import offersAdminRoutes from "./modules/admin/admin.offers.js";
import passesAdminRoutes from "./modules/admin/admin.passes.js";
import { startProofPurge } from "./common/proof-purge.js";
import { startMarketExpiry } from "./common/market-expiry.js";
import marketRoutes from "./modules/market/market.routes.js";
import marketSafetyRoutes from "./modules/market/market.safety.js";
import marketAdminRoutes from "./modules/admin/admin.market.js";
import adminShieldRoutes from "./modules/admin/admin.shield.js";
import housingRoutes from "./modules/housing/housing.routes.js";
import housingAdminRoutes from "./modules/admin/admin.housing.js";
import contactRoutes from "./modules/contact/contact.routes.js";
import zonesRoutes from "./modules/zones/zones.routes.js";
import siteRoutes from "./modules/site/site.routes.js";
import careRoutes from "./modules/care/care.routes.js";
import voiceRoutes from "./modules/voice/voice.routes.js";
import voiceAdminRoutes from "./modules/voice/voice.admin.js";
import careAdminRoutes from "./modules/care/care.admin.js";
import portalRoutes from "./modules/portal/portal.routes.js";
import portalAdminRoutes from "./modules/portal/portal.admin.js";
import jobsRoutes from "./modules/jobs/jobs.routes.js";
import jobsAdminRoutes from "./modules/admin/admin.jobs.js";
import eventsRoutes from "./modules/events/events.routes.js";
import eventsAdminRoutes from "./modules/events/events.admin.js";
import travelRoutes, { travelAdminRoutes } from "./modules/travel/travel.routes.js";
import resourcesRoutes, { resourcesAdminRoutes } from "./modules/resources/resources.routes.js";
import impactRoutes, { impactAdminRoutes } from "./modules/impact/impact.routes.js";
import shieldRoutes from "./modules/shield/shield.routes.js";
import meRoutes from "./modules/me/me.routes.js";
import hubRoutes from "./modules/hub/hub.routes.js";
import { startCareScrub } from "./common/care-scrub.js";
import { careKeyConfigured } from "./common/care-crypto.js";
import { passSecretConfigured } from "./common/pass-token.js";
import { loggerOptions } from "./common/logging.js";
import { storageFromEnv, type ObjectStorage } from "./common/storage.js";
import { UPLOAD_LIMITS } from "./modules/businesses/businesses.submit.js";

declare module "fastify" {
  interface FastifyInstance {
    /** Null when image storage is not configured (uploads are then refused). */
    storage: ObjectStorage | null;
  }
}

export type AppOptions = { storage?: ObjectStorage | null };

const PRIVATE_ADDRESS = /^(10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.|127\.|::1$|::ffff:(10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.|127\.))/;

export function buildApp(opts: AppOptions = {}) {
  const app = Fastify({
    logger: loggerOptions(),
    // Every public request arrives through the shared Caddy, which sets X-Forwarded-For to the real client address.
    // Trusting exactly one hop makes req.ip that client, so per-visitor rate limits work. Without it every visitor
    // looks like Caddy and shares one limit.
    trustProxy: (_address: string, hop: number) => hop < 1,
  });

  app.decorate("storage", opts.storage !== undefined ? opts.storage : storageFromEnv());

  // credentials: the admin pages on bsd.wales send the httpOnly refresh cookie to api.bsd.wales.
  app.register(cors, {
    origin: process.env.CORS_ORIGIN?.split(",") ?? true,
    credentials: true,
    methods: ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE"],
  });
  app.register(cookie);
  app.register(rateLimit, {
    max: 100,
    timeWindow: "1 minute",
    // The website's own server calls the API directly over the Docker network (no Caddy, so no X-Forwarded-For).
    // Those calls serve every visitor at once, so they are not counted against a single visitor's limit.
    allowList: (req) => !req.headers["x-forwarded-for"] && PRIVATE_ADDRESS.test(req.socket.remoteAddress ?? ""),
  });
  app.register(multipart, { limits: UPLOAD_LIMITS, throwFileSizeLimit: true });
  app.register(prismaPlugin);
  app.register(authPlugin);

  app.register(healthRoutes);
  app.register(categoriesRoutes, { prefix: "/categories" });
  app.register(businessesRoutes, { prefix: "/businesses" });
  app.register(zonesRoutes, { prefix: "/zones" });
  app.register(siteRoutes, { prefix: "/site" });
  app.register(adminRoutes, { prefix: "/admin" });
  app.register(contactRoutes, { prefix: "/contact" });
  app.register(membersRoutes, { prefix: "/auth" });
  app.register(studentRoutes, { prefix: "/student" });
  app.register(claimsRoutes, { prefix: "/auth" });
  app.register(passRoutes, { prefix: "/pass" });
  app.register(passVerifyRoutes, { prefix: "/pass" });
  app.register(passMerchantRoutes, { prefix: "/auth" });
  app.register(passesAdminRoutes, { prefix: "/admin/passes" });
  app.register(offersAdminRoutes, { prefix: "/admin/offers" });
  app.register(marketRoutes, { prefix: "/market" });
  app.register(marketSafetyRoutes, { prefix: "/market" });
  app.register(marketAdminRoutes, { prefix: "/admin/market" });
  app.register(adminShieldRoutes, { prefix: "/admin/shield" });
  app.register(jobsRoutes, { prefix: "/jobs" });
  app.register(jobsAdminRoutes, { prefix: "/admin/jobs" });
  app.register(housingRoutes, { prefix: "/housing" });
  app.register(housingAdminRoutes, { prefix: "/admin/housing" });
  app.register(careRoutes);
  app.register(voiceRoutes, { prefix: "/voice" });
  app.register(voiceAdminRoutes, { prefix: "/admin/voice" });
  app.register(careAdminRoutes, { prefix: "/admin/care" });
  app.register(portalRoutes, { prefix: "/portal" });
  app.register(portalAdminRoutes, { prefix: "/admin/portal" });
  app.register(eventsRoutes, { prefix: "/events" });
  app.register(eventsAdminRoutes, { prefix: "/admin/events" });
  app.register(travelRoutes, { prefix: "/travel" });
  app.register(travelAdminRoutes, { prefix: "/admin/travel" });
  app.register(resourcesRoutes, { prefix: "/resources" });
  app.register(resourcesAdminRoutes, { prefix: "/admin/resources" });
  app.register(impactRoutes, { prefix: "/impact" });
  app.register(impactAdminRoutes, { prefix: "/admin/impact" });
  app.register(shieldRoutes, { prefix: "/shield" });
  app.register(meRoutes, { prefix: "/me" });
  app.register(hubRoutes, { prefix: "/hub" });

  return app;
}

async function start() {
  const app = buildApp();
  if (!app.storage) app.log.warn("Image storage is not configured (S3_* variables). Uploads will be refused.");
  const port = Number(process.env.PORT ?? 4000);
  try {
    await app.listen({ port, host: "0.0.0.0" });
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
  if (process.env.NODE_ENV === "production" && !passSecretConfigured()) app.log.warn("PASS_TOKEN_SECRET is missing or shorter than 32 characters. The Privilege Pass is disabled.");
  if (!careKeyConfigured()) app.log.warn("CARE_ENC_KEY is missing or not 32 bytes. Community Care requests are refused.");
  if (process.env.NODE_ENV !== "test") startCareScrub(app.prisma, app.log);
  if (app.storage && process.env.NODE_ENV !== "test") startProofPurge(app.prisma, app.storage, app.log);
  if (process.env.NODE_ENV !== "test") startMarketExpiry(app.prisma, app.storage, app.log);
}

// Start listening only when this file is the entry point (node dist/server.js, tsx src/server.ts), so tests
// can import buildApp without opening a port.
if (process.argv[1] && /server\.(ts|js)$/.test(process.argv[1])) {
  start();
}
