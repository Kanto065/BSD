import type { Prisma, PrismaClient } from "@prisma/client";
import { currentRates, parseRates, NMW_KEY, type NmwRate } from "../../common/nmw.js";
import { isFastResponder } from "../../common/employer-sla.js";
import { londonWeek, weekStatus, type WeekStatus } from "../../common/ukvi.js";

// Shared by the member routes and the admin routes of the Jobs hub (MOD-006).

export const TRACKS = ["STUDENT_PART_TIME", "FULL_TIME", "GRADUATE", "VOLUNTEER_GIG"] as const;
export const CATEGORIES = ["retail-dining", "delivery-driver", "care-healthcare", "trades", "other"] as const;
export const TRAINING_CATEGORIES = ["esol", "care", "digital", "driving", "other"] as const;
export const BADGES = ["NONE", "COMMUNITY_VERIFIED", "BSD_VERIFIED", "TRUSTED", "PRIVILEGE_PARTNER"] as const;
export const JOB_DAYS = 30;
export const MAX_ACTIVE_JOBS = 20;
export const HIRING_NOW_DAYS = 7; // "Hiring Now" means posted in the last 7 days
export const DAY = 24 * 60 * 60_000;

export async function readRates(db: Pick<PrismaClient, "siteSetting">): Promise<NmwRate[]> {
  const row = await db.siteSetting.findUnique({ where: { key: NMW_KEY } });
  return parseRates(row?.value);
}

export async function readTerms(db: Pick<PrismaClient, "termPeriod">) {
  const rows = await db.termPeriod.findMany({ orderBy: { startsOn: "asc" } });
  return rows.map((t) => ({ startsOn: t.startsOn.toISOString().slice(0, 10), endsOn: t.endsOn.toISOString().slice(0, 10) }));
}

/** The member's UKVI week. The 17 and 19.5 hour rules apply only to a STUDENT badge. */
export async function memberWeek(db: PrismaClient, userId: string, now = new Date()): Promise<WeekStatus> {
  const week = londonWeek(now);
  const [badge, terms, entries] = await Promise.all([
    db.userBadge.findUnique({ where: { userId_badge: { userId, badge: "STUDENT" } }, select: { badge: true } }),
    readTerms(db),
    db.workHourLog.findMany({ where: { userId, workedAt: { gte: week.start, lt: week.end } }, select: { workedAt: true, hours: true } }),
  ]);
  return weekStatus({ now, entries, terms, isStudent: !!badge });
}

export const jobListSelect = {
  id: true, title: true, track: true, category: true, payPence: true, hoursPerWeek: true, shiftText: true, postcodeDistrict: true,
  visaSafe: true, createdAt: true, expiresAt: true,
  employer: { select: { id: true, businessName: true, badge: true } },
} satisfies Prisma.JobSelect;
type JobRow = Prisma.JobGetPayload<{ select: typeof jobListSelect }>;

export const liveWhere = (now = new Date()): Prisma.JobWhereInput => ({ status: "ACTIVE", expiresAt: { gt: now } });

/** Employer ids (from these rows) that currently qualify as Fast Responder. */
export async function fastResponders(db: PrismaClient, employerIds: string[], now = new Date()): Promise<Set<string>> {
  if (employerIds.length === 0) return new Set();
  // ponytail: reads every application of the employers on the page. Fine at community scale; aggregate in SQL if it grows.
  const apps = await db.jobApplication.findMany({
    where: { job: { employerId: { in: employerIds } } },
    select: { createdAt: true, respondedAt: true, job: { select: { employerId: true } } },
  });
  const by = new Map<string, { createdAt: Date; respondedAt: Date | null }[]>();
  for (const a of apps) by.set(a.job.employerId, [...(by.get(a.job.employerId) ?? []), a]);
  return new Set(employerIds.filter((id) => isFastResponder(by.get(id) ?? [], now)));
}

export function toJobItem(j: JobRow, fast: Set<string>) {
  return {
    id: j.id, title: j.title, track: j.track, category: j.category, payPence: j.payPence, hoursPerWeek: j.hoursPerWeek, shiftText: j.shiftText,
    postcodeDistrict: j.postcodeDistrict, visaSafe: j.visaSafe, createdAt: j.createdAt,
    employer: { name: j.employer.businessName, badge: j.employer.badge, fastResponder: fast.has(j.employer.id) },
  };
}

export { currentRates };
