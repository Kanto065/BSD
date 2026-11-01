-- AlterTable
ALTER TABLE "VoicePost" ADD COLUMN     "challengeHash" TEXT,
ADD COLUMN     "challengeQuestion" TEXT,
ADD COLUMN     "draftFor" TEXT,
ADD COLUMN     "helpKind" TEXT;

-- CreateTable
CREATE TABLE "VoiceClaim" (
    "id" TEXT NOT NULL,
    "postId" TEXT NOT NULL,
    "claimerId" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "unlocked" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VoiceClaim_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VoiceClaimMessage" (
    "id" TEXT NOT NULL,
    "claimId" TEXT NOT NULL,
    "senderId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VoiceClaimMessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VoiceSupport" (
    "postId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VoiceSupport_pkey" PRIMARY KEY ("postId","userId")
);

-- CreateTable
CREATE TABLE "VoiceAlert" (
    "id" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "sector" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "activeUntil" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VoiceAlert_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "VoiceClaim_postId_claimerId_key" ON "VoiceClaim"("postId", "claimerId");

-- CreateIndex
CREATE INDEX "VoiceClaimMessage_claimId_createdAt_idx" ON "VoiceClaimMessage"("claimId", "createdAt");

-- CreateIndex
CREATE INDEX "VoiceAlert_sector_createdAt_idx" ON "VoiceAlert"("sector", "createdAt");

-- AddForeignKey
ALTER TABLE "VoiceClaim" ADD CONSTRAINT "VoiceClaim_postId_fkey" FOREIGN KEY ("postId") REFERENCES "VoicePost"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VoiceClaim" ADD CONSTRAINT "VoiceClaim_claimerId_fkey" FOREIGN KEY ("claimerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VoiceClaimMessage" ADD CONSTRAINT "VoiceClaimMessage_claimId_fkey" FOREIGN KEY ("claimId") REFERENCES "VoiceClaim"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VoiceClaimMessage" ADD CONSTRAINT "VoiceClaimMessage_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VoiceSupport" ADD CONSTRAINT "VoiceSupport_postId_fkey" FOREIGN KEY ("postId") REFERENCES "VoicePost"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VoiceSupport" ADD CONSTRAINT "VoiceSupport_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

