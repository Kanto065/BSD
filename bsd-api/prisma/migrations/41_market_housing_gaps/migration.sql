-- AlterTable
ALTER TABLE "MarketListing" ADD COLUMN     "pickupMode" TEXT;

-- AlterTable
ALTER TABLE "SupportTicket" ADD COLUMN     "screenshotKey" TEXT;

-- AlterTable
ALTER TABLE "HousingListing" ADD COLUMN     "videoUrl" TEXT;

-- CreateTable
CREATE TABLE "RoommateProfile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "traits" TEXT[],
    "district" TEXT NOT NULL,
    "budgetPcmPence" INTEGER,
    "moveIn" TIMESTAMP(3),
    "about" TEXT NOT NULL,
    "whatsapp" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RoommateProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RoommateRequest" (
    "id" TEXT NOT NULL,
    "fromId" TEXT NOT NULL,
    "toId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "status" "HousingMessageStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RoommateRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubletConsent" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "landlord" TEXT NOT NULL,
    "tenant" TEXT NOT NULL,
    "subtenant" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "fromDate" TEXT NOT NULL,
    "toDate" TEXT NOT NULL,
    "rentPcmPence" INTEGER NOT NULL,
    "depositPence" INTEGER NOT NULL,
    "landlordToken" TEXT NOT NULL,
    "subtenantToken" TEXT NOT NULL,
    "landlordConfirmedAt" TIMESTAMP(3),
    "subtenantConfirmedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SubletConsent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "RoommateProfile_userId_key" ON "RoommateProfile"("userId");

-- CreateIndex
CREATE INDEX "RoommateProfile_active_district_idx" ON "RoommateProfile"("active", "district");

-- CreateIndex
CREATE INDEX "RoommateRequest_toId_idx" ON "RoommateRequest"("toId");

-- CreateIndex
CREATE UNIQUE INDEX "RoommateRequest_fromId_toId_key" ON "RoommateRequest"("fromId", "toId");

-- CreateIndex
CREATE UNIQUE INDEX "SubletConsent_landlordToken_key" ON "SubletConsent"("landlordToken");

-- CreateIndex
CREATE UNIQUE INDEX "SubletConsent_subtenantToken_key" ON "SubletConsent"("subtenantToken");

-- CreateIndex
CREATE INDEX "SubletConsent_userId_idx" ON "SubletConsent"("userId");

-- AddForeignKey
ALTER TABLE "RoommateProfile" ADD CONSTRAINT "RoommateProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoommateRequest" ADD CONSTRAINT "RoommateRequest_fromId_fkey" FOREIGN KEY ("fromId") REFERENCES "RoommateProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoommateRequest" ADD CONSTRAINT "RoommateRequest_toId_fkey" FOREIGN KEY ("toId") REFERENCES "RoommateProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubletConsent" ADD CONSTRAINT "SubletConsent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
