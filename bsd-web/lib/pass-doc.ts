import { SITES } from "@/lib/site";

// Client wording from the Privilege Pass document (doc 4), verbatim, so it keeps the document's own punctuation. Our own
// strings stay in pass-site-labels.ts.

const hub = (p: string) => SITES.hub.origin + p;

export const ONE_ACCOUNT = {
  lead: "One Account. One Verification. One Dashboard.",
  text: "Access BSD Wales Directory, BayConnect Privilege Pass, Marketplace, Housing, Jobs, Travel and Community Services through a single BayConnect profile.",
} as const;
export const PASS_SEARCH = "Search discounts, restaurants, groceries, trades...";
export const PASS_CTAS = { deals: "Explore Partner Deals", pass: "Get Privilege Pass", partner: "Become a Partner" } as const;

/** The nine deal pills. Each opens the live category closest to it, Student Essentials the offers for students. */
export const DEAL_PILLS = [
  { label: "All Deals", category: "", offer: "" },
  { label: "Food & Halal Dining", category: "restaurants-and-takeaways", offer: "" },
  { label: "Groceries & Supermarkets", category: "groceries-and-halal", offer: "" },
  { label: "Student Essentials", category: "", offer: "student" },
  { label: "Services & Trades", category: "trades-and-contractors", offer: "" },
  { label: "Garages & Auto", category: "car-services", offer: "" },
  { label: "Tech & Repairs", category: "mobile-and-tech-repair", offer: "" },
  { label: "Travel & Transport", category: "travel-umrah-and-cargo-services", offer: "" },
  { label: "Health & Lifestyle", category: "health-and-care", offer: "" },
] as const;

export const LIVE_PASS = {
  title: "Your Live Digital Privilege Pass",
  tagline: "Secure digital access with real-time verification and instant discounts.",
  card: "BAYCONNECT DIGITAL PRIVILEGE PASS",
  live: "LIVE / ACTIVE",
  save: "Save to Home Screen (PWA App)",
  online: "Online (Live Sync)",
} as const;

export const SAVINGS = {
  title: "Your Savings & Community Impact",
  tagline: "Track savings while supporting local businesses.",
  dining: "Monthly Dining & Takeaway Spend",
  grocery: "Monthly Grocery & Halal Shopping",
  result: "Projected Annual Savings with BayConnect Privilege Pass",
  share: "Share Your Projected Savings & Unlock Local Champion Badge!",
  badges: { champion: "Local Business Champion", eco: "Eco Local Shopper", hero: "Swansea Hero" },
} as const;

export const DEALS = {
  title: "Featured Local Deals & Coupon Codes",
  tagline: "Unlock verified discounts from trusted local partners.",
  tabs: [
    { label: "All Deals", query: "" },
    { label: "Dining & Halal", query: "category=restaurants-and-takeaways" },
    { label: "Groceries", query: "category=groceries-and-halal" },
    { label: "Student Exclusive", query: "offer=student" },
  ],
  popular: "Popular This Week",
} as const;

export const REDEEM = {
  title: "How to Redeem Your Discounts",
  tagline: "Simple in-store scanning or online code redemption.",
  tracks: [
    {
      title: "Track A: In-Store Redemption (Physical Partner Shops)",
      steps: [
        { title: "Open Digital Pass", text: "Open your live PWA pass on your mobile device." },
        { title: "Merchant Scans QR", text: "The partner scans your secure, 30-second rotating HMAC-SHA256 QR code using their browser (card.bsd.wales/verify)." },
        { title: "Instant Discount Applied", text: "Verification success is confirmed instantly, and the discount is applied to your total bill." },
      ],
    },
    {
      title: "Track B: Phone / Online Orders (Home Deliveries & Bookings)",
      steps: [
        { title: "Click 'Reveal Code'", text: "Tap the instant coupon button on any featured partner deal card." },
        { title: "One-Time Hash Code Generated", text: "A secure, single-use code (e.g., BC-SA1-8842) is generated along with a 10-minute live countdown timer." },
        { title: "Quote Code at Checkout", text: "Provide the code during online checkout or over the phone to secure your exclusive pricing." },
      ],
    },
  ],
  closing: "Every time you shop locally, you help strengthen independent businesses, create local opportunities and support community growth across South Wales.",
} as const;

