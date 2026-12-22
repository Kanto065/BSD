import { apiGet } from "@/lib/api";
import { ApiError } from "@/lib/admin-session";
import { apiCall } from "@/lib/member-api";
import { SITES } from "@/lib/site";

// Housing & Sublet Shield client (MOD-005). Server pages read the public /housing routes through apiGet; the post flow,
// messages and reports run in the browser. Copy follows the client's master document; unclear text is marked CLIENT-REVIEW.

export type HousingKind = "STUDENT_SUBLET" | "ROOM_SHARE" | "FAMILY_HOME" | "WHOLE_PROPERTY";
export type HousingImage = { url: string; thumbUrl: string; width: number; height: number };
export type CouncilTax = { district: string; authority: string; band: string; monthlyPence: number | null };
export type HousingItem = {
  id: string; videoUrl?: string | null; councilTax?: CouncilTax | null;
  slug: string; title: string; kind: HousingKind; term: "SHORT" | "LONG";
  rentPence: number; rentPeriod: "PW" | "PCM"; rentPcmPence: number; rentPwPence: number; depositPence: number | null;
  billsIncluded: boolean; billsNote: string | null; councilTaxExempt: boolean; epcRating: string | null; femaleOnly: boolean; accessible: boolean;
  bedrooms: number | null; availableFrom: string | null; availableTo: string | null;
  postcodeDistrict: string; postcode: string | null; areaLabel: string | null; hideFullAddress: boolean; contactMode: "SECURE" | "COMMERCIAL";
  badges: string[]; createdAt: string; image: HousingImage | null;
};
export type HousingDetail = Omit<HousingItem, "image" | "councilTax"> & {
  status: "ACTIVE" | "LET"; description: string; images: HousingImage[];
  councilTax: { authority: string; band: string; monthlyPence: number | null; note: string | null } | null;
};
export type HousingPage = { total: number; page: number; pageSize: number; items: HousingItem[] };

// ---- client wording (verbatim from the master document) ----

