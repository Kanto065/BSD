import { SITES } from "@/lib/site";

// Content and small helpers for the BayConnect hub (bayconnect.uk). Names, menu items, footer and SOS text follow the
// client's Revision 2 master document (BayConnect_Complete_Master_Document, v1.1). Wording marked CLIENT-REVIEW is ours
// and needs the client's sign off.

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

// CLIENT-REVIEW: the one line per module is our wording. Twelve hubs as listed in the document footer.
export const MODULES: HubModule[] = [
  mod("MOD-001-PASS", "Privilege Pass & Deals", TIERS[0], SITES.card.origin, "A digital pass with offers from local businesses."),
  mod("MOD-002-DIR", "BSD Wales Directory", TIERS[0], SITES.bsd.origin, "Find Bangladeshi businesses and services across Swansea Bay."),
  mod("MOD-003-MARKET", "Community Marketplace", TIERS[0], SITES.market.origin, "Buy, sell and give away within the community."),
  mod("MOD-004-PORTAL", "Newcomer & Student Portal", TIERS[1], "/portal", "A checklist and guides for your first 30 days in South Wales."),
  mod("MOD-005-HOUSING", "Housing & Sublet Shield", TIERS[1], "/housing", "Verified rooms, scam warnings and rent and deposit tools."),
  mod("MOD-006-JOBS", "Jobs, Skills & Career", TIERS[1], "/jobs", "Local jobs, a student work hours tracker and a CV helper."),
  mod("MOD-007-VOICE", "Community Voice & Q&A", TIERS[2], "/community-voice", "Ask questions, report lost items and back local petitions."),
  mod("MOD-008-EVENTS", "Events & Culture", TIERS[2], "/events", "A calendar of local events with free tickets."),
  mod("MOD-009-RESOURCES", "Resources & Heritage", TIERS[2], "/resources", "Drop-in sessions, downloadable guides and community heritage."),
  mod("MOD-010-TRAVEL", "Travel & Mobility Guide", TIERS[2], "/travel", "Travel guides and cost-sharing ride listings."),
  mod("MOD-011-IMPACT", "Impact & Volunteer Hub", TIERS[3], "/volunteer", "Log volunteer hours and earn reference letters."),
  mod("MOD-013-CARE", "Community Care & Support Hub", TIERS[3], "/care", "Ask for help in confidence and give support to neighbours."),
];

/** The local placeholder modules (not the three that live on other hosts). */
export const LOCAL_MODULES = MODULES.filter((m) => !m.external);

// Local pages that are not modules: the portal sub pages and the policy hubs. CLIENT-REVIEW: the lines are ours.
export const EXTRA_PAGES = [
  { name: "Student Portal", href: "/portal/students", line: "Settlement support for international and local students." },
  { name: "Newcomer Portal", href: "/portal/newcomers", line: "Arrival, GP, banking, eVisa and council services for newcomers." },
  { name: "Legal & Privacy Hub", href: "/legal", line: "Terms, GDPR, cookie policy and legal disclaimers." },
  { name: "Community & Platform Terms Hub", href: "/terms", line: "Marketplace, housing, ride disclaimers and Privilege Pass terms." },
  { name: "Governance & Trust Hub", href: "/governance", line: "CIC roadmap, merchant rules, safeguarding and dispute resolution." },
] as const;

/** Name and line for any local stub page. */
export const pageByPath = (path: string): { name: string; line: string } | undefined =>
  LOCAL_MODULES.find((m) => m.href === path) ?? EXTRA_PAGES.find((p) => p.href === path);

export type MenuLink = { label: string; href: string };
export type MenuSub = MenuLink & { icon?: string; sub?: MenuLink[] };
export type MenuItem = { label: string; href: string; sub: MenuSub[] };

const link = (label: string, href: string) => ({ label, href });
const bsd = (path: string) => SITES.bsd.origin + path;
const card = (path: string) => SITES.card.origin + path;
const market = (path: string) => SITES.market.origin + path;
/** A hub with its own third level of deep links. */
const hub = (icon: string, label: string, href: string, sub: [string, string][]): MenuSub => ({ icon, label, href, sub: sub.map(([l, h]) => link(l, h)) });

