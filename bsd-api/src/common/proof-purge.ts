import type { PrismaClient } from "@prisma/client";
import type { ObjectStorage } from "./storage.js";

// Deletes student proof files and owner claim documents (M9-D) that are due: 24 hours after a decision, or 7 days after upload when nobody decided.
// The row stays (status, dates, who decided) as the record of the decision, only the file goes. Safe to run twice.
// Each purge also writes one anonymised line to gdpr_purge_audit_logs (migration 39) in the client's format, in the
// same transaction as the row update, so a purge is logged exactly once.

type Log = { error: (obj: object, msg: string) => void };

const STATUS: Record<string, string> = { VERIFIED: "APPROVED", APPROVED: "APPROVED", REJECTED: "REJECTED", PENDING: "EXPIRED" };
export const purgeStatus = (s: string) => STATUS[s] ?? s;

/** [YYYY-MM-DD HH:MM] User_ID #id verification processed. Verification Status: X. Identity documents purged permanently. (UTC) */
export function purgeLogLine(userId: string | null, status: string, at: Date): string {
  const when = at.toISOString().slice(0, 16).replace("T", " ");
  return `[${when}] User_ID #${userId ?? "unknown"} verification processed. Verification Status: ${purgeStatus(status)}. Identity documents purged permanently.`;
}

const logData = (userId: string | null, status: string, now: Date) => ({
  userId,
  status: purgeStatus(status),
  message: purgeLogLine(userId, status, now),
  createdAt: now,
});

export async function purgeExpiredProofs(prisma: PrismaClient, storage: ObjectStorage, now = new Date(), log?: Log): Promise<number> {
  const due = await prisma.studentVerification.findMany({
    where: { purgeAt: { lte: now }, purgedAt: null, proofKey: { not: null } },
    select: { id: true, userId: true, status: true, proofKey: true },
    take: 200,
  });
  let purged = 0;
  for (const row of due) {
    try {
      await storage.delete(row.proofKey!, { private: true }); // deleting a missing object is a success
      await prisma.$transaction(async (tx) => {
        const u = await tx.studentVerification.updateMany({
          where: { id: row.id, status: row.status, purgedAt: null },
          data: { proofKey: null, purgedAt: now, ...(row.status === "PENDING" ? { status: "EXPIRED" } : {}) },
        });
        if (u.count) await tx.gdprPurgeAuditLog.create({ data: logData(row.userId, row.status, now) });
      });
      purged++;
    } catch {
      // Never log the key. The row id is enough, and the next run tries again.
      log?.error({ verificationId: row.id }, "student proof purge failed");
    }
  }
  return purged + (await purgeExpiredClaimProofs(prisma, storage, now, log));
}

// Same rule for claim documents. The claim row and its decision stay, only the file goes. A claim nobody decided
// stays PENDING (the text can still be judged), it just has no file any more.
async function purgeExpiredClaimProofs(prisma: PrismaClient, storage: ObjectStorage, now: Date, log?: Log): Promise<number> {
  const due = await prisma.listingClaimRequest.findMany({
    where: { purgeAt: { lte: now }, purgedAt: null, proofKey: { not: null } },
    select: { id: true, userId: true, status: true, proofKey: true },
    take: 200,
  });
  let purged = 0;
  for (const row of due) {
    try {
      await storage.delete(row.proofKey!, { private: true });
      await prisma.$transaction(async (tx) => {
        const u = await tx.listingClaimRequest.updateMany({ where: { id: row.id, purgedAt: null }, data: { proofKey: null, purgedAt: now } });
        if (u.count) await tx.gdprPurgeAuditLog.create({ data: logData(row.userId, row.status, now) });
      });
      purged++;
    } catch {
      log?.error({ claimId: row.id }, "claim proof purge failed");
    }
  }
  return purged;
}

/** Student status is renewed every 12 months: the badge goes, and the member can send a new document. */
export async function expireStudentBadges(prisma: PrismaClient, now = new Date()): Promise<number> {
  const yearAgo = new Date(now);
  yearAgo.setUTCFullYear(yearAgo.getUTCFullYear() - 1);
  return (await prisma.userBadge.deleteMany({ where: { badge: "STUDENT", createdAt: { lt: yearAgo } } })).count;
}

const EVERY_MS = 15 * 60 * 1000;

/** Runs the purge now and then every 15 minutes. ponytail: one API process only, move to cron if that ever changes. */
export function startProofPurge(prisma: PrismaClient, storage: ObjectStorage, log: Log): NodeJS.Timeout {
  const run = () => {
    void purgeExpiredProofs(prisma, storage, new Date(), log).catch(() => log.error({}, "student proof purge run failed"));
    void expireStudentBadges(prisma).catch(() => log.error({}, "student badge expiry run failed"));
  };
  run();
  const timer = setInterval(run, EVERY_MS);
  timer.unref();
  return timer;
}
