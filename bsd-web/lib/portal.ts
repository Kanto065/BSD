import { SITES } from "@/lib/site";

// Content and small helpers for the Student & Newcomer Portal (MOD-004, bayconnect.uk/portal). Text is the client's
// Revision 2 master document, word for word. Anything marked CLIENT-REVIEW is ours or was unclear in the document.

export type Persona = "STUDENT" | "NEWCOMER" | "FAMILY";
export type Variant = "gateway" | Persona;

export const HERO = {
  pill: "BAYCONNECT STUDENT & NEWCOMER PORTAL | SA1-SA34",
  tagline: "Zero Hassle. Community-Guided. 100% Free Forever.",
  h1: "Start Your New Life in South Wales with Confidence",
  sub: "Student settlement, newcomer guidance, UKVI compliance, and essential local services in one place.",
  trust: "Zero Hassle. 100% Free Forever. UK GDPR Encrypted & Automated 24-Hour Purge Guarantee.",
  primaryCta: "Start Settlement Checklist",
  switchCta: "Switch Persona View",
  remembered: "Your selected experience will be remembered across BayConnect.",
  saved: "Saved",
} as const;

export const PERSONAS: { value: Persona; icon: string; label: string }[] = [
  { value: "STUDENT", icon: "", label: "Student" },
  { value: "NEWCOMER", icon: "", label: "Newcomer" },
  { value: "FAMILY", icon: "", label: "Family" },
];

export const JOURNEY = {
  title: "Your First Month in South Wales",
  general: ["Arrive", "Verify", "Settle", "Work", "Connect"],
  student: ["Study", "Settle", "Work Safely", "Save Money", "Build Community"],
} as const;

/** The student strip is for the Student view, everyone else gets the general one. */
export const journeyFor = (v: Variant) => (v === "STUDENT" ? JOURNEY.student : JOURNEY.general);

export const HELP_TITLE = "How Can We Help You Today?";
// Each card says which persona it sets or where it goes. Housing, jobs and community go to the hub pages.
export const HELP_CARDS = [
  { icon: "", label: "I Am an International Student", href: "/portal/students" },
  { icon: "", label: "I Am New to Wales / Immigrant", href: "/portal/newcomers" },
  { icon: "", label: "Moving with Family & Kids", href: "/portal/newcomers#support" },
  { icon: "", label: "Find Safe Student & Family Housing", href: "/housing" },
  { icon: "", label: "Find Jobs & Career Support", href: "/jobs" },
  { icon: "", label: "Get Community Support & Welcome Pack", href: "/portal/welcome-pack" },
] as const;

export const SEARCH = {
  placeholder: "Search GP registration, BRP pickup, UKVI 20h rule, student sublet, NINO application, school admission...",
  voice: "Voice Search",
  zoneLabel: "Zone",
  allZones: "All zones",
  empty: "No guides match yet. Try fewer words, or ask for help below.",
  noGuides: "Guides are being added. Please check back soon.",
} as const;

// category values match GUIDE_CATEGORIES in bsd-api common/portal.ts
export const PILLS = [
  { value: "", label: "All Services" },
  { value: "GP_NHS", label: "GP & NHS" },
  { value: "BRP_NINO", label: "BRP & NINO" },
  { value: "HOUSING", label: "Housing" },
  { value: "JOBS_UKVI", label: "Jobs & UKVI" },
  { value: "SCHOOL", label: "School Admissions" },
  { value: "BIN_DAY", label: "Smart Bin Day" },
] as const;

export const CATEGORY_LABEL: Record<string, string> = {
  GP_NHS: "GP & NHS", BRP_NINO: "BRP & NINO", HOUSING: "Housing", JOBS_UKVI: "Jobs & UKVI", SCHOOL: "School Admissions",
  BIN_DAY: "Smart Bin Day", BANKING: "Banking & SIM", OTHER: "Other",
};

export const CHECKLIST = {
  title: "Interactive 30-Day Settlement Checklist",
  tagline: "Local people helping local newcomers feel at home.",
  fullCta: "View Full Interactive 30-Day Checklist",
  previewDays: 3,
  empty: "Nothing added for this day yet.",
  signIn: "Sign in and join BayConnect to save your progress.",
} as const;

