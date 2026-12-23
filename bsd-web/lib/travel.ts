import { apiCall } from "@/lib/member-api";
import { SITES } from "@/lib/site";

// BayConnect Travel & Mobility Guide (MOD-010) client: types, the client's wording and small pure helpers. Wording marked
// CLIENT-REVIEW is ours: the client document wrote several summaries in Bangla and English only is built for now.

export const COPY = {
  pill: "BayConnect Travel & Mobility Guide",
  tagline: "Smart Mobility. Easy Settlement. Zero Cost Connections.",
  h1: "Connecting Wales & Bangladesh through Smart Mobility & Settlement Guidance",
  sub: "Your trusted, non-commercial social bridge for airport carpooling, newcomer 7-day survival toolkits, and diaspora heritage travel.",
  ecosystem:
    "One Account. One Verification. One Dashboard. Access BSD Wales Directory, Privilege Pass, Marketplace, Housing, Jobs,Travel and Community Services through a single BayConnect profile.", // verbatim, including "Jobs,Travel"
  journeyPills: ["Arrive", "Settle", "Travel", "Save", "Connect"],
  ribbon: ["100% Free Service", "DVLA Fuel-Cap Protected", "Non-Commercial & Legal", "GDPR-Compliant Purge", "South Wales Focused (SA1–SA34)"],
  journeyTitle: "Choose Your Travel Journey",
  journeyTag: "Quickly access the guidance that matters most to you.",
  sosTitle: "Emergency Assistance & Community Crisis Signposting",
  settleTitle: "South Wales Newcomer & Student Settlement Hub",
  settleTag: "Your complete 7-day onboarding checklist, student travel discounts, and local council utilities in one place.",
  rideTitle: "Non-Commercial Airport & Regional Fuel-Cap Carpooling",
  rideTag: "Safe, cost-sharing carpooling adhering strictly to UK DVLA rules.",
  bdTitle: "UK Bangladesh Heritage Travel & NVR Helper",
  bdTag: "Comprehensive guidance for diaspora travel, consular NVR forms, and local transit.",
  walesTitle: "Explore South Wales & Local BSD Directory",
  walesTag: "Discover local attractions, Halal dining, and partner discounts with BSD Wales.",
  faqTitle: "Frequently Asked Questions",
  servicesTitle: "Connected BayConnect Services & Ecosystem Hubs",
  servicesTag: "One Account. One Verification. Access all South Wales community hubs seamlessly.",
  oisc: "BayConnect CIC provides community signposting and resource navigation. We do not provide immigration advice as defined under Section 82 of the Immigration and Asylum Act 1999.",
  consular: "BayConnect CIC is an independent signposting initiative and is NOT an official visa processing agency, licensed solicitor, or representative of the Bangladesh High Commission.",
  noParcel: "Solo unaccompanied parcels prohibited.",
} as const;

export const JOURNEYS = [
  { href: "#settle", icon: "", title: "New To Wales", lines: ["7-Day Settlement Checklist", "BRP, Bank, GP & NHS Setup Guide", "Postcode Bin Collection Reminder"], cta: "Start Newcomer Journey" },
  { href: "#bangladesh", icon: "", title: "Going To Bangladesh", lines: ["NVR Application & Document Guide", "High Commission Consular Helper", "Dhaka/Sylhet Airport to Region Transit"], cta: "View Bangladesh Travel Guide" },
  { href: "/travel/rides", icon: "", title: "DVLA Ride Sharing", lines: ["DVLA Fuel-Cap Protected Carpooling", "Swansea LHR / CWL Airport Shuttles", "Verified Student & Resident Drivers"], cta: "Find or Post a Ride" },
  { href: "#wales", icon: "", title: "Explore South Wales", lines: ["Gower, Mumbles & Brecon Attractions", "BSD Wales Halal Dining Locator", "Local Transit & Bus Pass Hacks"], cta: "Discover South Wales" },
] as const;

