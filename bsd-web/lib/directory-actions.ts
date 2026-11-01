// Business page actions (Master Document v1.1, Directory section 4.D and 7). Pure helpers, so each rule is testable.

/** The client's WhatsApp enquiry template, with the business name filled in. */
export const whatsappGreeting = (name: string) => `Hi ${name}, I found your business on BSD Wales and would like to inquire about your services`;

/**
 * A short reference such as #BC-SA1-8842 added to the enquiry, so the owner can see the customer came from BayConnect.
 * It is worked out from the listing's slug (FNV-1a hash, four digits), so every visitor gets the same reference for the
 * same listing and nothing is stored or counted. It is a marker, not a secret.
 */
export function leadRef(slug: string, district: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < slug.length; i++) {
    h ^= slug.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  const area = /^[A-Za-z0-9]{2,5}$/.test(district) ? district.toUpperCase() : "SA";
  return `#BC-${area}-${String(h % 10_000).padStart(4, "0")}`;
}

/** The wa.me link with the greeting and the reference filled in. `base` is the plain wa.me/number link. */
export function whatsappInquiryLink(base: string, name: string, slug: string, district: string): string {
  return `${base}?text=${encodeURIComponent(`${whatsappGreeting(name)} ${leadRef(slug, district)}`)}`;
}

/** The text sent when a visitor reports an offer, shaped for the existing "request an update" queue. */
export function offerReportMessage(offerTitle: string, details: string): string {
  const d = details.trim();
  return `Privilege offer report. Offer: "${offerTitle}". ${d || "The visitor says the deal has expired or the terms are incorrect."}`.slice(0, 2000);
}

/** Saved businesses are kept on the visitor's own device only. Returns the new list and whether the slug is now saved. */
export function toggleSavedSlug(list: string[], slug: string): { list: string[]; saved: boolean } {
  return list.includes(slug) ? { list: list.filter((s) => s !== slug), saved: false } : { list: [...list, slug].slice(-200), saved: true };
}

/** Reads the saved list from a stored string, ignoring anything that is not a list of strings. */
export function parseSaved(raw: string | null): string[] {
  try {
    const v: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(v) ? v.filter((s): s is string => typeof s === "string").slice(0, 200) : [];
  } catch {
    return [];
  }
}

export const SAVED_KEY = "bsd-saved-businesses";

// ---- Directory model upgrade (migration 29) ----

export type DayHours = { open: string; close: string } | null | undefined;
export type WeekHours = Partial<Record<"mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun", DayHours>>;
export const DAYS = [
  ["mon", "Monday"], ["tue", "Tuesday"], ["wed", "Wednesday"], ["thu", "Thursday"], ["fri", "Friday"], ["sat", "Saturday"], ["sun", "Sunday"],
] as const;
export const LANGUAGE_OPTIONS = ["English", "Bengali", "Welsh"] as const;
export const STRUCTURE_OPTIONS = ["Limited Company", "Sole Trader", "CIC", "Charity", "Community Group", "Faith Organisation", "Not-for-Profit", "Partnership"] as const;

/** One line per day for the weekly operating hours matrix. */
export function hoursRows(hours: WeekHours | null | undefined): { day: string; text: string }[] {
  return DAYS.map(([k, label]) => {
    const h = hours?.[k];
    return { day: label, text: h ? `${h.open} to ${h.close}` : "Closed" };
  });
}

/** The matrix as the API expects it: closed days left out, and only complete spans kept. Null when nothing is set. */
export function hoursPayload(rows: Record<string, { open: string; close: string }>): WeekHours | null {
  const out: WeekHours = {};
  for (const [k] of DAYS) {
    const r = rows[k];
    if (r?.open && r.close) out[k] = { open: r.open, close: r.close };
  }
  return Object.keys(out).length ? out : null;
}