export const HERO = {
  pill: "BAYCONNECT HOUSING & SUBLET SHIELD",
  slogan: "Find. Verify. Connect. Move Safely.",
  h1: "Find Verified Rooms, Student Sublets & Safe Housing Across South Wales.",
  sub: "BayConnect Housing & Sublet Shield connects students, newcomers, families and tenants with trusted accommodation across Swansea, Neath Port Talbot & Carmarthenshire (SA1–SA34).",
  trust: "Never transfer money before viewing property in person or via verified video!",
  oneAccount: "One Account. One Verification. One Dashboard. Access Housing Shield, BSD Directory, Privilege Pass, Marketplace and Community Services through a single BayConnect profile.",
};
export const SEARCH_PLACEHOLDER = "Search rooms, sublets, postcodes (e.g., SA1, SA2) or keywords...";
export const SEARCH_PILLS = [
  { label: "All Rooms", params: {} },
  { label: "Student Sublets", params: { tenure: "SUBLET" } },
  { label: "Bills Included", params: { bills: "true" } },
  { label: "Female Only", params: { femaleOnly: "true" } },
  { label: "Family Homes", params: { kind: "FAMILY_HOME" } },
  { label: "Room Share", params: { tenure: "ROOM_SHARE" } },
  { label: "Whole Property", params: { tenure: "WHOLE_PROPERTY" } },
] as const;
// Section 2.3 shortcuts. The document calls the last one AI Contract Analyzer. It opens our red-flag checklist, which
// uses a fixed list of phrases and no AI, so the label says what it is. CLIENT-REVIEW.
export const SHORTCUTS = [
  { label: "Student Housing", href: "/housing/search?tenure=SUBLET" },
  { label: "Family Homes", href: "/housing/search?kind=FAMILY_HOME" },
  { label: "Rent Calc", href: "/housing/tools" },
  { label: "Room Shares", href: "/housing/search?tenure=ROOM_SHARE" },
  { label: "Video Walkthrough", href: "/housing/search?video=true" },
  { label: "Move-In Vault", href: "/housing/vault" },
  { label: "Night Stay", href: "/housing/emergency" },
  { label: "Contract Swap Form", href: "/housing/sublet-consent" },
  { label: "Contract Red Flags", href: "/housing/tools#c-h" },
] as const;
export const ROOMMATES = {
  title: "Find Compatible Roommates",
  tagline: "Match with people who share similar lifestyles and housing preferences.",
  find: "Find Compatible Roommates",
  create: "Create Roommate Profile",
} as const;
export const TRAITS = { QUIET_STUDY: "Quiet Study Hours", HALAL_FOOD: "Halal Food Only", CLEANLINESS: "Cleanliness Focused", FEMALE_ONLY: "Female Only" } as const;
export type Trait = keyof typeof TRAITS;
export const SUPPORT_TILES = {
  title: "Student & Newcomer Support",
  tagline: "Everything you need to settle safely and confidently.",
  tiles: [
    { label: "Student Housing", line: "Verified student sublets & campus proximity.", href: "/housing/search?tenure=SUBLET" },
    { label: "Safe Part-Time Jobs", line: "Student-friendly hours & NI/Tax guidance.", href: "/jobs" },
    { label: "Travel & Transport", line: "Local SA1-SA34 bus routes & station connections.", href: "/travel" },
    { label: "GP Registration", line: "NHS Wales GP signposting & medical access.", href: "/portal?category=GP_NHS#guides" },
    { label: "Bank Setup", line: "UK student account opening checklists.", href: "/portal/checklist" },
    { label: "Arrival Support", line: "Airport pickup & newcomer welcome packages.", href: "/portal/welcome-pack" },
  ],
} as const;
export const CATEGORIES = {
  title: "Browse Housing Categories", tagline: "Explore verified housing options across South Wales.",
  cards: [
    { label: "Student Sublets", params: { tenure: "SUBLET" } },
    { label: "Room Share", params: { tenure: "ROOM_SHARE" } },
    { label: "Family Homes", params: { kind: "FAMILY_HOME" } },
    { label: "Whole Property", params: { tenure: "WHOLE_PROPERTY" } },
    { label: "Accessible Housing", params: { accessible: "true" } },
    { label: "Verified Listings", params: { verified: "true" } },
  ],
} as const;
// CLIENT-REVIEW: the card names (section 2.4 list) and the box titles differ by one word ("Protection" or "Shield"); the card list is used.
export const SHIELD = {
  title: "How Housing Shield Protects You",
  tagline: "Helping tenants avoid scams, fraud and unsafe housing practices.",
  cards: [
    { title: "Zero Advance Scam Protection", body: "Never pay any money before in-person or video viewing." },
    { title: "Verified Video Viewing", body: "Request a live video walk-through before committing." },
    { title: "Housing Verified Listings", body: "Listings double-checked by community admins." },
    { title: "Privacy Protected Communication", body: "Chat securely via in-app/WhatsApp generator without revealing private credentials." },
  ],
};
export const FEATURED = { title: "Featured & Verified Listings", tagline: "Discover trusted rooms, sublets and accommodation opportunities." };
export const BENEFITS = {
  title: "Connected BayConnect Benefits", tagline: "Housing is only the beginning. Unlock ecosystem-wide support.",
  cards: [
    { title: "Privilege Pass Perks", body: "Get 15% off local van rentals and moving services.", cta: "Claim Moving Deals", href: SITES.card.origin },
    { title: "Marketplace Mutual Aid", body: "Find free furniture & home essentials via Give Away.", cta: "Browse Free Items", href: SITES.market.origin },
    { title: "BSD Wales Directory", body: "Connect with registered letting & estate agents.", cta: "Find Letting Agents", href: SITES.bsd.origin },
    { title: "Jobs Hub Synergy", body: "Access verified local student jobs and safe flexible shifts.", cta: "Explore Local Jobs", href: "/jobs" },
    { title: "Travel Hub Guidance", body: "Student route maps, bus passes & arrival transport guides.", cta: "View Travel Routes", href: "/travel" },
    { title: "Community Care", body: "Support for families, legal aid, & local community drop-ins.", cta: "Get Community Care", href: "/care" },
  ],
};
export const FAQ_SECTION = {
  title: "Frequently Asked Questions",
  tagline: "Everything you need to know about secure renting, subletting, scam protection, and tenancy rights in South Wales.",
  items: [
    { q: "Is listing a room, sublet, or property on BayConnect Housing Shield completely free?", a: ["Yes! BayConnect Housing & Sublet Shield is 100% free for students, residents, families, and housing providers, operating on a zero-commission community support model."] },
    { q: "How does the \"Zero-Advance Scam Shield\" protect me from rental fraud?", a: ["We strictly enforce our core rule: Never transfer advance deposits or holding fees before an in-person or verified virtual viewing. All listings require verified user identities, and our system flags suspicious requests instantly."] },
    { q: "What is the difference between Resident Verified, Housing Verified, and Community Verified badges?", a: ["Resident Verified: Basic identity confirmation via Central SSO.", "Housing Verified: Property documents and postcode checks completed.", "Community Verified: Trusted feedback and validation from local South Wales community members."] },
    { q: "How do I use the PW to PCM Rent Calculator and 5-Week Deposit Cap Tool?", a: ["Simply enter your quoted weekly rent (PW) into our smart calculator tool, and it instantly converts it to monthly rent (PCM) while calculating the legal maximum 5-week deposit cap allowed under UK tenancy laws."] },
    { q: "Can I transfer or swap my student tenancy contract mid-term if I move away?", a: ["Yes! Our Sublet Contract Lead Swap & Consent Wizard provides standard templates and guidance to safely transfer your remaining tenancy contract to another student without unlawful penalties."] },
    { q: "What should I do if I suspect a fraudulent listing or rogue landlord?", a: ["Use our 2-click Report Engine on any listing card. Once 3 independent reports are flagged, the post is automatically sent to moderation, and our safety team investigates immediately."] },
  ],
};
export const BADGE_LABEL: Record<string, string> = {
  RESIDENT_VERIFIED: "Resident Verified", HOUSING_VERIFIED: "Housing Verified", TRUSTED_PARTNER: "Trusted Housing Partner", COMMUNITY_VERIFIED: "Community Verified",
};
export const BADGE_STYLE: Record<string, string> = {
  RESIDENT_VERIFIED: "bg-green-50 text-green-900 ring-green-300", HOUSING_VERIFIED: "bg-yellow-50 text-yellow-900 ring-yellow-300",
  TRUSTED_PARTNER: "bg-amber-100 text-amber-950 ring-amber-400", COMMUNITY_VERIFIED: "bg-sky-50 text-sky-900 ring-sky-300",
};
export const FINAL_CTA = {
  title: "Find Your Safe Home or Trusted Tenant Today",
  tagline: "One Account. One Verification. One Dashboard.",
  // The document spells the last button "Safty Guide". Written correctly here. CLIENT-REVIEW.
  buttons: [{ label: "Search Verified Housing", href: "/housing/search" }, { label: "Post a Room/ Sublet Free", href: "/housing/post" }, { label: "Safety Guide", href: "/housing/safety" }],
};
export const TRUST_RIBBON = {
  title: "Why Trust BayConnect Housing & Sublet Shield?",
  pills: ["Zero-Advance Scam Protection", "UK Tenancy & TDS Compliant", "UK GDPR 24-Hour ID Purge", "Verified South Wales Postcodes (SA1–SA34)", "Encrypted In-App Communication", "100% Free Community Model"],
};
export const ANTI_SCAM_BANNER = "Never transfer money before seeing the room or item in person.";
export const TOOLS_HEAD = { title: "Smart Housing Tools & Protection Centre", tagline: "Free tools to make better housing decisions." };
export const HELP_HEAD = "Emergency Shelter & Dispute Mediation";
export const COUNTERS_LABEL = { listings: "Housing Listings", hosts: "Verified Hosts", coverage: "SA1-SA34 Coverage" };
export const LEGAL_TEXT = "I agree that BayConnect is a neutral platform and holds no liability for tenancies, payments or the condition of the property."; // CLIENT-REVIEW: not in the master document

