-- CreateEnum
CREATE TYPE "HousingKind" AS ENUM ('STUDENT_SUBLET', 'ROOM_SHARE', 'FAMILY_HOME', 'WHOLE_PROPERTY');

-- CreateEnum
CREATE TYPE "HousingTerm" AS ENUM ('SHORT', 'LONG');

-- CreateEnum
CREATE TYPE "HousingStatus" AS ENUM ('PENDING', 'ACTIVE', 'LET', 'ARCHIVED', 'REMOVED');

-- CreateEnum
CREATE TYPE "RentPeriod" AS ENUM ('PW', 'PCM');

-- CreateEnum
CREATE TYPE "EpcRating" AS ENUM ('A', 'B', 'C', 'D', 'E', 'F', 'G');

-- CreateEnum
CREATE TYPE "HousingContactMode" AS ENUM ('SECURE', 'COMMERCIAL');

-- CreateEnum
CREATE TYPE "HousingBadge" AS ENUM ('RESIDENT_VERIFIED', 'HOUSING_VERIFIED', 'TRUSTED_PARTNER', 'COMMUNITY_VERIFIED');

-- CreateEnum
CREATE TYPE "HousingMessageKind" AS ENUM ('MESSAGE', 'CONTACT_REQUEST');

-- CreateEnum
CREATE TYPE "HousingMessageStatus" AS ENUM ('PENDING', 'APPROVED', 'DECLINED');

-- CreateTable
CREATE TABLE "HousingListing" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "ownerUserId" TEXT NOT NULL,
    "kind" "HousingKind" NOT NULL,
    "term" "HousingTerm" NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "rentPence" INTEGER NOT NULL,
    "rentPeriod" "RentPeriod" NOT NULL,
    "rentPcmPence" INTEGER NOT NULL,
    "depositPence" INTEGER,
    "billsIncluded" BOOLEAN NOT NULL DEFAULT false,
    "billsNote" TEXT,
    "councilTaxExempt" BOOLEAN NOT NULL DEFAULT false,
    "epcRating" "EpcRating",
    "femaleOnly" BOOLEAN NOT NULL DEFAULT false,
    "accessible" BOOLEAN NOT NULL DEFAULT false,
    "bedrooms" INTEGER,
    "availableFrom" TIMESTAMP(3),
    "availableTo" TIMESTAMP(3),
    "postcode" TEXT NOT NULL,
    "postcodeDistrict" TEXT NOT NULL,
    "hideFullAddress" BOOLEAN NOT NULL DEFAULT true,
    "contactMode" "HousingContactMode" NOT NULL DEFAULT 'SECURE',
    "whatsapp" TEXT,
    "phone" TEXT,
    "status" "HousingStatus" NOT NULL DEFAULT 'PENDING',
    "removalReason" TEXT,
    "reportCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "bumpedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "closedAt" TIMESTAMP(3),

    CONSTRAINT "HousingListing_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HousingImage" (
    "id" TEXT NOT NULL,
    "listingId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "thumbKey" TEXT NOT NULL,
    "width" INTEGER NOT NULL,
    "height" INTEGER NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "HousingImage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HousingListingBadge" (
    "listingId" TEXT NOT NULL,
    "badge" "HousingBadge" NOT NULL,
    "awardedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HousingListingBadge_pkey" PRIMARY KEY ("listingId","badge")
);

-- CreateTable
CREATE TABLE "HousingSave" (
    "userId" TEXT NOT NULL,
    "listingId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HousingSave_pkey" PRIMARY KEY ("userId","listingId")
);

-- CreateTable
CREATE TABLE "HousingReport" (
    "id" TEXT NOT NULL,
    "listingId" TEXT NOT NULL,
    "reporterUserId" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HousingReport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HousingMessage" (
    "id" TEXT NOT NULL,
    "listingId" TEXT NOT NULL,
    "fromUserId" TEXT NOT NULL,
    "toUserId" TEXT NOT NULL,
    "kind" "HousingMessageKind" NOT NULL,
    "body" TEXT NOT NULL,
    "status" "HousingMessageStatus" NOT NULL DEFAULT 'PENDING',
    "reply" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "decidedAt" TIMESTAMP(3),

    CONSTRAINT "HousingMessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CouncilTaxBandRef" (
    "district" TEXT NOT NULL,
    "authority" TEXT NOT NULL,
    "band" TEXT NOT NULL,
    "monthlyPence" INTEGER,
    "note" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CouncilTaxBandRef_pkey" PRIMARY KEY ("district")
);

-- CreateIndex
CREATE UNIQUE INDEX "HousingListing_slug_key" ON "HousingListing"("slug");

-- CreateIndex
CREATE INDEX "HousingListing_status_bumpedAt_idx" ON "HousingListing"("status", "bumpedAt");

-- CreateIndex
CREATE INDEX "HousingListing_postcodeDistrict_idx" ON "HousingListing"("postcodeDistrict");

-- CreateIndex
CREATE INDEX "HousingListing_ownerUserId_idx" ON "HousingListing"("ownerUserId");

-- CreateIndex
CREATE INDEX "HousingImage_listingId_idx" ON "HousingImage"("listingId");

-- CreateIndex
CREATE UNIQUE INDEX "HousingReport_listingId_reporterUserId_key" ON "HousingReport"("listingId", "reporterUserId");

-- CreateIndex
CREATE INDEX "HousingMessage_toUserId_createdAt_idx" ON "HousingMessage"("toUserId", "createdAt");

-- CreateIndex
CREATE INDEX "HousingMessage_fromUserId_createdAt_idx" ON "HousingMessage"("fromUserId", "createdAt");

-- CreateIndex
CREATE INDEX "HousingMessage_listingId_idx" ON "HousingMessage"("listingId");

-- AddForeignKey
ALTER TABLE "HousingListing" ADD CONSTRAINT "HousingListing_ownerUserId_fkey" FOREIGN KEY ("ownerUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HousingImage" ADD CONSTRAINT "HousingImage_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "HousingListing"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HousingListingBadge" ADD CONSTRAINT "HousingListingBadge_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "HousingListing"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HousingSave" ADD CONSTRAINT "HousingSave_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HousingSave" ADD CONSTRAINT "HousingSave_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "HousingListing"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HousingReport" ADD CONSTRAINT "HousingReport_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "HousingListing"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HousingReport" ADD CONSTRAINT "HousingReport_reporterUserId_fkey" FOREIGN KEY ("reporterUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HousingMessage" ADD CONSTRAINT "HousingMessage_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "HousingListing"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HousingMessage" ADD CONSTRAINT "HousingMessage_fromUserId_fkey" FOREIGN KEY ("fromUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HousingMessage" ADD CONSTRAINT "HousingMessage_toUserId_fkey" FOREIGN KEY ("toUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

