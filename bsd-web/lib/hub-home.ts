import type { Dict } from "@/lib/i18n";
import type { Tab } from "@/lib/hub-query";
import { SITES } from "@/lib/site";

// bayconnect.uk homepage and hub search (rev3). English is the client's homepage specification word for word
// (BAYCONNECT ECOSYSTEM: HOMEPAGE STRUCTURE & FUNCTIONAL SPECIFICATION). Lines marked CLIENT-REVIEW are ours.
// Bangla is everyday Bangladeshi Bangla; brand names stay in English.

const bsd = (p: string) => SITES.bsd.origin + p;
const card = (p = "") => SITES.card.origin + p;
const market = (p = "") => SITES.market.origin + p;

type L = Dict<string>;
const l = (en: string, bn: string): L => ({ en, bn });

export const HOME = {
  welcomeBack: l("Welcome Back, {name}", "আবার স্বাগতম, {name}"),
  welcome: l("Welcome to BayConnect", "BayConnect-এ আপনাকে স্বাগতম"),
  headline: l("South Wales’ Digital Community Information, Support & Opportunity Ecosystem", "সাউথ ওয়েলসের ডিজিটাল কমিউনিটি তথ্য, সহায়তা ও সুযোগের একটি পূর্ণাঙ্গ প্ল্যাটফর্ম"),
  sub: l(
    "Connect with businesses, jobs, housing, events, community resources and opportunities across Swansea Bay and South West Wales.",
    "সোয়ানসি বে আর সাউথ ওয়েস্ট ওয়েলস জুড়ে ব্যবসা, চাকরি, বাসা, ইভেন্ট, কমিউনিটি রিসোর্স আর নানা সুযোগের সাথে যুক্ত হোন।",
  ),
  statement: l(
    "One Account. One Verification. One Dashboard. Access BSD Wales, Privilege Pass, Marketplace, Housing, Jobs, Travel and Community Services through a single BayConnect profile.",
    "একটি অ্যাকাউন্ট। একবার ভেরিফিকেশন। একটি ড্যাশবোর্ড। একটি BayConnect প্রোফাইল দিয়েই BSD Wales, Privilege Pass, Marketplace, হাউজিং, চাকরি, ট্রাভেল আর কমিউনিটি সেবা সব ব্যবহার করুন।",
  ),
  // CLIENT-REVIEW: slide captions are ours. The pictures are drawn shapes, no photos.
  slides: [l("Swansea Bay", "সোয়ানসি বে"), l("Mumbles Lighthouse", "মামবলস লাইটহাউস"), l("Gower Coast", "গাওয়ার উপকূল")],
  slidesLabel: l("Swansea Bay pictures", "সোয়ানসি বে-র ছবি"),
  slideGo: l("Show picture {n}", "{n} নম্বর ছবি দেখান"),
  ctaExplore: l("Explore Hubs", "সব হাব দেখুন"),
  ctaPost: l("+ Create Post", "+ পোস্ট দিন"),
  ctaPass: l("Get Pass", "পাস নিন"),
  whyTitle: l("Why BayConnect?", "কেন BayConnect?"),
  why: [
    l("One Account", "একটি অ্যাকাউন্ট"), l("One Verification", "একবার ভেরিফিকেশন"), l("One Dashboard", "একটি ড্যাশবোর্ড"),
    l("Community Verified", "কমিউনিটি ভেরিফায়েড"), l("Free to Use", "ব্যবহার সম্পূর্ণ ফ্রি"), l("Local Opportunities Across South Wales", "সাউথ ওয়েলস জুড়ে স্থানীয় সুযোগ"),
  ],
  chipsLabel: l("Quick shortcuts", "দ্রুত শর্টকাট"),
  more: l("More", "আরও"),
  seeAll: l("See All Services", "সব সেবা দেখুন"),
  s3Caption: l("Core Utilities & Local Services", "মূল সেবা ও স্থানীয় সার্ভিস"),
  s3Title: l("Your Daily Essentials in South Wales", "সাউথ ওয়েলসে আপনার প্রতিদিনের দরকারি সবকিছু"),
  // CLIENT-REVIEW: the English line is our translation of the document's Bangla description.
  s3Sub: l(
    "Practical services that make daily life easier for residents and students across South Wales (SA1–SA34).",
    "সাউথ ওয়েলসের বাসিন্দা ও শিক্ষার্থীদের দৈনন্দিন জীবনযাত্রা সহজ করতে প্র্যাকটিক্যাল ও প্রয়োজনীয় সেবাগুলোর মাস্টার ডিরেক্টরি (SA1–SA34)।",
  ),
  s4Caption: l("Community Care, Culture & Growth", "কমিউনিটি কেয়ার, সংস্কৃতি ও এগিয়ে চলা"),
  s4Title: l("Connect, Support & Thrive Together", "একসাথে যুক্ত হোন, পাশে থাকুন, এগিয়ে যান"),
  s4Sub: l(
    "Join local culture, social ties, events and a community network where neighbours support each other.",
    "স্থানীয় সংস্কৃতি, সামাজিক বন্ধন, ইভেন্ট এবং পারস্পরিক সহায়তামূলক কমিউনিটি নেটওয়ার্কের সাথে যুক্ত হোন।",
  ),
  recommended: l("Recommended for you", "আপনার জন্য সাজেস্টেড"),
  areaTitle: l("My Area & Local Utilities", "আমার এলাকা ও স্থানীয় সেবা"),
  areaSub: l("Enter your postcode for local updates, for example SA1 1HE.", "এলাকার আপডেট পেতে আপনার পোস্টকোড দিন, যেমন SA1 1HE।"),
  areaLabel: l("Your postcode", "আপনার পোস্টকোড"),
  areaGo: l("Show my area", "আমার এলাকা দেখান"),
  areaBad: l("Enter a postcode that starts with SA, for example SA1 1HE.", "SA দিয়ে শুরু এমন একটি পোস্টকোড দিন, যেমন SA1 1HE।"),
  bin: l("Smart Bin Day", "স্মার্ট বিন ডে"),
  binLine: l("Your council is {council}.", "আপনার কাউন্সিল হলো {council}।"),
  binOpen: l("Open the council bin page", "কাউন্সিলের বিন পেজ খুলুন"),
  dropIn: l("Local Drop-In Session", "কাছের ড্রপ-ইন সেশন"),
  listings: l("New Listings", "নতুন লিস্টিং"),
  event: l("Nearby Event", "কাছের ইভেন্ট"),
  volunteer: l("Volunteer Opportunities", "ভলান্টিয়ারিংয়ের সুযোগ"),
  nothingYet: l("Nothing in this area yet.", "এই এলাকায় এখনো কিছু নেই।"),
  inDays: l("in {n} days", "{n} দিন পর"),
  today: l("today", "আজ"),
  tomorrow: l("tomorrow", "আগামীকাল"),
  orgTitle: l("Community Organisations & Support Network", "কমিউনিটি সংগঠন ও সহায়তা নেটওয়ার্ক"),
  orgSub: l(
    "Supporting Local Charities, Cultural Hubs, Mental Health Support, NHS Resources, Wellbeing Services & Community Resource Partners.",
    "স্থানীয় চ্যারিটি, সাংস্কৃতিক কেন্দ্র, মানসিক স্বাস্থ্য সহায়তা, NHS রিসোর্স, ওয়েলবিইং সার্ভিস আর কমিউনিটি পার্টনারদের পাশে।",
  ),
  orgAll: l("View All Organisations", "সব সংগঠন দেখুন"),
  orgView: l("View Services & Signposting", "সেবা ও দিকনির্দেশনা দেখুন"),
  orgHours: l("Opening hours", "খোলার সময়"),
  orgAddress: l("Address", "ঠিকানা"),
  orgGuidelines: l("Guidelines", "নির্দেশনা"),
  orgTbc: l("Please check times with the group before you travel.", "যাওয়ার আগে সময়টা সংগঠনের সাথে একবার মিলিয়ে নিন।"),
  // CLIENT-REVIEW: our wording for the dignity guidelines in the modal.
  orgRules: l(
    "You do not need to give your name or immigration status to ask for help. Staff and volunteers keep what you share confidential. BayConnect only signposts: please contact the organisation directly.",
    "সাহায্য চাইতে আপনার নাম বা ইমিগ্রেশন স্ট্যাটাস বলতে হবে না। আপনি যা বলবেন, স্টাফ ও ভলান্টিয়াররা তা গোপন রাখেন। BayConnect শুধু পথ দেখায়, তাই সরাসরি সংগঠনের সাথে যোগাযোগ করুন।",
  ),
  directions: l("Get Directions", "রাস্তা দেখুন"),
  close: l("Close", "বন্ধ করুন"),
  pulseTitle: l("Community Pulse Trends & Trust Ribbon", "কমিউনিটির হালচাল ও বিশ্বাসের মানদণ্ড"),
  stats: {
    businesses: l("Businesses", "ব্যবসা"), members: l("Members", "সদস্য"), passHolders: l("Pass Holders", "পাস হোল্ডার"), housing: l("Housing Listings", "হাউজিং লিস্টিং"),
    jobs: l("Jobs", "চাকরি"), volunteerHours: l("Logged Volunteer Hours", "লগ করা ভলান্টিয়ার ঘণ্টা"), carePacks: l("Care & Festivity Packs Shared", "কেয়ার ও উৎসবের প্যাক বিতরণ"),
  },
  trending: { jobs: l("🔥 Latest Jobs", "🔥 নতুন চাকরি"), housing: l("🏠 New Housing", "🏠 নতুন বাসা"), events: l("📅 Upcoming Events", "📅 আসন্ন ইভেন্ট"), voice: l("🗣 Trending Discussions", "🗣 আলোচিত প্রশ্ন") },
  seeMore: l("See more", "আরও দেখুন"),
  trust: [l("Resident Verified", "রেসিডেন্ট ভেরিফায়েড"), l("Business Verified", "বিজনেস ভেরিফায়েড"), l("OISC Signposting Compliant", "OISC সাইনপোস্টিং মেনে চলে"), l("DBS Checked Volunteers", "DBS চেক করা ভলান্টিয়ার")],
  trustLabel: l("Trust Ribbon", "বিশ্বাসের মানদণ্ড"),
  joinTitle: l("Join South Wales' Trusted Community Ecosystem", "সাউথ ওয়েলসের বিশ্বস্ত কমিউনিটি প্ল্যাটফর্মে যোগ দিন"),
  join: l("Join BayConnect", "BayConnect-এ যোগ দিন"),
  create: l("Create Free Account", "ফ্রি অ্যাকাউন্ট খুলুন"),
  exploreServices: l("Explore Services", "সেবাগুলো দেখুন"),
  faqTitle: l("FAQ", "সাধারণ প্রশ্ন"),
  pillars: l(
    "Information • Support • Care • Opportunities • Community • Culture • Heritage • Empowerment",
    "তথ্য • সহায়তা • যত্ন • সুযোগ • কমিউনিটি • সংস্কৃতি • ঐতিহ্য • ক্ষমতায়ন",
  ),
  pillarsLabel: l("Our 8 pillars", "আমাদের ৮টি স্তম্ভ"),
};