// The mega menu of the homepage specification: Home, Services, Community, About, Support. Item names are verbatim. Each hub
// opens its own third level of deep links; where a module has no exact tool for an item, the link opens the closest section.
export const MEGA_MENU: MenuItem[] = [
  { label: "Home", href: "/", sub: [] },
  {
    label: "Services",
    href: "",
    sub: [
      hub("", "BSD Wales Directory", SITES.bsd.origin, [
        ["Halal Dining", bsd("/categories/restaurants-and-takeaways")],
        ["Groceries", bsd("/categories/groceries-and-halal")],
        ["Local Trades", bsd("/categories/trades-and-contractors")],
        ["Print Book", bsd("/download-pdf")],
      ]),
      hub("", "Privilege Pass & Deals", SITES.card.origin, [
        ["Digital Pass", card("/pass")],
        ["Local Perks", card("/merchants")],
        ["Wallet Setup", card("/how-it-works")],
      ]),
      hub("", "Community Marketplace", SITES.market.origin, [
        ["Buy & Sell", market("/search")],
        ["Free Items", market("/search?free=true")],
        ["Lost & Found", "/community-voice#lost-found"],
      ]),
      hub("", "Housing & Sublet Shield", "/housing", [
        ["Anti-Scam Shield", "/housing/safety"],
        ["Verified Rooms", "/housing/search"],
        ["Deposit Calculator", "/housing/tools#rc-h"],
      ]),
      hub("", "Jobs, Skills & Career", "/jobs", [
        ["Student 20h Safe Jobs", "/jobs?visaSafe=true#feed"],
        ["Local Jobs", "/jobs#feed"],
        ["ATS CV Helper", "/jobs/cv"],
        ["ESOL", "/jobs/training"],
      ]),
      hub("", "Travel & Mobility Guide", "/travel", [
        ["First Bus & Rail", "/travel#transit"],
        ["DVLA Cap Airport Ride", "/travel/rides"],
        ["Swansea Newcomer Settlement Kit (First 7 Days)", "/travel#settle"],
        ["Gower, Mumbles & Wales Tourism Signposts", "/travel#wales"],
        ["No Visa Required (NVR) Walkthrough & Fees", "/travel#bangladesh"],
        ["Airport-to-Region Transit Safety (Dhaka/Sylhet)", "/travel#bangladesh"],
        ["Download Offline PDF Kit", "/travel/cheat-sheet"],
        ["Privilege Pass Discounts", SITES.card.origin],
        ["Halal Dining Directory", bsd("/search?q=halal")],
        ["Consular Emergency Hotline", "tel:+442075840081"],
      ]),
    ],
  },
  {
    label: "Community",
    href: "",
    sub: [
      hub("", "Student Portal", "/portal/students", [
        ["University Support", "/portal/students#support"],
        ["Student Housing", "/housing/search?tenure=SUBLET"],
        ["Student Jobs", "/jobs?visaSafe=true#feed"],
        ["Career Support", "/jobs/cv"],
        ["Travel & Discounts", "/travel"],
      ]),
      hub("", "Newcomer Portal", "/portal/newcomers", [
        ["Arrival Guide", "/portal/checklist"],
        ["GP Registrations", "/portal/newcomers#search"],
        ["Banking", "/portal/newcomers#search"],
        ["eVisa", "/portal/newcomers#search"],
        ["Health & Wellbeing", "/care/wellbeing"],
        ["NHS & Safety", "/portal/newcomers#search"],
        ["Housing", "/housing"],
        ["Council Services", "/portal/newcomers#utilities"],
        ["Community Integration", "/portal/newcomers#support"],
      ]),
      hub("", "Events & Culture", "/events", [
        ["Master Calendar & RSVP", "/events#cal"],
        ["Festivals", "/events#cats"],
        ["Drop-In Finder", "/resources#dropins"],
        ["Mosques", bsd("/categories/community-and-faith")],
      ]),
      hub("", "Community Voice & Q&A", "/community-voice", [
        ["Ask Community", "/community-voice/ask"],
        ["Petitions & Issues", "/community-voice/petitions"],
        ["Surveys & Polls", "/community-voice#pulse"],
      ]),
      hub("", "Community Care & Support Hub", "/care", [
        ["Confidential Request", "/care/request"],
        ["Festivity Packs", "/care/sponsor"],
      ]),
      hub("", "Resources & Heritage", "/resources", [
        ["Welsh-Bangla History", "/resources#heritage"],
        ["Support Directory", "/resources#orgs"],
      ]),
      hub("", "Impact & Volunteer Hub", "/volunteer", [
        ["Task Board", "/volunteer#tasks"],
        ["Visa Tracker", "/volunteer#ukvi"],
        ["Skill Barter", "/volunteer/skills"],
      ]),
    ],
  },
  { label: "About", href: "", sub: [link("Mission", "/about#mission"), link("Vision", "/about#vision"), link("Strategic Pillars & CIC Roadmap", "/about#pillars")] },
  { label: "Support", href: "", sub: [link("Helpdesk", bsd("/contact")), link("Direct Support & Inquiries", bsd("/contact"))] },
];

