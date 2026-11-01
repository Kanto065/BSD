import { randomBytes, randomInt } from "node:crypto";
import { DISTRICT_CENTRES, haversineMiles } from "./geo.js";

// MOD-008 Events: the rules that need no database, so each can be tested alone.

export const CATEGORIES = ["COMMUNITY", "CULTURAL", "STUDENT", "FAMILY", "NETWORKING", "FAITH", "WORKSHOP", "SPORTS"] as const;
export const TICKET_KINDS = ["FREE", "STANDARD", "STUDENT", "FAMILY", "VOLUNTEER", "PASS"] as const;
export type TicketKind = (typeof TICKET_KINDS)[number];

/** Request field -> database column for the eight amenity flags. */
export const AMENITIES = {
  prayerRoom: "prayerRoom",
  halalCatering: "halalCatering",
  familyFriendly: "familyFriendly",
  wheelchairAccess: "wheelchairAccess",
  pramFriendly: "pramFriendly",
  separateSeating: "separateSeating",
  newcomerFriendly: "newcomerFriendly",
  studentFriendly: "studentFriendly",
} as const;
export type Amenity = keyof typeof AMENITIES;

export const FAMILY_MAX_ADULTS = 2;
export const FAMILY_MAX_CHILDREN = 3;
export const NEAR_MILES = 10;
export const FALLBACK_EVENT_HOURS = 3; // an event with no end time stays bookable this long after it starts

export const eventRef = (now = new Date()) => `BC-EVT-${now.getUTCFullYear()}-${randomInt(1000, 10000)}`;

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I so it can be read out loud
export function ticketCode(): string {
  const b = randomBytes(6);
  return "EV-" + Array.from(b, (x) => CODE_ALPHABET[x % CODE_ALPHABET.length]).join("");
}
export const normaliseCode = (s: string) => {
  const t = s.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return t.startsWith("EV") ? `EV-${t.slice(2)}` : t;
};

export const newSeed = () => randomBytes(32).toString("base64");

export type TypeRow = { kind: TicketKind; pricePence: number; discountPercent: number | null; quota: number; maxAdults: number | null; maxChildren: number | null };

/** What a buyer pays the organiser. The pass discount is whole percent off the listed price, rounded to the penny. */
export function priceFor(t: Pick<TypeRow, "kind" | "pricePence" | "discountPercent">): number {
  if (t.kind === "FREE" || t.kind === "VOLUNTEER") return 0;
  if (t.kind === "PASS" && t.discountPercent) return Math.round((t.pricePence * (100 - t.discountPercent)) / 100);
  return t.pricePence;
}

/** Percent of seats taken, capped at 100. */
export const claimedPercent = (claimed: number, capacity: number) => (capacity > 0 ? Math.min(100, Math.round((claimed / capacity) * 100)) : 100);

/** Bookable until the event ends (or three hours after it starts when it has no end time). */
export function bookableUntil(e: { startsAt: Date; endsAt: Date | null }): Date {
  return e.endsAt ?? new Date(e.startsAt.getTime() + FALLBACK_EVENT_HOURS * 3_600_000);
}

export type Buyer = { studentVerified: boolean; volunteer: boolean; passActive: boolean };
export type Party = { adults: number; children: number };

/** The party size for a type: one person except FAMILY, which allows up to the organiser's limits (default 2 adults, 3 children). */
export function partyFor(t: Pick<TypeRow, "kind" | "maxAdults" | "maxChildren">, asked: Partial<Party>): { ok: true; party: Party } | { ok: false; error: string } {
  if (t.kind !== "FAMILY") return { ok: true, party: { adults: 1, children: 0 } };
  const maxA = Math.min(t.maxAdults ?? FAMILY_MAX_ADULTS, FAMILY_MAX_ADULTS);
  const maxC = Math.min(t.maxChildren ?? FAMILY_MAX_CHILDREN, FAMILY_MAX_CHILDREN);
  const adults = asked.adults ?? 1;
  const children = asked.children ?? 0;
  if (!Number.isInteger(adults) || adults < 1 || adults > maxA) return { ok: false, error: `A family ticket covers 1 to ${maxA} adults.` };
  if (!Number.isInteger(children) || children < 0 || children > maxC) return { ok: false, error: `A family ticket covers up to ${maxC} children.` };
  return { ok: true, party: { adults, children } };
}

