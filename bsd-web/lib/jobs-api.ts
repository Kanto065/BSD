import { apiGet } from "@/lib/api";

// Jobs, Skills and Career hub (MOD-006). Server pages read the public /jobs routes through apiGet. Member actions run in
// the browser through apiCall. Wording that comes from the client's layout is copied exactly. CLIENT-REVIEW marks text that
// is ours because the document did not give it.

export type Track = "STUDENT_PART_TIME" | "FULL_TIME" | "GRADUATE" | "VOLUNTEER_GIG";
export type Badge = "NONE" | "COMMUNITY_VERIFIED" | "BSD_VERIFIED" | "TRUSTED" | "PRIVILEGE_PARTNER";

export type JobItem = {
  id: string;
  title: string;
  track: Track;
  category: string;
  payPence: number;
  hoursPerWeek: number;
  shiftText: string;
  postcodeDistrict: string;
  visaSafe: boolean;
  createdAt: string;
  employer: { name: string; badge: Badge; fastResponder: boolean };
};
export type JobDetail = JobItem & { description: string; ageBand: string; expiresAt: string };
export type JobPage = { total: number; page: number; pageSize: number; items: JobItem[] };
export type Course = { id: string; title: string; provider: string; summary: string; eligibility: string | null; category: string; applyUrl: string; open: boolean };
export type NmwRate = { band: string; label: string; minAge: number | null; maxAge: number | null; pence: number; effectiveFrom: string };

export const HERO = {
  pill: "BayConnect Jobs, Skills & Career Hub",
  slogan: "Find Work. Build Skills. Grow Careers.",
  h1: "Find Work. Build Skills. Elevate Your Career in South Wales.",
  sub: "Connect with trusted employers, student-safe jobs, free training opportunities and career support across Swansea, Neath Port Talbot and Carmarthenshire.",
  oneAccount:
    "One Account. One Verification. One Dashboard. Access BSD Wales Directory, Privilege Pass, Marketplace, Housing, Jobs, Travel and Community Services through a single BayConnect profile.",
  placeholder: "Search Job Title, Skills, Training, or Employer...",
} as const;

// Primary track tabs, in the client's order. "All Opportunities" is the default.
export const TABS: { key: Track | ""; label: string; hint: string }[] = [
  { key: "", label: "All Opportunities", hint: "" },
  { key: "STUDENT_PART_TIME", label: "Student & Part-Time", hint: "20-hour safe and flexible jobs for students" },
  { key: "FULL_TIME", label: "Full-Time & Career", hint: "" },
  { key: "GRADUATE", label: "Graduate & Placements", hint: "" },
  { key: "VOLUNTEER_GIG", label: "Volunteer & Gigs", hint: "" },
];

export const CTAS = [
  { label: "Browse Opportunities", href: "/jobs#feed" },
  { label: "Build Free UK CV", href: "/jobs/cv" },
  { label: "Post a Vacancy", href: "/jobs/post" },
] as const;

export const MINI_RIBBON = ["Community Verified", "Free Job Listings", "NMW Wage Protected", "GDPR-Friendly Profiles", "South Wales Community Focused"];

// Quick filter chips. visaSafe is a filter of its own, the rest are job categories.
export const CHIPS: { label: string; param: string; value: string }[] = [
  { label: "UKVI 20h Safe", param: "visaSafe", value: "true" },
  { label: "Retail/Dining", param: "category", value: "retail-dining" },
  { label: "Delivery/Driver", param: "category", value: "delivery-driver" },
  { label: "Care/Healthcare", param: "category", value: "care-healthcare" },
  { label: "Trades", param: "category", value: "trades" },
];
export const CATEGORY_LABEL: Record<string, string> = {
  "retail-dining": "Retail/Dining", "delivery-driver": "Delivery/Driver", "care-healthcare": "Care/Healthcare", trades: "Trades", other: "Other",
};
export const TRACK_LABEL: Record<Track, string> = {
  STUDENT_PART_TIME: "Student & Part-Time", FULL_TIME: "Full-Time & Career", GRADUATE: "Graduate & Placements", VOLUNTEER_GIG: "Volunteer & Gigs",
};

