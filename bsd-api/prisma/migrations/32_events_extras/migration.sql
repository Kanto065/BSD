-- CreateTable
CREATE TABLE "EventVolunteerRole" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "details" TEXT,
    "slots" INTEGER NOT NULL,
    "minutes" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EventVolunteerRole_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EventVolunteerSignup" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "roleId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "checkedInAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EventVolunteerSignup_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EventHeritage" (
    "id" TEXT NOT NULL,
    "month" INTEGER NOT NULL,
    "day" INTEGER NOT NULL,
    "year" INTEGER,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EventHeritage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EventMemberVoice" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "sector" TEXT NOT NULL,
    "status" "GratitudeStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EventMemberVoice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EventMilestone" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "blurb" TEXT,
    "whenText" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "EventMilestone_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "EventVolunteerRole_eventId_idx" ON "EventVolunteerRole"("eventId");

-- CreateIndex
CREATE UNIQUE INDEX "EventVolunteerSignup_code_key" ON "EventVolunteerSignup"("code");

-- CreateIndex
CREATE INDEX "EventVolunteerSignup_userId_idx" ON "EventVolunteerSignup"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "EventVolunteerSignup_roleId_userId_key" ON "EventVolunteerSignup"("roleId", "userId");

-- CreateIndex
CREATE INDEX "EventHeritage_month_day_idx" ON "EventHeritage"("month", "day");

-- CreateIndex
CREATE INDEX "EventMemberVoice_status_createdAt_idx" ON "EventMemberVoice"("status", "createdAt");

-- AddForeignKey
ALTER TABLE "EventVolunteerRole" ADD CONSTRAINT "EventVolunteerRole_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventVolunteerSignup" ADD CONSTRAINT "EventVolunteerSignup_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "EventVolunteerRole"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventVolunteerSignup" ADD CONSTRAINT "EventVolunteerSignup_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventMemberVoice" ADD CONSTRAINT "EventMemberVoice_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Starter rows for the annual calendar (Section 8 of the client document). Dates are not given there, so an admin adds them.
INSERT INTO "EventMilestone" ("id", "title", "blurb", "whenText", "sortOrder") VALUES
  ('seed-milestone-1', 'Ramadan & Eid Gatherings', 'Iftar drives, Eid reunions and community prayers.', NULL, 1),
  ('seed-milestone-2', 'Boishakhi Mela & New Year', 'Bengali New Year celebrations and the community mela.', NULL, 2),
  ('seed-milestone-3', 'Welsh Cultural Week', 'Welsh heritage, language and music across South Wales.', NULL, 3),
  ('seed-milestone-4', 'Freshers & Student Welcome Weeks', 'Welcome events for new students at the start of term.', NULL, 4),
  ('seed-milestone-5', 'Annual Community Sports Day', 'Football, badminton and family sports for everyone.', NULL, 5),
  ('seed-milestone-6', 'BayConnect Volunteer Awards', 'Thanking the volunteers who keep the community running.', NULL, 6)
ON CONFLICT DO NOTHING;
