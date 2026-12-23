import { apiCall } from "@/lib/member-api";
import { SITES } from "@/lib/site";

// BayConnect Impact & Volunteer Hub (MOD-011) client: wording from the master document and typed API calls.
// CLIENT-REVIEW marks wording that is ours. Numbers on the pages are always real database counts.

export const COPY = {
  pill: "BAYCONNECT IMPACT & VOLUNTEER HUB | SA1–SA34",
  tagline: "Build Skills. Earn UK References. Transform Communities.",
  h1: "Transform Your Time into Verified UK Experience, References & Community Impact.",
  sub: "Volunteer flexibly, support local families, build verified UK career experience, and earn recognised reference letters across South Wales.",
  ecosystem: "One Account. One Verification. One Dashboard. Access Impact Hub, Directory, Pass, Housing, Jobs, and Care Services through a single BayConnect profile.",
  trust: ["100% Flexible", "UKVI Visa Safe", "No Mandatory Hours", "Free Official Reference Certificates"],
  ribbon: ["UKVI Visa Safe", "QR Spot Verified", "100% Flexible", "Free Platform"], // CLIENT-REVIEW: "DBS Checked Roles" left out until the DBS process is confirmed
  compliance: "Notice: All field assignments on BayConnect Impact Hub are strictly flexible volunteering carrying no contractual hours or mandatory shifts, keeping your student visa 100% compliant under UKVI rules.",
} as const;

export const PATHWAYS = [
  { icon: "", title: "Community Volunteering", text: "Local field events, surveys & drop-in support.", pathway: "COMMUNITY" },
  { icon: "", title: "Digital Volunteering", text: "Graphic design, translation, social media & research.", pathway: "DIGITAL" },
  { icon: "", title: "Care & Hadiya Logistics", text: "Discrete care pack delivery for families in need.", pathway: "CARE" },
  { icon: "", title: "Student Volunteering & Experience", text: "High-impact micro-tasks designed for university students.", pathway: "STUDENT" },
  { icon: "", title: "Career & References", text: "Direct pathways to earn 10h/25h/50h verified references.", href: "#references" },
  { icon: "", title: "Skill Exchange", text: "Trade skills 1-on-1 using Time Bank credits.", href: "/volunteer/skills" },
] as const;

export const WAYS = [
  { title: "Community Action & Field Radar", text: "Local field initiatives, BAME business verification, and spot check-ins.", chip: "SA1–SA34 Live Radar Indicator", href: "#tasks" },
  { title: "Peer-to-Peer Skill Exchange", text: "1 Hour = 1 Time Bank Credit. Share skills and learn from others with zero monetary cost.", chip: "1 Hour = 1 Time Bank Credit", href: "#skills" },
  { title: "Official UK Career References", text: "Build verified, employment-ready credentials and reference letters.", chip: "Verified ATS CV Badge Engine", href: "#references" },
  { title: "Student Safe Volunteering", text: "100% Flexible, non-contractual, with built-in safeguards to protect UKVI student visa limits.", chip: "100% Flexible, Non-Contractual", href: "#ukvi" },
] as const;

export const STEPS = [
  { title: "1-Minute Registration", text: "Use your .ac.uk student email or standard email address." },
  { title: "Choose Flexible Micro-Tasks", text: "Select field, digital, or micro-volunteering roles that fit your schedule." },
  { title: "Track Time Easily", text: "1-Tap Geo-fencing or event QR check-in for hassle-free hour logging." },
  { title: "Get Certificates & References", text: "Unlock verified PDF certificates, ATS CV badges, and official reference letters." },
] as const;

export const TIER_TEXT = [
  { icon: "", title: "Bronze Tier (10–24 Hours)", text: "Basic Volunteer Service Certificate." },
  { icon: "", title: "Silver Tier (25–49 Hours)", text: "Detailed Career Skill Transcript & Digital Badge (ATS CV Compatible)." },
  { icon: "", title: "Gold Tier (50+ Hours)", text: "Official UK Reference Letter on BayConnect CIC letterhead with QR verification code and signature." }, // CLIENT-REVIEW: digital signature not built, letter is printed with the verify code
] as const;