export const ZONES = [
  { slug: "zone-1", label: "Zone 1 (Swansea Central)" },
  { slug: "zone-2", label: "Zone 2 (NPT)" },
  { slug: "zone-3", label: "Zone 3 (Carmarthenshire)" },
] as const;

export const JOURNEY = { title: "Your Career Journey", tagline: "Follow a simple pathway from opportunity to employment.", steps: ["Build CV", "Verify Profile", "Find Opportunities", "Apply", "Build Skills", "Grow Career"] };

/** Where each journey step leads, in the order of JOURNEY.steps. */
export const JOURNEY_HREFS = ["/jobs/cv", "/jobs/vault", "/jobs#feed", "/jobs#feed", "/jobs/training", "/volunteer"];

// Section 2.7.
export const TOOLS = {
  title: "UK ATS CV & Career Tools",
  tagline: "Create, save and manage your career documents securely.",
  cards: [
    { label: "ATS CV Builder", line: "Build professional UK standard CVs instantly.", href: "/jobs/cv" },
    { label: "My BayConnect Vault", line: "Secure central storage.", href: "/jobs/vault" },
    { label: "Cover Letter Builder", line: "Tailor professional application letters.", href: "/jobs/cover-letter" },
    { label: "Share Code Storage", line: "Encrypted Right to Work credential vault.", href: "/jobs/vault" },
  ],
  powered: "Powered by My BayConnect Profile & Central SSO",
};

// Section 2.8. The document says "AI ATS CV generator"; no model is used, so the word AI is left out.
export const CAREER_CENTRE = {
  title: "Start Your UK Career Journey.",
  tagline: "Student-safe jobs, graduate opportunities and visa-compliant work support.",
  cards: [
    { label: "Student Jobs", line: "Direct link to part-time & flexible SA1–SA34 roles", href: "/jobs?track=STUDENT_PART_TIME#feed" },
    { label: "Graduate Opportunities", line: "Placements, graduate schemes & higher apprenticeships", href: "/jobs?track=GRADUATE#feed" },
    { label: "UKVI Compliance", line: "Real-time 20-hour tracker & term-time safety guides", href: "/jobs/training/guides/term-vs-vacation" },
    { label: "Career Readiness", line: "ATS CV generator & Right to Work vault", href: "/jobs/cv" },
    { label: "First Professional Job", line: "Full-time and career roles near you", href: "/jobs?track=FULL_TIME#feed" }, // CLIENT-REVIEW: our line
  ],
};

// Section 2.10.
export const PATHWAY = {
  title: "Turn Community Experience into Career Success.",
  tagline: "Transform volunteering into recognised skills, verified UK references, and career opportunities.",
  note: "Volunteer achievements are synchronised from the BayConnect Impact & Volunteer Hub.",
  milestones: ["10 Hours (Bronze)", "25 Hours (Silver)", "50 Hours (Gold)", "Verified Career Reference"],
};

export const CATEGORY_CARDS = {
  tagline: "Discover opportunities tailored to your skills, experience and goals.",
  cards: [
    { label: "Full-Time", href: "/jobs?track=FULL_TIME#feed" },
    { label: "Student Jobs", href: "/jobs?track=STUDENT_PART_TIME#feed" },
    { label: "Part-Time", href: "/jobs?track=STUDENT_PART_TIME#feed" },
    { label: "Volunteer Experience", href: "/jobs?track=VOLUNTEER_GIG#feed" },
    { label: "Training", href: "/jobs/training" },
    { label: "Employers", href: "/jobs/post" },
  ],
};

export const FEED = { title: "Jobs & Opportunities Near You", tagline: "Verified opportunities from trusted employers across South Wales.", gdpr: "GDPR Notice: Right to Work proof purges within 24 hours post-verification." };

