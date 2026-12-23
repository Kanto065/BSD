import { apiGet } from "@/lib/api";

// Community Voice (MOD-007) client. Wording comes from the master document, Section 9. Text marked CLIENT-REVIEW is ours.

export type VoiceType = "QUESTION" | "LOST" | "FOUND" | "PETITION" | "IDEA" | "HELP";
export type VoiceAuthor = { name: string; sector: string; trusted: boolean; student: boolean; badges?: string[] } | null;
export type Banner = { key: "housing" | "jobs"; text: string; href: string };

export type VoiceCard = {
  ref: number;
  refLabel: string;
  type: VoiceType;
  category: string;
  sector: string;
  title: string;
  excerpt: string;
  anonymous: boolean;
  status: string;
  pinned: boolean;
  createdAt: string;
  author: VoiceAuthor;
  answerCount: number;
  banners: Banner[];
  topAnswer: { body: string; verified: boolean } | null;
  views?: number;
  solved?: boolean;
};

export type VoiceAnswer = { id: string; body: string; verified: boolean; best: boolean; helpful: number; createdAt: string; author: VoiceAuthor };
export type VoiceThread = VoiceCard & { body: string; answers: VoiceAnswer[] };

export type Petition = VoiceCard & {
  closesAt: string | null;
  daysRemaining: number | null;
  closed: boolean;
  count: number;
  next: number | null;
  remaining: number;
  progress: number;
  spotlight: boolean;
  eligibleForSubmission: boolean;
  briefing: boolean;
};
export type PetitionDetail = Petition & { body: string };

export type Pulse = { discussions: number; answered: number; studentSolved: number; housingSolved: number; jobsSolved: number; contributors: number };
export type Champion = { rank: number; label: string; credits: number; hours: number; badges: string[] };
export type VoiceViewer = { saved: boolean; helpful: string[]; signed: boolean; isAuthor: boolean; trusted: boolean };

export const CATEGORIES: { key: string; label: string }[] = [
  { key: "HOUSING", label: "Housing" },
  { key: "JOBS", label: "Jobs" },
  { key: "STUDENT_LIFE", label: "Student Life" },
  { key: "TRAVEL", label: "Travel" },
  { key: "HEALTH_GP", label: "Health & GP" },
  { key: "FAMILY_SCHOOLS", label: "Family & Schools" },
  { key: "FAITH_COMMUNITY", label: "Faith & Community" },
  { key: "EVENTS", label: "Events" },
  { key: "LOCAL_ADVICE", label: "Local Advice" },
  { key: "COMMUNITY_FEEDBACK", label: "Community Feedback" },
];
export const categoryLabel = (key: string) => CATEGORIES.find((c) => c.key === key)?.label ?? key;

export const TYPE_LABEL: Record<string, string> = { QUESTION: "Question", HELP: "Help request", LOST: "Lost item", FOUND: "Found item", PETITION: "Civic petition", IDEA: "Idea" };

// Section 1 to 14 copy, verbatim.
export const VOICE = {
  pill: "BAYCONNECT COMMUNITY VOICE & Q&A HUB | SA1–SA34",
  h1: "Ask Questions, Find Answers & Connect With Your Community",
  support: "Get trusted local advice, share experiences, support newcomers, and strengthen community connections across South Wales.",
  ribbon: ["Community Moderated", "Community Verified Contributions", "Student Friendly", "Multilingual Support", "100% Free To Use"],
  motto: "Ask Questions. Share Knowledge. Strengthen Community.",
  pulseTagline: "See what the community is discussing right now across South Wales.",
  searchTagline: "Search questions, guides, local advice, or lost items in your own language.",
  searchPlaceholder: "Search GP registration, housing, jobs, schools, visa, events, travel...",
  helpHeading: "What would you like help with?",
  qaTitle: "Community Q&A & Knowledge Exchange",
  qaTagline: "Ask questions, browse trending topics, and get answers from local neighbors.",
  lostTitle: "Community Lost & Found Recovery Network",
  lostTagline: "Safely recover lost items, BRPs, keys, and wallets with privacy protections.",
  lostDisclaimer: "BayConnect is a facilitation platform. Ownership verification remains the responsibility of the parties involved.",
  petitionTitle: "Voice of South Wales Civic Petitions",
  petitionTagline: "Raise community concerns, collect postcode-verified signatures, and advocate for local change.",
  championsTitle: "Community Champions & Contributor Network",
  championsTagline: "Recognising helpful local members and volunteer mentors across South Wales.",
  guidesPurpose: "Converts top-rated community Q&A discussions into permanent, verified guides.",
  ecosystemTitle: "One Account. One Pass. One Community.",
  ecosystemLine: "Your single BayConnect profile connects all 13 hubs across South Wales.",
} as const;