/** The document's sample matches. Each opens the Time Bank with the title filled in, none is shown as a real person's post. */
export const BARTERS = [
  ["CV Review", "Academic Proofreading"], ["Canva Design", "Conversational Welsh/English"], ["Web Setup", "Career Coaching"],
] as const;

export const ROLE_CHIPS = [
  { value: "logistics", label: "Logistics" }, { value: "dropin", label: "Drop-In" }, { value: "digital", label: "Digital" },
  { value: "mentor", label: "Peer Mentor" }, { value: "survey", label: "Surveys" }, { value: "care", label: "Care" },
] as const;

export const FAQ = [
  { q: "Is volunteering completely free on BayConnect?", a: "Yes, 100% free with zero registration fees or hidden charges for volunteers and organisations." },
  { q: "Can volunteering help me get my first UK job?", a: "Yes. Verified volunteer hours unlock official UK reference letters, skill transcripts, and ATS CV badges that strengthen job applications." },
  { q: "How do I get an official UK Reference Letter?", a: "Once you log 50+ verified hours, the system automatically unlocks a Gold Tier Reference Letter signed on BayConnect CIC letterhead with a unique QR code." },
  { q: "Is volunteering UKVI visa safe for international students?", a: "Yes! Flexible volunteering carries no contractual hours or mandatory shifts, keeping your student visa 100% compliant under UKVI rules." },
  { q: "How does Time Bank Credit work?", a: "1 hour of skill sharing = 1 Time Bank Credit. You can earn credits by helping others and spend credits to receive skills (like CV review or language practice)." },
  { q: "How does QR Check-In work for field tasks?", a: "Simply scan the event or location QR code using your PWA mobile camera to automatically log your start and finish time into your Time-Bank ledger." },
] as const;

export const ECOSYSTEM = [
  { icon: "", title: "Community Care Hub", text: "Confidential Hadiya & Festivity Care Packs.", href: "/care" },
  { icon: "", title: "Jobs, Skills & Career Hub", text: "Turn volunteer hours into ATS CV badges & jobs.", href: "/jobs" },
  { icon: "", title: "Housing Shield", text: "Verified student rooms & deposit scam protection.", href: "/housing" },
  { icon: "", title: "Privilege Pass & Deals", text: "Local merchant discounts for active volunteers.", href: SITES.card.origin },
  { icon: "", title: "BSD Wales Directory", text: "Field survey & verification of local businesses.", href: SITES.bsd.origin },
  { icon: "", title: "Travel & Mobility Guide", text: "DVLA fuel-cap ride share & bus routes.", href: "/travel" },
  { icon: "", title: "Student Portal", text: "Arrival checklists, GP registration & university guides.", href: "/portal/students" },
  { icon: "", title: "Community Voice", text: "Peer support, petitions, and community Q&A.", href: "/community-voice" },
  { icon: "", title: "Community Marketplace", text: "Peer-to-peer buy, sell, and pre-loved item exchange.", href: SITES.market.origin },
  { icon: "", title: "Events & Culture Hub", text: "Community gatherings, cultural celebrations & workshops.", href: "/events" },
  { icon: "", title: "Resources & Heritage Hub", text: "Local advice signposting and history archives.", href: "/resources" },
  { icon: "", title: "Impact & Volunteer Hub [ACTIVE]", text: "Verified time-bank & volunteering platform.", href: "/volunteer" },
] as const;