export const KIND_LABEL: Record<HousingKind, string> = { STUDENT_SUBLET: "Student Sublet", ROOM_SHARE: "Room Share", FAMILY_HOME: "Family Home", WHOLE_PROPERTY: "Whole Property" };

// ---- display helpers ----

const pounds = (p: number) => `£${Number.isInteger(p / 100) ? p / 100 : (p / 100).toFixed(2)}`;
/** "£450 / Month (£103.85/week)" or "£100 / Week (£433.33/month)". */
export function rentLabel(l: Pick<HousingItem, "rentPence" | "rentPeriod" | "rentPcmPence" | "rentPwPence">): string {
  return l.rentPeriod === "PCM" ? `${pounds(l.rentPence)} / Month (${pounds(l.rentPwPence)}/week)` : `${pounds(l.rentPence)} / Week (${pounds(l.rentPcmPence)}/month)`;
}
export const depositLabel = (p: number | null) => (p === null ? "Deposit: ask the host" : `Deposit ${pounds(p)}`);
export const placeLabel = (l: Pick<HousingItem, "hideFullAddress" | "areaLabel" | "postcode" | "postcodeDistrict">) =>
  l.hideFullAddress ? l.areaLabel ?? `Location: ${l.postcodeDistrict}` : l.postcode ?? l.postcodeDistrict;