export const SUPPORT = {
  title: "Swansea Community Support & Local Mentorship",
  tagline: "Support availability depends on volunteer capacity and community resources.",
  mentorCta: "Request a Local Community Mentor",
  packCta: "Claim Free Welcome Pack",
  note: "Note: Support availability depends on volunteer capacity and community resources.",
  pack: "Free Welcome Pack Request: groceries, cooking pots and pans, or winter clothes.", // CLIENT-REVIEW: our English for the Bangla description
  mentor: "1-on-1 Mentor Match: a volunteer for an airport pick-up or a tour of local shopping points.", // CLIENT-REVIEW
} as const;

export const MENTOR_OPTIONS = [
  { value: "AIRPORT_PICKUP", label: "Airport pick-up" },
  { value: "SHOPPING_TOUR", label: "A tour of local shopping points" },
  { value: "GENERAL", label: "General settling-in help" }, // CLIENT-REVIEW
] as const;
export const PACK_OPTIONS = [
  { value: "GROCERIES", label: "Emergency groceries" },
  { value: "COOKWARE", label: "Cooking pots and pans" },
  { value: "WINTER_CLOTHES", label: "Winter clothes" },
] as const;

export const UTILITIES = {
  title: "Essential Local Utilities",
  tagline: "Smart Bin Schedules, GP Lookup, Banking & Local Amenities in One Place.",
  bin: { icon: "", title: "Smart Bin Day & Recycling Engine", line: "Enter Postcode → View Bin Schedule & Add to Google/Apple Calendar.", cta: "Find my council bin page" },
  // CLIENT-REVIEW: the destinations. Link-outs only, we do not compute bin days or recommend providers.
  cards: [
    { icon: "", title: "NHS GP & Dental Finder", line: "Local surgery accepting new patients.", href: "https://www.nhs.uk/service-search/find-a-gp" },
    { icon: "", title: "Zero-Paperwork UK Banking", line: "Monzo/Revolut/Lloyds digital setup.", href: "https://www.moneysavingexpert.com/banking/compare-best-bank-accounts/" },
    { icon: "", title: "Free UK SIM Setup", line: "Giffgaff/Lycamobile claim link.", href: "https://www.giffgaff.com/" },
  ],
} as const;

export const GATEWAYS = [
  {
    key: "housing", title: "Student Housing & Family Rental Gateway", tagline: "Anti-Scam Protected. Verified by Local Community Network.",
    sub: "Powered by BayConnect Housing & Sublet Shield", cta: "Open Housing & Sublet Shield", href: "/housing",
  },
  {
    key: "jobs", title: "Jobs & Career Gateway", tagline: "NI-Compliant Employment, Part-time Jobs & Career Launchpad",
    sub: "Powered by BayConnect Jobs, Skills & Career Hub", cta: "Apply with BayConnect Profile", href: "/jobs#feed",
  },
  {
    key: "travel", title: "Travel & Community Benefits Gateway", tagline: "Affordable Bus Passes, Shared Commutes & Local Merchant Discounts",
    sub: "Powered by BayConnect Travel Hub and Privilege Pass.", cta: "Explore Travel Routes & Carpool", href: "/travel",
  },
] as const;
export const JOBS_TOOLS = [
  { label: "UKVI 20-Hour Student Visa Limit Tracker", href: "/jobs#dashboard" },
  { label: "1-Click ATS UK Resume Builder", href: "/jobs/cv" },
] as const;
// Section 2.10, verbatim.
export const TRAVEL_COPY =
  "Access student bus discounts, DVLA-compliant shared commutes, and local navigation guides across Swansea and South Wales. Preview and access your BayConnect Privilege Pass benefits to unlock 5% to 15% discounts across verified BSD Wales local merchants without leaving your settlement dashboard.";
export const PASS_PREVIEW = { label: "Preview Privilege Pass Discounts", href: SITES.card.origin };

export const ECOSYSTEM = {
  title: "Connected BayConnect Ecosystem Services",
  links: [
    { icon: "", label: "Housing Shield", href: "/housing" },
    { icon: "", label: "Jobs Hub", href: "/jobs" },
    { icon: "", label: "Travel Hub", href: "/travel" },
    { icon: "", label: "Privilege Pass", href: SITES.card.origin },
    { icon: "", label: "BSD Wales Directory", href: SITES.bsd.origin },
    { icon: "", label: "Community Care", href: "/care" },
    { icon: "", label: "Resources & Heritage", href: "/resources" },
    { icon: "", label: "Volunteer Hub", href: "/volunteer" },
    { icon: "", label: "Events & Culture", href: "/events" },
    { icon: "", label: "Community Voice & Q&A", href: "/community-voice" },
  ],
} as const;

