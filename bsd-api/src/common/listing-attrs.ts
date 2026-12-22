import { z } from "zod";

// Listing attributes from the Directory document (sections 9 and 10): payment methods, amenities and social handles.
// CLIENT-REVIEW: the document names Wheelchair Accessible and Parking, the other choices are ours.

export const PAYMENT_METHODS = ["Cash", "Card", "Contactless", "Bank Transfer"] as const;
export const AMENITIES = ["Wheelchair Accessible", "Parking", "Free Wi-Fi", "Baby Changing", "Prayer Space"] as const;

const HOSTS = { facebook: "facebook.com", instagram: "instagram.com", tiktok: "tiktok.com" } as const;
export type SocialKey = keyof typeof HOSTS;
export const SOCIAL_KEYS = Object.keys(HOSTS) as SocialKey[];

/** A handle ("@shop") or a full address on the network's own site, as one https address. Null when it is neither. */
export function socialUrl(key: SocialKey, value: string): string | null {
  const host = HOSTS[key];
  let path = value.trim();
  if (/^(https?:\/\/|www\.|m\.)/i.test(path) || path.toLowerCase().startsWith(host)) {
    let u: URL;
    try {
      u = new URL(/^https?:\/\//i.test(path) ? path : `https://${path}`);
    } catch {
      return null;
    }
    const h = u.hostname.toLowerCase();
    if (h !== host && !h.endsWith(`.${host}`)) return null;
    // A page without a name keeps its number in the query. Every other query is tracking and is dropped.
    const id = u.searchParams.get("id");
    if (key === "facebook" && u.pathname === "/profile.php") return id && /^\d{1,30}$/.test(id) ? `https://www.facebook.com/profile.php?id=${id}` : null;
    path = u.pathname.replace(/^\/+|\/+$/g, "");
  } else {
    path = path.replace(/^@/, "");
    if (path.includes("/")) return null;
    if (key === "tiktok") path = `@${path}`;
  }
  return /^@?[A-Za-z0-9._-]+(\/[A-Za-z0-9._-]+){0,3}$/.test(path) && path.length <= 150 ? `https://www.${host}/${path}` : null;
}

const social = (key: SocialKey) =>
  z
    .string()
    .trim()
    .max(300)
    .transform((v, ctx): string | null => {
      if (!v) return null;
      const url = socialUrl(key, v);
      if (!url) ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Enter the page name or its full address." });
      return url;
    });

export const attrFields = {
  paymentMethods: z.array(z.enum(PAYMENT_METHODS)).max(PAYMENT_METHODS.length),
  amenities: z.array(z.enum(AMENITIES)).max(AMENITIES.length),
  facebook: social("facebook"),
  instagram: social("instagram"),
  tiktok: social("tiktok"),
};
