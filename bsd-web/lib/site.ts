// Local dev: card.localhost:3000 and marketplace.localhost:3000 work in Chrome without a hosts file.
import { SITE_URL } from "@/lib/content";

export type SiteKey = "bsd" | "card" | "market" | "hub";

export const SITES = {
  bsd: {
    name: "Bangladeshi Business & Service Directory",
    shortName: "BSD",
    origin: SITE_URL,
    description: "Find Bangladeshi businesses and services across Swansea Bay.",
    themeColor: "#0C2E42",
    prefix: "",
    letter: "B",
  },
  card: {
    name: "BSD Privilege Pass",
    shortName: "Pass",
    origin: "https://card.bsd.wales",
    description: "A membership pass with offers from local Bangladeshi businesses.",
    themeColor: "#0D9488",
    prefix: "/card-site",
    letter: "P",
  },
  market: {
    name: "BSD Marketplace",
    shortName: "Market",
    origin: "https://marketplace.bsd.wales",
    description: "A place to buy and sell within the Bangladeshi community.",
    themeColor: "#005A8C",
    prefix: "/market-site",
    letter: "M",
  },
  hub: {
    name: "BayConnect",
    shortName: "BayConnect",
    origin: "https://bayconnect.uk",
    // CLIENT-REVIEW
    description: "Guides, tools and community services for South Wales, in one place.",
    themeColor: "#0F172A",
    prefix: "/hub-site",
    letter: "B",
  },
} as const;

export type SiteInfo = (typeof SITES)[SiteKey];

const HOSTS: Record<string, SiteKey> = {
  "card.bsd.wales": "card",
  "card.localhost": "card",
  "marketplace.bsd.wales": "market",
  "marketplace.localhost": "market",
  "bayconnect.uk": "hub",
  "www.bayconnect.uk": "hub",
  "bayconnect.localhost": "hub",
};

export function siteFromHost(host?: string | null): SiteKey {
  const h = (host ?? "").split(",")[0].trim().toLowerCase().replace(/:\d+$/, "");
  return HOSTS[h] ?? "bsd";
}

export type RouteResult = { action: "next" } | { action: "rewrite"; to: string } | { action: "notFound" } | { action: "redirect"; to: string };

// Old portal addresses go to the portal paths of the Revision 2 document. From bsd.wales the target is absolute.
const PORTAL_REDIRECTS: Record<string, string> = { "/students": "/portal/students", "/newcomer": "/portal/newcomers", "/welcome": "/portal" };

// Secondary addresses from the routing table of the handoff package. bsd.wales/legal is not here: it is a live bsd.wales page.
const HUB_REDIRECTS: Record<string, string> = {
  "/pass": SITES.card.origin,
  "/directory": SITES.bsd.origin,
  "/market": SITES.market.origin,
  "/support-hub": "/care",
  "/voice": "/community-voice",
};
const BSD_TO_HUB: Record<string, string> = {
  "/housing": "/housing",
  "/jobs": "/jobs",
  "/voice": "/community-voice",
  "/events": "/events",
  "/resources": "/resources",
  "/travel": "/travel",
  "/volunteer": "/volunteer",
};

const INTERNAL = ["/card-site", "/market-site", "/hub-site"];
const isInternal = (p: string) => INTERNAL.some((i) => p === i || p.startsWith(i + "/"));
const SHARED = ["/manifest.webmanifest", "/robots.txt", "/favicon.ico"];

export function resolveRoute(site: SiteKey, pathname: string): RouteResult {
  if (isInternal(pathname)) return { action: "notFound" };
  const portal = PORTAL_REDIRECTS[pathname];
  if (portal && (site === "hub" || site === "bsd")) return { action: "redirect", to: site === "hub" ? portal : SITES.hub.origin + portal };
  if (site === "hub" && HUB_REDIRECTS[pathname]) return { action: "redirect", to: HUB_REDIRECTS[pathname] };
  if (site === "bsd" && BSD_TO_HUB[pathname]) return { action: "redirect", to: SITES.hub.origin + BSD_TO_HUB[pathname] };
  if (site === "bsd") return { action: "next" };
  if (SHARED.includes(pathname) || pathname.startsWith("/pwa-icon/")) return { action: "next" };
  return { action: "rewrite", to: pathname === "/" ? SITES[site].prefix : SITES[site].prefix + pathname };
}

export function buildManifest(site: SiteKey) {
  const s = SITES[site];
  const icon = (size: number, purpose: "any" | "maskable") => ({
    src: `/pwa-icon/${size}`,
    sizes: `${size}x${size}`,
    type: "image/png",
    purpose,
  });
  return {
    name: s.name,
    short_name: s.shortName,
    description: s.description,
    start_url: "/",
    scope: "/",
    display: "standalone" as const,
    background_color: site === "bsd" ? "#FFFFFF" : "#F8FAFC",
    theme_color: s.themeColor,
    icons: [icon(192, "any"), icon(512, "any"), icon(192, "maskable"), icon(512, "maskable")],
  };
}