export type Metrics = { openFieldTasks?: number;  hours: number; carePacks: number; businesses: number; references: number; students: number; activeVolunteers: number };
export type Opp = { id: string; title: string; pathway: string; role: string; microTask: boolean; zone: string; organisation: string; task: string; requirements: string | null; creditMinutes: number; fieldTask: boolean; buddy: boolean; geo?: boolean };
export type Board = { month: string; top: { rank: number; label: string; hours: number; badges?: string[] }[]; teams: { SA1: number; SA8: number; SA14: number } };
export type Gratitude = { id: string; message: string; badge: string | null; packageName: string | null };
export type Verified = { code: string; valid: boolean; tier: string; hours: number; issuedAt: string; initials: string; issuer: string; name?: string | null; badges?: string[] };
export type Log = { id: string; status: string; source: string; startedAt: string | null; endedAt: string | null; minutes: number; note: string | null; decisionNote: string | null; createdAt: string; opportunity: { id: string; title: string; geo?: boolean } | null };
export type Me = {
  joined: boolean; zone: string | null; leaderboard: boolean; publicName?: boolean; badges?: string[]; month?: { hours: number; rank: number | null }; minutes: number; hours: number; tier: string | null; next: { tier: string; remainingHours: number } | null;
  guard: { status: "SAFE" | "AMBER" | "LOCKED"; hours: number; tracked: boolean; jobHours: number; volunteerHours: number; limit: number };
  references: { code: string; tier: string; hours: number; issuedAt: string }[];
  timeBank: { balance: number; held: number; available: number; given: number; received: number };
  openSession: Log | null; logs: Log[];
};
export type SkillPost = { id: string; kind: "OFFER" | "REQUEST"; title: string; description: string; owner: string; ownerId: string };
export type Session = { id: string; status: string; title: string; role: "PROVIDER" | "LEARNER"; other: string; canRespond: boolean; canApprove: boolean };
export type Letter = { code: string; tier: string; tierLabel: string; document: string; name: string; hours: number; issuedAt: string };

export const hoursLabel = (h: number) => `${h.toFixed(1)} Hours`;
export const creditLabel = (min: number) => `${(min / 60).toFixed(1)} Hours Credit`;
export const GUARD_TEXT = { SAFE: "Within your weekly limit.", AMBER: "Amber warning: you are close to the 20 hour UKVI limit.", LOCKED: "UKVI Weekly Hour Limit Reached. New field tasks are locked until next week." } as const;
export const verifyUrl = (code: string) => `${SITES.hub.origin}/verify/${code}`;

export type Visit = { ok: true; action: "IN" | "OUT"; minutes?: number; title: string; pending?: boolean };
export const visitText = (r: Visit) =>
  r.action === "IN" ? `Checked in to ${r.title}. Check in again when you finish.`
  : `Checked out of ${r.title}. ${r.minutes} minutes ${r.pending ? "were sent to an admin to approve" : "were added to your hours"}.`;

type P = string;
export const impact = {
  me: (b: P) => apiCall<Me>(b, "impact/me"),
  join: (b: P, zone?: string) => apiCall<{ ok: true }>(b, "impact/join", { method: "POST", body: zone ? { zone } : {} }),
  patch: (b: P, body: object) => apiCall<{ ok: true }>(b, "impact/me", { method: "PATCH", body }),
  opps: (b: P, qs: string) => apiCall<{ items: Opp[] }>(b, `impact/opportunities${qs}`),
  accept: (b: P, id: string) => apiCall<{ ok: true }>(b, `impact/opportunities/${id}/accept`, { method: "POST", body: {} }),
  checkin: (b: P, token: string) => apiCall<Visit>(b, "impact/checkin", { method: "POST", body: { token } }),
  checkinHere: (b: P, body: { opportunityId: string; lat: number; lng: number }) => apiCall<Visit>(b, "impact/checkin/location", { method: "POST", body }),
  claim: (b: P, body: object) => apiCall<{ ok: true }>(b, "impact/logs", { method: "POST", body }),
  dropLog: (b: P, id: string) => apiCall<{ ok: true }>(b, `impact/logs/${id}`, { method: "DELETE" }),
  letter: (b: P, code: string) => apiCall<Letter>(b, `impact/references/${code}/letter`),
  skills: (b: P) => apiCall<{ items: SkillPost[] }>(b, "impact/skills"),
  post: (b: P, body: object) => apiCall<{ ok: true }>(b, "impact/skills", { method: "POST", body }),
  close: (b: P, id: string) => apiCall<{ ok: true }>(b, `impact/skills/${id}/close`, { method: "POST", body: {} }),
  request: (b: P, id: string) => apiCall<{ ok: true }>(b, `impact/skills/${id}/sessions`, { method: "POST", body: {} }),
  sessions: (b: P) => apiCall<{ items: Session[] }>(b, "impact/sessions/mine"),
  act: (b: P, id: string, a: "accept" | "decline" | "cancel" | "done") => apiCall<{ ok: true }>(b, `impact/sessions/${id}/${a}`, { method: "POST", body: {} }),
};
