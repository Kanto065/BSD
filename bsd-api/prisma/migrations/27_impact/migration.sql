-- CreateEnum
CREATE TYPE "VolPathway" AS ENUM ('COMMUNITY', 'DIGITAL', 'CARE', 'STUDENT');

-- CreateEnum
CREATE TYPE "VolLogStatus" AS ENUM ('ACCEPTED', 'PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "VolLogSource" AS ENUM ('QR', 'MANUAL');

-- CreateEnum
CREATE TYPE "RefTier" AS ENUM ('BRONZE', 'SILVER', 'GOLD');

-- CreateEnum
CREATE TYPE "SkillPostKind" AS ENUM ('OFFER', 'REQUEST');

-- CreateEnum
CREATE TYPE "SkillPostStatus" AS ENUM ('OPEN', 'CLOSED', 'HIDDEN');

-- CreateEnum
CREATE TYPE "SkillSessionStatus" AS ENUM ('REQUESTED', 'ACCEPTED', 'DONE', 'DECLINED', 'CANCELLED');

-- CreateTable
CREATE TABLE "VolunteerProfile" (
    "userId" TEXT NOT NULL,
    "zone" TEXT NOT NULL,
    "leaderboard" BOOLEAN NOT NULL DEFAULT false,
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VolunteerProfile_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "VolOpportunity" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "pathway" "VolPathway" NOT NULL,
    "role" TEXT NOT NULL,
    "microTask" BOOLEAN NOT NULL DEFAULT false,
    "zone" TEXT NOT NULL,
    "organisation" TEXT NOT NULL,
    "task" TEXT NOT NULL,
    "requirements" TEXT,
    "creditMinutes" INTEGER NOT NULL,
    "fieldTask" BOOLEAN NOT NULL DEFAULT true,
    "buddy" BOOLEAN NOT NULL DEFAULT false,
    "qrToken" TEXT NOT NULL,
    "open" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VolOpportunity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VolLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "opportunityId" TEXT,
    "status" "VolLogStatus" NOT NULL DEFAULT 'ACCEPTED',
    "source" "VolLogSource" NOT NULL DEFAULT 'MANUAL',
    "startedAt" TIMESTAMP(3),
    "endedAt" TIMESTAMP(3),
    "minutes" INTEGER NOT NULL DEFAULT 0,
    "note" TEXT,
    "decisionNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VolLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VolReference" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tier" "RefTier" NOT NULL,
    "minutes" INTEGER NOT NULL,
    "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revokedAt" TIMESTAMP(3),

    CONSTRAINT "VolReference_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SkillPost" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "kind" "SkillPostKind" NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "status" "SkillPostStatus" NOT NULL DEFAULT 'OPEN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SkillPost_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SkillSession" (
    "id" TEXT NOT NULL,
    "postId" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "learnerId" TEXT NOT NULL,
    "status" "SkillSessionStatus" NOT NULL DEFAULT 'REQUESTED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "doneAt" TIMESTAMP(3),

    CONSTRAINT "SkillSession_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "VolOpportunity_qrToken_key" ON "VolOpportunity"("qrToken");

-- CreateIndex
CREATE INDEX "VolOpportunity_open_pathway_idx" ON "VolOpportunity"("open", "pathway");

-- CreateIndex
CREATE INDEX "VolLog_userId_status_idx" ON "VolLog"("userId", "status");

-- CreateIndex
CREATE INDEX "VolLog_status_createdAt_idx" ON "VolLog"("status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "VolReference_code_key" ON "VolReference"("code");

-- CreateIndex
CREATE UNIQUE INDEX "VolReference_userId_tier_key" ON "VolReference"("userId", "tier");

-- CreateIndex
CREATE INDEX "SkillPost_status_kind_idx" ON "SkillPost"("status", "kind");

-- CreateIndex
CREATE INDEX "SkillSession_providerId_status_idx" ON "SkillSession"("providerId", "status");

-- CreateIndex
CREATE INDEX "SkillSession_learnerId_status_idx" ON "SkillSession"("learnerId", "status");

-- AddForeignKey
ALTER TABLE "VolunteerProfile" ADD CONSTRAINT "VolunteerProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VolLog" ADD CONSTRAINT "VolLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VolLog" ADD CONSTRAINT "VolLog_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "VolOpportunity"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VolReference" ADD CONSTRAINT "VolReference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SkillPost" ADD CONSTRAINT "SkillPost_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SkillSession" ADD CONSTRAINT "SkillSession_postId_fkey" FOREIGN KEY ("postId") REFERENCES "SkillPost"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SkillSession" ADD CONSTRAINT "SkillSession_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SkillSession" ADD CONSTRAINT "SkillSession_learnerId_fkey" FOREIGN KEY ("learnerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