export const DROP_STATE: Record<"OPEN_NOW" | "TODAY" | "LATER" | "TBC", L> = {
  OPEN_NOW: l("Open now", "এখন খোলা"), TODAY: l("Today, not open now", "আজ খুলবে, এখন বন্ধ"), LATER: l("Another day this week", "এই সপ্তাহের অন্য দিন"), TBC: l("Times to be confirmed", "সময় এখনো ঠিক হয়নি"),
};

// Section 6 tabs and roles (lib/resources.ts keeps the English). Organisation names stay as they are.
export const ORG_TAB_BN: Record<string, string> = { all: "সব হাব", youth: "ইয়ুথ ও BAME", welfare: "ড্রপ-ইন ও ওয়েলফেয়ার", faith: "ধর্মীয় ও সাংস্কৃতিক", books: "📖 ভলান্টিয়ার ও বই" };
export const ORG_ROLE_BN: Record<string, string> = {
  "BAME & Youth Support": "BAME ও তরুণদের সহায়তা", "Refugee & Asylum Care": "শরণার্থী ও অ্যাসাইলাম সহায়তা", "Local Support & Warm Hub": "স্থানীয় সহায়তা ও ওয়ার্ম হাব",
  "Volunteering Partner": "ভলান্টিয়ারিং পার্টনার", "Cultural & Spiritual Care": "সাংস্কৃতিক ও আধ্যাত্মিক সহায়তা",
};

