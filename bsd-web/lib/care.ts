import { SITES } from "@/lib/site";

// Content and small helpers for the Community Care & Support Hub (MOD-013). Wording follows the client's Revision 2
// master document. Wording marked CLIENT-REVIEW is ours or conflicts with another part of the document.

export const CARE_CATEGORIES = [
  { value: "RAMADAN_IFTAR", label: "Ramadan Iftar & Grocery Pack", line: "Essential spices, chickpeas, dates & staples." },
  { value: "EID_FESTIVITY", label: "Eid Festivity Share (Hadiya)", line: "Traditional Eid ingredients (vermicelli, sugar, rice, milk)." },
  { value: "STUDENT_EXAM", label: "Student Exam & Energy Kit", line: "Coffee, healthy snacks & study fuel for exam season." },
  { value: "WINTER_WARMTH", label: "Winter Warmth Pack", line: "Thermal blankets, hot water bottles & heating advice." },
  { value: "NEWCOMER_KITCHEN", label: "Newcomer Welcome Kitchen Kit", line: "Basic cookware & first-week essential groceries." },
  { value: "FAMILY_SCHOOL", label: "Family & Back-to-School Stationery", line: "School supplies & household essentials." },
] as const;
export type CareCategory = (typeof CARE_CATEGORIES)[number]["value"];
export const categoryLabel = (v: string) => CARE_CATEGORIES.find((c) => c.value === v)?.label ?? v;

export const HOUSEHOLD_SIZES = [
  { value: "SINGLE", label: "Single Student" },
  { value: "COUPLE", label: "Couple" },
  { value: "SMALL_FAMILY", label: "Small Family (3-4)" },
  { value: "LARGE_FAMILY", label: "Large Family (5+)" },
] as const;
export const DIETARY = [
  { value: "HALAL", label: "Halal Only" },
  { value: "VEGETARIAN", label: "Vegetarian" },
  { value: "ALLERGY_BABY", label: "Allergy / Baby Food Note" },
] as const;
// CLIENT-REVIEW: the chat relay and the masked proxy call are not built, so the labels say only how we will reach the person.
export const CONTACT_MODES = [
  { value: "CHAT_RELAY", label: "Private message from BayConnect (Recommended)" },
  { value: "WHATSAPP_CALL", label: "WhatsApp call" },
  { value: "WHATSAPP_VOICE", label: "Send Voice Note Request via WhatsApp (if you prefer not to type)" },
] as const;

export const HERO = {
  badge: "BAYCONNECT COMMUNITY CARE & SUPPORT HUB",
  tagline: "Respectful. Community-Led.",
  h1: "Confidential Community Care & Dignity-First Support Across South Wales",
  sub: "Access festive sharing, newcomer support, student care packages, and local wellbeing resources with complete privacy and zero dignity loss.",
  ecosystem:
    "One Account. One Verification. One Dashboard. Access BSD Wales Directory, Privilege Pass, Marketplace, Housing, Jobs, Travel and Community Services through a single BayConnect profile.",
  trust: "Zero Dignity Loss: No public lists, no charity tags on packages, 100% encrypted requests.",
  placeholder: "Search Iftar packs, Eid gifts, student care, mental support, winter blankets, drop-in centers...",
} as const;

export const COST_STRIP = ["100% Free to Request", "100% Free to Receive", "100% Free to Volunteer", "100% Free Welfare Signposting"] as const;

export const JOURNEYS = [
  { title: "Student Support", line: "Exam Care Packs, Student Essentials & Campus Wellbeing", href: "/care/request?category=STUDENT_EXAM" },
  { title: "Newcomer Welcome", line: "First-30-Day Kitchen Kits, Arrival Guidance & Emergency Food", href: "/care/request?category=NEWCOMER_KITCHEN" },
  { title: "Festivity Sharing", line: "Ramadan Iftar, Eid Gifts (Hadiya) & Celebration Packs", href: "/care/request?category=EID_FESTIVITY" },
  { title: "Winter Warmth", line: "Thermal Blankets, Hot Water Bottles & Energy Advice", href: "/care/request?category=WINTER_WARMTH" },
  { title: "Family & School", line: "Back-to-School Kits & Household Care Packages", href: "/care/request?category=FAMILY_SCHOOL" },
  { title: "Mental Wellbeing", line: "Emotional Support, Community Listening & Crisis Helplines", href: "/care/wellbeing" },
] as const;

