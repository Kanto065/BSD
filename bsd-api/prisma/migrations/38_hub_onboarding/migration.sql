-- CreateEnum
CREATE TYPE "OnboardRole" AS ENUM ('STUDENT', 'NEWCOMER', 'RESIDENT');

-- CreateEnum
CREATE TYPE "OnboardNeed" AS ENUM ('HOUSING', 'JOBS', 'DEALS', 'SETTLEMENT');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "onboardNeed" "OnboardNeed",
ADD COLUMN     "onboardRole" "OnboardRole",
ADD COLUMN     "onboardSector" TEXT,
ADD COLUMN     "onboardedAt" TIMESTAMP(3);