type DropLike = { name: string; location: string; district: string; weekdayName: string | null; opensAt: string | null; closesAt: string | null; mapUrl: string | null; state: keyof typeof DROP_STATE };

/** Hours and address for an organisation card: its drop-in session when the timetable has one, else the SOS warm hub list. */
export function orgInfo(name: string, drops: DropLike[], hubs: readonly { name: string; where: string }[]): { hours: string | null; address: string | null; state: DropLike["state"] | null; map: string | null } {
  const key = name.split(" (")[0]!.toLowerCase();
  const d = drops.find((x) => x.name.toLowerCase().startsWith(key));
  if (d) return { hours: d.weekdayName && d.opensAt && d.closesAt ? `${d.weekdayName}, ${d.opensAt}–${d.closesAt}` : null, address: [d.location, d.district].filter(Boolean).join(", "), state: d.state, map: d.mapUrl };
  const h = hubs.find((x) => x.name.toLowerCase().startsWith(key));
  return { hours: null, address: h?.where ?? null, state: null, map: null };
}

// CLIENT-REVIEW: the questions are the document's, the answers are ours and point to the right hub. No AI.
export const FAQ: { q: L; a: L; href: string; cta: L }[] = [
  {
    q: l("How do I register with a GP?", "কিভাবে জিপি-তে রেজিস্ট্রেশন করবো?"),
    a: l("Our Newcomer Portal walks you through finding a surgery near you and what to bring.", "কাছের সার্জারি খোঁজা থেকে শুরু করে কী কী কাগজ লাগবে, Newcomer Portal-এ ধাপে ধাপে বলা আছে।"),
    href: "/portal/newcomers", cta: l("Open the Newcomer Portal", "Newcomer Portal খুলুন"),
  },
  {
    q: l("How do I find housing?", "কিভাবে বাসা খুঁজবো?"),
    a: l("Search verified rooms and read the Anti-Scam Shield tips before you pay any deposit.", "ভেরিফায়েড রুম খুঁজুন, আর কোনো ডিপোজিট দেওয়ার আগে Anti-Scam Shield-এর টিপসগুলো পড়ে নিন।"),
    href: "/housing", cta: l("Go to Housing & Sublet Shield", "Housing & Sublet Shield-এ যান"),
  },
  {
    q: l("Where is the nearest Mosque?", "সবচেয়ে কাছের মসজিদ কোথায়?"),
    a: l("Mosques and faith centres are listed in the BSD Wales Directory. Use Near Me to see the closest.", "মসজিদ আর ধর্মীয় কেন্দ্রগুলো BSD Wales Directory-তে আছে। Near Me চাপলে সবচেয়ে কাছেরটা দেখাবে।"),
    href: "/search?q=mosque&tab=directory", cta: l("Find a mosque", "মসজিদ খুঁজুন"),
  },
];