export const SERVICES = [
  { title: "Student Care Packs", line: "Exam Season Energy Kits & Campus Food Support.", href: "/care/request?category=STUDENT_EXAM" },
  { title: "Newcomer Welcome Kits", line: "Kitchen Essentials & Arrival Survival Supplies.", href: "/care/request?category=NEWCOMER_KITCHEN" },
  { title: "Festivity Share (Hadiya)", line: "Ramadan Iftar Packs & Eid Celebration Gifts.", href: "/care/request?category=EID_FESTIVITY" },
  { title: "Winter Warmth Packs", line: "Thermal Gear, Blankets & Heating Guidance.", href: "/care/request?category=WINTER_WARMTH" },
  { title: "Family & School Support", line: "Back-to-School Stationery & Children's Gifts.", href: "/care/request?category=FAMILY_SCHOOL" },
  { title: "Community Wellbeing", line: "Emotional Support & Local Community Drop-Ins.", href: "/care/wellbeing" },
] as const;

export const PARTNERS = {
  title: "Trusted Community Partners & Local Network",
  sub: "Working alongside local mosques, student unions, NHS signposts, and community groups across South Wales.",
  items: ["Local Mosques", "Community Groups", "Swansea University & Student Hubs", "NHS Signposts", "Warm Hubs & Drop-ins", "Local BAME & Youth Groups"],
} as const;

export const WELLBEING = {
  title: "Mental Wellbeing & Community Listening",
  sub: "You are not alone. Reach out for confidential emotional support, friendly community chats, or crisis helplines.",
  cards: [
    { title: "Emotional & Listening Support", line: "Connect with verified local community listeners in a quiet, zero-judgment space.", cta: "Request Listening Chat" },
    { title: "Samaritans & NHS 111 Helplines", line: "24/7 Free UK Emergency Helplines for urgent emotional or medical support." },
    { title: "Wellbeing & Drop-In Spaces", line: "Find local warm hubs, coffee mornings, and drop-in spaces in Swansea & South Wales.", cta: "Find Nearest Drop-In" },
  ],
  calls: [
    { label: "Call NHS 111", tel: "tel:111" },
    { label: "Call Samaritans 116 123", tel: "tel:116123" },
  ],
} as const;
export const LISTENING_HREF = "/care/wellbeing#listening";
export const LISTENING = { languages: ["English", "Bangla", "Sylheti"], times: ["Morning", "Afternoon", "Evening"] } as const; // same lists as the API. CLIENT-REVIEW

export const NETWORK = {
  title: "Connected BayConnect Support Network",
  sub: "Support goes beyond care packages. Access housing, jobs, travel, and local deals through your single BayConnect profile.",
  items: [
    { title: "Housing Shield", line: "Verified rooms, anti-scam protection & deposit advice.", href: "/housing" },
    { title: "Jobs & Career Hub", line: "UKVI 20h student-safe jobs & ATS CV builder.", href: "/jobs" },
    { title: "Travel & Mobility Guide", line: "DVLA fuel-cap ride share & local bus guides.", href: "/travel" },
    { title: "Privilege Pass", line: "Exclusive discounts at local Asian grocery & halal shops.", href: SITES.card.origin },
    { title: "Community Marketplace", line: "Free furniture give-aways & mutual aid.", href: SITES.market.origin },
    { title: "Student & Newcomer Portals", line: "GP registration, UK bank setup & arrival checklists.", href: "/portal" },
    { title: "Community Voice & Advice", line: "Ask questions and hear from neighbours.", href: "/community-voice" }, // CLIENT-REVIEW: the document gives this card no line
  ],
} as const;

