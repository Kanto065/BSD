import { apiCall } from "@/lib/member-api";
import { SITES } from "@/lib/site";

// BayConnect Events (MOD-008) client: types, the client's wording, and small pure helpers. Wording marked CLIENT-REVIEW
// is ours. The FAQ, the section titles and the tagline are copied from the Revision 2 master document.

export type EventCategory = "COMMUNITY" | "CULTURAL" | "STUDENT" | "FAMILY" | "NETWORKING" | "FAITH" | "WORKSHOP" | "SPORTS";
export type TicketKind = "FREE" | "STANDARD" | "STUDENT" | "FAMILY" | "VOLUNTEER" | "PASS";
export type AmenityKey = "prayerRoom" | "halalCatering" | "familyFriendly" | "wheelchairAccess" | "pramFriendly" | "separateSeating" | "newcomerFriendly" | "studentFriendly";

export const CATEGORIES: { value: EventCategory; label: string; hint: string }[] = [
  { value: "COMMUNITY", label: "Community Events", hint: "Neighborhood meetups, street parties" },
  { value: "CULTURAL", label: "Cultural Festivals", hint: "Boishakhi Mela, Eid Reunion, Welsh Heritage" },
  { value: "STUDENT", label: "Student Meetups", hint: "Freshers welcome, campus socials, study groups" },
  { value: "FAMILY", label: "Family Activities", hint: "Kids fun days, picnics, DBS-staffed workshops" },
  { value: "NETWORKING", label: "Networking Events", hint: "B2B meetups, professional seminars" },
  { value: "FAITH", label: "Faith & Community Gatherings", hint: "Iftar drives, interfaith dialogues" },
  { value: "WORKSHOP", label: "Workshops & Training", hint: "CV building, language practice, digital skills" },
  { value: "SPORTS", label: "Sports & Recreation", hint: "Badminton tournaments, football leagues, youth clubs" },
];
export const categoryLabel = (c: EventCategory) => CATEGORIES.find((x) => x.value === c)?.label ?? c;

export const AMENITIES: { key: AmenityKey; label: string }[] = [
  { key: "prayerRoom", label: "Prayer Room" },
  { key: "halalCatering", label: "Halal Catering" },
  { key: "familyFriendly", label: "Family Friendly" },
  { key: "wheelchairAccess", label: "Wheelchair Accessible" },
  { key: "pramFriendly", label: "Pram Friendly" },
  { key: "separateSeating", label: "Separate Seating" },
  { key: "newcomerFriendly", label: "Newcomer Friendly" },
  { key: "studentFriendly", label: "Student Friendly" },
];
export const amenityLabel = (k: string) => AMENITIES.find((a) => a.key === k)?.label ?? k;

export const TICKET_LABEL: Record<TicketKind, string> = {
  FREE: "Free Ticket",
  STANDARD: "Standard Ticket",
  STUDENT: "Student Ticket",
  FAMILY: "Family Bundle Ticket",
  VOLUNTEER: "Volunteer Ticket",
  PASS: "Privilege Pass Ticket",
};
export const TICKET_HINT: Record<TicketKind, string> = {
  FREE: "Quick 1-tap booking for zero-cost events",
  STANDARD: "Community discounted rates",
  STUDENT: "Requires a verified student account",
  FAMILY: "Up to 2 adults and 3 children under a single primary QR ticket",
  VOLUNTEER: "Free pass for verified event staff",
  PASS: "Instant percentage discount for Pass holders",
};

export const COPY = {
  pill: "BAYCONNECT EVENTS, CULTURE & TICKETING HUB | SA1–SA34",
  h1: "Discover Community Events, Cultural Celebrations & Local Experiences",
  sub: "Find festivals, networking events, student meetups, family activities, and community gatherings across South Wales.",
  ecosystem: "One Account. One Pass. One Dashboard. Access Events, Privilege Pass, Housing, Jobs, and Community Services through a single BayConnect profile.",
  motto: "Celebrate Culture. Build Community. Create Belonging.",
  ribbon: ["Community Verified", "Mobile Tickets", "Family Friendly", "Student Friendly", "Free Community Events"],
  memberShortcut: "Already Registered?",
  categoriesTitle: "What Are You Looking For Today?",
  searchPlaceholder: "Search cultural reunion, sports, Iftar, networking, drop-in...",
  featuredTitle: "Featured Community Spotlight",
  feedTitle: "Upcoming Events & Local Gatherings",
  ticketingTitle: "Community Ticketing & Pass Redemption Centre",
  calendarTitle: "Annual Regional Community Calendar",
  calendarTag: "Plan ahead for major cultural, religious, and civic milestones across South Wales.",
  toolkitTitle: "Tools & Resources for Event Organisers",
  toolkitTag: "Empowering local societies, mosques, student clubs, and charities to host events.",
  partnersTitle: "Community Businesses Supporting Local Events",
  gridTitle: "One Account. One Pass. One Community.",
  gridLine: "Your single BayConnect profile connects all 13 hubs across South Wales.",
  faqTitle: "Frequently Asked Questions",
  // CLIENT-REVIEW: the notes below are ours, the document has no payment wording.
  payNote: "Tickets are free to book on BayConnect. Any price shown is paid to the organiser directly. BayConnect does not take payments.",
  hostFree: "Hosting is 100% free for community groups, student societies and local businesses. New events are checked by the BayConnect team before they appear.",
  offlineNote: "Save the page as a PDF to keep your ticket offline. The printed code can be typed in at the door.",
} as const;

