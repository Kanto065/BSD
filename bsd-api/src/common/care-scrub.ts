import type { PrismaClient } from "@prisma/client";

// MOD-013 retention: personal details are scrubbed 30 days after a request is delivered or cancelled, and a delivery
// map pin is dropped as soon as its time is up. The request row stays (ticket, package, zone, status) as anonymous
// statistics. Both functions are safe to run twice.

type Log = { error: (obj: object, msg: string) => void };

export const SCRUB_AFTER_DAYS = 30;
export const PIN_GRACE_MINUTES = 15; // pin lives this long after "Mark as Delivered"

/** Nulls the encrypted details and the masked phone of requests whose scrubAt has passed. Returns how many. */
export async function scrubPii(prisma: PrismaClient, now = new Date()): Promise<number> {
  const r = await prisma.careRequest.updateMany({
    where: { scrubAt: { lte: now }, scrubbedAt: null },
    data: { piiCipher: null, piiIv: null, authTag: null, contactHint: null, scrubbedAt: now },
  });
  return r.count;
}

/** Nulls map pins whose pinExpiresAt has passed. Returns how many. */
export async function purgeExpiredPins(prisma: PrismaClient, now = new Date()): Promise<number> {
  const r = await prisma.careJob.updateMany({
    where: { pinExpiresAt: { lte: now }, pinCipher: { not: null } },
    data: { pinCipher: null, pinIv: null, pinAuthTag: null },
  });
  return r.count;
}

const EVERY_MS = 15 * 60 * 1000;

/** Runs both jobs now and every 15 minutes. ponytail: one API process only, same as the proof purge. */
export function startCareScrub(prisma: PrismaClient, log: Log): NodeJS.Timeout {
  const run = () =>
    void Promise.all([scrubPii(prisma), purgeExpiredPins(prisma)]).catch(() => log.error({}, "care scrub run failed"));
  run();
  const timer = setInterval(run, EVERY_MS);
  timer.unref();
  return timer;
}