/** Who may take which ticket type. Returns the message to show, or null when allowed. */
export function eligibility(kind: TicketKind, b: Buyer): string | null {
  if (kind === "STUDENT" && !b.studentVerified) return "Student tickets need a verified student account. Verify your student status on your BSD account first.";
  if (kind === "PASS" && !b.passActive) return "Privilege Pass tickets need an active Privilege Pass. Claim your pass first.";
  if (kind === "VOLUNTEER" && !b.volunteer) return "Volunteer tickets are for verified event volunteers.";
  return null;
}

/** Postcode districts within `miles` of a district, for the Near Me chip. Unknown district gives only itself. */
export function districtsNear(district: string, miles = NEAR_MILES): string[] {
  const c = DISTRICT_CENTRES[district];
  if (!c) return [district];
  return Object.entries(DISTRICT_CENTRES).filter(([, p]) => haversineMiles(c[0], c[1], p[0], p[1]) <= miles).map(([d]) => d);
}

/** The window for the This Week (next 7 days) and This Month (to the end of the calendar month, UTC) chips. */
export function windowFor(chip: "week" | "month", now = new Date()): { from: Date; to: Date } {
  if (chip === "week") return { from: now, to: new Date(now.getTime() + 7 * 86_400_000) };
  return { from: now, to: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)) };
}

// ---- calendar export ----

const icsDate = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const icsText = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

/** A single event as an .ics file (RFC 5545). Lines are folded at 75 characters. */
export function buildIcs(e: { ref: string; title: string; description: string; startsAt: Date; endsAt: Date | null; venueName: string; postcode: string }, now = new Date()): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//BayConnect//Events//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${e.ref}@bayconnect.uk`,
    `DTSTAMP:${icsDate(now)}`,
    `DTSTART:${icsDate(e.startsAt)}`,
    `DTEND:${icsDate(bookableUntil(e))}`,
    `SUMMARY:${icsText(e.title)}`,
    `DESCRIPTION:${icsText(e.description.slice(0, 500))}`,
    `LOCATION:${icsText(`${e.venueName}, ${e.postcode}`)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  const fold = (l: string) => (l.length <= 75 ? l : l.slice(0, 75) + "\r\n" + l.slice(75).match(/.{1,74}/g)!.map((x) => " " + x).join("\r\n"));
  return lines.map(fold).join("\r\n") + "\r\n";
}

/** The organiser WhatsApp link with the server reference in the message. Null when the number has no usable digits. */
export function whatsappLink(e: { organiserName: string; organiserWhatsapp: string; title: string; ref: string }): string | null {
  let digits = e.organiserWhatsapp.replace(/[^\d]/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  else if (digits.startsWith("0")) digits = "44" + digits.slice(1);
  if (digits.length < 8) return null;
  const text = `Hi ${e.organiserName}, I am contacting you regarding ${e.title} listed on BayConnect Events. Ref: #${e.ref}`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

// ---- E4 volunteers and E5 heritage ----

export const volunteerCode = () => "VOL-" + Array.from(randomBytes(6), (x) => CODE_ALPHABET[x % CODE_ALPHABET.length]).join("");
export const normaliseVolunteerCode = (s: string) => {
  const t = s.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return t.startsWith("VOL") ? `VOL-${t.slice(3)}` : t;
};

/** Volunteer time becomes Impact credits at the shared rate of 100 credits per hour. */
export const creditsForMinutes = (minutes: number) => Math.round((minutes / 60) * 100);

export type HeritageRow = { month: number; day: number };
/** Entries for today's month and day (UTC). When there are none the caller shows the latest few instead. */
export const onThisDay = <T extends HeritageRow>(rows: T[], now = new Date()): T[] => rows.filter((r) => r.month === now.getUTCMonth() + 1 && r.day === now.getUTCDate());