export const SUBMODULES = [
  { label: "Community Q&A", href: "#qa" },
  { label: "Lost & Found", href: "#lost-found" },
  { label: "Civic Petitions", href: "/community-voice/petitions" },
  { label: "Feedback & Ideas", href: "/community-voice/ideas" },
  { label: "Neighbourhood Feed", href: "/community-voice/feed" },
] as const;

export const BADGES = ["Student Mentor", "Housing Contributor", "Career Contributor", "Community Volunteer", "Community Contributor", "Top Contributor"] as const;
// Each title opens the Portal guide with the same title once one is published. Until then it opens the official page.
export const FEATURED_GUIDES = [
  { title: "NHS GP Registration Guide (SA1–SA34)", href: "https://111.wales.nhs.uk/" },
  { title: "Finding Safe Student & Family Housing", href: "/housing" },
  { title: "NINO (National Insurance) Application Walkthrough", href: "https://www.gov.uk/apply-national-insurance-number" },
  { title: "Opening UK Bank Account in 10 Minutes", href: "https://www.moneyhelper.org.uk/en/everyday-money/banking" },
  { title: "School Admission Process for Dependents in Swansea", href: "https://www.swansea.gov.uk/schooladmissions" },
  { title: "Student Council Tax Exemption Certificate Guide", href: "https://www.gov.uk/council-tax/discounts-for-full-time-students" },
] as const;
export const guideLinks = (published: { slug: string; title: string }[]) =>
  FEATURED_GUIDES.map((g) => {
    const own = published.find((p) => p.title.trim().toLowerCase() === g.title.toLowerCase());
    return { title: g.title, href: own ? `/portal/guides/${own.slug}` : g.href };
  });

export const STORIES = { title: "Community Stories & Success Moments", tagline: "Real stories of warmth, support, and success from South Wales residents." } as const;
export type Story = { id: string; message: string; sector: string };

// Section 14. The answer to the report question says moderator review only: there is no AI review.
export const FAQ: { q: string; a: string }[] = [
  { q: "How do I ask a question on Voice Hub?", a: "Tap (+) or click \"Ask Question\", select category, write details and submit." },
  { q: "Can I ask sensitive questions anonymously?", a: "Yes! Simply toggle Post Anonymously before posting." },
  { q: "How are community answers verified?", a: "Experienced mentors and contributors mark accurate answers with the \"Verified By: Trusted Contributor\" stamp." },
  { q: "How do contributor badges and Impact Credits work?", a: "Answering questions earns Community Impact Credits, which convert to verified volunteer hours on Impact Hub." },
  { q: "How do I report misinformation or inappropriate content?", a: "Click the Report flag on any post for moderator review." },
  { q: "Can I save discussions for offline reading?", a: "Yes! Click Save to access saved threads anytime inside your My BayConnect Dashboard." },
];

export const IMPACT_NOTE = "Marking \"Best Solution\" awards +50 Community Impact Credits (100 credits = 1 hour of logged volunteering).";
export const ANON_NOTE = "Your name is hidden from other members. A BayConnect moderator can see who posted if a report needs it.";

export const PETITION_RULES = [
  { at: 100, text: "100 Signatures: Featured on Voice Hub Spotlight Ribbon." },
  { at: 500, text: "500 Signatures: Eligible for formal submission to local councils (Swansea/NPT/Carmarthenshire); BayConnect CIC may prepare a briefing pack for relevant stakeholders." },
  { at: 1000, text: "1,000+ Signatures: BayConnect CIC may issue a public briefing notice and inform relevant local representatives (MPs/MSs)." },
] as const;
export const MILESTONE_RULES = PETITION_RULES.map((r) => r.text);
export const PETITION_SCOPE_RULE = "Petitions must relate to community, civic, public-interest or local infrastructure matters.";

export const REPORT_REASONS = ["Misinformation", "Inappropriate content", "Spam or advert", "Personal details shared", "Other"] as const;

/** The pre-filled WhatsApp share text from the document, with the server reference. */
export function whatsappShare(url: string, ref: number): string {
  return `Hi, check this helpful local discussion on BayConnect Community Voice: ${url} Ref: #BC-VOICE-${ref}`;
}
export const whatsappShareLink = (url: string, ref: number) => `https://wa.me/?text=${encodeURIComponent(whatsappShare(url, ref))}`;

export const threadPath = (c: Pick<VoiceCard, "ref" | "type">) => (c.type === "PETITION" ? `/community-voice/petitions/${c.ref}` : `/community-voice/q/${c.ref}`);

