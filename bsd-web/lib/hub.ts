import { SITES } from "@/lib/site";

// Content and small helpers for the BayConnect hub (bayconnect.uk). Module names, tiers, paths, menu items and the
// legal disclaimers come from the client's BayConnect Ecosystem package (pages 2, 5 and 6). Wording marked
// CLIENT-REVIEW is ours and needs the client's sign off.

export type HubModule = { code: string; name: string; href: string; tier: string; line: string; external: boolean };

const mod = (code: string, name: string, tier: string, href: string, line: string): HubModule => ({
  code,
  name,
  tier,
  href,
  line,
  external: /^https?:/.test(href),
});

export const TIERS = ["COMMERCE & LOCAL ECONOMY", "LIFE, SURVIVAL & CAREER", "CIVIC, CULTURE & COMMUNITY", "IMPACT & POLICY GOVERNANCE"] as const;

// CLIENT-REVIEW: the one line per module is our wording.
export const MODULES: HubModule[] = [
  mod("MOD-001-PASS", "Privilege Pass Engine", TIERS[0], SITES.card.origin, "A digital pass with offers from local businesses."),
  mod("MOD-002-DIR", "BSD Wales Directory", TIERS[0], SITES.bsd.origin, "Find Bangladeshi businesses and services across Swansea Bay."),
  mod("MOD-003-MARKET", "Hyperlocal Marketplace", TIERS[0], SITES.market.origin, "Buy, sell and give away within the community."),
  mod("MOD-004-STUDENTS", "Student & Newcomer Hub", TIERS[1], "/students", "A checklist and guides for your first 30 days in South Wales."),
  mod("MOD-005-HOUSING", "Housing & Sublet Shield", TIERS[1], "/housing", "Verified rooms, scam warnings and rent and deposit tools."),
  mod("MOD-006-JOBS", "Jobs, Skills & Career", TIERS[1], "/jobs", "Local jobs, a student work hours tracker and a CV helper."),
  mod("MOD-007-VOICE", "Community Voice Hub", TIERS[2], "/community-voice", "Ask questions, report lost items and back local petitions."),
  mod("MOD-008-EVENTS", "Events, Culture & Ticket", TIERS[2], "/events", "A calendar of local events with free tickets."),
  mod("MOD-009-RESOURCES", "Resources & Heritage", TIERS[2], "/resources", "Drop-in sessions, downloadable guides and community heritage."),
  mod("MOD-010-TRAVEL", "Travel & Mobility Guide", TIERS[2], "/travel", "Travel guides and cost-sharing ride listings."),
  mod("MOD-011-IMPACT", "Impact & Volunteer Hub", TIERS[3], "/volunteer", "Log volunteer hours and earn reference letters."),
  mod("MOD-012-LEGAL", "Policy, Legal & GDPR Hub", TIERS[3], "/legal", "Our policies, safeguarding and how we use your data."),
];

/** The local placeholder modules (not the three that live on other hosts). */
export const LOCAL_MODULES = MODULES.filter((m) => !m.external);

export const moduleByPath = (path: string) => LOCAL_MODULES.find((m) => m.href === path);

export type MenuItem = { label: string; href: string; sub: { label: string; href: string }[] };

const link = (label: string, href: string) => ({ label, href });

