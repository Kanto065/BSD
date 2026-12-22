-- AlterTable
ALTER TABLE "Business" ADD COLUMN     "amenities" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "facebook" TEXT,
ADD COLUMN     "instagram" TEXT,
ADD COLUMN     "parentId" TEXT,
ADD COLUMN     "paymentMethods" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "tiktok" TEXT;

-- CreateIndex
CREATE INDEX "Business_parentId_idx" ON "Business"("parentId");

-- AddForeignKey
ALTER TABLE "Business" ADD CONSTRAINT "Business_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Business"("id") ON DELETE SET NULL ON UPDATE CASCADE;

