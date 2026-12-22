// The site sections the admin can show, hide, reorder or re-word (R-05, R-07). The keys match
// bsd-api/src/modules/site/site.registry.ts (sections.test.ts checks that). Everything here is pure, so it is
// safe to import from server and client components alike.

export type SectionState = { visible: boolean; title: string | null; body: string | null };
export type Maintenance = { enabled: boolean; textEn: string; textBn: string };
export type SiteConfig = {
  maintenance: Maintenance;
  sections: Record<string, SectionState>;
  homeOrder: string[];
  overridden: string[];
};

export const HOME_KEYS = ["home-categories", "home-pass", "home-featured", "home-zones", "home-how", "home-market", "home-owner", "home-faq"];

/** Today's copy. What the site shows whenever the admin has not changed a field. */
export const SECTION_TEXT: Record<string, { title?: string; body?: string }> = {
  "home-categories": { title: "Explore South Wales Services by Category" },
  "home-pass": { title: "Unlock Exclusive Member Discounts Across South West Wales", body: "100% Free Digital Pass for Residents." },
  "home-featured": { title: "Discover Top-Rated local Professionals & Businesses" },
  "home-zones": { title: "Explore Businesses Across Swansea Bay & South West Wales" },
  "home-how": { title: "Simple Steps to Connect, Verify & Grow" },
  "home-market": { title: "Local Buying, Selling & Community Exchange" },
  "home-owner": { title: "Are you a local business owner or independent professional across Swansea Bay & South Wales?", body: "Get Listed Free Today!" },
  "home-faq": { title: "Quick Answers to Common Questions" },
  "footer-cta": { title: "Join the Largest Bangladeshi Business & Service Network in South Wales" },
};

/** Page paths that can be hidden, by section key. Policy pages, submit and account are never hideable. */
export const PAGE_PATHS: Record<string, string> = {
  about: "/about",
  faq: "/faq",
  contact: "/contact",
  "coverage-area": "/coverage-area",
  "community-initiative": "/community-initiative",
  bayconnect: "/bayconnect",
  branding: "/branding",
  "download-pdf": "/download-pdf",
};

/** Whole modules on the hub and market hosts that the admin can switch off (feature flags). Everything under the path answers 404. */
export const MODULE_TOGGLES: Record<string, { site: "hub" | "market"; path: string }> = {
  "hub-portal": { site: "hub", path: "/portal" },
  "hub-housing": { site: "hub", path: "/housing" },
  "hub-jobs": { site: "hub", path: "/jobs" },
  "hub-community-voice": { site: "hub", path: "/community-voice" },
  "hub-events": { site: "hub", path: "/events" },
  "hub-resources": { site: "hub", path: "/resources" },
  "hub-travel": { site: "hub", path: "/travel" },
  "hub-volunteer": { site: "hub", path: "/volunteer" },
  "hub-care": { site: "hub", path: "/care" },
  market: { site: "market", path: "/" },
};
const MARKET_ORIGIN = "https://marketplace.bsd.wales";

/** True when the path is the module path or below it. "/" covers the whole host. */
export const underPath = (pathname: string, base: string) => base === "/" || pathname === base || pathname.startsWith(base + "/");

/** Keys of the module toggles that cover this request on this host. */
export const moduleKeysFor = (site: string, pathname: string) =>
  Object.entries(MODULE_TOGGLES).filter(([, m]) => m.site === site && underPath(pathname, m.path)).map(([k]) => k);

/** Link targets of switched-off modules, for the hub menus: local hub paths, and the market origin when the market is off. */
export function hiddenModuleLinks(config: SiteConfig): string[] {
  return Object.entries(MODULE_TOGGLES).filter(([k]) => !isVisible(config, k)).map(([, m]) => (m.site === "hub" ? m.path : MARKET_ORIGIN));
}

/** True when a menu link points into a switched-off module. */
export function isHiddenHref(href: string, hidden: string[]): boolean {
  const path = href.split(/[?#]/)[0]!;
  return hidden.some((h) => (h.startsWith("http") ? href.startsWith(h) : path !== "/" && underPath(path, h)));
}

export const DEFAULT_CONFIG: SiteConfig = {
  maintenance: { enabled: false, textEn: "", textBn: "" },
  sections: {},
  homeOrder: HOME_KEYS,
  overridden: [],
};

/** Accepts whatever the API returned and fills any gap with today's site. Never throws. */
export function normalizeConfig(raw: unknown): SiteConfig {
  if (!raw || typeof raw !== "object") return DEFAULT_CONFIG;
  const r = raw as Partial<SiteConfig>;
  const m = r.maintenance;
  const maintenance: Maintenance =
    m && typeof m.enabled === "boolean" && typeof m.textEn === "string" && typeof m.textBn === "string" ? m : DEFAULT_CONFIG.maintenance;
  const order = Array.isArray(r.homeOrder) ? r.homeOrder.filter((k) => HOME_KEYS.includes(k)) : [];
  const homeOrder = [...new Set([...order, ...HOME_KEYS])];
  return { maintenance, sections: r.sections && typeof r.sections === "object" ? r.sections : {}, homeOrder, overridden: Array.isArray(r.overridden) ? r.overridden : [] };
}

export function sectionText(config: SiteConfig, key: string, field: "title" | "body"): string {
  return config.sections[key]?.[field] || SECTION_TEXT[key]?.[field] || "";
}

export const isVisible = (config: SiteConfig, key: string) => config.sections[key]?.visible !== false;

/** Paths of hideable pages that are currently hidden. */
export function hiddenPaths(config: SiteConfig): string[] {
  return Object.entries(PAGE_PATHS).filter(([key]) => !isVisible(config, key)).map(([, path]) => path);
}

const ENTITIES: Record<string, string> = { "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&#x27;": "'", "&nbsp;": " " };

/**
 * What the API will store for a text field: tags removed (script, style and similar elements with their contents),
 * common entities decoded, control characters dropped, whitespace tidied. Mirrors sanitizeText in
 * bsd-api/src/common/sanitize.ts, which stays the authority. Used only to preview the banner before saving.
 */
export function plainText(value: string): string {
  return value
    .replace(/<(script|style|textarea|option)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, "")
    .replace(/<!--[\s\S]*?-->|<[!?][^>]*>|<\/?[a-zA-Z][^>]*>/g, "")
    .replace(/&(lt|gt|quot|#39|#x27|nbsp);/g, (m) => ENTITIES[m]!)
    .replace(/&amp;/g, "&")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** The non-empty banner lines, English first. Plain text only: the banner renders them as text nodes. */
export function bannerLines(m: Maintenance): string[] {
  if (!m.enabled) return [];
  return [m.textEn, m.textBn].map((t) => t.trim()).filter(Boolean);
}