/** "15 mins ago" style age. */
export function timeAgo(iso: string, now = Date.now()): string {
  const mins = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60_000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min${mins === 1 ? "" : "s"} ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hour${hrs === 1 ? "" : "s"} ago`;
  const days = Math.floor(hrs / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

/** The area of the feed: one postcode area or the Carmarthenshire range. Anything else means every area. */
export const feedArea = (v: string | undefined) => (v === "SA14-SA34" ? v : /^[A-Za-z]{1,2}\d[A-Za-z\d]?$/.test(v ?? "") ? v!.toUpperCase() : undefined);
export const areaLabel = (a: string) => a.replace("-", "–");

/** Same milestone rule as the API (100, 500, 1,000), so the bar moves at once after a signature. */
export function milestoneState(count: number): Pick<Petition, "count" | "next" | "progress" | "remaining"> {
  const steps = [100, 500, 1000];
  const next = steps.find((m) => count < m) ?? null;
  const prev = [...steps].reverse().find((m) => count >= m) ?? 0;
  return { count, next, remaining: next ? next - count : 0, progress: next ? Math.floor(((count - prev) / (next - prev)) * 100) : 100 };
}

/** Fill in the progress bar copy: "178 / 500 Signatures (36%)". Past 1,000 the bar is full. */
export function progressLine(p: Pick<Petition, "count" | "next" | "progress" | "remaining">): { bar: string; need: string } {
  if (p.next === null) return { bar: `${p.count.toLocaleString("en-GB")} Signatures`, need: "Every milestone reached" };
  return {
    bar: `${p.count.toLocaleString("en-GB")} / ${p.next.toLocaleString("en-GB")} Signatures (${p.progress}%)`,
    need: `${p.remaining.toLocaleString("en-GB")} Signatures needed for the next milestone`,
  };
}

// ---- server reads (public, never cached) ----

export function voicePosts(params: Record<string, string | undefined>) {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) qs.set(k, v);
  return apiGet<{ total: number; page: number; pageSize: number; items: VoiceCard[] }>(`/voice/posts?${qs.toString()}`);
}
export const voicePulse = () => apiGet<Pulse>("/voice/pulse");
export const voiceThread = (ref: string) => apiGet<VoiceThread>(`/voice/posts/${encodeURIComponent(ref)}`);
export const voicePetitions = () => apiGet<{ items: Petition[]; spotlight: Petition[] }>("/voice/petitions");
export const voicePetition = (ref: string) => apiGet<PetitionDetail>(`/voice/petitions/${encodeURIComponent(ref)}`);
export const voiceChampions = () => apiGet<{ items: Champion[] }>("/voice/champions");

export function feedHref(p: { category?: string; q?: string; page?: number }): string {
  const qs = new URLSearchParams();
  if (p.category) qs.set("category", p.category);
  if (p.q) qs.set("q", p.q);
  if (p.page && p.page > 1) qs.set("page", String(p.page));
  const s = qs.toString();
  return `/community-voice${s ? `?${s}` : ""}#qa`;
}

// ---- V4 lost and found, V5 ideas and feed ----

export type Idea = VoiceCard & { support: number; draftFor: string | null };
export type FeedAlert = { id: string; kind: "BIN" | "ROAD" | "OTHER"; sector: string; text: string; createdAt: string };
export type HelpItem = VoiceCard & { helpKind: "OFFER" | "REQUEST" | null; link: { label: string; href: string } | null };
export type ClaimRow = { id: string; ref: number; title: string; role: "owner" | "finder"; unlocked: boolean; status: string; attemptsLeft: number };
export type ClaimMessage = { id: string; body: string; mine: boolean; createdAt: string };

export const voiceIdeas = (page = 1) => apiGet<{ total: number; page: number; pageSize: number; threshold: number; items: Idea[] }>(`/voice/ideas?page=${page}`);
export const voiceFeed = (sector?: string) => apiGet<{ alerts: FeedAlert[]; help: HelpItem[] }>(`/voice/feed${sector ? `?sector=${encodeURIComponent(sector)}` : ""}`);

export const LOST_FOUND = {
  secretHelp: "Add a secret question only the owner can answer, for example \"What color is the inner lining?\". The owner answers it before they can message you.",
  masking: "Do not post card numbers, BRP or passport numbers or phone numbers. Posts that contain them are refused. We do not take photos of documents.",
  claimTitle: "Is this yours?",
  claimLine: "Answer the finder's secret question to open a private chat with them.",
} as const;

export const IDEAS = {
  title: "Community Feedback, Consultation & Idea Wall",
  purpose: "Gives residents a direct voice to influence local events, care, and services.",
  suggest: "Suggest A New Community Improvement / Event / Service",
  interlock: "Top voted consultation ideas are reviewed for project drafts inside Events Hub, Care Hub and Impact Hub.",
} as const;

export const FEED = {
  title: "Neighbourhood Intelligence & Mutual Aid Feed",
  tagline: "Real-time local updates and neighbourly help requests across SA1–SA34.",
  alerts: "Local Intelligence Alerts",
  exchange: "Neighbourly Help Exchange",
  areas: ["SA1", "SA2", "SA5", "SA8", "SA14-SA34"],
  note: "Alerts are typed in by BayConnect moderators. Always check your council for official collection and road notices.",
} as const;

export const ALERT_ICON: Record<FeedAlert["kind"], string> = { BIN: "Bin Collection Advice", ROAD: "Road Closure", OTHER: "Local Update" };