export const CHIPS: { icon: string; label: L; href: string }[] = [
  { icon: "🔰", label: l("Newcomer", "নতুন এসেছি"), href: "/portal/newcomers" },
  { icon: "🔰", label: l("Student", "স্টুডেন্ট"), href: "/portal/students" },
  { icon: "🏠", label: l("Housing", "বাসা"), href: "/housing" },
  { icon: "💼", label: l("Jobs", "চাকরি"), href: "/jobs" },
  { icon: "🛒", label: l("Marketplace", "মার্কেটপ্লেস"), href: market() },
  { icon: "💳", label: l("Pass", "পাস"), href: card() },
  { icon: "🚗", label: l("Ride Share", "রাইড শেয়ার"), href: "/travel#rides" },
  { icon: "🤝", label: l("Volunteer", "ভলান্টিয়ার"), href: "/volunteer" },
];
export const MORE_CHIPS: { icon: string; label: L; href: string }[] = [
  { icon: "🗑️", label: l("Bin Day", "বিন ডে"), href: "#my-area" },
  { icon: "🎁", label: l("Community Care", "কমিউনিটি কেয়ার"), href: "/care" },
];

export type Role = "STUDENT" | "NEWCOMER" | "RESIDENT";
export type Need = "HOUSING" | "JOBS" | "DEALS" | "SETTLEMENT";
type Pill = { label: L; href: string; note?: L };
export type HubCard = { key: string; icon: string; name: L; line: L; href: string; pills: Pill[]; dual?: boolean };
const p = (en: string, bn: string, href: string, note?: L): Pill => ({ label: l(en, bn), href, note });

// Section 3, cards 1 to 6.
export const ESSENTIALS: HubCard[] = [
  {
    key: "directory", icon: "🏪", name: l("BSD Wales Directory", "BSD Wales Directory"), href: bsd("/"),
    line: l("Verified local halal dining, grocery stores, Asian supermarkets, local trades.", "ভেরিফায়েড হালাল রেস্টুরেন্ট, গ্রোসারি, এশিয়ান সুপারমার্কেট আর স্থানীয় কারিগর।"),
    pills: [p("🌙 Halal Food & Groceries", "🌙 হালাল খাবার ও গ্রোসারি", bsd("/search?q=halal")), p("🛠️ Local Trades", "🛠️ স্থানীয় কারিগর", bsd("/search?q=trades")), p("📖 Print Book Order", "📖 প্রিন্ট বই অর্ডার", bsd("/download-pdf"))],
  },
  {
    key: "pass", icon: "💳", name: l("Privilege Pass & Deals", "Privilege Pass & Deals"), href: card(),
    line: l("Digital membership card with exclusive local merchant discounts, student/volunteer perks.", "ডিজিটাল মেম্বারশিপ কার্ড, স্থানীয় দোকানে বিশেষ ছাড় আর স্টুডেন্ট ও ভলান্টিয়ারদের জন্য বাড়তি সুবিধা।"),
    pills: [p("🎟️ Get Digital Pass", "🎟️ ডিজিটাল পাস নিন", card("/pass")), p("🔥 Local Perks", "🔥 স্থানীয় সুবিধা", card("/partners")), p("🤝 Merchant Join", "🤝 দোকান হিসেবে যোগ দিন", card("/merchants")), p("💰 Exclusive Discounts", "💰 বিশেষ ছাড়", card("/savings"))],
  },
  {
    key: "market", icon: "🛒", name: l("Community Marketplace", "Community Marketplace"), href: market(),
    line: l("Safe local buy & sell, free items/furniture exchange, and mutual aid listings.", "নিরাপদে কেনাবেচা, ফ্রি জিনিস ও ফার্নিচার আদান-প্রদান আর একে অপরকে সাহায্যের লিস্টিং।"),
    pills: [p("📦 Buy & Sell", "📦 কেনাবেচা", market("/search")), p("🎁 Free Items Hub", "🎁 ফ্রি জিনিস", market("/search?free=true")), p("📍 Safe Exchange Spot", "📍 নিরাপদ লেনদেনের জায়গা", market("/safe-trading")), p("🔍 Lost & Found", "🔍 হারানো ও প্রাপ্তি", "/community-voice#lost-found")],
  },
  {
    key: "housing", icon: "🏠", name: l("Housing & Sublet Shield", "Housing & Sublet Shield"), href: "/housing",
    line: l("Anti-scam tenancy guidance, verified student rooms, deposit protection, and rent calculators.", "প্রতারণা থেকে বাঁচার ভাড়াটিয়া গাইড, ভেরিফায়েড স্টুডেন্ট রুম, ডিপোজিট সুরক্ষা আর ভাড়ার ক্যালকুলেটর।"),
    pills: [
      p("🏠 Smart Housing Match", "🏠 স্মার্ট হাউজিং ম্যাচ", "/housing/search", l("Get notified when a suitable room/property becomes available", "পছন্দমতো রুম বা বাসা খালি হলে জানিয়ে দেওয়া হবে")),
      p("🛡️ Anti-Scam Shield", "🛡️ অ্যান্টি-স্ক্যাম শিল্ড", "/housing/safety"), p("🛏️ Verified Rooms", "🛏️ ভেরিফায়েড রুম", "/housing/search?verified=true"),
      p("Student Housing", "স্টুডেন্ট হাউজিং", "/housing/search?q=student"), p("🧮 Deposit Calculator", "🧮 ডিপোজিট ক্যালকুলেটর", "/housing/tools"),
    ],
  },
  {
    key: "jobs", icon: "💼", name: l("Jobs, Skills & Career", "Jobs, Skills & Career"), href: "/jobs",
    line: l("Student 20-hour visa-safe job boards, local part-time opportunities, ESOL classes, and ATS CV builders.", "স্টুডেন্ট ভিসার ২০ ঘণ্টার নিয়ম মেনে চাকরি, স্থানীয় পার্ট-টাইম কাজ, ESOL ক্লাস আর ATS সিভি বানানোর টুল।"),
    pills: [
      p("🎯 Smart Job Match", "🎯 স্মার্ট জব ম্যাচ", "/jobs#feed", l("Receive personalised job alerts based on skills and preferences", "আপনার দক্ষতা আর পছন্দ অনুযায়ী চাকরির খবর পান")),
      p("⚡ Student 20h Safe Jobs", "⚡ স্টুডেন্ট ২০ ঘণ্টার নিরাপদ চাকরি", "/jobs?visaSafe=true#feed"), p("📝 ATS CV Helper", "📝 ATS সিভি হেল্পার", "/jobs/cv"), p("🎓 ESOL & Training", "🎓 ESOL ও ট্রেনিং", "/jobs/training"),
    ],
  },
  {
    key: "travel", icon: "🚌", name: l("Travel & Mobility Guide", "Travel & Mobility Guide"), href: "/travel",
    line: l("First Bus student passes, railcards, cycling route maps, and DVLA fuel-capped community ride-sharing.", "First Bus স্টুডেন্ট পাস, রেলকার্ড, সাইকেলের রুট আর DVLA নিয়ম মেনে খরচ ভাগাভাগির রাইড শেয়ার।"),
    pills: [p("🎫 First Bus & Rail", "🎫 First Bus ও ট্রেন", "/travel#transit"), p("🚗 DVLA Ride-Share", "🚗 DVLA রাইড শেয়ার", "/travel#rides"), p("✈️ Airport Helper", "✈️ এয়ারপোর্ট হেল্পার", "/travel#bangladesh"), p("🚲 Cycling Routes", "🚲 সাইকেল রুট", "/travel#wales")],
  },
];

