// The fixed list of site sections the admin can control (R-05 visibility, R-07 order and text).
// Anything not listed here cannot be hidden, reordered or edited. The web app keeps the matching list of
// paths and default copy in bsd-web/lib/sections.ts, and a test there checks the keys agree with this one.

export type SectionDef = {
  key: string;
  label: string;
  kind: "page" | "home" | "footer";
  /** Cannot be hidden (policy pages, submit, account). The value is the reason shown to the admin. */
  locked?: string;
  /** Which text fields the admin may override, with their maximum lengths. */
  text?: { title: number; body?: number };
};

export const SECTIONS: SectionDef[] = [
  { key: "about", label: "About Us page", kind: "page" },
  { key: "faq", label: "FAQ page", kind: "page" },
  { key: "contact", label: "Contact page", kind: "page" },
  { key: "coverage-area", label: "Coverage Area page", kind: "page" },
  { key: "community-initiative", label: "Community Initiative page", kind: "page" },
  { key: "bayconnect", label: "BayConnect page", kind: "page" },
  { key: "branding", label: "Branding page", kind: "page" },
  { key: "download-pdf", label: "Download PDF page", kind: "page" },
  // Whole modules on bayconnect.uk and the marketplace host (feature flags). Hidden = every page of the module answers 404.
  { key: "hub-portal", label: "BayConnect module: Newcomer & Student Portal", kind: "page" },
  { key: "hub-housing", label: "BayConnect module: Housing & Sublet Shield", kind: "page" },
  { key: "hub-jobs", label: "BayConnect module: Jobs, Skills & Career", kind: "page" },
  { key: "hub-community-voice", label: "BayConnect module: Community Voice & Q&A", kind: "page" },
  { key: "hub-events", label: "BayConnect module: Events & Culture", kind: "page" },
  { key: "hub-resources", label: "BayConnect module: Resources & Heritage", kind: "page" },
  { key: "hub-travel", label: "BayConnect module: Travel & Mobility Guide", kind: "page" },
  { key: "hub-volunteer", label: "BayConnect module: Impact & Volunteer Hub", kind: "page" },
  { key: "hub-care", label: "BayConnect module: Community Care & Support Hub", kind: "page" },
  { key: "market", label: "Community Marketplace (whole marketplace.bsd.wales site)", kind: "page" },
  { key: "free-access", label: "Free Access Policy", kind: "page", locked: "Policy pages stay visible." },
  { key: "verification-policy", label: "Verification Policy", kind: "page", locked: "Policy pages stay visible." },
  { key: "privacy", label: "Privacy Policy", kind: "page", locked: "Legal pages stay visible." },
  { key: "legal", label: "Legal Disclaimer", kind: "page", locked: "Legal pages stay visible." },
  { key: "submit", label: "Submit a business", kind: "page", locked: "Needed to add listings." },
  { key: "account", label: "Account", kind: "page", locked: "Needed to sign in." },
  { key: "home-categories", label: "Home: Categories", kind: "home", text: { title: 120, body: 160 } },
  { key: "home-pass", label: "Home: Privilege Pass", kind: "home", text: { title: 120, body: 160 } },
  { key: "home-featured", label: "Home: Featured businesses", kind: "home", text: { title: 120, body: 160 } },
  { key: "home-zones", label: "Home: Areas and postcode map", kind: "home", text: { title: 120, body: 160 } },
  { key: "home-how", label: "Home: How it works", kind: "home", text: { title: 120, body: 160 } },
  { key: "home-market", label: "Home: Marketplace preview", kind: "home", text: { title: 120, body: 160 } },
  { key: "home-owner", label: "Home: Business owner panel", kind: "home", text: { title: 120, body: 200 } },
  { key: "home-faq", label: "Home: FAQ", kind: "home", text: { title: 80 } },
  { key: "footer-cta", label: "Banner above the footer", kind: "footer", text: { title: 100, body: 240 } },
];

export const SECTION_KEYS = new Set(SECTIONS.map((s) => s.key));
export const byKey = (key: string) => SECTIONS.find((s) => s.key === key);
/** The homepage blocks, in today's order. Only these can be reordered. */
export const HOME_KEYS = SECTIONS.filter((s) => s.kind === "home").map((s) => s.key);
