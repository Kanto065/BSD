// Pure rules for the Jobs extras: the CV score, the NI number and share code formats, the share code lifetime.
// No database and no model: the "ATS score" is a plain completeness check.

import { z } from "zod";

export const SHARE_CODE_HOURS = 24; // CLIENT-REVIEW: the document says "24 hours post-verification"; we wipe 24 hours after saving
export const COVER_DAYS = 3;
export const MAX_ACTIVE_COVERS = 5;

// A UK National Insurance number: two letters, six digits, a final letter A to D. Spaces are ignored.
const NI = /^(?!BG|GB|KN|NK|NT|TN|ZZ)[A-CEGHJ-PR-TW-Z][A-CEGHJ-NPR-TW-Z]\d{6}[A-D]$/;
export const normaliseNi = (s: string) => s.toUpperCase().replace(/\s+/g, "");
export const isNi = (s: string) => NI.test(normaliseNi(s));

// A Home Office share code: nine characters, letters and digits, often shown as W12 345 678 or with dashes.
export const normaliseShareCode = (s: string) => s.toUpperCase().replace(/[\s-]+/g, "");
export const isShareCode = (s: string) => /^[A-Z0-9]{9}$/.test(normaliseShareCode(s));

export const shareExpiry = (now = new Date()) => new Date(now.getTime() + SHARE_CODE_HOURS * 3_600_000);

const line = z.string().trim().max(120);
export const cvSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your name.").max(100),
  email: z.string().trim().email("Enter a valid email.").max(200).or(z.literal("")).default(""),
  phone: z.string().trim().max(30).default(""),
  area: line.default(""), // town or postcode area, not a full address
  summary: z.string().trim().max(600).default(""),
  skills: z.array(line).max(20).default([]),
  languages: z.array(line).max(10).default([]),
  experience: z.array(z.object({ role: line, employer: line, from: line, to: line, bullets: z.array(z.string().trim().max(200)).max(6).default([]) }).strict()).max(8).default([]),
  education: z.array(z.object({ course: line, place: line, year: line }).strict()).max(6).default([]),
  includeVolunteering: z.boolean().default(false),
}).strict();
export type CvData = z.infer<typeof cvSchema>;

/** Completeness score from 0 to 100. Weights add up to 100. Rule based, it is not a model and not a promise about any employer system. */
export function cvScore(c: CvData): { score: number; tips: string[] } {
  const tips: string[] = [];
  let score = 0;
  const add = (ok: boolean, pts: number, tip: string) => (ok ? (score += pts) : tips.push(tip));
  add(c.fullName.length >= 2, 10, "Add your name.");
  add(/.+@.+\..+/.test(c.email) || c.phone.length >= 7, 15, "Add an email or phone number.");
  add(c.area.length > 0, 5, "Add your town or postcode area.");
  add(c.summary.length >= 60, 15, "Write a short summary of at least 60 characters.");
  add(c.skills.length >= 3, 15, "List at least 3 skills.");
  add(c.experience.some((e) => e.role && e.employer), 20, "Add a job, placement or volunteering role.");
  add(c.experience.some((e) => e.bullets.length >= 2), 10, "Add two short bullet points to one role.");
  add(c.education.length > 0 || c.languages.length > 0, 10, "Add your education or languages.");
  return { score, tips };
}