// Section 4, cards 7 to 12.
export const COMMUNITY: HubCard[] = [
  {
    key: "portal", icon: "🎒", name: l("Newcomer & Student Portal", "Newcomer & Student Portal"), href: "/portal", dual: true,
    line: l("Essential survival checklists, BRP verification, NHS registration, and student guides.", "জরুরি চেকলিস্ট, BRP ভেরিফিকেশন, NHS রেজিস্ট্রেশন আর স্টুডেন্টদের গাইড।"),
    pills: [
      p("🔰 I'm New Here", "🔰 আমি নতুন এসেছি", "/portal/newcomers", l("Arrival Guide, GP, Banking, eVisa, Housing, Council", "আসার গাইড, জিপি, ব্যাংক, eVisa, বাসা, কাউন্সিল")),
      p("🎓 I'm a Student", "🎓 আমি স্টুডেন্ট", "/portal/students", l("University Support, Housing, Student Jobs, Career", "ইউনিভার্সিটি সাপোর্ট, বাসা, স্টুডেন্ট জব, ক্যারিয়ার")),
    ],
  },
  {
    key: "events", icon: "📅", name: l("Events & Culture", "Events & Culture"), href: "/events",
    line: l("Master community event calendar, cultural festival ticketing, and local drop-in finders.", "কমিউনিটির ইভেন্ট ক্যালেন্ডার, সাংস্কৃতিক উৎসবের টিকিট আর কাছের ড্রপ-ইন খোঁজার সুবিধা।"),
    pills: [
      p("🗓️ Calendar & RSVP", "🗓️ ক্যালেন্ডার ও RSVP", "/events#cal"), p("🎊 Cultural Festivals", "🎊 সাংস্কৃতিক উৎসব", "/events?category=CULTURAL#feed"), p("☕ Drop-In Finder", "☕ ড্রপ-ইন খুঁজুন", "/resources#dropins"),
      p("🕌 Mosques & Clubs", "🕌 মসজিদ ও ক্লাব", "/search?q=mosque&tab=directory"), p("🎟️ Event Tickets", "🎟️ ইভেন্ট টিকিট", "/events#tix"),
    ],
  },
  {
    key: "voice", icon: "🗣️", name: l("Community Voice & Q&A", "Community Voice & Q&A"), href: "/community-voice",
    line: l("Anonymous community Q&A, local petitions, voice of South Wales issues, and community opinion polls.", "নাম না দিয়েই প্রশ্নোত্তর, স্থানীয় পিটিশন, সাউথ ওয়েলসের নানা ইস্যু আর কমিউনিটির মতামত জরিপ।"),
    pills: [
      p("❓ Ask Community", "❓ কমিউনিটিকে জিজ্ঞেস করুন", "/community-voice/ask"), p("📢 Petitions & Issues", "📢 পিটিশন ও ইস্যু", "/community-voice/petitions"), p("📊 Surveys & Polls", "📊 জরিপ ও পোল", "/community-voice#pulse"),
      p("💡 Community Ideas", "💡 কমিউনিটির আইডিয়া", "/community-voice/ideas"), p("✍️ Consultations", "✍️ পরামর্শ সভা", "/community-voice#pet"),
    ],
  },
  {
    key: "care", icon: "🎁", name: l("Community Care & Support Hub", "Community Care & Support Hub"), href: "/care",
    line: l("Confidential community support, Ramadan/Eid festivity packs, winter warmth, and student exam care sharing.", "গোপনে কমিউনিটির সহায়তা, রমজান ও ঈদের উপহার প্যাক, শীতের উষ্ণতা আর স্টুডেন্টদের পরীক্ষার সময়ের কেয়ার।"),
    pills: [
      p("🔒 Confidential Request", "🔒 গোপনে সাহায্য চান", "/care/request"), p("🎉 Festivity Packs", "🎉 উৎসবের প্যাক", "/care/sponsor"), p("❤️ Sponsor a Pack", "❤️ একটি প্যাক স্পনসর করুন", "/care/sponsor"),
      p("🍲 Foodbanks", "🍲 ফুডব্যাংক", "/care/warm-hubs"), p("🚨 Emergency SOS", "🚨 জরুরি SOS", "/travel#sos"),
    ],
  },
  {
    key: "resources", icon: "🏛️", name: l("Resources & Heritage", "Resources & Heritage"), href: "/resources",
    line: l("Welsh-Bangla diaspora history, 50-year struggle stories, Health & Wellbeing Guides resource directories, and community heritage vaults.", "ওয়েলস-বাংলা প্রবাসী ইতিহাস, ৫০ বছরের সংগ্রামের গল্প, স্বাস্থ্য ও ভালো থাকার গাইড আর কমিউনিটির ঐতিহ্যের সংগ্রহ।"),
    pills: [
      p("📜 Heritage Stories", "📜 ঐতিহ্যের গল্প", "/resources#heritage"), p("📚 Diaspora Tales", "📚 প্রবাসের গল্প", "/resources#heritage"), p("📂 Support Directory", "📂 সাপোর্ট ডিরেক্টরি", "/resources#orgs"),
      p("📘 Guides & Media", "📘 গাইড ও মিডিয়া", "/resources#vault"), p("📥 Downloads", "📥 ডাউনলোড", "/resources#vault"), p("📖 Read Blog", "📖 ব্লগ পড়ুন", "/resources#heritage"),
    ],
  },
  {
    key: "impact", icon: "🌟", name: l("Impact & Volunteer Hub", "Impact & Volunteer Hub"), href: "/volunteer",
    line: l("Task boards, skill bartering, UKVI 20-hour visa safety tracker, volunteer leaderboards, and official reference vaults.", "কাজের বোর্ড, দক্ষতা বিনিময়, UKVI ২০ ঘণ্টার ভিসা-সেফ ট্র্যাকার, ভলান্টিয়ার লিডারবোর্ড আর অফিসিয়াল রেফারেন্স।"),
    pills: [p("✅ Task Board", "✅ কাজের বোর্ড", "/volunteer#tasks"), p("🛡️ Visa-Safe Tracker", "🛡️ ভিসা-সেফ ট্র্যাকার", "/volunteer#ukvi"), p("🏆 Reference Vault", "🏆 রেফারেন্স ভল্ট", "/volunteer#references"), p("⭐ Community Impact", "⭐ কমিউনিটি ইমপ্যাক্ট", "/volunteer#metrics")],
  },
];

