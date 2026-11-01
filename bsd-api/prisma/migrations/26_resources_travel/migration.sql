-- CreateEnum
CREATE TYPE "RideStatus" AS ENUM ('ACTIVE', 'COMPLETED', 'CANCELLED', 'HIDDEN');

-- CreateEnum
CREATE TYPE "LuggageTier" AS ENUM ('HANDBAG_ONLY', 'MEDIUM_SUITCASE', 'LARGE_SUITCASE');

-- CreateEnum
CREATE TYPE "ResourceKind" AS ENUM ('HERITAGE', 'GUIDE', 'DOWNLOAD');

-- CreateTable
CREATE TABLE "DropInSession" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "district" TEXT NOT NULL,
    "weekday" INTEGER,
    "opensAt" TEXT,
    "closesAt" TEXT,
    "services" TEXT NOT NULL,
    "mapUrl" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "DropInSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResourceItem" (
    "id" TEXT NOT NULL,
    "kind" "ResourceKind" NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "body" TEXT NOT NULL DEFAULT '',
    "fileUrl" TEXT,
    "downloads" INTEGER NOT NULL DEFAULT 0,
    "published" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ResourceItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TransitRoute" (
    "id" TEXT NOT NULL,
    "origin" TEXT NOT NULL,
    "destination" TEXT NOT NULL,
    "mode" TEXT NOT NULL,
    "operator" TEXT NOT NULL,
    "service" TEXT NOT NULL,
    "departures" TEXT NOT NULL,
    "durationMin" INTEGER NOT NULL,
    "farePence" INTEGER,
    "note" TEXT,
    "bookUrl" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "TransitRoute_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TravelRide" (
    "id" TEXT NOT NULL,
    "ref" TEXT NOT NULL,
    "driverId" TEXT NOT NULL,
    "originZone" TEXT NOT NULL,
    "destinationKey" TEXT NOT NULL,
    "destinationName" TEXT NOT NULL,
    "departureAt" TIMESTAMP(3) NOT NULL,
    "totalSeats" INTEGER NOT NULL,
    "seatsAvailable" INTEGER NOT NULL,
    "miles" INTEGER NOT NULL,
    "tollsPence" INTEGER NOT NULL DEFAULT 0,
    "capPence" INTEGER NOT NULL,
    "askedPence" INTEGER NOT NULL,
    "luggage" "LuggageTier" NOT NULL DEFAULT 'MEDIUM_SUITCASE',
    "vehicle" TEXT NOT NULL DEFAULT 'Car',
    "whatsapp" TEXT NOT NULL,
    "status" "RideStatus" NOT NULL DEFAULT 'ACTIVE',
    "hideReason" TEXT,
    "consentAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TravelRide_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TravelChecklist" (
    "userId" TEXT NOT NULL,
    "days" INTEGER[],
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TravelChecklist_pkey" PRIMARY KEY ("userId")
);

-- CreateIndex
CREATE UNIQUE INDEX "DropInSession_name_key" ON "DropInSession"("name");

-- CreateIndex
CREATE UNIQUE INDEX "ResourceItem_slug_key" ON "ResourceItem"("slug");

-- CreateIndex
CREATE INDEX "ResourceItem_kind_published_idx" ON "ResourceItem"("kind", "published");

-- CreateIndex
CREATE UNIQUE INDEX "TravelRide_ref_key" ON "TravelRide"("ref");

-- CreateIndex
CREATE INDEX "TravelRide_status_departureAt_idx" ON "TravelRide"("status", "departureAt");

-- CreateIndex
CREATE INDEX "TravelRide_originZone_idx" ON "TravelRide"("originZone");

-- CreateIndex
CREATE INDEX "TravelRide_driverId_idx" ON "TravelRide"("driverId");

-- AddForeignKey
ALTER TABLE "TravelRide" ADD CONSTRAINT "TravelRide_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TravelChecklist" ADD CONSTRAINT "TravelChecklist_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- The DVLA cost cap is enforced in the database as well as in the API (not modelled by Prisma).
ALTER TABLE "TravelRide" ADD CONSTRAINT "chk_dvla_cost_cap" CHECK ("askedPence" <= "capPence");
ALTER TABLE "TravelRide" ADD CONSTRAINT "chk_ride_seats" CHECK ("totalSeats" >= 1 AND "seatsAvailable" >= 0 AND "seatsAvailable" <= "totalSeats");