export const termLabel = (t: "SHORT" | "LONG") => (t === "SHORT" ? "Short term (1-3 months)" : "Long term (6-12 months)");
export const mediaUrl = (url: string) => (url.startsWith("/") && process.env.NODE_ENV === "production" ? SITES.bsd.origin + url : url);

/** The address a YouTube or Vimeo link plays at inside the page, or null for anything else. */
export function videoEmbed(url: string | null | undefined): string | null {
  const yt = url?.match(/^https:\/\/(?:(?:www\.|m\.)?youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([\w-]{11})/);
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}`;
  const vimeo = url?.match(/^https:\/\/(?:www\.)?vimeo\.com\/(\d+)/);
  return vimeo ? `https://player.vimeo.com/video/${vimeo[1]}` : null;
}

/** Search address built from the filter values. Empty values are left out. */
export function searchHref(p: Record<string, string | undefined>): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(p)) if (v) qs.set(k, v);
  const s = qs.toString();
  return s ? `/housing/search?${s}` : "/housing/search";
}

// ---- server reads ----

export const housingList = (params: Record<string, string | undefined>) => {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) qs.set(k, v);
  return apiGet<HousingPage>(`/housing/listings?${qs.toString()}`);
};
export const housingDetail = (slug: string) => apiGet<HousingDetail>(`/housing/listings/${encodeURIComponent(slug)}`);
export const housingStats = () => apiGet<{ listings: number; verifiedHosts: number }>("/housing/stats");
export const housingSettings = () => apiGet<{ depositCapWeeks: number }>("/housing/settings");
export const councilTaxRows = () => apiGet<{ rows: { district: string; authority: string; band: string; monthlyPence: number | null; note: string | null }[] }>("/housing/council-tax");

// ---- browser calls ----

export const REPORT_REASONS = ["Scam or fraud", "Wrong information", "Fake photos", "Asked for money before viewing", "Offensive content", "Other"] as const;
export const CONTACT_WAIT_SECONDS = 10;