// ---- First sign-in card (migration 38) ----

export const ONBOARD = {
  title: l("Let's set up BayConnect for you", "চলুন BayConnect আপনার মতো করে সাজাই"),
  sub: l("Three quick questions. You can skip this.", "মাত্র তিনটি ছোট প্রশ্ন। চাইলে বাদও দিতে পারেন।"),
  who: l("Who are you?", "আপনি কে?"),
  sector: l("Your Postcode Sector", "আপনার পোস্টকোড সেক্টর"),
  need: l("Primary Need Today", "আজ আপনার মূল প্রয়োজন"),
  roles: { STUDENT: l("🎓 Student", "🎓 স্টুডেন্ট"), NEWCOMER: l("🔰 Newcomer", "🔰 নতুন এসেছি"), RESIDENT: l("🟢 Resident", "🟢 স্থানীয় বাসিন্দা") } as Record<Role, L>,
  needs: { HOUSING: l("Housing", "বাসা"), JOBS: l("Jobs", "চাকরি"), DEALS: l("Deals", "ছাড় ও অফার"), SETTLEMENT: l("Settlement", "গুছিয়ে বসা") } as Record<Need, L>,
  choose: l("Choose", "বেছে নিন"),
  save: l("Show my hubs", "আমার হাবগুলো দেখান"),
  skip: l("Skip", "বাদ দিন"),
  failed: l("Could not save. Please try again.", "সেভ হয়নি। আবার চেষ্টা করুন।"),
};

