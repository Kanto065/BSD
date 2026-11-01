-- CreateEnum
CREATE TYPE "JobTrack" AS ENUM ('STUDENT_PART_TIME', 'FULL_TIME', 'GRADUATE', 'VOLUNTEER_GIG');

-- CreateEnum
CREATE TYPE "JobStatus" AS ENUM ('ACTIVE', 'CLOSED', 'REMOVED');

-- CreateEnum
CREATE TYPE "EmployerBadge" AS ENUM ('NONE', 'COMMUNITY_VERIFIED', 'BSD_VERIFIED', 'TRUSTED', 'PRIVILEGE_PARTNER');

-- CreateEnum
CREATE TYPE "ApplicationStatus" AS ENUM ('SENT', 'VIEWED', 'SHORTLISTED', 'REJECTED', 'HIRED');

-- CreateEnum
CREATE TYPE "HourSource" AS ENUM ('SELF', 'VOLUNTEER');

-- CreateTable
CREATE TABLE "EmployerProfile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "businessName" TEXT NOT NULL,
    "whatsapp" TEXT NOT NULL,
    "postcode" TEXT NOT NULL,
    "postcodeDistrict" TEXT NOT NULL,
    "badge" "EmployerBadge" NOT NULL DEFAULT 'NONE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EmployerProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Job" (
    "id" TEXT NOT NULL,
    "employerId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "track" "JobTrack" NOT NULL,
    "category" TEXT NOT NULL,
    "payPence" INTEGER NOT NULL,
    "ageBand" TEXT NOT NULL,
    "hoursPerWeek" DOUBLE PRECISION NOT NULL,
    "shiftText" TEXT NOT NULL,
    "postcode" TEXT NOT NULL,
    "postcodeDistrict" TEXT NOT NULL,
    "visaSafe" BOOLEAN NOT NULL,
    "status" "JobStatus" NOT NULL DEFAULT 'ACTIVE',
    "removalReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Job_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JobApplication" (
    "id" TEXT NOT NULL,
    "jobId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "status" "ApplicationStatus" NOT NULL DEFAULT 'SENT',
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "respondedAt" TIMESTAMP(3),

    CONSTRAINT "JobApplication_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JobSave" (
    "userId" TEXT NOT NULL,
    "jobId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JobSave_pkey" PRIMARY KEY ("userId","jobId")
);

-- CreateTable
CREATE TABLE "WorkHourLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "workedAt" TIMESTAMP(3) NOT NULL,
    "hours" DOUBLE PRECISION NOT NULL,
    "source" "HourSource" NOT NULL DEFAULT 'SELF',
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WorkHourLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TermPeriod" (
    "id" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "startsOn" DATE NOT NULL,
    "endsOn" DATE NOT NULL,

    CONSTRAINT "TermPeriod_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TrainingCourse" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "eligibility" TEXT,
    "category" TEXT NOT NULL,
    "applyUrl" TEXT NOT NULL,
    "open" BOOLEAN NOT NULL DEFAULT true,
    "published" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TrainingCourse_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "EmployerProfile_userId_key" ON "EmployerProfile"("userId");

-- CreateIndex
CREATE INDEX "Job_status_track_createdAt_idx" ON "Job"("status", "track", "createdAt");

-- CreateIndex
CREATE INDEX "Job_postcodeDistrict_idx" ON "Job"("postcodeDistrict");

-- CreateIndex
CREATE INDEX "Job_employerId_idx" ON "Job"("employerId");

-- CreateIndex
CREATE INDEX "JobApplication_userId_idx" ON "JobApplication"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "JobApplication_jobId_userId_key" ON "JobApplication"("jobId", "userId");

-- CreateIndex
CREATE INDEX "WorkHourLog_userId_workedAt_idx" ON "WorkHourLog"("userId", "workedAt");

-- AddForeignKey
ALTER TABLE "EmployerProfile" ADD CONSTRAINT "EmployerProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Job" ADD CONSTRAINT "Job_employerId_fkey" FOREIGN KEY ("employerId") REFERENCES "EmployerProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JobApplication" ADD CONSTRAINT "JobApplication_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "Job"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JobApplication" ADD CONSTRAINT "JobApplication_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JobSave" ADD CONSTRAINT "JobSave_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JobSave" ADD CONSTRAINT "JobSave_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "Job"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkHourLog" ADD CONSTRAINT "WorkHourLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Seed the National Minimum Wage rates. CLIENT-REVIEW placeholder: these are the rates published for April 2026 as we
-- understand them, NOT the client's figure (the document's 11.44 is out of date). The team must confirm them under
-- Admin, Jobs, Minimum wage before launch. Job posts are checked against this row only, no rate is hard-coded.
INSERT INTO "SiteSetting" ("key", "value", "updatedAt")
VALUES (
  'nmw',
  '{"rates":[
    {"band":"21_PLUS","label":"21 and over (CLIENT-REVIEW placeholder)","minAge":21,"maxAge":null,"pence":1271,"effectiveFrom":"2026-04-01"},
    {"band":"18_20","label":"18 to 20 (CLIENT-REVIEW placeholder)","minAge":18,"maxAge":20,"pence":1085,"effectiveFrom":"2026-04-01"},
    {"band":"UNDER_18","label":"Under 18 (CLIENT-REVIEW placeholder)","minAge":0,"maxAge":17,"pence":800,"effectiveFrom":"2026-04-01"},
    {"band":"APPRENTICE","label":"Apprentice (CLIENT-REVIEW placeholder)","minAge":null,"maxAge":null,"pence":800,"effectiveFrom":"2026-04-01"}
  ]}'::jsonb,
  CURRENT_TIMESTAMP
)
ON CONFLICT ("key") DO NOTHING;