export const SOS_LINES = [
  { label: "Urgent NHS Medical Helpline (111)", tel: "tel:111" },
  { label: "Samaritans (116 123)", tel: "tel:116123" }, // CLIENT-REVIEW: the document printed "116, 123"
  { label: "UK Police / Fire / Emergency (999/101)", tel: "tel:999" },
  { label: "Bangladesh High Commission London (+44 20 7584 0081)", tel: "tel:+442075840081" },
] as const;

export type ChecklistDay = { day: number; title: string; summary: string; ctas: { label: string; href: string }[] };
// Day titles and button labels are the client's. CLIENT-REVIEW: the summaries are our English wording of the client's Bangla
// text, and the links are official pages where we know one, otherwise the Newcomer Portal.
export const CHECKLIST: ChecklistDay[] = [
  { day: 1, title: "Transit to Swansea (LHR/CWL/LGW Swansea)", summary: "National Express coaches (508 / 201), GWR train services, travel time of 3.5 to 4 hours and a comparison of luggage limits.",
    ctas: [{ label: "Open Day 1 Full Guide", href: "/portal/newcomers" }, { label: "View Terminal Maps", href: "#transit" }] },
  { day: 2, title: "BRP Collection & Online eVisa Setup", summary: "How to collect a BRP from a Swansea Post Office, update the UK immigration dashboard and generate an online eVisa Share Code.",
    ctas: [{ label: "BRP Post Office Locator", href: "/portal/newcomers" }, { label: "eVisa Setup Guide", href: "https://www.gov.uk/get-access-evisa" }] },
  { day: 3, title: "GP & NHS 111 Registration", summary: "Find the nearest NHS GP practice by postcode, fill in the online form and learn how to use the free helplines (111 / 999).",
    ctas: [{ label: "Find My Local GP", href: "https://www.nhs.uk/service-search/find-a-gp" }, { label: "How NHS Works", href: "https://www.nhs.uk/nhs-services/" }] },
  { day: 4, title: "Monzo / Starling / Lloyds Bank Account Opening", summary: "A short walkthrough for opening a digital bank account with your passport and proof of student status.",
    ctas: [{ label: "Bank Comparison Chart", href: "/portal/newcomers" }, { label: "Student Status Letter Guide", href: "/portal/students" }] },
  { day: 5, title: "UK SIM Card & Mobile Network Setup", summary: "Affordable international data packages (giffgaff, VOXI, Lyca Mobile) and how to activate a free eSIM.",
    ctas: [{ label: "Order Free SIM Card", href: "/portal/newcomers" }] },
  { day: 6, title: "Student Council Tax Exemption Certificate", summary: "Full-time students can be exempt from council tax. Ask your university for the exemption certificate and send it to the council.",
    ctas: [{ label: "Apply Council Tax Exemption", href: "https://www.gov.uk/council-tax/discounts-for-full-time-students" }] },
  { day: 7, title: "Waste & Recycling Rules (Pink/Black/Green Bags)", summary: "Swansea Council's rules on waste, the colours of the recycling bags and how to put rubbish out correctly.",
    ctas: [{ label: "Recycling Rules Guide", href: "https://www.swansea.gov.uk/recycling" }] },
];

export const STUDENT_CARDS = [
  { icon: "", title: "16-25 & Student Railcard", lines: ["Save 1/3 on all UK train fares", "How to apply using .ac.uk email", "Link with Oyster/Contactless"], cta: "Apply Railcard Guide", href: "https://www.16-25railcard.co.uk/" },
  { icon: "", title: "First Bus & Unicycle Student Pass", lines: ["Unlimited travel across Swansea", "Bay & Singleton Campus Shuttle", "MKey App setup & M-Ticket passes"], cta: "View Student Bus Passes", href: "https://www.firstbus.co.uk/swansea-and-south-west-wales" },
  { icon: "", title: "Trainline & GWR Smart Tickets", lines: ["Split-ticketing for cheap travel", "Swansea to London Paddington route", "Advance ticket booking hacks"], cta: "Route & Fare Helper", href: "https://www.gwr.com/" },
  { icon: "", title: "National Express Airport Coach", lines: ["1/3 off with Young Person Coachcard", "Direct routes LHR/CWL Swansea", "Luggage allowance & terminal map"], cta: "Airport Coach Guide", href: "https://www.nationalexpress.com/" },
] as const;

