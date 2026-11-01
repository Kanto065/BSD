-- CreateEnum
CREATE TYPE "CommMode" AS ENUM ('COMMERCIAL_PUBLIC', 'PRIVACY_SECURE');

-- CreateEnum
CREATE TYPE "ShieldKind" AS ENUM ('MESSAGE', 'CONTACT_REQUEST');

-- CreateEnum
CREATE TYPE "ShieldStatus" AS ENUM ('PENDING', 'APPROVED', 'DECLINED');

-- AlterTable
ALTER TABLE "Business" ADD COLUMN     "communicationMode" "CommMode" NOT NULL DEFAULT 'COMMERCIAL_PUBLIC',
ADD COLUMN     "hoursJson" JSONB,
ADD COLUMN     "languages" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "structure" TEXT;

-- AlterTable
ALTER TABLE "MarketListing" ADD COLUMN     "contactMode" "CommMode" NOT NULL DEFAULT 'COMMERCIAL_PUBLIC';

-- CreateTable
CREATE TABLE "ShieldMessage" (
    "id" TEXT NOT NULL,
    "businessId" TEXT,
    "marketListingId" TEXT,
    "fromUserId" TEXT NOT NULL,
    "toUserId" TEXT NOT NULL,
    "kind" "ShieldKind" NOT NULL,
    "body" TEXT NOT NULL,
    "status" "ShieldStatus" NOT NULL DEFAULT 'PENDING',
    "reply" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "decidedAt" TIMESTAMP(3),

    CONSTRAINT "ShieldMessage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ShieldMessage_toUserId_createdAt_idx" ON "ShieldMessage"("toUserId", "createdAt");

-- CreateIndex
CREATE INDEX "ShieldMessage_fromUserId_createdAt_idx" ON "ShieldMessage"("fromUserId", "createdAt");

-- CreateIndex
CREATE INDEX "ShieldMessage_businessId_idx" ON "ShieldMessage"("businessId");

-- CreateIndex
CREATE INDEX "ShieldMessage_marketListingId_idx" ON "ShieldMessage"("marketListingId");

-- AddForeignKey
ALTER TABLE "ShieldMessage" ADD CONSTRAINT "ShieldMessage_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ShieldMessage" ADD CONSTRAINT "ShieldMessage_marketListingId_fkey" FOREIGN KEY ("marketListingId") REFERENCES "MarketListing"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ShieldMessage" ADD CONSTRAINT "ShieldMessage_fromUserId_fkey" FOREIGN KEY ("fromUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ShieldMessage" ADD CONSTRAINT "ShieldMessage_toUserId_fkey" FOREIGN KEY ("toUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Exactly one target per message.
ALTER TABLE "ShieldMessage" ADD CONSTRAINT "ShieldMessage_one_target" CHECK (("businessId" IS NULL) <> ("marketListingId" IS NULL));
