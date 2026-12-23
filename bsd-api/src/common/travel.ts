import { randomInt } from "node:crypto";

// MOD-010 Travel: the rules that need no database. Money is whole pence everywhere.

export const SETTINGS_KEY = "travel";
export const DEFAULT_RATE_PENCE_PER_MILE = 45; // HMRC style fuel and wear rate from the client document (45p a mile)
export const MAX_ACTIVE_RIDES = 5;
export const MAX_MILES = 600;
export const MAX_SEATS = 8;
export const MAX_TOLLS_PENCE = 20_000;
export const LUGGAGE_TIERS = ["HANDBAG_ONLY", "MEDIUM_SUITCASE", "LARGE_SUITCASE"] as const;
export type Luggage = (typeof LUGGAGE_TIERS)[number];
export const LUGGAGE_LABEL: Record<Luggage, string> = {
  HANDBAG_ONLY: "Handbag only",
  MEDIUM_SUITCASE: "1 medium suitcase per passenger",
  LARGE_SUITCASE: "1 large suitcase + 1 handbag per passenger",
};

// CLIENT-REVIEW: road miles from Swansea are our estimates. The client or an admin should confirm them. "OTHER" lets the
// driver enter the miles, which the cap then trusts up to MAX_MILES.
export const DESTINATIONS = [
  { key: "LHR_T5", name: "London Heathrow T5", miles: 190 },
  { key: "LHR_T2_3", name: "London Heathrow T2/T3", miles: 190 },
  { key: "LGW", name: "London Gatwick", miles: 235 },
  { key: "CWL", name: "Cardiff Airport", miles: 50 },
  { key: "BRS", name: "Bristol Airport", miles: 85 },
  { key: "CARDIFF", name: "Cardiff Central", miles: 42 },
  { key: "OTHER", name: "Other destination", miles: 0 },
] as const;
export type DestinationKey = (typeof DESTINATIONS)[number]["key"];
export const DESTINATION_KEYS = DESTINATIONS.map((d) => d.key) as [DestinationKey, ...DestinationKey[]];

// Client text, word for word (master document 2.5). The "Section 9" clause belongs to the platform terms.
export const CONSENT_TEXT =
  "I confirm this ride is strictly non-commercial cost-sharing (fuel & tolls only) under Section 9 of BayConnect Terms. I accept full liability for my vehicle tax/MOT (if driver) and personal belongings (if passenger). Solo unaccompanied parcels prohibited.";

/**
 * Calculated_Max_Cost_Cap = [(Total Miles * rate) + Estimated Tolls] / Total Passenger Seats, rounded DOWN to the penny so
 * the driver can never charge more than the real shared cost.
 */
export function costCapPence(miles: number, tollsPence: number, seats: number, ratePencePerMile = DEFAULT_RATE_PENCE_PER_MILE): number {
  if (seats < 1) return 0;
  return Math.max(0, Math.floor((miles * ratePencePerMile + tollsPence) / seats));
}

export function milesFor(key: DestinationKey, entered?: number | null): number {
  const d = DESTINATIONS.find((x) => x.key === key)!;
  return key === "OTHER" ? Math.min(MAX_MILES, Math.max(0, entered ?? 0)) : d.miles;
}

export const rideRef = (now = new Date()) => `BC-RIDE-${now.getUTCFullYear()}-${randomInt(1000, 10000)}`;

/** The WhatsApp link a signed in member opens, with a prefilled message. Null when the number has no usable digits. */
export function whatsappRideLink(r: { whatsapp: string; ref: string; originZone: string; destinationName: string; inbound?: boolean }, who: string): string | null {
  let digits = r.whatsapp.replace(/[^\d]/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  else if (digits.startsWith("0")) digits = "44" + digits.slice(1);
  if (digits.length < 10) return null;
  const [from, to] = r.inbound ? [r.destinationName, r.originZone] : [r.originZone, r.destinationName];
  const text = `Hi, I am ${who} from BayConnect. Is there a seat on ride ${r.ref} (${from} to ${to})?`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export type FareOption = { mode: "COACH" | "TRAIN" | "RIDE_SHARE"; label: string; pence: number; note: string };

export const COACHCARD_FACTOR = 2 / 3; // Young Person Coachcard, one third off coaches
export const RAILCARD_FACTOR = 2 / 3; // 16-25 / Student Railcard, one third off rail

/** The cheapest first comparison for the student savings calculator. Fares come from the admin route table. */
export function compareOptions(routes: { mode: string; operator: string; service: string; farePence: number | null }[], rideCapPence: number | null): FareOption[] {
  const out: FareOption[] = [];
  for (const r of routes) {
    if (r.farePence == null) continue;
    const full = `Full fare £${(r.farePence / 100).toFixed(2)}`;
    if (r.mode === "COACH") out.push({ mode: "COACH", label: `${r.operator} ${r.service} with Young Person Coachcard`, pence: Math.round(r.farePence * COACHCARD_FACTOR), note: full });
    else if (r.mode === "TRAIN") out.push({ mode: "TRAIN", label: `${r.operator} ${r.service} with 16-25 / Student Railcard`, pence: Math.round(r.farePence * RAILCARD_FACTOR), note: full });
  }
  if (rideCapPence != null) out.push({ mode: "RIDE_SHARE", label: "Fuel-cap ride share (at most)", pence: rideCapPence, note: "Capped cost share, never a fare" });
  return out.sort((a, b) => a.pence - b.pence);
}

/** Split ticketing advice shows when a train fare is over this (client text: over 40 pounds). */
export const SPLIT_TICKET_OVER_PENCE = 4000;
