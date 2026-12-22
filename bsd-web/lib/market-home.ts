// Marketplace home sections, client wording from the Master Document v1.1 (Marketplace sections 8 to 12), verbatim.
// bayconnect.uk is not live yet (DNS is unconfirmed), so the two cross links point at the addresses the document names.

// Sections 2 to 6 of the Marketplace document, verbatim.
export const SUB_BRAND = "BayConnect Marketplace";
export const ONE_ACCOUNT = "One Account. One Verification. One Dashboard. Access Marketplace, Directory, Privilege Pass and Community Services through a single BayConnect profile.";
export const HERO_RIBBON = [
  "Community Verified", "Free Listings", "Privilege Partner Offers", "Safe Public Exchange", "Safe Community Exchanges", "GDPR-Friendly Profiles", "Student Friendly", "South Wales Community Focused",
] as const;
export const HERO_CTAS = { browse: "Browse Listings", post: "Post Listing", pass: "Get Privilege Pass" } as const;
export const B2B_HUB = {
  title: "Business & Commercial Trading Hub",
  tagline: "Tools, equipment and stock exchange for local businesses and merchants.",
  b2b: "Browse B2B Listings",
  all: "Browse All Local Listings",
} as const;
export const CATEGORIES_HEAD = { title: "Browse Marketplace Categories", tagline: "Explore listings across community, business and student categories." } as const;
export const FEATURED_HEAD = { title: "Featured Community Listings", tagline: "Popular items, trusted sellers and local community offers." } as const;
// The document also lists "50+ Verified Merchant Partners". That is a sample count, so the page shows the real one or leaves it out.
export const PASS_BENEFITS = {
  title: "BayConnect Privilege Pass Benefits",
  tagline: "Unlock exclusive discounts and community partner offers.",
  points: ["Save up to £520/year at local shops", "100% Free Digital Pass for Residents."],
  cta: "Claim Your Digital Pass Now",
} as const;

export const HUBS = {
  title: "Connect with Other BayConnect Hubs",
  tagline: "Discover verified housing and student-safe career opportunities across South Wales.",
  items: [
    {
      title: "Housing & Accommodation Shield",
      text: "Looking for accommodation? Explore verified rooms in the Housing & Sublet Shield Hub.",
      cta: "Browse Verified Rooms",
      href: "https://bayconnect.uk/housing",
    },
    {
      title: "Jobs, Skills & Career Hub",
      text: "Need part-time or student-safe work? Visit the Jobs, Skills & Career Hub.",
      cta: "Explore Student Jobs (20h Safe)",
      href: "https://bayconnect.uk/jobs",
    },
  ],
} as const;

export const WHY = {
  title: "Why Choose BayConnect Marketplace?",
  tagline: "Safe, local and community-focused trading without commissions.",
  pillars: [
    { title: "100% Free & Zero-Commission", text: "Residents and local businesses can post listings completely free of charge, with zero hidden fees or sales commissions." },
    { title: "Hyperlocal SA1–SA34 Coverage", text: "Directly connects buyers and sellers across every postcode sector in Swansea, Neath Port Talbot, and Carmarthenshire." },
    { title: "Safe & Secure Community Exchanges", text: "Ensures fraud-free and spam-free transactions through Central SSO ID verification, designated public meeting spots, and the BayConnect Privacy Shield." },
  ],
} as const;

export const FAQ = {
  title: "Frequently Asked Questions",
  tagline: "Answers to common buying, selling and safety questions.",
  items: [
    { question: "Is posting items on BayConnect Marketplace completely free?", answer: "Yes, 100% free with zero commission model." },
    { question: "How do I ensure safe in-person exchanges?", answer: "Use our designated Safe Public Exchange Spots across SA1-SA34 and meet during daytime." },
    { question: "What is the B2B Equipment section for?", answer: "For local merchants and businesses to trade commercial equipment and supplies directly." },
    { question: "How does GDPR Address Masking protect my privacy?", answer: "Home-based sellers can hide full addresses, displaying only postcode sectors like SA5." },
  ],
} as const;

export const TRUST = {
  title: "Why Trust BayConnect Marketplace?",
  pills: ["Zero-Commission Free Model", "Cash on Collection & Local Meetups", "GDPR Postcode Masking", "Secure In-App Communication", "Community Verified Members"],
} as const;

export const FINAL_CTA = {
  title: "Ready to Start Trading?",
  tagline: "Join South Wales' trusted community marketplace and connect locally.",
  subheading: "Buy, sell, give away and discover local opportunities through one BayConnect account.",
  post: "+ Post Free Listing",
  browse: "Browse All Listings",
  pass: "Explore Privilege Pass",
} as const;

export const PRIVACY_MODE_LABEL = "Secure Privacy Mode";

// Apply Privilege Pass Code (listing page). A pass code is made for one partner shop's offer and checked by that shop's
// scanner, so this site cannot confirm one. The box only checks the shape of the code, then tells the buyer to show it
// to the seller, who confirms the discount in person. Nothing is stored or sent.
export const PASS_CODE = {
  title: "Apply Privilege Pass Code",
  intro: "This seller offers a discount to Privilege Pass holders. Enter your code to check it is written correctly, then show it to the seller when you meet.",
  label: "Privilege Pass code",
  button: "Check code",
  shape: "BC-1234-SA1",
  ok: "The code looks right. Show it to the seller when you meet. The seller confirms the discount, nothing is charged on this site.",
  getCode: "Get a code from your Privilege Pass",
} as const;

const CODE_SHAPE = /^BC-\d{4}-SA(?:[1-9]|[12]\d|3[0-4])$/;

/** The code in capitals with spaces and dashes tidied (bc 1234 sa1 gives BC-1234-SA1), or null if it is not that shape. */
export function normalisePassCode(raw: string): string | null {
  const s = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const m = /^BC(\d{4})(SA\d{1,2})$/.exec(s);
  if (!m) return null;
  const code = `BC-${m[1]}-${m[2]}`;
  return CODE_SHAPE.test(code) ? code : null;
}

/** An error line for a code that is not the right shape, or null when it is. */
export function passCodeProblem(raw: string): string | null {
  if (!raw.trim()) return `Enter your code, for example ${PASS_CODE.shape}.`;
  return normalisePassCode(raw) ? null : `That code is not the right shape. It looks like ${PASS_CODE.shape}.`;
}