// Right action hub of the header. Saved Items and My BayConnect open the hub dashboard (/me).
export const HEADER_ACTIONS = [
  { label: "Search", href: "/search" }, // hub search across every module
  { label: "Saved Items", href: "/me?tab=saved" },
  { label: "My BayConnect", href: "/me" },
] as const;

// CLIENT-REVIEW: the WhatsApp support number was not in the document, so this opens WhatsApp without a chat.
export const WHATSAPP_SUPPORT_URL = "https://wa.me/";

// The + button sheet. WhatsApp Support lives only inside this sheet, never as a floating button.
export const FAB_ACTIONS = [
  { label: "Post Business", href: bsd("/submit") },
  { label: "Post Item", href: `${SITES.market.origin}/post-listing` },
  { label: "Post Housing", href: "/housing/post" },
  { label: "Post Job", href: "/jobs/post" },
  { label: "Ask Community", href: "/community-voice" },
  { label: "Request Care / Hadiya", href: "/care/request" },
  // No story or blog form exists yet, so this opens Community Voice.
  { label: "Submit Story / Blog", href: "/community-voice" },
] as const;
export const FAB_WHATSAPP = { label: "WhatsApp Support", href: WHATSAPP_SUPPORT_URL } as const;

// Jobs, Community Voice and Events list their own actions in the same sheet (each document's Mobile-First PWA Rules).
const ASK = { label: "Ask Community Question", href: "/community-voice/ask" };
const HOUSING = { label: "Post Housing", href: "/housing/post" };
const JOB = { label: "Post Job", href: "/jobs/post" };
const MARKET_POST = `${SITES.market.origin}/post-listing`;
export const MODULE_FAB: Record<string, readonly { label: string; href: string }[]> = {
  "/jobs": [{ label: "Post Vacancy", href: "/jobs/post" }, HOUSING, { label: "Post Item", href: MARKET_POST }, { label: "Ask Community", href: "/community-voice/ask" }],
  "/community-voice": [
    ASK, { label: "Report Lost & Found", href: "/community-voice/ask?type=LOST" }, { label: "Start Civic Petition", href: "/community-voice/petitions/new" },
    HOUSING, { label: "Post Marketplace Item", href: MARKET_POST }, JOB,
  ],
  "/events": [{ label: "Host an Event", href: "/events/new" }, { label: "Offer Ride Share", href: "/travel/rides/new" }, HOUSING, JOB, ASK],
};
export const fabActions = (pathname: string) => MODULE_FAB[`/${pathname.split("/")[1]}`] ?? FAB_ACTIONS;

