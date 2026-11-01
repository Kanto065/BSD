-- CreateEnum
CREATE TYPE "EventCategory" AS ENUM ('COMMUNITY', 'CULTURAL', 'STUDENT', 'FAMILY', 'NETWORKING', 'FAITH', 'WORKSHOP', 'SPORTS');

-- CreateEnum
CREATE TYPE "EventStatus" AS ENUM ('PENDING', 'PUBLISHED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "EventTicketKind" AS ENUM ('FREE', 'STANDARD', 'STUDENT', 'FAMILY', 'VOLUNTEER', 'PASS');

-- CreateEnum
CREATE TYPE "EventTicketStatus" AS ENUM ('ISSUED', 'CHECKED_IN');

-- CreateTable
CREATE TABLE "Event" (
    "id" TEXT NOT NULL,
    "ref" TEXT NOT NULL,
    "organiserId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" "EventCategory" NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3),
    "venueName" TEXT NOT NULL,
    "postcode" TEXT NOT NULL,
    "postcodeDistrict" TEXT NOT NULL,
    "capacity" INTEGER NOT NULL,
    "prayerRoom" BOOLEAN NOT NULL DEFAULT false,
    "halalCatering" BOOLEAN NOT NULL DEFAULT false,
    "familyFriendly" BOOLEAN NOT NULL DEFAULT false,
    "wheelchairAccess" BOOLEAN NOT NULL DEFAULT false,
    "pramFriendly" BOOLEAN NOT NULL DEFAULT false,
    "separateSeating" BOOLEAN NOT NULL DEFAULT false,
    "newcomerFriendly" BOOLEAN NOT NULL DEFAULT false,
    "studentFriendly" BOOLEAN NOT NULL DEFAULT false,
    "organiserName" TEXT NOT NULL,
    "organiserWhatsapp" TEXT NOT NULL,
    "imageKey" TEXT,
    "imageThumbKey" TEXT,
    "imageWidth" INTEGER,
    "imageHeight" INTEGER,
    "status" "EventStatus" NOT NULL DEFAULT 'PENDING',
    "decisionReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Event_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EventTicketType" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "kind" "EventTicketKind" NOT NULL,
    "pricePence" INTEGER NOT NULL DEFAULT 0,
    "discountPercent" INTEGER,
    "quota" INTEGER NOT NULL,
    "maxAdults" INTEGER,
    "maxChildren" INTEGER,

    CONSTRAINT "EventTicketType_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EventTicket" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "typeId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "seed" TEXT NOT NULL,
    "adults" INTEGER NOT NULL DEFAULT 1,
    "children" INTEGER NOT NULL DEFAULT 0,
    "status" "EventTicketStatus" NOT NULL DEFAULT 'ISSUED',
    "checkedInAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EventTicket_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Event_ref_key" ON "Event"("ref");

-- CreateIndex
CREATE INDEX "Event_status_startsAt_idx" ON "Event"("status", "startsAt");

-- CreateIndex
CREATE INDEX "Event_organiserId_idx" ON "Event"("organiserId");

-- CreateIndex
CREATE UNIQUE INDEX "EventTicketType_eventId_kind_key" ON "EventTicketType"("eventId", "kind");

-- CreateIndex
CREATE UNIQUE INDEX "EventTicket_code_key" ON "EventTicket"("code");

-- CreateIndex
CREATE INDEX "EventTicket_userId_idx" ON "EventTicket"("userId");

-- CreateIndex
CREATE INDEX "EventTicket_typeId_idx" ON "EventTicket"("typeId");

-- CreateIndex
CREATE UNIQUE INDEX "EventTicket_eventId_userId_key" ON "EventTicket"("eventId", "userId");

-- AddForeignKey
ALTER TABLE "Event" ADD CONSTRAINT "Event_organiserId_fkey" FOREIGN KEY ("organiserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventTicketType" ADD CONSTRAINT "EventTicketType_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventTicket" ADD CONSTRAINT "EventTicket_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventTicket" ADD CONSTRAINT "EventTicket_typeId_fkey" FOREIGN KEY ("typeId") REFERENCES "EventTicketType"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventTicket" ADD CONSTRAINT "EventTicket_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