// Which cards each answer brings forward. The need comes first, then the role.
const BY_ROLE: Record<Role, string[]> = { STUDENT: ["jobs", "housing", "portal", "travel"], NEWCOMER: ["portal", "housing", "care", "directory"], RESIDENT: ["directory", "pass", "events", "voice"] };
const BY_NEED: Record<Need, string[]> = { HOUSING: ["housing"], JOBS: ["jobs", "impact"], DEALS: ["pass", "market"], SETTLEMENT: ["portal", "resources"] };

/** Card keys to highlight for these answers, most relevant first. */
export function recommended(a: { role: Role | null; need: Need | null } | null | undefined): string[] {
  if (!a) return [];
  return [...new Set([...(a.need ? BY_NEED[a.need] : []), ...(a.role ? BY_ROLE[a.role] : [])])];
}

/** Recommended cards move to the front in their order; the rest keep the document's order. */
export function orderCards<T extends { key: string }>(cards: T[], keys: string[]): T[] {
  const at = (k: string) => (keys.includes(k) ? keys.indexOf(k) : keys.length);
  return cards.map((c, i) => ({ c, i })).sort((a, b) => at(a.c.key) - at(b.c.key) || a.i - b.i).map((x) => x.c);
}

// ---- Hub search ----

export const SEARCH = {
  label: l("Search BayConnect", "BayConnect-এ খুঁজুন"),
  placeholder: l("Search services, jobs, housing, events, guides or ask a question...", "সেবা, চাকরি, বাসা, ইভেন্ট, গাইড খুঁজুন বা প্রশ্ন করুন..."),
  nearMe: l("Near Me", "আমার কাছে"),
  voice: l("Voice Search", "ভয়েস সার্চ"),
  listening: l("Listening... speak now", "শুনছি... এখন বলুন"),
  voiceFailed: l("Could not hear that. Please try again or type.", "ঠিকমতো শোনা যায়নি। আবার বলুন বা লিখে দিন।"),
  go: l("Search", "খুঁজুন"),
  filters: l("Advanced Filters", "আরও ফিল্টার"),
  zone: l("Zone", "জোন"),
  zoneAll: l("All Zones", "সব জোন"),
  zones: [l("Zone 1 (Swansea Central)", "জোন ১ (সোয়ানসি সেন্ট্রাল)"), l("Zone 2 (NPT)", "জোন ২ (NPT)"), l("Zone 3 (Carmarthenshire)", "জোন ৩ (কারমারথেনশায়ার)")],
  postcode: l("Postcode", "পোস্টকোড"),
  postcodeAll: l("All SA1-SA34", "সব SA1-SA34"),
  area: l("Area", "এলাকা"),
  areaAll: l("All areas", "সব এলাকা"),
  searchIn: l("Search In", "কোথায় খুঁজবেন"),
  allHubs: l("All Hubs", "সব হাব"),
  verified: l("Verified Only", "শুধু ভেরিফায়েড"),
  free: l("Free Listings", "ফ্রি লিস্টিং"),
  radius: l("Near Me Radius", "কতদূর পর্যন্ত"),
  miles: l("{n} miles", "{n} মাইল"),
  more: l("More", "আরও"),
  tabsLabel: l("Search in", "খোঁজার জায়গা"),
  locating: l("Finding your area...", "আপনার এলাকা খোঁজা হচ্ছে..."),
  noGps: l("We could not get your location. Choose a postcode in Advanced Filters instead.", "আপনার লোকেশন পাওয়া যায়নি। তার বদলে আরও ফিল্টার থেকে পোস্টকোড বেছে নিন।"),
  nearArea: l("Near {d}", "{d}-এর কাছে"),
  suggestions: l("Suggestions", "সাজেশন"),
  resultsFor: l("Results for “{q}”", "“{q}”-এর ফলাফল"),
  latest: l("Latest across BayConnect", "BayConnect-এ সর্বশেষ"),
  understood: l("Searching for: {q}", "খোঁজা হচ্ছে: {q}"),
  also: l("Also showing results for: {w}", "এগুলোর ফলাফলও দেখাচ্ছি: {w}"),
  none: l("Nothing found. Try fewer words or another hub.", "কিছু পাওয়া যায়নি। কম শব্দ দিয়ে বা অন্য হাবে খুঁজে দেখুন।"),
  failed: l("Search is not available right now. Please try again soon.", "এই মুহূর্তে সার্চ কাজ করছে না। একটু পরে আবার চেষ্টা করুন।"),
  verifiedBadge: l("Verified", "ভেরিফায়েড"),
  title: l("Search BayConnect", "BayConnect-এ খুঁজুন"),
};