export const BADGE_LABEL: Record<Exclude<Badge, "NONE">, string> = {
  COMMUNITY_VERIFIED: "Community Verified",
  BSD_VERIFIED: "BSD Verified Employer",
  TRUSTED: "Trusted Employer",
  PRIVILEGE_PARTNER: "Privilege Partner Employer",
};
export const VISA_SAFE_LABEL = "20h Visa Safe";
export const FAST_RESPONDER_LABEL = "Fast Responder";

export const DASHBOARD = {
  title: "Your Career Progress & Visa Safety Hub",
  tagline: "Track applications, monitor your UKVI weekly work limits, and manage your professional documents from one dashboard.",
  trackerTitle: "UKVI 20-HOUR WEEKLY WORK LIMIT TRACKER & SAFETY CENTRE",
  badgeWording: "Self-Reported UKVI Work Hours Tracker",
  residentTitle: "CAREER MATCH & ASSISTANCE DASHBOARD",
  employerTitle: "EMPLOYER DASHBOARD OVERVIEW",
};

export const TRAINING_HEAD = {
  title: "Featured Skills & Training Opportunities",
  tagline: "Discover free and subsidised learning opportunities across South Wales",
  powered: "Powered by Resources Hub & Student Portal",
  // Statutory signposting notice (master document 6.23), word for word.
  notice:
    "Signposting Notice: BayConnect strictly operates as a free community signposting and resource directory. We are not a training provider, college, or course agent. All course enrolments, eligibility checks, and official applications are processed directly by the respective educational institutions (e.g., Gower College Swansea, Swansea Council).",
  apply: "Apply Directly on College Site",
};
export const TRAINING_CHIPS: { key: string; label: string }[] = [
  { key: "", label: "All" },
  { key: "esol", label: "ESOL & English" },
  { key: "care", label: "Care & NVQ" },
  { key: "digital", label: "Digital Skills" },
  { key: "driving", label: "Driving Theory" },
];
export const TRAINING_CATEGORY_LABEL: Record<string, string> = { esol: "ESOL & English", care: "Care & NVQ", digital: "Digital Skills", driving: "Driving Theory", other: "Other" };

export const EMPLOYER_ZONE = {
  title: "Find Local Talent. Post Jobs for Free.",
  tagline: "Support local employment and connect with trusted jobseekers.",
  cards: [
    { label: "Post Vacancy", href: "/jobs/post" },
    { label: "Manage Applicants", href: "/jobs/employer" },
    { label: "Employer Verification", href: "/jobs/employer" },
    { label: "Fast Response Badge", href: "/jobs/employer" },
  ],
};

export const BENEFITS = {
  title: "Unlock More with BayConnect",
  tagline: "Jobs connect with housing, transport, training and community support.",
  cards: [
    { label: "Housing Shield", href: "/housing" },
    { label: "Privilege Pass", href: "https://card.bsd.wales" },
    { label: "Travel Hub", href: "/travel" },
    { label: "Volunteer Hub", href: "/volunteer" },
    { label: "BSD Wales Directory", href: "https://bsd.wales" },
    { label: "Marketplace", href: "https://marketplace.bsd.wales" },
    { label: "Student Portal", href: "/portal/students" },
    { label: "Newcomer Portal", href: "/portal/newcomers" },
  ],
};

