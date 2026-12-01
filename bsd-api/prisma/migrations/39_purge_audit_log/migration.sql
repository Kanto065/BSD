-- CreateTable
CREATE TABLE "gdpr_purge_audit_logs" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "status" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "gdpr_purge_audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "gdpr_purge_audit_logs_createdAt_idx" ON "gdpr_purge_audit_logs"("createdAt");