export type SearchModule = "directory" | "pass" | "market" | "housing" | "jobs" | "events" | "guides" | "voice" | "resources" | "volunteer" | "travel";
export type Hit = { module: SearchModule; id: string; title: string; line: string; district: string | null; when?: string; verified?: boolean };
export type SearchResult = { groups: { module: SearchModule; items: Hit[] }[]; expanded: { term: string; expansions: string[] }[] };

export const TABS: { key: Tab; label: L; modules: SearchModule[] | null }[] = [
  { key: "all", label: l("All", "সব"), modules: null },
  { key: "directory", label: l("Directory", "ডিরেক্টরি"), modules: ["directory"] },
  { key: "marketplace", label: l("Marketplace", "মার্কেটপ্লেস"), modules: ["market"] },
  { key: "housing", label: l("Housing", "বাসা"), modules: ["housing"] },
  { key: "jobs", label: l("Jobs", "চাকরি"), modules: ["jobs"] },
  { key: "travel", label: l("Travel", "ট্রাভেল"), modules: ["travel"] },
  { key: "student", label: l("Student", "স্টুডেন্ট"), modules: ["guides", "jobs", "housing"] },
  { key: "community", label: l("Community", "কমিউনিটি"), modules: ["voice", "volunteer"] },
  { key: "pass", label: l("Pass", "পাস"), modules: ["pass"] },
  { key: "events", label: l("Events", "ইভেন্ট"), modules: ["events"] },
  { key: "newcomer", label: l("Newcomer", "নতুনদের জন্য"), modules: ["guides"] },
  { key: "resources", label: l("Resources", "রিসোর্স"), modules: ["resources"] },
];
export const MAIN_TABS = 8; // the rest sit under More

export const BADGE: Record<SearchModule, { icon: string; label: L }> = {
  directory: { icon: "🏪", label: l("Directory", "ডিরেক্টরি") },
  pass: { icon: "💳", label: l("Privilege Pass", "Privilege Pass") },
  market: { icon: "🛒", label: l("Marketplace", "মার্কেটপ্লেস") },
  housing: { icon: "🏠", label: l("Housing", "হাউজিং") },
  jobs: { icon: "💼", label: l("Jobs", "চাকরি") },
  events: { icon: "📅", label: l("Events", "ইভেন্ট") },
  guides: { icon: "🔰", label: l("Newcomer Portal", "Newcomer Portal") },
  voice: { icon: "💬", label: l("Community Voice", "Community Voice") },
  resources: { icon: "🏛️", label: l("Resources", "রিসোর্স") },
  volunteer: { icon: "🤝", label: l("Volunteer", "ভলান্টিয়ার") },
  travel: { icon: "🚌", label: l("Travel", "ট্রাভেল") },
};

/** Where one result opens. */
export function hitHref(h: Pick<Hit, "module" | "id">): string {
  const id = encodeURIComponent(h.id);
  switch (h.module) {
    case "directory": return bsd(`/businesses/${id}`);
    case "pass": return bsd(`/businesses/${id}`);
    case "market": return market(`/listing/${id}`);
    case "housing": return `/housing/listing/${id}`;
    case "jobs": return `/jobs/${id}`;
    case "events": return `/events/${id}`;
    case "guides": return `/portal/guides/${id}`;
    case "voice": return `/community-voice/q/${id}`;
    case "resources": return `/resources/${id}`;
    case "volunteer": return "/volunteer#tasks";
    case "travel": return "/travel#transit";
  }
}

export type SearchForm = { q?: string; tab?: string; zone?: string; district?: string; area?: string; near?: string; miles?: string; verified?: boolean; free?: boolean };

/** The /hub/search API path for a hub search page request, after the typed text has been read by parseQuery. */
export function apiSearchPath(f: SearchForm & { student?: boolean }, limit: number): string {
  const qs = new URLSearchParams();
  const tab = TABS.find((t) => t.key === f.tab);
  if (f.q) qs.set("q", f.q);
  if (tab?.modules) qs.set("modules", tab.modules.join(","));
  for (const k of ["zone", "district", "area", "near", "miles"] as const) if (f[k]) qs.set(k, f[k]!);
  if (f.verified) qs.set("verified", "1");
  if (f.free) qs.set("free", "1");
  if (f.student || f.tab === "student") qs.set("student", "1");
  qs.set("limit", String(limit));
  return `/hub/search?${qs.toString()}`;
}

/** Days from today (London calendar) to an event start, for the countdown. */
export function daysUntil(iso: string, now = new Date()): number {
  const day = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Europe/London" });
  return Math.round((Date.parse(day(new Date(iso))) - Date.parse(day(now))) / 86_400_000);
}

export const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));
