import { randomInt } from "node:crypto";
import { AMBER_HOURS, LOCK_HOURS } from "./ukvi.js";

// MOD-011 Impact: the rules that need no database.

export const TIERS = [
  { tier: "BRONZE", hours: 10, label: "Bronze", doc: "Basic Volunteer Service Certificate" },
  { tier: "SILVER", hours: 25, label: "Silver", doc: "Detailed Career Skill Transcript & Digital Badge" },
  { tier: "GOLD", hours: 50, label: "Gold", doc: "Official UK Reference Letter" },
] as const;
export type Tier = (typeof TIERS)[number]["tier"];

export const MAX_LOG_MINUTES = 720; // one log never counts for more than 12 hours
export const MIN_CHECKOUT_MINUTES = 5;
export const MAX_OPEN_TASKS = 5;
export const MONTH_TOP = 3;

/** Every tier the approved minutes have reached (10h, 25h, 50h). */
export const tiersEarned = (minutes: number): Tier[] => TIERS.filter((t) => minutes >= t.hours * 60).map((t) => t.tier);
export const topTier = (minutes: number): Tier | null => tiersEarned(minutes).at(-1) ?? null;
export const hoursOf = (minutes: number) => Math.round((minutes / 60) * 10) / 10;

/** Minutes to the next tier, or null at Gold. */
export function nextTier(minutes: number): { tier: Tier; remainingMinutes: number } | null {
  const t = TIERS.find((x) => minutes < x.hours * 60);
  return t ? { tier: t.tier, remainingMinutes: t.hours * 60 - minutes } : null;
}

export const referenceCode = (now = new Date()) => `BC-VOL-${now.getUTCFullYear()}-${randomInt(1000, 10000)}`;

/** "Md Alamgir Hossain" becomes "M. A. H." so the public verify page never shows a name. */
export const initials = (name: string) =>
  name.trim().split(/\s+/).filter(Boolean).slice(0, 4).map((p) => p[0]!.toUpperCase() + ".").join(" ") || "-";

// The names are the client's (leaderboard sample rows). CLIENT-REVIEW: which role earns which badge, and "Digital Volunteer", are ours.
const ROLE_BADGE: Record<string, string> = { dropin: "Field Captain", survey: "Data Verifier", mentor: "Welcome Mentor", logistics: "Care Driver", care: "Hadiya Dispatcher", digital: "Digital Volunteer" };
/** Role badges for the kinds of task a volunteer has approved hours in. */
export const badgesFor = (roles: Iterable<string>): string[] => [...new Set(roles)].flatMap((r) => ROLE_BADGE[r] ?? []).sort();

export const GEOFENCE_METRES = 200; // CLIENT-REVIEW: the document gives no radius
/** Metres between two points on the ground. */
export function metresBetween(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const r = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lng - a.lng) * r) / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.sqrt(h));
}

export type GuardStatus = "SAFE" | "AMBER" | "LOCKED";

/** Part-time work (Jobs hub) plus approved field volunteering in one London week. Applies to students only. */
export function guardStatus(tracked: boolean, jobHours: number, volunteerHours: number): { status: GuardStatus; hours: number } {
  const hours = Math.round((jobHours + volunteerHours) * 100) / 100;
  const status: GuardStatus = tracked && hours >= LOCK_HOURS ? "LOCKED" : tracked && hours >= AMBER_HOURS ? "AMBER" : "SAFE";
  return { status, hours };
}

export const IMPACT_KEY = "impact";
export const DEFAULT_STARTER_CREDITS = 1; // CLIENT-REVIEW: the document does not say how a new member earns a first credit

/** Credits left to spend: the starter credit, plus hours given, minus hours received. */
export const creditBalance = (starter: number, given: number, received: number) => starter + given - received;

/** Postcode district number, SA1 -> 1. Null when it is not an SA district. */
export const saNumber = (zone: string): number | null => {
  const m = /^SA(\d{1,2})/i.exec(zone.trim());
  return m ? +m[1]! : null;
};
export function teamOf(zone: string): "SA1" | "SA8" | "SA14" | null {
  const n = saNumber(zone);
  if (n == null) return null;
  return n <= 7 ? "SA1" : n <= 13 ? "SA8" : n <= 34 ? "SA14" : null;
}
