import type { PrismaClient } from "@prisma/client";
import type { ObjectStorage } from "./storage.js";
import { IMAGE_KEEP_DAYS } from "./market-expiry.js";

// Daily housekeeping for Housing: ACTIVE and LET listings past expiresAt become ARCHIVED, and the photos of ARCHIVED,
// REMOVED and LET listings are deleted 30 days after they closed (the listing row stays). Safe to run twice.

type Log = { error: (obj: object, msg: string) => void };
const DAY = 24 * 60 * 60_000;

export async function runHousingExpiry(prisma: PrismaClient, storage: ObjectStorage | null, now = new Date(), log?: Log) {
  const archived = await prisma.housingListing.updateMany({
    where: { status: { in: ["ACTIVE", "LET"] }, expiresAt: { lte: now } },
    data: { status: "ARCHIVED", closedAt: now },
  });
  let imagesDeleted = 0;
  if (storage) {
    const old = await prisma.housingImage.findMany({
      where: { listing: { status: { in: ["ARCHIVED", "REMOVED", "LET"] }, closedAt: { lte: new Date(now.getTime() - IMAGE_KEEP_DAYS * DAY) } } },
      select: { id: true, key: true, thumbKey: true },
      take: 200,
    });
    for (const img of old) {
      try {
        await storage.delete(img.key);
        await storage.delete(img.thumbKey);
        await prisma.housingImage.delete({ where: { id: img.id } });
        imagesDeleted++;
      } catch {
        log?.error({ imageId: img.id }, "housing image purge failed");
      }
    }
  }
  return { archived: archived.count, imagesDeleted };
}