// The Portal has its own sheet (Portal document, Mobile-First PWA Rules).
export const PORTAL_FAB_ACTIONS = [
  { label: "List a Room / Sublet", href: "/housing/post" },
  { label: "Post a Job / Request Guidance", href: "/jobs/post" },
  { label: "Check Bin Collection Schedule", href: "/portal#bin-day" },
] as const;
export const PORTAL_FAB_WHATSAPP = { label: "Contact WhatsApp Support / Helpdesk", href: WHATSAPP_SUPPORT_URL } as const;

// Footer, 4 columns. Socials are plain text until the client gives the real addresses.
export const FOOTER = {
  slogan: "Connect. Celebrate. Empower.",
  about:
    "South Wales' premier community empowerment portal serving Greater Swansea (SA1-SA7), Neath Port Talbot (SA8-SA13) & Carmarthenshire (SA14-SA34).",
  socials: ["Facebook", "WhatsApp Channel", "YouTube", "Instagram", "X", "Threads", "TikTok", "LinkedIn"], // CLIENT-REVIEW: no addresses yet
  pwa: "Add to Home Screen",
  hubCodes: [
    "MOD-004-PORTAL", "MOD-002-DIR", "MOD-001-PASS", "MOD-003-MARKET", "MOD-005-HOUSING", "MOD-006-JOBS",
    "MOD-010-TRAVEL", "MOD-008-EVENTS", "MOD-007-VOICE", "MOD-013-CARE", "MOD-009-RESOURCES", "MOD-011-IMPACT",
  ],
  // Each opens its tool: the bin day lookup, the ride board, the 30-day checklist and the NVR tabs.
  utilities: [
    { label: "Smart Bin Day", href: "/portal/newcomers#utilities" },
    { label: "DVLA Ride Share", href: "/travel/rides" },
    { label: "Privilege Pass & Local Deals", href: SITES.card.origin },
    { label: "30-Day Newcomer Guide", href: "/portal/checklist" },
    { label: "NVR Helper", href: "/travel#bangladesh" },
    { label: "Print Book Order", href: bsd("/download-pdf") },
    { label: "CV Builder", href: "/jobs/cv" },
  ],
  governance: [
    { label: "Legal & Privacy Hub", note: "Terms, GDPR, Cookie Policy, Legal Disclaimer", href: "/legal" },
    { label: "Community & Platform Terms Hub", note: "Marketplace, Housing, Ride Disclaimers, Privilege Pass", href: "/terms" },
    { label: "Governance & Trust Hub", note: "CIC Roadmap, Merchant Rules, Safeguarding, Volunteering Rules, Dispute Resolution", href: "/governance" },
    { label: "Event & Ticketing Terms", note: "Event Terms, Ticketing Terms", href: "/terms#events" },
    { label: "Community Standards / Moderation Policy", note: "What you can post and how reports are handled", href: "/governance#standards" },
    { label: "Safeguarding & Volunteer Policy", note: "Safeguarding, Volunteering Rules", href: "/governance#safeguarding" },
    { label: "Contact & Support", note: "Helpdesk, Direct Support & Inquiries", href: bsd("/contact") },
  ],
} as const;

// The client's long statutory text, word for word (including "non-commercial,fuel" as printed). It is shown on /legal,
// marked CLIENT-REVIEW. Do not edit without the client.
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
export const LEGAL_COPYRIGHT = "© 2026 BayConnect CIC & BSD Wales (bsd.wales). All Rights Reserved. Designed for South Wales (SA1–SA34)."; // older wording, shown on /legal only

// Short notices for the banner on every page, each linking to the Governance Hub. CLIENT-REVIEW: the wording is ours.
export const LEGAL_NOTICES = [
  { title: "OISC", text: "Signposting only. We do not give immigration advice (Immigration and Asylum Act 1999, s.82)." },
  { title: "UKVI", text: "Term-time student work is capped at 20 hours a week." },
  { title: "GDPR", text: "Verification documents are purged within 24 hours." },
  { title: "DVLA", text: "Ride share is fuel cost-sharing only, never a paid service." },
  { title: "Hadiya", text: "Community guidelines apply to every post." },
] as const;
export const GOVERNANCE_HREF = "/governance";
export const CREDIT_STRIP = "© 2026 BayConnect Ecosystem. All Rights Reserved. | Creative Partner: CREOVA Studio.";
export const NONPROFIT_LINE = "A Non-Profit Community Initiative | CIC Incorporation in Progress";

