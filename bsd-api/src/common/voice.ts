// Pure rules for Community Voice (MOD-007). No database here, so every threshold is unit tested on its own.
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

export const VOICE_CATEGORIES = [
  "HOUSING", "JOBS", "STUDENT_LIFE", "TRAVEL", "HEALTH_GP", "FAMILY_SCHOOLS", "FAITH_COMMUNITY", "EVENTS", "LOCAL_ADVICE", "COMMUNITY_FEEDBACK",
] as const;
export type VoiceCategoryKey = (typeof VOICE_CATEGORIES)[number];

// Labels from Section 4 of the master document, without the emoji.
export const CATEGORY_LABEL: Record<VoiceCategoryKey, string> = {
  HOUSING: "Housing",
  JOBS: "Jobs",
  STUDENT_LIFE: "Student Life",
  TRAVEL: "Travel",
  HEALTH_GP: "Health & GP",
  FAMILY_SCHOOLS: "Family & Schools",
  FAITH_COMMUNITY: "Faith & Community",
  EVENTS: "Events",
  LOCAL_ADVICE: "Local Advice",
  COMMUNITY_FEEDBACK: "Community Feedback",
};

export const POST_TYPES_MEMBER = ["QUESTION", "HELP", "LOST", "FOUND", "IDEA"] as const;

export const REPORTS_TO_HIDE = 3;
export const BEST_SOLUTION_CREDITS = 50;
export const CREDITS_PER_HOUR = 100;
export const FIRST_POSTS_HELD = 2;
export const PETITION_DAYS = 30; // CLIENT-REVIEW: the document shows "14 Days Remaining" but gives no rule
export const REPORT_REASONS = ["Misinformation", "Inappropriate content", "Spam or advert", "Personal details shared", "Other"] as const;

export const creditsToHours = (credits: number) => Math.round((credits / CREDITS_PER_HOUR) * 10) / 10;

/** Q&A and help posts from a new member are held for the first two posts. Lost, found and petitions always wait for an admin. */
export function initialStatus(type: string, earlierPosts: number): "PENDING" | "ACTIVE" {
  if (type === "LOST" || type === "FOUND" || type === "PETITION" || type === "IDEA") return "PENDING";
  return earlierPosts < FIRST_POSTS_HELD ? "PENDING" : "ACTIVE";
}

/** A lost or found identity document (BRP, passport, visa card) is urgent, see Section 14. */
export const isLostDocument = (text: string) => /\b(brp|passport|evisa|visa card|residence permit|driving licen[cs]e)\b/i.test(text);

export type Banner = { key: "housing" | "jobs"; text: string; href: string };

/** Smart banners from Section 5B. Plain keyword rules, no model. */
export function bannersFor(text: string): Banner[] {
  const out: Banner[] = [];
  if (/\b(landlord|deposit)\b/i.test(text)) out.push({ key: "housing", text: "Link Move-In Photo Vault Proof (Housing Shield)", href: "/housing" });
  if (/\b(visa|student hours)\b/i.test(text)) out.push({ key: "jobs", text: "Term-Time 20h Work Limit Notice (Jobs Hub)", href: "/jobs" });
  return out;
}

export const MILESTONES = [
  { at: 100, label: "Featured on the Voice Hub Spotlight Ribbon" },
  { at: 500, label: "Eligible for formal submission to the local council" },
  { at: 1000, label: "BayConnect CIC may issue a public briefing notice" },
] as const;

/** Where a petition stands. `next` is the next milestone (null past 1,000), progress is 0 to 100 towards it. */
export function petitionProgress(count: number) {
  const next = MILESTONES.find((m) => count < m.at) ?? null;
  const prev = [...MILESTONES].reverse().find((m) => count >= m.at)?.at ?? 0;
  return {
    count,
    next: next?.at ?? null,
    remaining: next ? next.at - count : 0,
    progress: next ? Math.floor(((count - prev) / (next.at - prev)) * 100) : 100,
    spotlight: count >= 100,
    eligibleForSubmission: count >= 500,
    briefing: count >= 1000,
  };
}

