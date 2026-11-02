-- CreateEnum
CREATE TYPE "PortalExtraKind" AS ENUM ('HOST_MEAL', 'ARRIVAL_BUDDY');

-- CreateTable
CREATE TABLE "PortalExtraRequest" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "kind" "PortalExtraKind" NOT NULL,
    "area" TEXT NOT NULL,
    "arrivalMonth" TEXT,
    "language" TEXT,
    "note" TEXT,
    "status" "PortalRequestStatus" NOT NULL DEFAULT 'NEW',
    "adminNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PortalExtraRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PortalExtraRequest_kind_status_createdAt_idx" ON "PortalExtraRequest"("kind", "status", "createdAt");

-- CreateIndex
CREATE INDEX "PortalExtraRequest_userId_idx" ON "PortalExtraRequest"("userId");

-- AddForeignKey
ALTER TABLE "PortalExtraRequest" ADD CONSTRAINT "PortalExtraRequest_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

