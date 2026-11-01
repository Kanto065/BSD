-- CreateEnum
CREATE TYPE "VoiceType" AS ENUM ('QUESTION', 'LOST', 'FOUND', 'PETITION', 'IDEA', 'HELP');

-- CreateEnum
CREATE TYPE "VoiceCategory" AS ENUM ('HOUSING', 'JOBS', 'STUDENT_LIFE', 'TRAVEL', 'HEALTH_GP', 'FAMILY_SCHOOLS', 'FAITH_COMMUNITY', 'EVENTS', 'LOCAL_ADVICE', 'COMMUNITY_FEEDBACK');

-- CreateEnum
CREATE TYPE "VoiceStatus" AS ENUM ('PENDING', 'ACTIVE', 'RESOLVED', 'CONVERTED', 'REJECTED');

-- CreateTable
CREATE TABLE "VoicePost" (
    "id" TEXT NOT NULL,
    "ref" SERIAL NOT NULL,
    "authorId" TEXT NOT NULL,
    "type" "VoiceType" NOT NULL,
    "category" "VoiceCategory" NOT NULL,
    "sector" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "anonymous" BOOLEAN NOT NULL DEFAULT false,
    "status" "VoiceStatus" NOT NULL DEFAULT 'PENDING',
    "pinned" BOOLEAN NOT NULL DEFAULT false,
    "reportCount" INTEGER NOT NULL DEFAULT 0,
    "rejectReason" TEXT,
    "bestAnswerId" TEXT,
    "creditsAwarded" INTEGER NOT NULL DEFAULT 0,
    "resolvedAt" TIMESTAMP(3),
    "convertedAt" TIMESTAMP(3),
    "closesAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VoicePost_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VoiceAnswer" (
    "id" TEXT NOT NULL,
    "postId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "verified" BOOLEAN NOT NULL DEFAULT false,
    "verifiedById" TEXT,
    "verifiedAt" TIMESTAMP(3),
    "hidden" BOOLEAN NOT NULL DEFAULT false,
    "reportCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VoiceAnswer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VoiceHelpful" (
    "userId" TEXT NOT NULL,
    "answerId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VoiceHelpful_pkey" PRIMARY KEY ("userId","answerId")
);

-- CreateTable
CREATE TABLE "VoiceSave" (
    "userId" TEXT NOT NULL,
    "postId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VoiceSave_pkey" PRIMARY KEY ("userId","postId")
);

-- CreateTable
CREATE TABLE "VoiceReport" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "targetKey" TEXT NOT NULL,
    "postId" TEXT,
    "answerId" TEXT,
    "reason" TEXT NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VoiceReport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VoiceSignature" (
    "id" TEXT NOT NULL,
    "postId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "sector" TEXT NOT NULL,
    "signedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VoiceSignature_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VoiceProfile" (
    "userId" TEXT NOT NULL,
    "trusted" BOOLEAN NOT NULL DEFAULT false,
    "leaderboard" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VoiceProfile_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "ImpactCreditLedger" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "credits" INTEGER NOT NULL,
    "reason" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ImpactCreditLedger_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "VoicePost_ref_key" ON "VoicePost"("ref");

-- CreateIndex
CREATE INDEX "VoicePost_status_type_createdAt_idx" ON "VoicePost"("status", "type", "createdAt");

-- CreateIndex
CREATE INDEX "VoicePost_authorId_idx" ON "VoicePost"("authorId");

-- CreateIndex
CREATE INDEX "VoiceAnswer_postId_createdAt_idx" ON "VoiceAnswer"("postId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "VoiceReport_userId_targetKey_key" ON "VoiceReport"("userId", "targetKey");

-- CreateIndex
CREATE UNIQUE INDEX "VoiceSignature_postId_userId_key" ON "VoiceSignature"("postId", "userId");

-- CreateIndex
CREATE INDEX "ImpactCreditLedger_userId_idx" ON "ImpactCreditLedger"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "ImpactCreditLedger_reason_sourceId_userId_key" ON "ImpactCreditLedger"("reason", "sourceId", "userId");

-- AddForeignKey
ALTER TABLE "VoicePost" ADD CONSTRAINT "VoicePost_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VoiceAnswer" ADD CONSTRAINT "VoiceAnswer_postId_fkey" FOREIGN KEY ("postId") REFERENCES "VoicePost"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VoiceAnswer" ADD CONSTRAINT "VoiceAnswer_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VoiceHelpful" ADD CONSTRAINT "VoiceHelpful_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VoiceHelpful" ADD CONSTRAINT "VoiceHelpful_answerId_fkey" FOREIGN KEY ("answerId") REFERENCES "VoiceAnswer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VoiceSave" ADD CONSTRAINT "VoiceSave_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VoiceSave" ADD CONSTRAINT "VoiceSave_postId_fkey" FOREIGN KEY ("postId") REFERENCES "VoicePost"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VoiceReport" ADD CONSTRAINT "VoiceReport_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VoiceReport" ADD CONSTRAINT "VoiceReport_postId_fkey" FOREIGN KEY ("postId") REFERENCES "VoicePost"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VoiceReport" ADD CONSTRAINT "VoiceReport_answerId_fkey" FOREIGN KEY ("answerId") REFERENCES "VoiceAnswer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VoiceSignature" ADD CONSTRAINT "VoiceSignature_postId_fkey" FOREIGN KEY ("postId") REFERENCES "VoicePost"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VoiceSignature" ADD CONSTRAINT "VoiceSignature_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VoiceProfile" ADD CONSTRAINT "VoiceProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ImpactCreditLedger" ADD CONSTRAINT "ImpactCreditLedger_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Reference numbers start at 1000 so they read like #BC-VOICE-1000.
ALTER SEQUENCE "VoicePost_ref_seq" RESTART WITH 1000;
