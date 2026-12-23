-- AlterTable
ALTER TABLE "VolOpportunity" ADD COLUMN     "lat" DOUBLE PRECISION,
ADD COLUMN     "lng" DOUBLE PRECISION;

-- AlterTable
ALTER TABLE "VolunteerProfile" ADD COLUMN     "publicName" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "TravelRide" ADD COLUMN     "inbound" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "CareRequest" ADD COLUMN     "sponsorshipId" TEXT;

-- CreateTable
CREATE TABLE "ListeningRequest" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "language" TEXT NOT NULL,
    "bestTime" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ListeningRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CareRequest_sponsorshipId_idx" ON "CareRequest"("sponsorshipId");

-- CreateIndex
CREATE UNIQUE INDEX "ListeningRequest_userId_key" ON "ListeningRequest"("userId");

-- AddForeignKey
ALTER TABLE "CareRequest" ADD CONSTRAINT "CareRequest_sponsorshipId_fkey" FOREIGN KEY ("sponsorshipId") REFERENCES "CareSponsorship"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ListeningRequest" ADD CONSTRAINT "ListeningRequest_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