export type PostValues = {
  kind: HousingKind | ""; term: "SHORT" | "LONG" | ""; title: string; description: string; rent: string; rentPeriod: "PW" | "PCM"; deposit: string;
  billsIncluded: boolean; billsNote: string; councilTaxExempt: boolean; epcRating: string; femaleOnly: boolean; accessible: boolean; bedrooms: string;
  videoUrl: string; availableFrom: string; availableTo: string; postcode: string; hideFullAddress: boolean; whatsapp: string; phone: string; legalAcknowledged: boolean;
};
export const emptyPost: PostValues = {
  kind: "", term: "", title: "", description: "", rent: "", rentPeriod: "PCM", deposit: "", billsIncluded: false, billsNote: "", councilTaxExempt: false,
  epcRating: "", femaleOnly: false, accessible: false, bedrooms: "", videoUrl: "", availableFrom: "", availableTo: "", postcode: "", hideFullAddress: true,
  whatsapp: "", phone: "", legalAcknowledged: false,
};
export const POST_STEPS = ["Type", "Details", "Place and photos", "Review"] as const;
export const MAX_IMAGES = 5;
export type Errors = Record<string, string | undefined>;

export function validatePostStep(step: number, v: PostValues): Errors {
  const e: Errors = {};
  if (step === 0) {
    if (!v.kind) e.kind = "Choose what you are offering.";
    if (!v.term) e.term = "Choose the length of the let.";
  }
  if (step === 1) {
    if (v.title.trim().length < 5) e.title = "The title must be at least 5 characters.";
    if (v.description.trim().length < 20) e.description = "The description must be at least 20 characters.";
    if (!/^\d{1,5}(\.\d{1,2})?$/.test(v.rent.trim()) || Number(v.rent) < 1) e.rent = "Enter the rent in pounds, for example 450.";
    if (v.deposit.trim() && !/^\d{1,5}(\.\d{1,2})?$/.test(v.deposit.trim())) e.deposit = "Enter the deposit in pounds.";
    if (v.videoUrl.trim() && !videoEmbed(v.videoUrl.trim())) e.videoUrl = "Use a YouTube or Vimeo link that starts with https.";
    if (v.femaleOnly && v.kind !== "ROOM_SHARE") e.femaleOnly = "Female only is allowed for a room share only.";
  }
  if (step === 2) {
    if (!/^[A-Za-z]{1,2}\d[A-Za-z\d]?\s*\d[A-Za-z]{2}$/.test(v.postcode.trim())) e.postcode = "Enter a full UK postcode, for example SA1 4PE.";
    if (v.whatsapp.replace(/\D/g, "").length < 10) e.whatsapp = "Enter a valid phone number. It stays hidden until you approve a request.";
  }
  if (step === 3 && !v.legalAcknowledged) e.legalAcknowledged = "Please tick this box to continue.";
  return e;
}
export const hasErrors = (e: Errors) => Object.values(e).some(Boolean);
export const stepForField = (f: string) =>
  ["kind", "term"].includes(f) ? 0 : ["postcode", "whatsapp", "phone", "images", "hideFullAddress"].includes(f) ? 2 : f === "legalAcknowledged" ? 3 : 1;