// Utility bar. Live weather comes from lib/weather.ts; without it the place shows as text next to the Met Office link.
export const UTILITY = {
  place: "Swansea SA1",
  warningsLabel: "Met Office warnings",
  warningsHref: "https://www.metoffice.gov.uk/weather/warnings-and-advice/uk-warnings",
  languages: ["EN", "বাংলা", "Cymraeg"], // Cymraeg stays disabled until Welsh text exists
  notifications: ["Care & SOS", "Jobs & Visas", "Housing & Market", "Pass & Deals"],
};

// SOS modal content from the Care module of the master document. Numbers are dialled with tel: links.
export const SOS = {
  title: "Emergency Crisis & Warm Hub Assistance",
  tagline: "Instant access to emergency hotlines, mental health support, and warm community spaces across South Wales.",
  dignity: "Confidential & Safe: Dialing hotlines via BayConnect does not log or store your personal identity.",
  hotlines: [
    { title: "NHS Urgent Medical Helpline (111)", sub: "For urgent non-life-threatening medical advice & NHS Wales signposting.", cta: "Call NHS 111", tel: "tel:111" },
    { title: "Samaritans Mental Wellbeing (116 123)", sub: "Free 24/7 confidential emotional support & mental health listening.", cta: "Call Samaritans 116 123", tel: "tel:116123" },
    { title: "UK Police, Fire & Emergency (999 / 101)", sub: "Dial 999 for immediate danger or 101 for non-emergency police reporting.", cta: "Call Emergency 999", tel: "tel:999" },
    { title: "Bangladesh High Commission London (+44 20 7584 0081)", sub: "Consular assistance, passport loss, and emergency diaspora advice.", cta: "Call Consular Desk", tel: "tel:+442075840081" },
  ],
  hubsHeading: "Localized Warm Hubs & Foodbank Spaces (Swansea)",
  hubs: [
    { name: "SASS (Swansea Asylum Seekers Support)", where: "St Mark's Church, Uplands (SA2)", services: "Open Drop-in, hot drinks, friendly advice, and community support." },
    { name: "EYST (Ethnic Youth Support Team)", where: "Bryn Y Mor Rd (SA1)", services: "BAME Family & Youth advice, legal signposting, and advocacy." },
    { name: "Manselton Community Drop-In", where: "Manselton Area (SA5)", services: "Local warm space, free tea/coffee, and neighborly connection." },
    { name: "Dyfatty Junction Community Spaces", where: "Units 106–109 Dyfatty (SA1)", services: "Community Kitchen (Unit 106), Connect Zone (Unit 107), and Pop-up Support (Unit 108)." },
  ],
  mapLabel: "Open Interactive Crisis Map in Google Maps",
  mapHref: "https://www.google.com/maps/search/?api=1&query=warm+hub+drop-in+Swansea",
} as const;

export const DATA_SAVER_KEY = "bc-data-saver";
/** Hub theme cookie ("dark" or "light"), read by the hub layout so the page renders in the right theme without a flash. */
export const THEME_COOKIE = "bc_theme";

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

/** Sets the data-saver class on the page. globals.css hides non-essential images under it. */
export function applyDataSaver(on: boolean, root: { classList: Pick<DOMTokenList, "toggle"> } = document.documentElement): void {
  root.classList.toggle("data-saver", on);
}

/** Two switches show the same setting (the top bar and the Voice search), so a change is announced to both. */
export const DATA_SAVER_EVENT = "bc-data-saver";
export function setDataSaver(on: boolean): void {
  writeDataSaver(on);
  applyDataSaver(on);
  window.dispatchEvent(new CustomEvent(DATA_SAVER_EVENT, { detail: on }));
}
