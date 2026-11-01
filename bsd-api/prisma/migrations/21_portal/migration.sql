-- CreateEnum
CREATE TYPE "Persona" AS ENUM ('STUDENT', 'NEWCOMER', 'FAMILY');

-- CreateEnum
CREATE TYPE "PortalRequestStatus" AS ENUM ('NEW', 'ASSIGNED', 'COMPLETED', 'DECLINED');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "persona" "Persona";

-- CreateTable
CREATE TABLE "GuideArticle" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "zoneSlug" TEXT,
    "title" TEXT NOT NULL,
    "titleBn" TEXT,
    "summary" TEXT NOT NULL,
    "summaryBn" TEXT,
    "body" TEXT NOT NULL,
    "bodyBn" TEXT,
    "tags" TEXT[],
    "published" BOOLEAN NOT NULL DEFAULT false,
    "viewCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GuideArticle_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChecklistItem" (
    "id" TEXT NOT NULL,
    "day" INTEGER NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "title" TEXT NOT NULL,
    "titleBn" TEXT,
    "detail" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "ChecklistItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChecklistProgress" (
    "userId" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "doneAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ChecklistProgress_pkey" PRIMARY KEY ("userId","itemId")
);

-- CreateTable
CREATE TABLE "PortalRef" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PortalRef_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MentorRequest" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "help" TEXT[],
    "arrivalDate" TIMESTAMP(3),
    "area" TEXT NOT NULL,
    "language" TEXT,
    "note" TEXT,
    "status" "PortalRequestStatus" NOT NULL DEFAULT 'NEW',
    "assignedTo" TEXT,
    "adminNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MentorRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WelcomePackRequest" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "items" TEXT[],
    "householdSize" INTEGER NOT NULL,
    "area" TEXT NOT NULL,
    "note" TEXT,
    "status" "PortalRequestStatus" NOT NULL DEFAULT 'NEW',
    "adminNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WelcomePackRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "GuideArticle_slug_key" ON "GuideArticle"("slug");

-- CreateIndex
CREATE INDEX "GuideArticle_published_category_idx" ON "GuideArticle"("published", "category");

-- CreateIndex
CREATE INDEX "ChecklistItem_day_sortOrder_idx" ON "ChecklistItem"("day", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "PortalRef_code_key" ON "PortalRef"("code");

-- CreateIndex
CREATE UNIQUE INDEX "PortalRef_userId_topic_key" ON "PortalRef"("userId", "topic");

-- CreateIndex
CREATE INDEX "MentorRequest_status_createdAt_idx" ON "MentorRequest"("status", "createdAt");

-- CreateIndex
CREATE INDEX "WelcomePackRequest_status_createdAt_idx" ON "WelcomePackRequest"("status", "createdAt");

-- AddForeignKey
ALTER TABLE "ChecklistProgress" ADD CONSTRAINT "ChecklistProgress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChecklistProgress" ADD CONSTRAINT "ChecklistProgress_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "ChecklistItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PortalRef" ADD CONSTRAINT "PortalRef_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MentorRequest" ADD CONSTRAINT "MentorRequest_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WelcomePackRequest" ADD CONSTRAINT "WelcomePackRequest_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Seed: Days 1 to 3 of the 30 day checklist, from the client's Revision 2 document (section 2.5).
-- Day 2 and Day 3 each name two things, so each is two rows. Days 4 to 30 are added in admin.
INSERT INTO "ChecklistItem" ("id", "day", "sortOrder", "title") VALUES
    ('chk-d01-1', 1, 1, 'BRP Pickup & Police Registration Guidance'),
    ('chk-d02-1', 2, 1, 'Postcode-based NHS GP Surgery Registration'),
    ('chk-d02-2', 2, 2, 'Monzo/Revolut Bank Account Setup'),
    ('chk-d03-1', 3, 1, 'Free UK SIM Setup'),
    ('chk-d03-2', 3, 2, 'Council Tax Exemption Certificate Request');