export const FAQ = [
  { q: "Is my identity kept completely private when I request a package?", a: "Yes, 100%. All personal identifying information is encrypted (AES-256). Field volunteers receive only a tokenized ticket (e.g., TICKET #HD-104) and postcode zone." },
  { q: 'Do packages have "Charity" or "Relief" labels?', a: 'No. All packages are packed in plain, high-quality canvas bags or neutral unbranded boxes with a subtle "Community Hadiya" sticker.' },
  { q: "How long does delivery take?", a: "Urgent Iftar or Care requests are routed within 24 to 48 hours based on volunteer availability in your postcode zone (SA1–SA34)." },
  { q: "Is there any fee or cost involved?", a: "Absolutely 0%. All care packages and signposting services are 100% free for community members." },
] as const;

export const PRIVACY_RIBBON = {
  title: "Your Privacy & Dignity Guarantee",
  sub: "We protect your identity with strict confidentiality standards.",
  points: [
    { title: "100% Encrypted Requests", line: "Only designated safeguarding leads see your details." },
    { title: "Blind Delivery System", line: "Volunteers see tokenized tickets without your name." },
    { title: "Plain Packaging", line: "No charity labels or logos on delivery boxes." },
    { title: "UK GDPR Compliant", line: "Automated data scrubbing and complete deletion." },
  ],
  link: "View Full Privacy Policy & Technical Protocol",
} as const;

export const REQUEST_BANNER =
  "Your Privacy Promise: No public lists, no charity labels on boxes, and zero identity exposure. Requests are 100% encrypted and delivered discreetly by verified local volunteers.";

export const SPONSOR = {
  promiseTitle: "Sponsor Privacy & Dignity Promise",
  promise: [
    "Your donation is converted into an anonymised support package.",
    "You will never see recipient identities, and recipients will never see yours. 100% dignified & confidential community sharing.",
  ],
  packs: [
    { category: "RAMADAN_IFTAR", title: "Ramadan Iftar Pack", price: "£15.00", line: "Funds 1 full family Iftar" },
    { category: "EID_FESTIVITY", title: "Eid Festivity Share", price: "£20.00", line: "Traditional Eid celebration" },
    { category: "WINTER_WARMTH", title: "Winter Warmth Kit", price: "£25.00", line: "Thermal gear & blankets" },
    { category: "STUDENT_EXAM", title: "Student Exam Care Kit", price: "£10.00", line: "Energy & study nutrition" },
  ],
  zeroFee: "100% Zero Admin Fees: Every single penny goes directly into purchasing care items for local South Wales residents.",
  dropOff: "Drop Off Unopened Groceries at Partner Merchant / Mosque",
  volunteer: "Become a Discreet Delivery Partner",
} as const;

