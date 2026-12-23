import type { Prisma } from "@prisma/client";
import type { NotifyInput } from "../../common/notify.js";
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

/**
 * On delivery, gives the oldest confirmed pledge for this kind of pack that still has packs left to this request.
 * Returns who to tell and the client's text. The sponsor learns the ticket and the outward code, nothing else.
 */
export async function usePledge(tx: Prisma.TransactionClient, requestId: string): Promise<{ userId: string | null; note: NotifyInput } | null> {
  const r = await tx.careRequest.findUniqueOrThrow({ where: { id: requestId }, select: { ticketNo: true, sector: true, category: true, sponsorshipId: true } });
  if (r.sponsorshipId) return null; // already told
  const open = await tx.careSponsorship.findMany({ where: { confirmed: true, pack: { category: r.category } }, orderBy: { confirmedAt: "asc" }, select: { id: true, userId: true, quantity: true, _count: { select: { requests: true } } } });
  const used = open.find((s) => s._count.requests < s.quantity);
  if (!used) return null;
  await tx.careRequest.update({ where: { id: requestId }, data: { sponsorshipId: used.id } });
  return { userId: used.userId, note: { group: "CARE_SOS", title: "Your sponsored pack was delivered", body: `Your sponsored Hadiya Pack #HD-${r.ticketNo} was safely delivered in ${r.sector.split(" ")[0]} Zone.`, href: "/care/sponsor" } };
}