// Verbatim from the master document (section 13).
export const FAQ: { q: string; a: string }[] = [
  { q: "Is hosting an event completely free on BayConnect?", a: "Yes, 100% free for all community groups, student societies, and local businesses." },
  { q: "How do 30-Second Dynamic QR Tickets work?", a: "Your ticket auto-refreshes every 30 seconds to prevent screenshot fraud and duplication." },
  { q: "How do students get special event discounts?", a: "Sign in with your .ac.uk email to automatically unlock Student Tier pricing." },
  { q: "How do I log volunteer hours at an event?", a: "Simply scan the organiser's QR code at the event to credit hours to your Impact Hub profile." },
  { q: "How does the DVLA Ride Match integration work?", a: "Click \"Need a Ride?\" on any event card to connect with neighbors sharing fuel costs within legal DVLA limits." },
  { q: "How do Family Bundle Tickets work?", a: "Select the Family Bundle option to book up to 2 Adults and 3 Children under a single primary QR ticket." },
];

// Section 8 milestones. CLIENT-REVIEW: the one line each is ours.
export const MILESTONES = [
  { name: "Ramadan & Eid Gatherings", line: "Iftar drives, Eid reunions and community prayers.", category: "FAITH" },
  { name: "Boishakhi Mela & New Year", line: "Bengali New Year food, music and family fun.", category: "CULTURAL" },
  { name: "Welsh Cultural Week", line: "Welsh heritage, language and traditions.", category: "CULTURAL" },
  { name: "Freshers & Student Welcome Weeks", line: "Welcome events and meetups for new students.", category: "STUDENT" },
  { name: "Annual Community Sports Day", line: "Football, badminton and games for all ages.", category: "SPORTS" },
  { name: "BayConnect Volunteer Awards", line: "Thanking the people who give their time.", category: "COMMUNITY" },
] as const;

// Section 11. Static links to the Directory categories that match each service (CLIENT-REVIEW: the mapping is ours).
export const PARTNER_CATEGORIES = [
  { name: "Halal Catering", slug: "restaurants-and-takeaways" },
  { name: "Event Supplies & Marquees", slug: "event-management-decor-and-media" },
  { name: "Graphic Designers & Printers", slug: "media-events-and-creative-services" },
  { name: "Photography & Media", slug: "event-management-decor-and-media" },
  { name: "Sound & Entertainment", slug: "media-events-and-creative-services" },
  { name: "Group Transport & Coaches", slug: "automobile-transport-and-logistics" },
] as const;
export const partnerHref = (slug: string) => `${SITES.bsd.origin}/categories/${slug}`;

export const TOOLKIT = [
  { name: "Create Event", line: "4-Step Free Submission Wizard", href: "/events/new" },
  { name: "Ticket & Attendance Dashboard", line: "1-Sec Web QR Scanner", href: "/events/manage" },
  { name: "Recruit Volunteers", line: "Browse and request event volunteers", href: "/events/volunteer" },
  { name: "Community Stories & Heritage", line: "On This Day and member voices", href: "/events/heritage" },
  { name: "Find Event Sponsors", line: "Cross-linked to local merchants on BSD Directory", href: SITES.bsd.origin },
] as const;

// ---------------------------------------------------------------------------
// Types of the API answers
// ---------------------------------------------------------------------------

