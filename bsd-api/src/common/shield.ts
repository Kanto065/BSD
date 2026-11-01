// Privacy Shield (Master Document, Directory section 7 and Marketplace). Shared by Directory and Marketplace.

export const SHIELD_BANNER = "Safety First: Never transfer deposits before physical viewing."; // CLIENT-REVIEW: master wording is "Never transfer deposits before physical viewing" for housing, reused for items and services.
export const MAX_SHIELD_PER_DAY = 10; // per sender, across all targets
export const MAX_SHIELD_PER_TARGET_PER_DAY = 3;
export const BUSINESS_STRUCTURES = ["Limited Company", "Sole Trader", "CIC", "Charity", "Community Group", "Faith Organisation", "Not-for-Profit", "Partnership"] as const; // CLIENT-REVIEW: the master ends the list with "etc."
export const LANGUAGES = ["English", "Bengali", "Welsh"] as const;

/** A secure listing hides its raw phone and WhatsApp everywhere public. */
export const isSecure = (mode: string | null | undefined) => mode === "PRIVACY_SECURE";
/** The value a public body may carry for a contact field. */
export const maskIfSecure = <T>(mode: string | null | undefined, value: T): T | null => (isSecure(mode) ? null : value);
