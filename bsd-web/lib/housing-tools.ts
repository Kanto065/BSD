// Housing tools (MOD-005). Pure client side functions: no network, no AI. Money is in pence, rounded to the nearest penny.
// Everything here is a guide only and not legal advice. CLIENT-REVIEW: the client must check every rule and wording.

export const TOOLS_DISCLAIMER = "Guide only, not legal advice."; // CLIENT-REVIEW
export const DEFAULT_CAP_WEEKS = 5;

/** Weekly rent to monthly rent: weekly * 52 / 12. */
export const pwToPcm = (pwPence: number) => Math.round((pwPence * 52) / 12);
/** Monthly rent to weekly rent: monthly * 12 / 52. */
export const pcmToPw = (pcmPence: number) => Math.round((pcmPence * 12) / 52);

/** The most a deposit can be: weekly rent times the cap weeks. The weeks come from the site setting (default 5). */
export function depositCap(pwPence: number, weeks = DEFAULT_CAP_WEEKS) {
  return Math.round(pwPence * weeks);
}

/** Rent a landlord may ask for in advance when the tenant has no UK guarantor. 6 or 12 months is typical. */
export function guarantorAdvance(pcmPence: number, months: number) {
  return Math.round(pcmPence * months);
}

/** Pounds typed in a box to pence. Returns null for anything that is not a sensible amount. */
export function poundsToPence(input: string): number | null {
  const t = input.trim().replace(/^£/, "").replace(/,/g, "");
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(t)) return null;
  return Math.round(parseFloat(t) * 100);
}

