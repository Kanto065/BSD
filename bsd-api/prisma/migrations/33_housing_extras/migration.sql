-- CreateTable
CREATE TABLE "HousingVault" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HousingVault_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HousingVaultPhoto" (
    "id" TEXT NOT NULL,
    "vaultId" TEXT NOT NULL,
    "room" TEXT NOT NULL,
    "note" TEXT,
    "key" TEXT NOT NULL,
    "sha256" TEXT NOT NULL,
    "width" INTEGER NOT NULL,
    "height" INTEGER NOT NULL,
    "takenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HousingVaultPhoto_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "HousingVault_userId_idx" ON "HousingVault"("userId");

-- CreateIndex
CREATE INDEX "HousingVaultPhoto_vaultId_takenAt_idx" ON "HousingVaultPhoto"("vaultId", "takenAt");

-- AddForeignKey
ALTER TABLE "HousingVault" ADD CONSTRAINT "HousingVault_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HousingVaultPhoto" ADD CONSTRAINT "HousingVaultPhoto_vaultId_fkey" FOREIGN KEY ("vaultId") REFERENCES "HousingVault"("id") ON DELETE CASCADE ON UPDATE CASCADE;