export type EventImage = { url: string; thumbUrl: string; width: number | null; height: number | null };
export type EventItem = {
  ref: string;
  title: string;
  category: EventCategory;
  status: "PENDING" | "PUBLISHED" | "CANCELLED";
  startsAt: string;
  endsAt: string | null;
  venueName: string;
  postcode: string;
  postcodeDistrict: string;
  image: EventImage | null;
  amenities: AmenityKey[];
  capacity: number;
  claimed: number;
  left: number;
  percent: number;
  free: boolean;
  fromPence: number;
  /** The event has open volunteer roles that credit hours. */
  volunteerCredits?: boolean;
};
export type TicketTypeInfo = { id: string; kind: TicketKind; pricePence: number; discountPercent: number | null; price: number; quota: number; left: number; maxAdults: number | null; maxChildren: number | null };
export type EventDetail = EventItem & { description: string; organiserName: string; cancelReason: string | null; bookableUntil: string; whatsappLink: string | null; ticketTypes: TicketTypeInfo[] };
export type EventPage = { total: number; page: number; pageSize: number; items: EventItem[] };
export type MyEvent = EventItem & { id: string; decisionReason: string | null; checkedIn: number };
export type MyTicket = {
  id: string; code: string; adults: number; children: number; status: "ISSUED" | "CHECKED_IN"; kind: TicketKind;
  event: { ref: string; title: string; startsAt: string; endsAt: string | null; venueName: string; postcode: string; status: string };
};
export type TicketDetail = Omit<MyTicket, "event"> & {
  checkedInAt: string | null;
  event: MyTicket["event"] & { description: string; organiserName: string; whatsappLink: string | null };
};
export type ScanResult =
  | { result: "checked_in" | "already"; attendee: { name: string; kind: TicketKind; adults: number; children: number; code: string }; checkedInAt: string | null }
  | { result: "invalid" | "expired" | "wrong_event" | "event_closed" };
export type Attendance = {
  event: { id: string; ref: string; title: string; status: string; startsAt: string };
  counts: { tickets: number; seats: number; checkedIn: number; checkedInSeats: number };
  tickets: { id: string; code: string; name: string; kind: TicketKind; adults: number; children: number; status: "ISSUED" | "CHECKED_IN"; checkedInAt: string | null }[];
};

// ---------------------------------------------------------------------------
// Pure helpers
// ---------------------------------------------------------------------------

/** "Free Entry" or "From £5.00". The price is only shown, it is paid to the organiser. */
export function priceLabel(e: Pick<EventItem, "free" | "fromPence">): string {
  if (e.free) return "Free Entry (RSVP Required)";
  return e.fromPence === 0 ? "Free and paid tickets" : `From ${pounds(e.fromPence)}`;
}
export const pounds = (pence: number) => `£${(pence / 100).toFixed(2)}`;

/** The scarcity line of the cards, from real ticket counts. */
export function scarcityLabel(e: Pick<EventItem, "percent" | "left">): string {
  if (e.left <= 0) return "Fully booked";
  return `${e.percent}% Seats Claimed (Only ${e.left} Left)`;
}
export const showScarcity = (e: Pick<EventItem, "percent">) => e.percent >= 50;

export type Countdown = { days: number; hours: number; mins: number; started: boolean };
export function countdown(startsAt: string, now: number): Countdown {
  const ms = new Date(startsAt).getTime() - now;
  if (ms <= 0) return { days: 0, hours: 0, mins: 0, started: true };
  const mins = Math.floor(ms / 60_000);
  return { days: Math.floor(mins / 1440), hours: Math.floor((mins % 1440) / 60), mins: mins % 60, started: false };
}
const two = (n: number) => String(n).padStart(2, "0");
export const countdownLabel = (c: Countdown) => (c.started ? "Happening now" : `Starts in: ${two(c.days)} Days : ${two(c.hours)} Hours : ${two(c.mins)} Mins`);

export function whenLabel(startsAt: string): string {
  return new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Europe/London" }).format(new Date(startsAt));
}

/** The ride board for one event: its day and venue are carried over, so a ride can be found or offered in one step. */
export function rideHref(e: Pick<EventItem, "startsAt" | "venueName" | "postcode">): string {
  const at = new Intl.DateTimeFormat("sv-SE", { dateStyle: "short", timeStyle: "short", timeZone: "Europe/London" }).format(new Date(e.startsAt)).replace(" ", "T");
  return `/travel/rides?${new URLSearchParams({ at, place: `${e.venueName} (${e.postcode})`.slice(0, 80) })}`;
}

export type Filters = { q?: string; category?: string; chip?: string; near?: string; amenities?: string[]; view?: string; page?: number };

