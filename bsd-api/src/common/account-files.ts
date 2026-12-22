import type { PrismaClient } from "@prisma/client";
import type { ObjectStorage } from "./storage.js";

type Log = { warn: (o: object, msg: string) => void };

/**
 * Account deletion: removes the member's private files (Housing vault photos, Care delivery proof photos, ticket screenshots) from object
 * storage and clears their rows. Best effort: a file that cannot be deleted is logged and its row is kept so nothing
 * is silently orphaned. Returns the number of files removed.
 */
export async function purgeUserFiles(prisma: PrismaClient, storage: ObjectStorage | null | undefined, userId: string, log: Log): Promise<number> {
  if (!storage) return 0;
  let removed = 0;
  const photos = await prisma.housingVaultPhoto.findMany({ where: { vault: { userId } }, select: { id: true, key: true } });
  for (const p of photos) {
    try {
      await storage.delete(p.key, { private: true });
      await prisma.housingVaultPhoto.delete({ where: { id: p.id } });
      removed++;
    } catch (err) {
      log.warn({ err, photoId: p.id }, "account delete: vault photo not deleted");
    }
  }
  const jobs = await prisma.careJob.findMany({ where: { volunteerId: userId, proofPhotoKey: { not: null } }, select: { id: true, proofPhotoKey: true } });
  for (const j of jobs) {
    try {
      await storage.delete(j.proofPhotoKey!, { private: true });
      await prisma.careJob.update({ where: { id: j.id }, data: { proofPhotoKey: null } });
      removed++;
    } catch (err) {
      log.warn({ err, jobId: j.id }, "account delete: care proof photo not deleted");
    }
  }
  const tickets = await prisma.supportTicket.findMany({ where: { userId, screenshotKey: { not: null } }, select: { id: true, screenshotKey: true } });
  for (const t of tickets) {
    try {
      await storage.delete(t.screenshotKey!, { private: true });
      await prisma.supportTicket.update({ where: { id: t.id }, data: { screenshotKey: null } });
      removed++;
    } catch (err) {
      log.warn({ err, ticketId: t.id }, "account delete: ticket screenshot not deleted");
    }
  }
  return removed;
}
