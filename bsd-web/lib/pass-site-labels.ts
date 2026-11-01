// M11-E public Pass site wording. Page names are the client's (layout 2.2 and the tracker spec). Everything else is
// NEW, drafted by the developer, and needs PM and client sign-off (Q-M11-5, Q-M11-6). No savings figure is claimed.
// Locked against dashes and connector colons by pass-site.test.ts.

export const SITE_NAV = {
  howItWorks: "How It Works",
  partners: "Partner Shops",
  calculator: "Savings Calculator",
  merchants: "Merchant Hub",
  faq: "FAQ",
  contact: "Contact",
} as const;

// Client wording from the Master Document v1.1 (Privilege Pass section 2 hero, sections 3, 8 and 12), verbatim. These
// keep the document's en dash and punctuation, so they are not part of the no-dash check on PUBLIC_LABELS.
export const PASS_HERO = {
  tagline: "Your Community. Your Opportunities. Connected.",
  title: "Unlock Exclusive Local Discounts Across South Wales",
  sub: "100% Free Digital Pass for SA1–SA34 Residents, Students & Volunteers.",
} as const;

export const WHERE_TO_USE = {
  title: "Where Can I Use My Pass?",
  tagline: "Use your pass at trusted local businesses and community partners across South Wales.",
  pills: ["Dining & Takeaways", "Groceries & Halal", "Student Deals", "Travel & Transport", "Services & Trades"],
} as const;

export const THREE_STEPS = {
  title: "Get Your Free Pass in 3 Steps",
  tagline: "Sign up, verify and start saving today.",
  steps: [
    { title: "Sign Up Free", text: "Create your Central SSO account on BayConnect in under 1 minute." },
    { title: "Verify Postcode / Status", text: "Enter your SA1–SA34 postcode (or .ac.uk student email) for instant verification." },
    { title: "Show & Save", text: "Open your live PWA digital pass in-store or reveal online coupon codes to save instantly." },
  ],
  cta: "Claim Your Digital Pass Now",
} as const;

export const TRUST_RIBBON = {
  title: "Why Trust the BayConnect Privilege Pass?",
  pills: ["100% Free for Life", "Single Device Security", "UK GDPR Compliant (24h Purge)", "Verified South Wales Merchants", "No Hidden Fees", "GDPR-Friendly Profiles"],
} as const;

// Chips on the live pass. "Offline PWA Cached" is the document's wording. The note beside it says what is true: the
// app opens offline (the shell worker, public/sw.js) but the QR needs a connection to refresh.
export const PASS_CHIPS = ["Single Device Locked", "Offline PWA Cached", "Encrypted Token"] as const;
export const OFFLINE_NOTE = "The app opens without a connection. Your QR code needs a connection to refresh.";

export const PUBLIC_LABELS = {
  heroCta: "See partner shops",
  utilityNote: "Part of BayConnect CIC",
  howIntro: "Two simple ways to use your pass.",
  trackShop: "In the shop",
  trackShopSteps: ["Open your pass on your phone.", "Show the live QR code at the till.", "The shop confirms your discount."],
  trackOnline: "By phone or online",
  trackOnlineSteps: ["Open your pass and pick a partner offer.", "Tap Reveal Instant Discount Code.", "Quote the one time code when you order."],
  partnersIntro: "Shops that currently offer a discount to pass holders.",
  searchLabel: "Search partner shops",
  searchButton: "Search",
  allCategories: "All",
  zoneLabel: "Zone",
  noPartners: "No partner shops match yet. Try another search.",
  partnersDown: "Partner shops could not be loaded. Please try again soon.",
  calcIntro: "Move the sliders to see a rough yearly saving. It uses only the two numbers you choose.",
  calcSpend: "Spend at partner shops each month",
  calcPercent: "Average discount",
  calcResult: "Projected yearly saving",
  calcNote: "An estimate from your sliders only. Real savings depend on the offers you use.",
  merchantIntro: "Offer pass holders a discount and bring new customers through your door.",
  merchantPoints: [
    "Your offer shows on the Partner Shops page once the BSD team approves it.",
    "Customers show a live QR code or a one time code.",
    "You confirm each discount on your phone, no extra hardware.",
  ],
  merchantRegister: "List your business",
  merchantDashboard: "Open my dashboard",
  merchantScanner: "Open the scanner",
  faqIntro: "Quick answers about the Privilege Pass.",
  contactIntro: "For anything about the Privilege Pass, email the BSD team.",
  bannerTitle: "Ready to start saving?",
  bannerBody: "Open your free pass and show it at a partner shop.",
  bannerCta: "Open my pass",
  ecosystem: "Ecosystem Links",
  passColumn: "Privilege Pass",
  merchantColumn: "For Merchants",
  supportColumn: "Support",
} as const;

// The seven questions are the client's (Master Document v1.1, Privilege Pass section 11), verbatim. The document gives
// no answers. CLIENT-REVIEW: every answer below is a developer draft until the client supplies its own. Answers 1 and 2
// follow the earlier drafts. The wallet, offline, Volunteer and refusal answers say only what the product does today.
export const FAQ_PASS: { question: string; answer: string }[] = [
  { question: "Is the BayConnect Privilege Pass completely free for residents?", answer: "Yes. The pass is free to claim for people living in the Swansea Bay area." },
  { question: "How does a local shop verify my digital pass?", answer: "Open your pass on your phone and show the live QR code. The shop scans it and confirms your discount." },
  { question: "Can I use the pass offline without internet connection?", answer: "The app opens without a connection, but your live QR code needs a connection to refresh. Please check your signal before you reach the till." },
  { question: "How do I add my digital pass to Apple Wallet or Google Wallet?", answer: "Apple Wallet and Google Wallet passes are not available yet. Open your live pass in your phone browser instead." },
  { question: "What should I do if a shop refuses to accept the discount?", answer: "Show your live pass again and ask the shop to scan it. If the shop still refuses, tell us on the Contact page and we will follow it up." },
  { question: "What is the difference between Resident, Volunteer and Student Pass?", answer: "Every member has the standard pass. Members whose student status the BSD team has verified see STUDENT on their pass. A Volunteer pass is not available yet." },
  { question: "How can local business owners join as a Merchant Partner?", answer: "List your business on bsd.wales, then set your offer from your account. The BSD team approves it before it shows on the Partner Shops page." },
];