/** The query string of the discovery page. Empty values are left out so the address stays short. */
export function filterQuery(f: Filters): string {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.category) p.set("category", f.category);
  if (f.chip) p.set("chip", f.chip);
  if (f.near) p.set("near", f.near);
  if (f.amenities?.length) p.set("amenities", f.amenities.join(","));
  if (f.view === "list" || f.view === "map") p.set("view", f.view);
  if (f.page && f.page > 1) p.set("page", String(f.page));
  const s = p.toString();
  return s ? `?${s}` : "";
}

/** Reads the page's search params into filters, dropping anything the API would reject. */
export function readFilters(sp: Record<string, string | string[] | undefined>): Filters {
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string).trim() : "");
  const chip = ["week", "month", "free", "ticketed"].includes(one("chip")) ? one("chip") : undefined;
  const category = CATEGORIES.some((c) => c.value === one("category")) ? one("category") : undefined;
  const near = /^[A-Za-z]{1,2}\d[A-Za-z\d]?$/.test(one("near")) ? one("near").toUpperCase() : undefined;
  const amRaw = Array.isArray(sp.amenities) ? sp.amenities.join(",") : one("amenities");
  const amenities = amRaw.split(",").filter((k) => AMENITIES.some((a) => a.key === k));
  const page = Number(one("page"));
  return { q: one("q").slice(0, 100) || undefined, category, chip, near, amenities, view: one("view") === "list" || one("view") === "map" ? one("view") : "grid", page: Number.isInteger(page) && page > 1 ? page : 1 };
}

/** The API query for a set of filters (the view is a display choice only). */
export const apiQuery = (f: Filters) => filterQuery({ ...f, view: undefined });

// ---------------------------------------------------------------------------
// Create wizard (4 steps)
// ---------------------------------------------------------------------------

export const WIZARD_STEPS = ["Basics", "When & Where", "Tickets", "Banner & Review"] as const;
export type TicketDraft = { enabled: boolean; price: string; quota: string; discountPercent: string; maxAdults: string; maxChildren: string };
export type EventDraft = {
  title: string; description: string; category: EventCategory | ""; organiserName: string; organiserWhatsapp: string;
  startsAt: string; endsAt: string; venueName: string; postcode: string; capacity: string;
  amenities: Record<AmenityKey, boolean>;
  tickets: Record<TicketKind, TicketDraft>;
  legal: boolean;
};
const blankTicket = (enabled = false): TicketDraft => ({ enabled, price: "", quota: "", discountPercent: "", maxAdults: "2", maxChildren: "3" });
export const emptyDraft = (): EventDraft => ({
  title: "", description: "", category: "", organiserName: "", organiserWhatsapp: "", startsAt: "", endsAt: "", venueName: "", postcode: "", capacity: "",
  amenities: Object.fromEntries(AMENITIES.map((a) => [a.key, false])) as Record<AmenityKey, boolean>,
  tickets: { FREE: blankTicket(true), STANDARD: blankTicket(), STUDENT: blankTicket(), FAMILY: blankTicket(), VOLUNTEER: blankTicket(), PASS: blankTicket() },
  legal: false,
});

export type FieldErrs = Record<string, string>;

/** The payload for POST /events. Prices are typed as pounds and sent as pence. */
export function ticketsPayload(d: EventDraft): object[] {
  const cap = Number(d.capacity) || 0;
  return (Object.keys(d.tickets) as TicketKind[]).filter((k) => d.tickets[k].enabled).map((kind) => {
    const t = d.tickets[kind];
    const free = kind === "FREE" || kind === "VOLUNTEER";
    return {
      kind, pricePence: free ? 0 : Math.round((Number(t.price) || 0) * 100), quota: Number(t.quota) || cap,
      ...(kind === "PASS" ? { discountPercent: Number(t.discountPercent) || undefined } : {}),
      ...(kind === "FAMILY" ? { maxAdults: Number(t.maxAdults) || 2, maxChildren: Number(t.maxChildren) >= 0 && t.maxChildren !== "" ? Number(t.maxChildren) : 3 } : {}),
    };
  });
}

