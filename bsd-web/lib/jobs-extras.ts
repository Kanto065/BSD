// Jobs extras (MOD-006): CV builder helpers, cover letter template and wording. No model is used anywhere here.
// CLIENT-REVIEW: all wording below is ours. The document calls these "AI" tools, we build plain templates instead.

import { SITES } from "@/lib/site";

export type CvExperience = { role: string; employer: string; from: string; to: string; bullets: string[] };
export type CvEducation = { course: string; place: string; year: string };
export type Cv = {
  fullName: string; email: string; phone: string; area: string; summary: string; skills: string[]; languages: string[];
  experience: CvExperience[]; education: CvEducation[]; includeVolunteering: boolean;
};

export const emptyCv = (): Cv => ({ fullName: "", email: "", phone: "", area: "", summary: "", skills: [], languages: [], experience: [], education: [], includeVolunteering: false });

export const CV_COPY = {
  title: "UK ATS CV Builder",
  steps: ["Basic Details (No Photo/Age)", "Skills & Work History", "1-Click PDF CV"],
  pdfNote: "Choose Print, then Save as PDF. The CV is plain text on a white page so employer software can read it.",
  noPhoto: "UK CVs do not need a photo, age, marital status or nationality. We leave them out on purpose.",
} as const;

/** One item per line to a clean list. Empty lines are dropped. */
export const lines = (s: string): string[] => s.split("\n").map((x) => x.trim()).filter(Boolean);

/** The plain text version of the CV, used for the print view and for copying. */
export type VolunteerProof = { badges: string[]; references: { code: string; tier: string }[] };
export function cvText(c: Cv, volunteerHours = 0, proof: VolunteerProof = { badges: [], references: [] }): string {
  const out: string[] = [c.fullName.toUpperCase(), [c.area, c.email, c.phone].filter(Boolean).join(" | ")];
  if (c.summary) out.push("", "PROFILE", c.summary);
  if (c.skills.length) out.push("", "SKILLS", c.skills.join(", "));
  if (c.experience.length) {
    out.push("", "EXPERIENCE");
    for (const e of c.experience) {
      out.push(`${e.role}, ${e.employer} (${[e.from, e.to].filter(Boolean).join(" to ")})`);
      for (const b of e.bullets) out.push(`- ${b}`);
    }
  }
  if (c.includeVolunteering && volunteerHours > 0) {
    out.push("", "VOLUNTEERING", `${volunteerHours} verified community volunteering hours with BayConnect.`);
    if (proof.badges.length) out.push(`Badges: ${proof.badges.join(", ")}`);
    for (const r of proof.references) out.push(`${r.tier.charAt(0)}${r.tier.slice(1).toLowerCase()} reference ${r.code}, check it at ${SITES.hub.origin}/verify/${r.code}`);
  }
  if (c.education.length) out.push("", "EDUCATION", ...c.education.map((e) => `${e.course}, ${e.place}${e.year ? ` (${e.year})` : ""}`));
  if (c.languages.length) out.push("", "LANGUAGES", c.languages.join(", "));
  return out.join("\n");
}

export type LetterInput = { name: string; role: string; company: string; why: string; strengths: string; availability: string };

export function letterErrors(i: LetterInput): Record<string, string> {
  const e: Record<string, string> = {};
  if (i.name.trim().length < 2) e.name = "Enter your name.";
  if (i.role.trim().length < 2) e.role = "Enter the job title.";
  if (i.company.trim().length < 2) e.company = "Enter the company.";
  return e;
}

/** A short, plain cover letter from the member's own words. */
export function coverLetter(i: LetterInput): string {
  const strengths = lines(i.strengths);
  return [
    `Dear Hiring Manager at ${i.company},`,
    "",
    `I am writing to apply for the ${i.role} position.${i.why.trim() ? ` ${i.why.trim()}` : ""}`,
    strengths.length ? `\nMy main strengths for this role are:\n${strengths.map((s) => `- ${s}`).join("\n")}` : "",
    i.availability.trim() ? `\nAvailability: ${i.availability.trim()}` : "",
    "",
    "Thank you for your time. I would be glad to talk about the role.",
    "",
    "Yours sincerely,",
    i.name,
  ].filter((x, idx, arr) => !(x === "" && arr[idx - 1] === "")).join("\n");
}

export const VAULT_COPY = {
  title: "Right to Work Vault",
  note: "Your National Insurance number and Home Office share code are encrypted. The share code is wiped automatically 24 hours after you save it. BayConnect does not check or verify them.",
  // CLIENT-REVIEW: the document talks about a Central SSO vault; this module keeps its own.
} as const;

export const COVER_COPY = {
  title: "Emergency Shift Cover & Community Micro-Gigs",
  tagline: "Need urgent shift cover at your store or looking for flexible short-term emergency work in South Wales?",
  locked: "UKVI Weekly Hour Limit Reached",
  badges: ["Central SSO Verified Profiles", "Right to Work Share Code Ready", "NMW Protected", "Manager Approval / Instant Cover Ready"],
  urgent: "URGENT COVER - Open to All Verified Local Talent",
  managerQuestion: "Has your store manager approved this swap?",
  managerYes: "Yes, Manager Approved",
} as const;
