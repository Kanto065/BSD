-- AlterTable
ALTER TABLE "EmployerProfile" ADD COLUMN     "staffCode" TEXT;

-- AlterTable
ALTER TABLE "VoicePost" ADD COLUMN     "viewCount" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "JobCover" ADD COLUMN     "hours" DOUBLE PRECISION,
ADD COLUMN     "rightToWork" BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE "JobCoverSave" (
    "coverId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JobCoverSave_pkey" PRIMARY KEY ("coverId","userId")
);

-- CreateTable
CREATE TABLE "JobStaff" (
    "employerId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JobStaff_pkey" PRIMARY KEY ("employerId","userId")
);

-- CreateTable
CREATE TABLE "JobSwap" (
    "id" TEXT NOT NULL,
    "employerId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "shiftAt" TIMESTAMP(3) NOT NULL,
    "shiftText" TEXT NOT NULL,
    "wish" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JobSwap_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JobChat" (
    "id" TEXT NOT NULL,
    "coverId" TEXT,
    "swapId" TEXT,
    "memberId" TEXT NOT NULL,
    "offeredAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JobChat_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JobChatMessage" (
    "id" TEXT NOT NULL,
    "chatId" TEXT NOT NULL,
    "senderId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JobChatMessage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "JobStaff_userId_idx" ON "JobStaff"("userId");

-- CreateIndex
CREATE INDEX "JobSwap_employerId_status_shiftAt_idx" ON "JobSwap"("employerId", "status", "shiftAt");

-- CreateIndex
CREATE INDEX "JobChat_memberId_idx" ON "JobChat"("memberId");

-- CreateIndex
CREATE UNIQUE INDEX "JobChat_coverId_memberId_key" ON "JobChat"("coverId", "memberId");

-- CreateIndex
CREATE UNIQUE INDEX "JobChat_swapId_memberId_key" ON "JobChat"("swapId", "memberId");

-- CreateIndex
CREATE INDEX "JobChatMessage_chatId_createdAt_idx" ON "JobChatMessage"("chatId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "EmployerProfile_staffCode_key" ON "EmployerProfile"("staffCode");

-- AddForeignKey
ALTER TABLE "JobCoverSave" ADD CONSTRAINT "JobCoverSave_coverId_fkey" FOREIGN KEY ("coverId") REFERENCES "JobCover"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JobCoverSave" ADD CONSTRAINT "JobCoverSave_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JobStaff" ADD CONSTRAINT "JobStaff_employerId_fkey" FOREIGN KEY ("employerId") REFERENCES "EmployerProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JobStaff" ADD CONSTRAINT "JobStaff_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JobSwap" ADD CONSTRAINT "JobSwap_employerId_fkey" FOREIGN KEY ("employerId") REFERENCES "EmployerProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JobSwap" ADD CONSTRAINT "JobSwap_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JobChat" ADD CONSTRAINT "JobChat_coverId_fkey" FOREIGN KEY ("coverId") REFERENCES "JobCover"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JobChat" ADD CONSTRAINT "JobChat_swapId_fkey" FOREIGN KEY ("swapId") REFERENCES "JobSwap"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JobChat" ADD CONSTRAINT "JobChat_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JobChatMessage" ADD CONSTRAINT "JobChatMessage_chatId_fkey" FOREIGN KEY ("chatId") REFERENCES "JobChat"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JobChatMessage" ADD CONSTRAINT "JobChatMessage_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