export const FAQ = {
  title: "Frequently Asked Questions",
  tagline: "Everything you need to know about finding work, posting jobs, UKVI visa compliance, and free skills training in South Wales.",
  items: [
    {
      q: "Is posting a job or vacancy on BayConnect completely free for local employers?",
      a: "Yes! BayConnect Jobs & Skills Hub operates on a 100% free community model for local businesses, independent merchants (BSD Wales network), and community organizations, with zero hidden fees or recruitment commissions.",
    },
    {
      q: "Can I apply for jobs without previous UK experience?",
      // CLIENT-REVIEW: the client's document gives this question without an answer. The sentence is ours.
      a: "CLIENT-REVIEW: answer to be supplied by the client.",
    },
    {
      q: "How does the UKVI 20-Hour Student Visa Safety Tracker work?",
      a: "For international students, our automated backend tracker monitors term-time work and volunteering hours. It triggers a 17-hour amber warning and a 19.5-hour hard lock during term-time weeks to protect students from accidental visa breaches.",
    },
    {
      q: "What is the difference between BSD Verified Employers and regular listings?",
      a: "BSD Verified Employers (✓ BSD Verified Employer) are trusted, registered businesses within the BSD Wales directory network across SA1–SA34, ensuring jobseekers are protected from fraudulent listings and scams.",
    },
    {
      q: "How can I build a UK-standard CV without paying any money?",
      // CLIENT-REVIEW: the document says "AI ATS CV". We removed the word AI (no model is used) and the CV builder arrives in a later release.
      a: "Our free mobile-friendly ATS CV & Cover Letter Generator allows users to fill in simple fields (without photos or age) and instantly download a clean, ATS-friendly UK standard PDF CV.",
    },
    {
      q: "Are the local training and ESOL courses completely free?",
      a: "Yes, our training directory operates as a free signposting portal connecting residents directly with free or subsidised adult learning programs provided by local institutions like Gower College Swansea and Swansea Council.",
    },
  ],
};

export const FINAL_CTA = {
  headline: "Start Your Career Journey Today",
  tagline:
    "One Account. One Verification. One Dashboard. Connect with trusted employers, student-safe jobs, and free training across South Wales through your single BayConnect profile.",
  buttons: [
    { label: "Browse Opportunities", href: "/jobs#feed" },
    { label: "Post Vacancy", href: "/jobs/post" },
    { label: "Build Free UK CV", href: "/jobs/cv" },
  ],
};

export const TRUST_RIBBON = {
  caption: "Why Trust BayConnect Jobs & Career Hub?",
  pills: [
    "NMW Wage Protected", "UKVI Visa Compliance Guard", "BSD Verified Local Employers", "UK GDPR 24-Hour ID Purge", "100% Free Community Platform",
    "South Wales Regional Coverage (SA1–SA34)",
  ],
};

// Disclaimer under the tracker (master document 6.11), word for word. Never say the visa is "100% secure".
export const UKVI_DISCLAIMER =
  "Notice: This tool is a self-management aid for students. BayConnect does not independently verify off-platform employment. Users remain strictly responsible for maintaining their statutory UKVI visa limits.";
export const LOCKED_LABEL = "UKVI Weekly Hour Limit Reached";

export const pounds = (pence: number) => `£${(pence / 100).toFixed(2)}`;
export const hoursLabel = (h: number) => `${Number.isInteger(h) ? h : h.toFixed(1)} Hours/Week`;

/** Builds the query string of the feed from the filters that are set. */
export function feedHref(params: Record<string, string | undefined>, path = "/jobs"): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) q.set(k, v);
  const s = q.toString();
  return `${path}${s ? `?${s}` : ""}#feed`;
}

/** Status line of the tracker. Wording of the client mock (Safe / hours remaining), with the amber and locked states. */
export function trackerLine(w: { status: "SAFE" | "AMBER" | "LOCKED"; remaining: number; termTime: boolean }): string {
  if (!w.termTime) return "Vacation week: the term-time limit does not apply this week. Check your visa conditions.";
  if (w.status === "LOCKED") return `Status: ${LOCKED_LABEL}`;
  if (w.status === "AMBER") return `Status: Approaching the limit (${w.remaining} Hours Remaining Until Sunday Midnight)`;
  return `Status: Safe (${w.remaining} Hours Remaining Until Sunday Midnight)`;
}

export const listJobs = (qs: string) => apiGet<JobPage>(`/jobs${qs ? `?${qs}` : ""}`);
export const jobMeta = () => apiGet<{ opportunities: number; verifiedEmployers: number; coverage: string }>("/jobs/meta");
export const jobById = (id: string) => apiGet<JobDetail>(`/jobs/${encodeURIComponent(id)}`);
export const trainingList = (category?: string) => apiGet<{ items: Course[] }>(`/jobs/training${category ? `?category=${encodeURIComponent(category)}` : ""}`);
export const nmwRates = () => apiGet<{ rates: NmwRate[] }>("/jobs/nmw");