export const mapsLink = (query: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;

export type WarmHub = { name: string; location: string; district: string; services: string };
export type Counters = { packsShared: number; studentKits: number; volunteers: number; packsFunded: number; packsTarget: number; sponsors?: number; householdsSupported?: number };
/** The client's line under the funded bar, with the real number. */
export const sponsorsLine = (n: number) => `Join ${n} local community sponsor${n === 1 ? "" : "s"} supporting neighbors in Swansea & South Wales this season.`;

// Search over the services above and the warm hubs. Keywords include the English and Banglish words people type.
export type CareGroup = "student" | "newcomer" | "festivity" | "winter" | "wellbeing" | "hubs";
export type CareStatus = "now" | "verified" | "confidential" | "free";
/** `place` and `badge` are the two badges in the suggestion list. `district` is set for a warm hub, everything else covers every area. */
export type SearchItem = { title: string; sub: string; href: string; badge: string; place: string; group?: CareGroup; district?: string; tags: CareStatus[]; keywords: string };
export const CARE_PILLS: { value: "" | CareGroup; label: string }[] = [
  { value: "", label: "All Care Services" }, { value: "student", label: "Student Care" }, { value: "newcomer", label: "Newcomer Kits" }, { value: "festivity", label: "Festivity Share" },
  { value: "winter", label: "Winter Support" }, { value: "wellbeing", label: "Mental Wellbeing" }, { value: "hubs", label: "Local Warm Hubs" },
];
// Opening hours of a warm hub are not known, so "Available Now" never includes one.
export const CARE_STATUSES: { value: CareStatus; label: string }[] = [
  { value: "now", label: "Available Now" }, { value: "verified", label: "Community Verified" }, { value: "confidential", label: "100% Confidential" }, { value: "free", label: "Always 100% Free" },
];
const GROUP_OF: Record<string, CareGroup> = { RAMADAN_IFTAR: "festivity", EID_FESTIVITY: "festivity", STUDENT_EXAM: "student", WINTER_WARMTH: "winter", NEWCOMER_KITCHEN: "newcomer" };

const SERVICE_KEYWORDS: Record<string, string> = {
  RAMADAN_IFTAR: "ramadan iftar grocery pack roza ramzan food",
  EID_FESTIVITY: "eid festivity hadiya gift share celebration shemai",
  STUDENT_EXAM: "student exam energy kit coffee snacks study campus",
  WINTER_WARMTH: "winter warmth blanket blankets thermal heating cold hot water bottle",
  NEWCOMER_KITCHEN: "newcomer welcome kitchen kit cookware groceries arrival",
  FAMILY_SCHOOL: "family school stationery back-to-school children household",
};

export function buildSearchItems(hubs: WarmHub[]): SearchItem[] {
  return [
    ...CARE_CATEGORIES.map((c) => ({ title: c.label, sub: c.line, href: `/care/request?category=${c.value}`, badge: "100% Free", place: "SA1–SA34", group: GROUP_OF[c.value], tags: ["now", "confidential", "free"] as CareStatus[], keywords: `${c.label} ${c.line} ${SERVICE_KEYWORDS[c.value]}`.toLowerCase() })),
    { title: "Mental Health & Samaritans Helpline", sub: "24/7 support, call 116 123", href: "/care/wellbeing", badge: "Confidential", place: "24/7 Support", group: "wellbeing", tags: ["now", "confidential", "free"], keywords: "mental health samaritans helpline emotional support wellbeing listening nhs 111 crisis" },
    { title: "Sponsor a Hadiya Pack", sub: "Pledge a gift for a neighbour", href: "/care/sponsor", badge: "Sponsor", place: "SA1–SA34", tags: ["confidential"], keywords: "sponsor donate give pledge hadiya pack help" },
    ...hubs.map((h) => ({ title: h.name, sub: `${h.location} (${h.district}). ${h.services}`, href: "/care/warm-hubs", badge: "Drop-in", place: h.district, group: "hubs" as const, district: h.district, tags: ["verified", "free"] as CareStatus[], keywords: `${h.name} ${h.location} ${h.district} ${h.services} warm hub drop-in drop in space foodbank`.toLowerCase() })),
  ];
}

/** Every word typed must appear somewhere in an item's keywords. Empty input returns nothing. */
export function searchCare(items: SearchItem[], query: string, limit = 6): SearchItem[] {
  const words = query.toLowerCase().split(/[^a-z0-9ঀ-৿]+/).filter(Boolean);
  if (words.length === 0) return [];
  return items.filter((i) => words.every((w) => i.keywords.includes(w))).slice(0, limit);
}

export type CareFilter = { group: "" | CareGroup; districts: string[]; status: CareStatus[] };
/** Narrows the list by pill, area and status chips. An item without a district covers every area. */
export const filterCare = (items: SearchItem[], f: CareFilter): SearchItem[] =>
  items.filter((i) => (!f.group || i.group === f.group) && (f.districts.length === 0 || !i.district || f.districts.includes(i.district)) && f.status.every((s) => i.tags.includes(s)));

/** "#HD-104", "hd-104" and "104" all mean ticket 104. Returns the display form or null. */
export function normaliseTicket(raw: string): string | null {
  const m = /^#?(?:HD-)?(\d{1,9})$/i.exec(raw.trim());
  return m ? `#HD-${Number(m[1])}` : null;
}

/** Where the person is in the three coarse stages: the stage number from the API, 1 to 3. */
export const STAGE_LABELS = ["Received & Encrypted", "Packed with Love", "Out for Delivery"] as const;