export function buildPostForm(v: PostValues, files: File[]): FormData {
  const f = new FormData();
  const put = (k: string, val: string | boolean) => f.append(k, String(val));
  put("kind", v.kind); put("term", v.term); put("title", v.title.trim()); put("description", v.description.trim());
  put("rent", v.rent.trim()); put("rentPeriod", v.rentPeriod);
  if (v.deposit.trim()) put("deposit", v.deposit.trim());
  put("billsIncluded", v.billsIncluded);
  if (v.billsIncluded && v.billsNote.trim()) put("billsNote", v.billsNote.trim());
  put("councilTaxExempt", v.councilTaxExempt);
  if (v.epcRating) put("epcRating", v.epcRating);
  put("femaleOnly", v.femaleOnly && v.kind === "ROOM_SHARE"); put("accessible", v.accessible);
  if (v.bedrooms.trim()) put("bedrooms", v.bedrooms.trim());
  if (v.videoUrl.trim()) put("videoUrl", v.videoUrl.trim());
  if (v.availableFrom) put("availableFrom", v.availableFrom);
  if (v.availableTo) put("availableTo", v.availableTo);
  put("postcode", v.postcode.trim()); put("hideFullAddress", v.hideFullAddress);
  put("whatsapp", v.whatsapp.trim());
  if (v.phone.trim()) put("phone", v.phone.trim());
  put("legalAcknowledged", v.legalAcknowledged);
  for (const file of files.slice(0, MAX_IMAGES)) f.append("images", file);
  return f;
}

export async function createHousingListing(apiBase: string, v: PostValues, files: File[]): Promise<{ slug: string; held: boolean }> {
  const res = await fetch(`${apiBase}/housing/listings`, { method: "POST", credentials: "include", body: buildPostForm(v, files) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error ?? "Could not post the listing. Please try again.", data.fieldErrors ?? {});
  return { slug: data.listing.slug, held: Boolean(data.held) };
}

const e = encodeURIComponent;
export const sendHousingMessage = (apiBase: string, id: string, kind: "MESSAGE" | "CONTACT_REQUEST", body: string) =>
  apiCall<{ ok: true; banner: string }>(apiBase, `housing/listings/${e(id)}/messages`, { method: "POST", body: { kind, body } });
export const reportHousing = (apiBase: string, id: string, reason: string, note?: string) =>
  apiCall<{ ok: true; already?: boolean }>(apiBase, `housing/listings/${e(id)}/report`, { method: "POST", body: { reason, ...(note?.trim() ? { note: note.trim() } : {}) } });
export const saveHousing = (apiBase: string, id: string, on: boolean) => apiCall<{ saved: boolean }>(apiBase, `housing/saves/${e(id)}`, { method: on ? "PUT" : "DELETE" });
export const savedHousing = (apiBase: string) => apiCall<{ items: (HousingItem & { id: string })[] }>(apiBase, "housing/saves");
export const commercialContactStart = (apiBase: string, slug: string, token?: string) =>
  apiCall<{ ready: boolean; retryAfterSeconds?: number; token?: string; phone?: string; whatsapp?: string; draft?: string }>(apiBase, `housing/listings/${e(slug)}/contact${token ? `?token=${e(token)}` : ""}`);
export const requestContactStart = (apiBase: string, id: string, token?: string) =>
  apiCall<{ ready: boolean; retryAfterSeconds?: number; token?: string; whatsapp?: string; phone?: string; draft?: string }>(apiBase, `housing/messages/${e(id)}/contact${token ? `?token=${e(token)}` : ""}`);

export type OwnHousing = HousingItem & { id: string; status: string; description: string; removalReason: string | null; reportCount: number; expiresAt: string; whatsapp: string | null; phone: string | null; postcode: string };
export type HousingMsg = { id: string; kind: "MESSAGE" | "CONTACT_REQUEST"; body: string; status: "PENDING" | "APPROVED" | "DECLINED"; reply: string | null; createdAt: string; listing: { slug: string; title: string; postcodeDistrict: string }; from?: { name: string } };

/** The wa.me address with the prefilled draft, or null when the number is not usable. */
export function whatsappUrl(number: string | null | undefined, draft: string): string | null {
  const digits = (number ?? "").replace(/\D/g, "");
  if (digits.length < 10) return null;
  const intl = digits.startsWith("44") ? digits : digits.startsWith("0") ? `44${digits.slice(1)}` : digits;
  return `https://wa.me/${intl}?text=${encodeURIComponent(draft)}`;
}