export const NVR_TABS = [
  {
    key: "docs", label: "NVR Documents",
    lines: ["Document Checklist & Fee Structure (London & Birmingham Assistant High Comm)", "Step-by-Step Online Application Portal Walkthrough"],
    // CLIENT-REVIEW: the client has not supplied the document list or the fees, so the page points to the official source.
    note: "The full document list is being prepared. Please check the official Bangladesh High Commission source before you apply.",
  },
  {
    key: "rules", label: "Consular Rules",
    lines: ["Consular Verification Timestamp shown below", "Statutory Consular Disclaimer"],
    note: "Rules change. Always confirm with the High Commission.",
  },
  {
    key: "transit", label: "Regional Airport Transit",
    lines: ["Dhaka (DAC) & Sylhet (ZYL) Airport Exit Protocols", "Safe Regional Transit: Airport to Raipur, Noakhali, Sylhet, Chittagong"],
    // CLIENT-REVIEW: our general safety wording until the client supplies route advice.
    note: "Use a licensed or pre-booked taxi from the official rank, agree the fare before you start, and share your trip details with family.",
  },
] as const;

export const ATTRACTIONS = ["Gower Peninsula", "Mumbles Pier", "Swansea Castle & Marina", "Brecon Beacons", "Cardiff Bay", "Snowdonia"].map((name) => ({
  name,
  href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(name)}`,
}));
const dir = (q: string) => `${SITES.bsd.origin}/search?q=${encodeURIComponent(q)}`;
export const DIRECTORY_FILTERS = [
  { label: "Halal Food", href: dir("halal") },
  { label: "Asian Grocery", href: dir("asian grocery") },
  { label: "Local Taxi", href: dir("taxi") },
] as const;

export const FAQ = [
  { q: "Is the BayConnect Travel Guide completely free to use?", a: "Yes, 100% free with zero commission or hidden fees for all South Wales residents, students, and visitors." },
  { q: "How does the DVLA Cost Upper-Cap protect ride-share drivers and passengers?", a: "It calculates exact fuel and toll costs for shared journeys, enforcing a maximum price cap per seat. This ensures compliance with UK DVLA carpooling rules without invalidating personal car insurance." },
  { q: "Can I send solo packages or parcels via Ride Share?", a: "No. For legal, customs, and aviation security reasons, BayConnect Ride Share strictly prohibits unaccompanied parcel carrying." },
  { q: 'How does the "Welcome Swansea Cheat-Sheet" work without UK mobile data?', a: "You can download and save the 1-page PDF version while in Bangladesh or on airport Wi-Fi. It runs 100% offline on your phone or printout." },
  { q: "Is Ride Share covered by BayConnect insurance?", a: "No. Drivers and passengers participate independently. BayConnect only provides community signposting and communication tools." },
] as const;

export const SERVICES = [
  { icon: "", title: "Housing & Sublet Shield", text: "Verified rooms, anti-scam viewing tips, and rent PW to PCM calculator.", cta: "Explore Housing", href: "/housing" },
  { icon: "", title: "Jobs, Skills & Career Hub", text: "Student 20h UKVI safe jobs, ATS CV builder, and National Minimum Wage roles.", cta: "Find Jobs", href: "/jobs" },
  { icon: "", title: "Privilege Pass & Deals", text: "Exclusive local discounts and dynamic QR pass across 50+ merchants in SA1–SA34.", cta: "View Local Deals", href: SITES.card.origin },
  { icon: "", title: "BSD Wales Directory", text: "Verified local Bangladeshi businesses, halal dining, Asian groceries, and trades.", cta: "Search Directory", href: SITES.bsd.origin },
  { icon: "", title: "Community Marketplace", text: "Zero-commission P2P trading, B2B equipment, and free give-away items.", cta: "Browse Marketplace", href: SITES.market.origin },
  { icon: "", title: "Community Care & Support Hub", text: "Confidential support, emergency foodbank signposts, and festivity care packs.", cta: "Request Support", href: "/care" },
  { icon: "", title: "Student Portal", text: "University academic guides, campus support, and student-specific resources.", cta: "Access Student Hub", href: "/portal/students" },
  { icon: "", title: "Newcomer Portal", text: "First 30-day arrival checklist, GP registration, UK bank account, and council tax setup.", cta: "Access Newcomer Hub", href: "/portal/newcomers" },
] as const;

// Action chips and the search box. No AI: a plain keyword match over this small index, with a few Banglish words.
export const SEARCH_INDEX: { label: string; href: string; words: string[] }[] = [
  { label: "Newcomer Kit", href: "#settle", words: ["newcomer", "kit", "brp", "gp", "bank", "sim", "evisa", "settle", "council"] },
  { label: "Ride Share", href: "/travel/rides", words: ["ride", "share", "carpool", "lift", "dvla", "airport"] },
  { label: "NVR Guide", href: "#bangladesh", words: ["nvr", "visa", "bangladesh", "high", "commission", "consular", "dhaka", "sylhet"] },
  { label: "Airport transit and coaches", href: "#transit", words: ["heathrow", "bus", "coach", "train", "lhr", "gatwick", "cardiff", "bristol", "transit", "kothay", "theke"] },
  { label: "Student Transit", href: "#settle", words: ["student", "railcard", "coachcard", "savings", "discount"] },
  { label: "Local Wales", href: "#wales", words: ["gower", "mumbles", "brecon", "tourism", "halal", "dining", "wales"] },
  { label: "Emergency SOS", href: "#sos", words: ["emergency", "sos", "help", "police", "nhs", "999", "111"] },
];

export function searchTravel(q: string): { label: string; href: string }[] {
  const words = q.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 1);
  if (words.length === 0) return [];
  return SEARCH_INDEX.filter((e) => words.some((w) => e.words.some((x) => x.startsWith(w) || w.startsWith(x)))).map(({ label, href }) => ({ label, href }));
}

// ---- checklist progress (browser first, the account when signed in) ----

export const CHECKLIST_KEY = "bc-travel-checklist";
export const progressLine = (done: number) => `Your Onboarding Progress: ${done} / 7 Days Completed (${Math.round((done / 7) * 100)}%)`;

export function readDays(store?: Pick<Storage, "getItem"> | null): number[] {
  try {
    const v = JSON.parse((store ?? localStorage).getItem(CHECKLIST_KEY) ?? "[]");
    return Array.isArray(v) ? [...new Set(v.filter((n): n is number => Number.isInteger(n) && n >= 1 && n <= 7))].sort() : [];
  } catch {
    return [];
  }
}
export function writeDays(days: number[], store?: Pick<Storage, "setItem"> | null): void {
  try {
    (store ?? localStorage).setItem(CHECKLIST_KEY, JSON.stringify(days));
  } catch {
    // Not remembered; the tick still shows for this visit.
  }
}
/** Browser ticks and account ticks together: a tick is never lost by signing in. */
export const mergeDays = (a: number[], b: number[]) => [...new Set([...a, ...b])].sort((x, y) => x - y);

// ---- API ----

export type Destination = { key: string; name: string; miles: number };
export type TravelSettings = {
  ratePencePerMile: number; nvrVerified: string; nvrFeeNote: string; consent: string; maxSeats: number; maxMiles: number;
  destinations: Destination[]; luggage: { value: string; label: string }[]; splitTicketOverPence: number;
};
export type Ride = {
  ref: string; originZone: string; destinationKey: string; destinationName: string; departureAt: string; totalSeats: number; seatsAvailable: number; capPence: number; askedPence: number;
  luggageLabel: string; vehicle: string; status: string; hideReason?: string | null; driver: { name: string; student: boolean; volunteer: boolean; resident?: boolean };
};
export type RidePage = { total: number; page: number; pageSize: number; items: Ride[] };
export type TransitRoute = { id: string; origin: string; destination: string; mode: string; operator: string; service: string; departures: string; durationMin: number; farePence: number | null; note: string | null; bookUrl: string | null };
export type Summary = { activeRides: number; ridesPosted: number; guideDownloads: number };
export type Option = { mode: string; label: string; pence: number; note: string };

export const gbp = (pence: number) => `£${(pence / 100).toFixed(2)}`;
export const duration = (min: number) => `${Math.floor(min / 60)}h ${String(min % 60).padStart(2, "0")}m`;
export const whenLabel = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { timeZone: "Europe/London", weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/** Mirror of the server rule, only to preview the cap while the driver types. The server decides. */
export const capPreview = (miles: number, tollsPence: number, seats: number, rate: number) => (seats < 1 ? 0 : Math.max(0, Math.floor((miles * rate + tollsPence) / seats)));

export const getRides = (apiBase: string, qs: string) => apiCall<RidePage>(apiBase, `travel/rides${qs}`);
export const getMyRides = (apiBase: string) => apiCall<{ items: Ride[] }>(apiBase, "travel/rides/mine");
export const postRide = (apiBase: string, body: unknown) => apiCall<{ ok: true; ref: string; capPence: number }>(apiBase, "travel/rides", { method: "POST", body });
export const patchRide = (apiBase: string, ref: string, body: unknown) => apiCall<{ ok: true }>(apiBase, `travel/rides/${ref}`, { method: "PATCH", body });
export const rideContact = (apiBase: string, ref: string) => apiCall<{ link: string }>(apiBase, `travel/rides/${ref}/contact`);
export const getSavings = (apiBase: string, to: string) => apiCall<{ destination: string; options: Option[]; splitTicketTip: boolean }>(apiBase, `travel/savings?to=${encodeURIComponent(to)}`);
export const getChecklist = (apiBase: string) => apiCall<{ days: number[] }>(apiBase, "travel/checklist");
export const putChecklist = (apiBase: string, days: number[]) => apiCall<{ days: number[] }>(apiBase, "travel/checklist", { method: "PUT", body: { days } });
export const countDownload = (apiBase: string, slug: string) => apiCall<{ ok: true }>(apiBase, `resources/items/${slug}/download`, { method: "POST", body: {} });

/** Used only when the API cannot be reached while the page renders. Same keys as the API list. */
export const FALLBACK_SETTINGS: Pick<TravelSettings, "nvrVerified" | "nvrFeeNote" | "destinations"> = {
  nvrVerified: "October 2026",
  nvrFeeNote: "Fees are set by the Bangladesh High Commission and change. Check the official High Commission website before you pay.",
  destinations: [
    { key: "LHR_T5", name: "London Heathrow T5", miles: 190 }, { key: "LHR_T2_3", name: "London Heathrow T2/T3", miles: 190 }, { key: "LGW", name: "London Gatwick", miles: 235 },
    { key: "CWL", name: "Cardiff Airport", miles: 50 }, { key: "BRS", name: "Bristol Airport", miles: 85 }, { key: "CARDIFF", name: "Cardiff Central", miles: 42 }, { key: "OTHER", name: "Other destination", miles: 0 },
  ],
};

/** Day, time and place carried over from an event page. Anything malformed is dropped. */
export function readTrip(sp: Record<string, string | string[] | undefined>): { at: string; place: string } | undefined {
  const { at, place } = sp;
  return typeof at === "string" && typeof place === "string" && place.trim() && /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(at) ? { at, place: place.trim().slice(0, 80) } : undefined;
}