export function penceToPounds(pence: number): string {
  const p = pence / 100;
  return `£${Number.isInteger(p) ? p.toLocaleString("en-GB") : p.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

// ---------------------------------------------------------------------------------------------------------------
// Tenancy red-flag checklist and keyword highlighter. A fixed list of phrases, no AI. CLIENT-REVIEW: all wording.
// ---------------------------------------------------------------------------------------------------------------

export type RedFlag = { id: string; title: string; why: string; patterns: string[] };

export const RED_FLAGS: RedFlag[] = [
  { id: "fees", title: "Extra fees", why: "Ask what each fee is for. Holding, admin, reference and check-in fees are usually not allowed to be charged to a tenant.", patterns: ["admin fee", "administration fee", "administration charge", "reference fee", "referencing fee", "check-in fee", "checkout fee", "check-out fee", "holding fee", "renewal fee", "tenancy fee"] },
  { id: "cleaning", title: "Compulsory cleaning or repair charges", why: "Check what is meant by professional cleaning and who decides the cost.", patterns: ["professional cleaning", "cleaning fee", "cleaning charge", "carpet cleaning", "fumigation"] },
  { id: "nonrefundable", title: "Non-refundable payments", why: "A deposit should be protected and returned unless there are fair deductions.", patterns: ["non-refundable", "non refundable", "nonrefundable", "forfeit"] },
  { id: "cash", title: "Cash or personal transfer", why: "Pay by traceable bank transfer to the named landlord or agent and keep receipts. Never pay before seeing the property.", patterns: ["cash only", "pay in cash", "cash payment", "western union", "gift card", "crypto"] },
  { id: "entry", title: "Landlord entry", why: "A landlord normally gives written notice before visiting, usually 24 hours.", patterns: ["at any time", "without notice", "without prior notice", "enter the property at", "right of entry"] },
  { id: "breakclause", title: "Break clause or early ending", why: "Check how much notice you must give and any penalty for leaving early.", patterns: ["break clause", "early termination", "early surrender", "terminate early", "penalty"] },
  { id: "renewal", title: "Automatic renewal", why: "Check whether the tenancy rolls on and how to end it.", patterns: ["automatic renewal", "automatically renew", "renews automatically", "rolling"] },
  { id: "joint", title: "Joint and several liability", why: "In a shared house you can be asked to cover another tenant's unpaid rent.", patterns: ["joint and several", "jointly and severally"] },
  { id: "increase", title: "Rent increases", why: "Check when and how the rent can go up during the tenancy.", patterns: ["rent increase", "increase the rent", "review the rent", "rent review"] },
  { id: "deposit", title: "Deposit protection", why: "A deposit should be held in a government approved scheme. Ask which scheme and for the certificate.", patterns: ["deposit protection", "deposit scheme", "unprotected", "not protected", "holding deposit"] },
  { id: "bills", title: "Bills and utilities", why: "Check whether bills are included, capped, or charged with an admin mark-up.", patterns: ["bills not included", "utilities", "fair usage", "usage cap", "service charge"] },
  { id: "guarantor", title: "Guarantor terms", why: "A guarantor may be liable for the whole rent. Read the guarantor clause carefully.", patterns: ["guarantor", "guarantee"] },
];

export type Segment = { text: string; flag?: string };

/** Splits pasted text into plain and highlighted parts. Matching ignores case and keeps every character in order. */
export function highlightFlags(text: string, flags: RedFlag[] = RED_FLAGS): { segments: Segment[]; found: RedFlag[] } {
  const lookup = new Map<string, string>();
  for (const f of flags) for (const p of f.patterns) lookup.set(p.toLowerCase(), f.id);
  const escaped = [...lookup.keys()].sort((a, b) => b.length - a.length).map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!text || !escaped.length) return { segments: text ? [{ text }] : [], found: [] };
  const re = new RegExp(escaped.join("|"), "gi");
  const segments: Segment[] = [];
  const seen = new Set<string>();
  let last = 0;
  for (const m of text.matchAll(re)) {
    const at = m.index ?? 0;
    if (at > last) segments.push({ text: text.slice(last, at) });
    const id = lookup.get(m[0].toLowerCase())!;
    seen.add(id);
    segments.push({ text: m[0], flag: id });
    last = at + m[0].length;
  }
  if (last < text.length) segments.push({ text: text.slice(last) });
  return { segments, found: flags.filter((f) => seen.has(f.id)) };
}

/** EPC filter for the search: ratings A to the chosen letter. */
export const EPC_RATINGS = ["A", "B", "C", "D", "E", "F", "G"] as const;

// ---------------------------------------------------------------------------------------------------------------
// HS4 sublet consent form and HS5 heating estimate. Plain templates, no AI. CLIENT-REVIEW: the client supplies the real wording.
// ---------------------------------------------------------------------------------------------------------------

export type ConsentInput = { landlord: string; tenant: string; subtenant: string; address: string; from: string; to: string; rentPcm: number; deposit: number };

/** The "Permission to Sublet" text. CLIENT-REVIEW: placeholder wording, not legal advice, a solicitor should check it. */
export function consentText(i: ConsentInput): string {
  const pounds = (p: number) => penceToPounds(p);
  return [
    "PERMISSION TO SUBLET",
    "",
    `Property: ${i.address}`,
    `Landlord or agent: ${i.landlord}`,
    `Tenant (current): ${i.tenant}`,
    `Subtenant (incoming): ${i.subtenant}`,
    "",
    `The landlord agrees that the tenant may sublet the property to the subtenant from ${i.from} to ${i.to}.`,
    `Rent payable by the subtenant: ${pounds(i.rentPcm)} per month. Deposit: ${pounds(i.deposit)}.`,
    "The tenant stays responsible to the landlord for the tenancy agreement for the whole period.",
    "",
    "Landlord signature and date: ____________________",
    "Tenant signature and date: ____________________",
    "Subtenant signature and date: ____________________",
    "",
    TOOLS_DISCLAIMER,
  ].join("\n");
}

export function consentErrors(i: ConsentInput): Record<string, string> {
  const e: Record<string, string> = {};
  for (const k of ["landlord", "tenant", "subtenant", "address"] as const) if (i[k].trim().length < 2) e[k] = "Enter this.";
  if (!i.from || !i.to) e.from = "Choose both dates.";
  else if (i.to < i.from) e.to = "The end date must be after the start date.";
  return e;
}

export type EpcSettingsView = { kwhPerM2: Record<string, number>; pencePerKwh: number };
/** Rough monthly heating cost in pence, same formula as the API. */
export function heatingMonthly(rating: string, floorM2: number, s: EpcSettingsView): number | null {
  const kwh = s.kwhPerM2[rating.toUpperCase()];
  if (kwh === undefined || !(floorM2 >= 5 && floorM2 <= 1000)) return null;
  return Math.round((kwh * floorM2 * s.pencePerKwh) / 12);
}
