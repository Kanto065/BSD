-- CreateEnum
CREATE TYPE "CareCategory" AS ENUM ('RAMADAN_IFTAR', 'EID_FESTIVITY', 'STUDENT_EXAM', 'WINTER_WARMTH', 'NEWCOMER_KITCHEN', 'FAMILY_SCHOOL');

-- CreateEnum
CREATE TYPE "CareHouseholdSize" AS ENUM ('SINGLE', 'COUPLE', 'SMALL_FAMILY', 'LARGE_FAMILY');

-- CreateEnum
CREATE TYPE "CareContactMode" AS ENUM ('CHAT_RELAY', 'WHATSAPP_CALL', 'WHATSAPP_VOICE');

-- CreateEnum
CREATE TYPE "CareRequestStatus" AS ENUM ('RECEIVED', 'REVIEWED', 'PACKED', 'DISPATCHED', 'DELIVERED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "CareJobStatus" AS ENUM ('ASSIGNED', 'IN_PROGRESS', 'DELIVERED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "GratitudeStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "AdminRole" ADD VALUE 'SAFEGUARDING_LEAD';
ALTER TYPE "AdminRole" ADD VALUE 'COORDINATOR';

-- CreateTable
CREATE TABLE "CareRequest" (
    "id" TEXT NOT NULL,
    "ticketNo" SERIAL NOT NULL,
    "category" "CareCategory" NOT NULL,
    "householdSize" "CareHouseholdSize" NOT NULL,
    "dietary" TEXT[],
    "zone" TEXT NOT NULL,
    "sector" TEXT NOT NULL,
    "contactMode" "CareContactMode" NOT NULL,
    "contactHint" TEXT,
    "piiCipher" BYTEA,
    "piiIv" BYTEA,
    "authTag" BYTEA,
    "consentAt" TIMESTAMP(3) NOT NULL,
    "statusTokenHash" TEXT NOT NULL,
    "status" "CareRequestStatus" NOT NULL DEFAULT 'RECEIVED',
    "scrubAt" TIMESTAMP(3),
    "scrubbedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CareRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CareJob" (
    "id" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "coordinatorId" TEXT,
    "volunteerId" TEXT,
    "windowStart" TIMESTAMP(3),
    "windowEnd" TIMESTAMP(3),
    "pinCipher" BYTEA,
    "pinIv" BYTEA,
    "pinAuthTag" BYTEA,
    "pinExpiresAt" TIMESTAMP(3),
    "deliveredAt" TIMESTAMP(3),
    "proofPhotoKey" TEXT,
    "status" "CareJobStatus" NOT NULL DEFAULT 'ASSIGNED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CareJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CareInventory" (
    "id" TEXT NOT NULL,
    "category" "CareCategory" NOT NULL,
    "zone" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CareInventory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CareSponsorPack" (
    "id" TEXT NOT NULL,
    "category" "CareCategory" NOT NULL,
    "title" TEXT NOT NULL,
    "pricePence" INTEGER NOT NULL,
    "target" INTEGER NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "CareSponsorPack_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CareSponsorship" (
    "id" TEXT NOT NULL,
    "packId" TEXT NOT NULL,
    "userId" TEXT,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "confirmed" BOOLEAN NOT NULL DEFAULT false,
    "confirmedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CareSponsorship_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GratitudeNote" (
    "id" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "badge" TEXT,
    "packageName" TEXT,
    "status" "GratitudeStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "decidedAt" TIMESTAMP(3),

    CONSTRAINT "GratitudeNote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WarmHub" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "district" TEXT NOT NULL,
    "services" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "WarmHub_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CareRequest_ticketNo_key" ON "CareRequest"("ticketNo");

-- CreateIndex
CREATE INDEX "CareRequest_status_createdAt_idx" ON "CareRequest"("status", "createdAt");

-- CreateIndex
CREATE INDEX "CareRequest_scrubAt_idx" ON "CareRequest"("scrubAt");

-- CreateIndex
CREATE UNIQUE INDEX "CareJob_requestId_key" ON "CareJob"("requestId");

-- CreateIndex
CREATE INDEX "CareJob_status_idx" ON "CareJob"("status");

-- CreateIndex
CREATE INDEX "CareJob_pinExpiresAt_idx" ON "CareJob"("pinExpiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "CareInventory_category_zone_key" ON "CareInventory"("category", "zone");

-- CreateIndex
CREATE INDEX "CareSponsorship_packId_confirmed_idx" ON "CareSponsorship"("packId", "confirmed");

-- CreateIndex
CREATE INDEX "GratitudeNote_status_createdAt_idx" ON "GratitudeNote"("status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "WarmHub_name_key" ON "WarmHub"("name");

-- AddForeignKey
ALTER TABLE "CareJob" ADD CONSTRAINT "CareJob_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "CareRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CareJob" ADD CONSTRAINT "CareJob_coordinatorId_fkey" FOREIGN KEY ("coordinatorId") REFERENCES "AdminUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CareJob" ADD CONSTRAINT "CareJob_volunteerId_fkey" FOREIGN KEY ("volunteerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CareSponsorship" ADD CONSTRAINT "CareSponsorship_packId_fkey" FOREIGN KEY ("packId") REFERENCES "CareSponsorPack"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CareSponsorship" ADD CONSTRAINT "CareSponsorship_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

