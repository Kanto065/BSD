-- AlterTable
ALTER TABLE "PrivilegeOffer" ADD COLUMN     "studentExtra" TEXT,
ADD COLUMN     "studentOnly" BOOLEAN NOT NULL DEFAULT false;