// The document lists six questions and answers one. CLIENT-REVIEW: the other five answers are for the client to write.
const PENDING_ANSWER = "Answer to be added by the BayConnect team."; // CLIENT-REVIEW
export const FAQ = {
  title: "Frequently Asked Questions",
  items: [
    { q: "How do I collect my BRP or access my eVisa?", a: PENDING_ANSWER },
    { q: "How can I register with an NHS GP?", a: PENDING_ANSWER },
    { q: "Can international students work in the UK?", a: PENDING_ANSWER },
    { q: "How do I apply for student housing?", a: PENDING_ANSWER },
    { q: "How can I request a mentor or welcome pack?", a: PENDING_ANSWER },
    { q: "Do I need a UK bank account before finding a job?", a: "No. However, most employers will eventually require a UK bank account for salary payments." },
  ],
} as const;

// CLIENT-REVIEW: the document promises encryption and a 24 hour purge from "cloud servers". Our storage is the BayConnect VPS.
export const GDPR_NOTICE =
  "UK GDPR Privacy Guarantee: Uploaded identity and verification documents are encrypted and automatically hard-purged from cloud servers within 24 hours of verification.";

// Hero lines for the two pathway pages. CLIENT-REVIEW: the document gives one hero for the gateway only, so these two lines are ours.
export const VARIANT_LINE: Record<Persona, string> = {
  STUDENT: "Student settlement, UKVI compliance and a first month plan for international students.",
  NEWCOMER: "Arrival, GP, banking, eVisa and council guidance for people new to Wales.",
  FAMILY: "Schools, health and housing guidance for families moving to Wales.",
};

export const FLOOR_NOTE = "Live counts from the BayConnect community. A figure appears once it is large enough to be meaningful.";
export const COUNTER_LABELS = [
  { key: "guidesViewed", label: "Settlement Guides Viewed" },
  { key: "newcomersSupported", label: "Newcomers & Families Supported" },
  { key: "studentSettlements", label: "Student Settlements Completed" },
  { key: "mentorRequestsCompleted", label: "Mentor Requests Completed" },
] as const;
export type Counters = Record<(typeof COUNTER_LABELS)[number]["key"], number | null>;

/** Counter tiles to show. Server hides a small count as null; the area tile is a fact, not a count. */
export function visibleCounters(c: Counters | null): { label: string; value: string }[] {
  const tiles = c ? COUNTER_LABELS.filter((l) => c[l.key] !== null).map((l) => ({ label: l.label, value: `${c[l.key]!.toLocaleString("en-GB")}` })) : [];
  return [...tiles, { label: "Full Area Coverage", value: "SA1 – SA34" }];
}

/** Groups checklist items by day, days in order. */
export function groupByDay<T extends { day: number }>(items: T[]): { day: number; items: T[] }[] {
  const out = new Map<number, T[]>();
  for (const i of items) out.set(i.day, [...(out.get(i.day) ?? []), i]);
  return [...out.entries()].sort((a, b) => a[0] - b[0]).map(([day, list]) => ({ day, items: list }));
}

/** Share of items ticked, 0 to 100. */
export const progressPercent = (done: number, total: number) => (total === 0 ? 0 : Math.min(100, Math.round((done / total) * 100)));

/** WhatsApp link: the support number comes from NEXT_PUBLIC_WHATSAPP_SUPPORT (digits, CLIENT-REVIEW) else WhatsApp opens without a chat. */
export function whatsappUrl(text: string, number = process.env.NEXT_PUBLIC_WHATSAPP_SUPPORT ?? ""): string {
  const digits = number.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

// Section 7 (Mentorship & Care) micro-cards. The Host Family sentence is the client's exact wording. The Arrival Buddy
// text is ours: the master only gives the idea (pair newcomers by area who arrived in the same month). CLIENT-REVIEW.
export const HOST_FAMILY_CARD = "Join a Local Family Meal: Connect with verified local hosts for a warm home-cooked dinner during your first week.";
export const ARRIVAL_BUDDY_CARD = "Arrival Buddy: Share your first weeks with a newcomer from your area who arrived in the same month."; // CLIENT-REVIEW
