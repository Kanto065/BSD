import { parsePostcode, INVALID_POSTCODE_MESSAGE } from "./postcode.js";

// MOD-004 Student & Newcomer Portal: small pure rules. No database here so they are easy to test.

// The quick pills of the portal search. "ALL" is not stored on a guide.
export const GUIDE_CATEGORIES = ["GP_NHS", "BRP_NINO", "HOUSING", "JOBS_UKVI", "SCHOOL", "BIN_DAY", "BANKING", "OTHER"] as const;
export const MENTOR_HELP = ["AIRPORT_PICKUP", "SHOPPING_TOUR", "GENERAL"] as const;
export const PACK_ITEMS = ["GROCERIES", "COOKWARE", "WINTER_CLOTHES"] as const;
export const REF_TOPICS = ["GENERAL", "MENTOR", "WELCOME_PACK", "GP", "HOUSING", "JOBS", "BANKING", "SIM"] as const;

/** A counter that is still small is hidden (null), so a new site never shows "3 newcomers supported". */
export const COUNTER_FLOOR = 10;
export const applyFloor = (n: number, floor = COUNTER_FLOOR): number | null => (n >= floor ? n : null);

/** "#BC-PORTAL-8842" from a number 0 to 9999. */
export const refCode = (n: number) => `#BC-PORTAL-${String(Math.abs(Math.trunc(n)) % 10_000).padStart(4, "0")}`;

// The client's wording, with the topic and the server generated reference filled in.
export const whatsappText = (topic: string, ref: string) =>
  `Hi, I am contacting you via BayConnect Student & Newcomer Portal regarding ${topic}. Ref: ${ref}`;

// CLIENT-REVIEW: council bin pages. Only the council home pages are known to us, the client should give the deep links.
const COUNCILS = [
  { name: "Swansea Council", max: 7, url: "https://www.swansea.gov.uk/" },
  { name: "Neath Port Talbot Council", max: 13, url: "https://www.npt.gov.uk/" },
  { name: "Carmarthenshire County Council", max: 34, url: "https://www.carmarthenshire.gov.uk/" },
] as const;

/** The council for a SA postcode by its district number (SA1 to SA7, SA8 to SA13, SA14 to SA34). No bin day is worked out. */
export function binLink(input: string): { ok: true; postcode: string; council: string; url: string } | { ok: false; message: string } {
  const p = parsePostcode(input);
  if (!p.ok) return { ok: false, message: INVALID_POSTCODE_MESSAGE };
  const m = /^SA(\d{1,2})$/.exec(p.outward);
  const c = m ? COUNCILS.find((x) => Number(m[1]) >= 1 && Number(m[1]) <= x.max) : undefined;
  if (!c) return { ok: false, message: "That postcode is outside South Wales (SA1 to SA34)." };
  return { ok: true, postcode: p.postcode, council: c.name, url: `${c.url}?postcode=${encodeURIComponent(p.postcode)}` };
}
