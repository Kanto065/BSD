import { SITES, type SiteKey } from "@/lib/site";

export type NavKey = "home" | "search" | "pass" | "market" | "profile" | "add" | "checklist" | "community" | "jobs";

export const NAV_KEYS: NavKey[] = ["home", "search", "pass", "market", "profile"];

const inPortal = (pathname: string) => under(pathname, "/portal");
/** The Travel pages show a "Travel Guide" pill above the Pass icon. */
export const inTravel = (pathname: string) => under(pathname, "/travel");
/** The hub has the + in the middle of the bar (Housing document). The Portal has its own five (Portal document). */
export function navKeys(site: SiteKey, pathname: string): NavKey[] {
  if (site !== "hub") return NAV_KEYS;
  if (inPortal(pathname)) return ["home", "checklist", "pass", "community", "profile"];
  if (inTravel(pathname)) return ["home", "search", "add", "pass", "profile"]; // Travel document: the pill sits above Pass
  return ["home", "search", "add", under(pathname, "/jobs") ? "jobs" : "market", "profile"]; // Jobs document: Jobs takes the 4th place
}
/** Whether the + floats above the bar. On the hub it sits in the bar, except in the Portal. */
export const showFloatingAdd = (site: SiteKey, pathname: string) => site !== "hub" || inPortal(pathname);

const PATHS: Record<"home" | "search" | "profile", string> = { home: "/", search: "/search", profile: "/account" };

/** `add` is a button that opens the sheet, so it has no address. */
export function navHref(site: SiteKey, key: Exclude<NavKey, "add">): string {
  if (key === "pass") return SITES.card.origin;
  if (key === "market") return SITES.market.origin;
  if (key === "checklist") return "/portal/checklist";
  if (key === "community") return "/community-voice";
  if (key === "jobs") return "/jobs";
  // The hub keeps Search and Profile inside bayconnect.uk: its own search page and My BayConnect.
  if (site === "hub") return { home: "/", search: "/search", profile: "/me" }[key];
  return (site === "bsd" ? "" : SITES.bsd.origin) + PATHS[key];
}

function under(pathname: string, base: string): boolean {
  return pathname === base || pathname.startsWith(base + "/");
}

export function activeKey(site: SiteKey, pathname: string): NavKey | null {
  if (site === "card") return "pass";
  if (site === "market") return "market";
  if (pathname === "/") return "home";
  if (under(pathname, "/search")) return "search";
  if (site === "hub" && under(pathname, "/portal/checklist")) return "checklist";
  if (site === "hub" && under(pathname, "/jobs")) return "jobs";
  if (under(pathname, "/account") || (site === "hub" && under(pathname, "/me"))) return "profile";
  return null;
}

export function showBottomNav(pathname: string): boolean {
  return !under(pathname, "/admin");
}
