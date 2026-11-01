-- CreateTable
CREATE TABLE "JobCv" (
    "userId" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "JobCv_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "JobVault" (
    "userId" TEXT NOT NULL,
    "niCipher" BYTEA,
    "niIv" BYTEA,
    "niTag" BYTEA,
    "niHint" TEXT,
    "shareCipher" BYTEA,
    "shareIv" BYTEA,
    "shareTag" BYTEA,
    "shareExpiresAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "JobVault_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "JobCover" (
    "id" TEXT NOT NULL,
    "employerId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "note" TEXT NOT NULL,
    "payPence" INTEGER NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "postcodeDistrict" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JobCover_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JobCoverApply" (
    "coverId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JobCoverApply_pkey" PRIMARY KEY ("coverId","userId")
);

-- CreateIndex
CREATE INDEX "JobVault_shareExpiresAt_idx" ON "JobVault"("shareExpiresAt");

-- CreateIndex
CREATE INDEX "JobCover_status_expiresAt_idx" ON "JobCover"("status", "expiresAt");

-- AddForeignKey
ALTER TABLE "JobCv" ADD CONSTRAINT "JobCv_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JobVault" ADD CONSTRAINT "JobVault_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JobCover" ADD CONSTRAINT "JobCover_employerId_fkey" FOREIGN KEY ("employerId") REFERENCES "EmployerProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JobCoverApply" ADD CONSTRAINT "JobCoverApply_coverId_fkey" FOREIGN KEY ("coverId") REFERENCES "JobCover"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JobCoverApply" ADD CONSTRAINT "JobCoverApply_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

