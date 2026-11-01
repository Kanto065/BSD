// Pure rules for the Community Care extras: the delivery pin window, the gratitude badge and the delivery credit.

export const DELIVERY_CREDITS = 50; // CLIENT-REVIEW: half an hour of volunteering per delivery, for the reference letter
export type Recipient = "STUDENT" | "FAMILY" | "NEWCOMER" | "SPONSOR";

const LABEL: Record<Recipient, string> = { STUDENT: "Student", FAMILY: "Resident Family", NEWCOMER: "Newcomer Household", SPONSOR: "Community Member" };

/** "Student in SA1": a coarse badge, never a name. */
export const gratitudeBadge = (r: Recipient, sector: string) => `${LABEL[r]} in ${sector.toUpperCase()}`;

/**
 * The map pin is shown only during the delivery window, and never after its own expiry
 * (15 minutes after Mark as Delivered, or the window end when it was never delivered).
 */
export function pinVisible(j: { windowStart: Date | null; windowEnd: Date | null; pinExpiresAt: Date | null; status: string }, now = new Date()): boolean {
  if (j.status === "CANCELLED") return false;
  if (j.pinExpiresAt && now >= j.pinExpiresAt) return false;
  if (!j.windowStart || !j.windowEnd) return false;
  return now >= j.windowStart && now <= j.windowEnd || (j.status === "DELIVERED" && !!j.pinExpiresAt && now < j.pinExpiresAt);
}

export const CARE_CATEGORY_LIST = ["RAMADAN_IFTAR", "EID_FESTIVITY", "STUDENT_EXAM", "WINTER_WARMTH", "NEWCOMER_KITCHEN", "FAMILY_SCHOOL"] as const;