export function validateStep(step: number, d: EventDraft, now = Date.now()): FieldErrs {
  const e: FieldErrs = {};
  if (step === 0) {
    if (d.title.trim().length < 5) e.title = "The title must be at least 5 characters.";
    if (d.description.trim().length < 20) e.description = "The description must be at least 20 characters.";
    if (!d.category) e.category = "Choose a category.";
    if (d.organiserName.trim().length < 2) e.organiserName = "Enter the organiser name.";
    if (!/^\+?[\d\s()-]{7,20}$/.test(d.organiserWhatsapp.trim())) e.organiserWhatsapp = "Enter a WhatsApp number guests can message.";
  }
  if (step === 1) {
    const start = d.startsAt ? new Date(d.startsAt).getTime() : NaN;
    if (!(start > now)) e.startsAt = "Choose a start in the future.";
    if (d.endsAt && !(new Date(d.endsAt).getTime() > start)) e.endsAt = "The end must be after the start.";
    if (d.venueName.trim().length < 2) e.venueName = "Enter the venue.";
    if (!d.postcode.trim()) e.postcode = "Enter the venue postcode.";
    const cap = Number(d.capacity);
    if (!Number.isInteger(cap) || cap < 1 || cap > 5000) e.capacity = "Enter how many people can attend (1 to 5000).";
  }
  if (step === 2) {
    const cap = Number(d.capacity) || 0;
    const on = (Object.keys(d.tickets) as TicketKind[]).filter((k) => d.tickets[k].enabled);
    if (!on.length) e.tickets = "Choose at least one ticket type.";
    for (const k of on) {
      const t = d.tickets[k];
      const quota = Number(t.quota);
      if (t.quota !== "" && (!Number.isInteger(quota) || quota < 1 || quota > cap)) e[`${k}.quota`] = `Enter 1 to ${cap} places.`;
      if (k !== "FREE" && k !== "VOLUNTEER" && !(Number(t.price) >= 0 && t.price !== "")) e[`${k}.price`] = "Enter the price in pounds, for example 5.";
      if (k === "PASS") {
        const p = Number(t.discountPercent);
        if (!Number.isInteger(p) || p < 1 || p > 100) e[`${k}.discountPercent`] = "Enter a whole percent from 1 to 100.";
        if (!(Number(t.price) > 0)) e[`${k}.price`] = "Enter the full price before the discount.";
      }
      if (k === "FAMILY") {
        if (![1, 2].includes(Number(t.maxAdults))) e[`${k}.maxAdults`] = "Choose 1 or 2 adults.";
        if (![0, 1, 2, 3].includes(Number(t.maxChildren))) e[`${k}.maxChildren`] = "Choose 0 to 3 children.";
      }
    }
  }
  if (step === 3 && !d.legal) e.legal = "Please tick this box to continue.";
  return e;
}
export const firstBadStep = (d: EventDraft, now = Date.now()) => [0, 1, 2, 3].find((s) => Object.keys(validateStep(s, d, now)).length > 0) ?? -1;

// ---------------------------------------------------------------------------
// Calls
// ---------------------------------------------------------------------------

export const LEGAL_TEXT = "I confirm this is a genuine community event, that tickets are free to book on BayConnect, and that any price shown is paid to me directly.";

export const bookTicket = (apiBase: string, ref: string, body: { typeId: string; adults?: number; children?: number }) =>
  apiCall<{ ok: true; ticketId: string; code: string }>(apiBase, `events/${ref}/tickets`, { method: "POST", body });
export const getMyTickets = (apiBase: string) => apiCall<{ items: MyTicket[] }>(apiBase, "events/tickets/mine");
export const getTicket = (apiBase: string, id: string) => apiCall<TicketDetail>(apiBase, `events/tickets/${id}`);
export const getTicketToken = (apiBase: string, id: string) => apiCall<{ token: string; expiresInSeconds: number; serverTime: number }>(apiBase, `events/tickets/${id}/token`);
export const cancelTicket = (apiBase: string, id: string) => apiCall<{ ok: true }>(apiBase, `events/tickets/${id}`, { method: "DELETE" });
export const getMyEvents = (apiBase: string) => apiCall<{ items: MyEvent[] }>(apiBase, "events/mine");
export const cancelEvent = (apiBase: string, id: string, reason: string) => apiCall<{ ok: true }>(apiBase, `events/${id}/cancel`, { method: "POST", body: { reason } });
export const getAttendance = (apiBase: string, id: string) => apiCall<Attendance>(apiBase, `events/${id}/attendance`);
export const scanTicket = (apiBase: string, id: string, body: { type: "qr"; token: string } | { type: "code"; code: string }) =>
  apiCall<ScanResult>(apiBase, `events/${id}/scan`, { method: "POST", body });