// The 9 item mega menu, exactly as listed on page 5 of the spec. Sub items open the module page for now.
export const MEGA_MENU: MenuItem[] = [
  { label: "Home", href: "/", sub: [] },
  { label: "Newcomer & Students", href: "/students", sub: ["Arrival", "BRP", "NHS", "Exemption", "University"].map((l) => link(l, "/students")) },
  { label: "Housing & Sublet", href: "/housing", sub: ["Anti-Scam Shield", "Verified Rooms", "Deposit Calc"].map((l) => link(l, "/housing")) },
  { label: "Jobs & Careers", href: "/jobs", sub: ["Student 20h Safe", "Local Jobs", "ATS CV Helper"].map((l) => link(l, "/jobs")) },
  {
    label: "Directory (BSD)",
    href: SITES.bsd.origin,
    sub: ["Halal Dining", "Trades", "Driving Instructors", "Print Book"].map((l) => link(l, SITES.bsd.origin)),
  },
  {
    label: "Privilege Pass",
    href: SITES.card.origin,
    sub: ["Digital Pass", "Merchant Deals", "Apple/Google Wallet"].map((l) => link(l, SITES.card.origin)),
  },
  {
    label: "Marketplace & Travel",
    href: SITES.market.origin,
    sub: [link("Buy/Sell", SITES.market.origin), link("Free Items", SITES.market.origin), link("DVLA Capped Ride Share", "/travel"), link("NVR", "/travel")],
  },
  {
    label: "Community, Events & Voice",
    href: "/community-voice",
    sub: [link("Ask Forum", "/community-voice"), link("Lost & Found", "/community-voice"), link("Events", "/events"), link("Drop-ins", "/resources"), link("Heritage", "/resources")],
  },
  { label: "Impact & Volunteer Hub", href: "/volunteer", sub: ["Spot QR", "Time-Bank", "UK Reference Generator"].map((l) => link(l, "/volunteer")) },
];

// The five actions of the + button (spec page 4), linking to the future module routes.
export const FAB_ACTIONS = [
  { label: "Post Job", href: "/jobs" },
  { label: "Post Housing", href: "/housing" },
  { label: "Post Item", href: `${SITES.market.origin}/post-listing` },
  { label: "Offer Ride", href: "/travel" },
  { label: "Ask Community", href: "/community-voice" },
] as const;

// Page 6 of the spec, word for word (including "non-commercial,fuel" as printed). Do not edit without the client.
export const LEGAL_HEADING = "MANDATORY STATUTORY LEGAL DISCLAIMERS";
export const LEGAL_BLOCKS = [
  {
    title: "OISC IMMIGRATION DISCLAIMER",
    text: "BayConnect operates strictly as a community signposting and resource directory. We do not provide official immigration or legal advice under Section 82 of the Immigration and Asylum Act 1999.",
  },
  {
    title: "UKVI STUDENT VISA COMPLIANCE",
    text: "Term-time student work is capped at 20 hours/week. Flexible volunteering on Impact Hub carries no contractual hours and remains 100% student visa safe.",
  },
  {
    title: "UK GDPR 24-HOUR DATA PURGE",
    text: "Verification documents (IDs, Proof of Address) are permanently purged from servers within 24 hours post verification.",
  },
  {
    title: "DVLA CARPOOLING COMPLIANCE",
    text: "BayConnect Ride Share operates strictly on a non-commercial,fuel cost-sharing basis under Section 9 of the BayConnect Platform Terms.",
  },
] as const;
export const LEGAL_COPYRIGHT = "© 2026 BayConnect CIC & BSD Wales (bsd.wales). All Rights Reserved. Designed for South Wales (SA1–SA34).";

// Utility bar. Weather is left out for now (needs an external service), so only the place name shows.
export const UTILITY = {
  place: "Swansea SA1", // CLIENT-REVIEW
  alert: "No active alerts.", // CLIENT-REVIEW placeholder until alerts exist
  sos: "SOS", // CLIENT-REVIEW
  language: "English", // CLIENT-REVIEW
  sosHref: "/legal#sos",
};

export const DATA_SAVER_KEY = "bc-data-saver";

type KV = Pick<Storage, "getItem" | "setItem">;

/** Reads the data saver choice. Storage can be missing or throw (private windows), so that means OFF. */
export function readDataSaver(store?: KV | null): boolean {
  try {
    return (store ?? localStorage).getItem(DATA_SAVER_KEY) === "on";
  } catch {
    return false;
  }
}

export function writeDataSaver(on: boolean, store?: KV | null): void {
  try {
    (store ?? localStorage).setItem(DATA_SAVER_KEY, on ? "on" : "off");
  } catch {
    // Not remembered, the toggle still works for this visit.
  }
}