export const PERKS = {
  title: "Tailored Support & Exclusive Perks for Students & Newcomers",
  tagline: "Exclusive academic deals, 20h safe jobs, and essential arrival support",
  student: "I AM A STUDENT",
  newcomer: "I AM NEW TO SOUTH WALES",
  cards: [
    { title: "Student Housing & Sublet Shield", text: "Verified student accommodation, anti-scam tenancy tips, and deposit protection", cta: "Explore Housing Shield", href: hub("/housing"), student: true, newcomer: true },
    { title: "UKVI 20-Hour Term-Time Job Tracker", text: "Part-time local jobs complying strictly with UK student visa work limits", cta: "View Safe Job Board", href: hub("/jobs?visaSafe=true#feed"), student: true, newcomer: false },
    { title: "Travel, Transport & First Bus Discounts", text: "Student-friendly bus passes, railcard guides, and DVLA fuel-capped carpooling", cta: "Check Transport Perks", href: hub("/travel"), student: true, newcomer: true },
    // CLIENT-REVIEW: BRP cards were replaced by the eVisa, so the first words of this line may need changing.
    { title: "Newcomer Arrival Checklists & Care Packs", text: "Step-by-step guides for BRP collection, NHS registration, and welfare support", cta: "View Arrival Checklist", href: hub("/portal/checklist"), student: false, newcomer: true },
  ],
  banner: "Ready to unlock your student or newcomer perks?",
  verify: "Verify Your Status (.ac.uk / Postcode)",
} as const;

export const SCANNER = {
  title: "Merchant Scanner & Verification Portal",
  tagline: "Verify passes instantly using any phone or web browser.",
  guarantee: "100% Free & Hardware-Free Guarantee",
  guaranteeText: "No expensive POS machines, no hardware scanners, and no paid app store downloads required! Works instantly on any basic smartphone camera or web browser via card.bsd.wales/verify.",
  steps: [
    { title: "Open Scanner", text: "Open your phone camera or web browser at card.bsd.wales/verify." },
    { title: "Scan Dynamic QR", text: "Scan the customer's 30-second rotating HMAC-SHA256 secure QR code. (Alternative: Use Manual 8-Digit Code Entry if the camera is obstructed)." },
    { title: "Instant Visual & Audio Feedback", text: "Instantly view color-coded verification screens accompanied by a smooth \"Beep/Chime\" success sound, even in busy store environments." },
  ],
} as const;

export const MERCHANT = {
  pill: "FOR LOCAL BUSINESSES & MERCHANTS",
  title: "Grow Your Business with Privilege Pass.",
  sub: "Increase local footfall, reward loyal customers and grow your business at zero commission.",
  why: "Why join as an official Privilege Partner?",
  values: [
    { title: "Zero Commission Model", text: "Keep 100% of your sales. No hidden fees, no sales commissions, ever!" },
    { title: "Guaranteed Footfall", text: "Attract loyal students & local residents looking for exclusive deals." },
    { title: "Web + Print", text: "Free feature in digital portal & Annual Print" },
  ],
  stepsTitle: "How it works in 3 simple steps",
  steps: ["Register Online (1 Min)", "Set Your Offer (e.g., 10% Off)", "Start Saving"],
  stand: "Download Printable A5 Counter QR Stand (PDF)",
  scanner: "Open Web-Based Merchant Scanner (/verify)",
  register: "Register Your Business Free",
  dashboard: "Merchant Admin Dashboard Login",
  micro: "No credit card required. Free listing setup takes less than 2 minutes.",
} as const;

export const FAQ_HEAD = { title: "Frequently Asked Questions", tagline: "Everything you need to know about your pass, discounts and privacy." } as const;