/** The create call is multipart (the banner is a file), so it cannot use apiCall. Returns the new event or field errors. */
export async function createEvent(apiBase: string, d: EventDraft, banner: File | null): Promise<{ ok: true; ref: string } | { ok: false; error: string; fieldErrors: FieldErrs }> {
  const fd = new FormData();
  fd.set("title", d.title); fd.set("description", d.description); fd.set("category", d.category);
  fd.set("organiserName", d.organiserName); fd.set("organiserWhatsapp", d.organiserWhatsapp);
  fd.set("startsAt", new Date(d.startsAt).toISOString());
  if (d.endsAt) fd.set("endsAt", new Date(d.endsAt).toISOString());
  fd.set("venueName", d.venueName); fd.set("postcode", d.postcode); fd.set("capacity", d.capacity);
  for (const a of AMENITIES) fd.set(a.key, String(d.amenities[a.key]));
  fd.set("tickets", JSON.stringify(ticketsPayload(d)));
  fd.set("legalAcknowledged", String(d.legal));
  if (banner) fd.append("images", banner);
  const res = await fetch(`${apiBase}/events`, { method: "POST", credentials: "include", body: fd });
  const data = await res.json().catch(() => ({}));
  if (res.ok) return { ok: true, ref: data.event.ref };
  return { ok: false, error: data.error ?? "Something went wrong.", fieldErrors: data.fieldErrors ?? {} };
}

/** Which wizard step owns a field error from the API, so the member is sent back to it. */
export function stepOfField(field: string): number {
  if (["title", "description", "category", "organiserName", "organiserWhatsapp"].includes(field)) return 0;
  if (["startsAt", "endsAt", "venueName", "postcode", "capacity"].includes(field)) return 1;
  if (field === "tickets") return 2;
  return 3;
}

/** A volunteer's check-in QR holds their VOL- code. Anything else the camera sees (a ticket, a URL) is ignored. */
export const isVolunteerCode = (text: string) => /^VOL-?[A-Z0-9]{4,12}$/i.test(text.trim());

/** What a camera read or typed text is: a rotating ticket token, a ticket code (also what the printed ticket carries), or nothing. */
export function parseScan(text: string): { type: "qr"; token: string } | { type: "code"; code: string } | null {
  const t = text.trim();
  if (!t) return null;
  if (t.length <= 200 && /^[A-Za-z0-9_-]+\.\d{1,12}\.[A-Za-z0-9_-]+$/.test(t)) return { type: "qr", token: t };
  const c = t.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return /^EV[A-Z2-9]{6}$/.test(c) ? { type: "code", code: `EV-${c.slice(2)}` } : null;
}

export const SCAN_TEXT: Record<string, { tone: "ok" | "warn" | "bad"; text: string }> = {
  checked_in: { tone: "ok", text: "Checked in" },
  already: { tone: "warn", text: "Already checked in" },
  expired: { tone: "warn", text: "This QR has expired. Ask the guest to refresh their ticket." },
  invalid: { tone: "bad", text: "Not a valid ticket" },
  wrong_event: { tone: "bad", text: "This ticket is for a different event" },
  event_closed: { tone: "bad", text: "This event is not open for check-in" },
};

// ---- E4 volunteers and E5 heritage ----
export type VolRole = { id: string; title: string; details: string | null; slots: number; left: number; minutes: number; event?: { ref: string; title: string; startsAt: string; venueName: string; postcodeDistrict: string } };
export type MyVolunteer = { credits: number; hours: number; items: { id: string; roleId: string; code: string; checkedIn: boolean; role: string; minutes: number; event: { ref: string; title: string; startsAt: string } }[] };
export type HeritageItem = { id: string; month: number; day: number; year: number | null; title: string; body: string };
export const VOLUNTEER = {
  title: "Event Volunteer Recruitment & Hours Logging",
  tagline: "Support local events or earn verified volunteer hours and UK reference badges.",
  // CLIENT-REVIEW: ours. The volunteer scans the organiser's QR (the document's way), or the organiser scans the volunteer's code.
  howTo: "Sign up for a role. At the event, scan the QR on the organiser's screen, or show them your code. The hours are then added to your Impact credits (100 credits = 1 hour).",
  buttons: { request: "Request Event Volunteers", browse: "Browse Volunteer Roles", scan: "Scan Event Volunteer QR", badge: "Download Verified Hours Badge" },
} as const;
export const HERITAGE = {
  title: "Community Stories & Heritage Archive",
  tagline: "Celebrating past community milestones, diaspora history, and member arrival stories.",
  today: "On This Day in Swansea Bay",
  voices: "Member Voices",
  cta: "Explore Full Heritage Archive",
} as const;
