// Pure rules for Housing & Sublet Shield. No database, so they are unit tested directly.

export const REPORTS_TO_HIDE = 3; // same threshold as the Marketplace (Q-M12-1)
export const HOUSING_LISTING_DAYS = 45;
export const HOUSING_FIRST_HELD = 2; // a new account's first listings are held for review, like the Marketplace
export const MAX_NEW_HOUSING_PER_DAY = 3;
export const MAX_MESSAGES_PER_DAY = 10; // per sender, across all listings
export const MAX_MESSAGES_PER_LISTING_PER_DAY = 3;
export const DEFAULT_DEPOSIT_CAP_WEEKS = 5; // CLIENT-REVIEW: Welsh rules differ, the value is a SiteSetting
export const WATERMARK_PREFIX = "Property of BayConnect";
export const SETTING_KEY = "housing";
export const ANTI_SCAM_BANNER = "Never transfer money before seeing the room or item in person.";

/** The text stamped on every housing photo, using the listing's postcode sector (the outward code, for example SA1). */
export const watermarkText = (sector: string) => `${WATERMARK_PREFIX} ${sector} - Anti-Scam Protected`;

/** Monthly equivalent of a rent in pence. Weekly rent * 52 / 12. */
export function rentPcm(rentPence: number, period: "PW" | "PCM"): number {
  return period === "PCM" ? rentPence : Math.round((rentPence * 52) / 12);
}

/** Weekly equivalent of a rent in pence. Monthly rent * 12 / 52. */
export function rentPw(rentPence: number, period: "PW" | "PCM"): number {
  return period === "PW" ? rentPence : Math.round((rentPence * 12) / 52);
}

/** The housing badges a visitor sees. RESIDENT_VERIFIED is automatic, so it is always first. */
export function visibleBadges(awarded: string[]): string[] {
  const order = ["HOUSING_VERIFIED", "TRUSTED_PARTNER", "COMMUNITY_VERIFIED"];
  return ["RESIDENT_VERIFIED", ...order.filter((b) => awarded.includes(b))];
}

/** "Verified only" means any badge an admin awarded. */
export const ADMIN_BADGES = ["HOUSING_VERIFIED", "TRUSTED_PARTNER", "COMMUNITY_VERIFIED"] as const;

/** EPC filter "A-C" means ratings A, B and C. */
export function epcRatingsUpTo(max: string): string[] {
  const all = ["A", "B", "C", "D", "E", "F", "G"];
  const i = all.indexOf(max);
  return i < 0 ? [] : all.slice(0, i + 1);
}

/** The tenure filter of the search bar. SUBLET is a short term, LONG_TERM a long term, the other two are property kinds. */
export function tenureWhere(t: "SUBLET" | "LONG_TERM" | "ROOM_SHARE" | "WHOLE_PROPERTY"): { term?: "SHORT" | "LONG"; kind?: "ROOM_SHARE" | "WHOLE_PROPERTY" } {
  if (t === "SUBLET") return { term: "SHORT" };
  if (t === "LONG_TERM") return { term: "LONG" };
  return { kind: t };
}

/** Female only is allowed for a room share only. */
export const femaleOnlyAllowed = (kind: string) => kind === "ROOM_SHARE";

/** The prefilled WhatsApp text, with the sector of the listing. Spec section 4. */
export const whatsappDraft = (sector: string) => `Hi, I saw your room listing on BayConnect Housing (${sector}). Is it available for viewing?`;