/** "Ariful Islam" becomes "Ariful I." so a public card never shows a full name. */
export function shortName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length < 2) return parts[0] ?? "Member";
  return `${parts[0]} ${parts[parts.length - 1]![0]!.toUpperCase()}.`;
}

export type BadgeInput = { studentVerified: boolean; volunteer: boolean; bestByCategory: Partial<Record<VoiceCategoryKey, number>>; topRank: boolean };

/** Contributor badges of Section 8, earned by rule. CLIENT-REVIEW: one Best Solution in the area earns its badge. */
export function badgesFor(i: BadgeInput): string[] {
  const best = (c: VoiceCategoryKey) => (i.bestByCategory[c] ?? 0) > 0;
  const any = Object.values(i.bestByCategory).some((n) => (n ?? 0) > 0);
  const out: string[] = [];
  if (i.studentVerified && any) out.push("Student Mentor");
  if (best("HOUSING")) out.push("Housing Contributor");
  if (best("JOBS")) out.push("Career Contributor");
  if (i.volunteer) out.push("Community Volunteer");
  if (best("FAITH_COMMUNITY")) out.push("Community Contributor");
  if (i.topRank) out.push("Top Contributor");
  return out;
}

export const excerpt = (s: string, n = 220) => (s.length <= n ? s : s.slice(0, n - 1).trimEnd() + "…");

export const refLabel = (ref: number) => `#BC-VOICE-${ref}`;

// ---- V4 lost and found: privacy rules. Rule based, no model. ----

export const MAX_CLAIM_ATTEMPTS = 5;

/** Personal numbers that must not appear in a public lost or found post: card numbers, BRP or passport numbers, phones, emails. */
export function sensitiveFindings(text: string): string[] {
  const out: string[] = [];
  if (/\b(?:\d[ -]?){13,19}\b/.test(text)) out.push("a bank card number");
  if (/\b[A-Z]{2}\d{7}\b/i.test(text) || /\b\d{9}\b/.test(text)) out.push("a BRP or passport number");
  if (/(?:\+44|\b0)\s?7\d{3}\s?\d{6}\b/.test(text)) out.push("a phone number");
  if (/[^\s@]+@[^\s@]+\.[^\s@]+/.test(text)) out.push("an email address");
  return out;
}

const normaliseAnswer = (a: string) => a.trim().toLowerCase().replace(/\s+/g, " ");
const digest = (salt: string, a: string) => createHash("sha256").update(`${salt}:${normaliseAnswer(a)}`).digest("hex");

/** Stores the finder's answer as "salt$hash". Case and extra spaces do not matter when it is checked. */
export function hashChallenge(answer: string): string {
  const salt = randomBytes(8).toString("hex");
  return `${salt}$${digest(salt, answer)}`;
}

export function checkChallenge(stored: string, answer: string): boolean {
  const [salt, hash] = stored.split("$");
  if (!salt || !hash) return false;
  const a = Buffer.from(digest(salt, answer));
  const b = Buffer.from(hash);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Where a neighbourly help request points: Section 10B links. Plain keyword rules. */
export function helpLink(text: string): { label: string; href: string } | null {
  if (/\b(desk|sofa|furniture|bike|bicycle|second ?hand|chair|table|fridge)\b/i.test(text)) return { label: "Marketplace", href: "/market" };
  if (/\b(proofread|essay|tutor|homework|language practice)\b/i.test(text)) return { label: "Time-Bank", href: "/volunteer/skills" };
  return null;
}

export const IDEA_DRAFT_THRESHOLD = 100; // CLIENT-REVIEW: the document gives no number for "top voted"
export const DRAFT_TARGETS = ["EVENTS", "CARE", "IMPACT"] as const;
