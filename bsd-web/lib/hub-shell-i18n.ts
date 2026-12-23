import type { Dict, Lang } from "@/lib/i18n";
import type { WeatherAlert } from "@/lib/weather";

// Bangla for the hub shell: utility bar, menu, footer, legal banner, + sheet and bottom nav. Fixed control text sits in
// SHELL; the menu, footer and notice labels kept in lib/hub.ts are looked up by their English text with tl().

type Shell = {
  place: string;
  warnings: string;
  alertLead: string;
  alert: Record<WeatherAlert, string>;
  alertLink: string;
  notifications: string;
  nothingNew: string;
  close: string;
  dataSaver: string;
  on: string;
  off: string;
  dark: string;
  light: string;
  language: string;
  comingSoon: string;
  openMenu: string;
  closeMenu: string;
  yourBayConnect: string;
  showLinks: (name: string) => string;
  slogan: string;
  addSomething: string;
  addTitle: string;
  footerHubs: string;
  footerUtilities: string;
  footerGovernance: string;
  socials: string;
  installIos: string;
  installOther: string;
  legalNotices: string;
  nav: { home: string; search: string; pass: string; market: string; profile: string; checklist: string; community: string; jobs: string; sections: string };
};

export const SHELL: Dict<Shell> = {
  en: {
    place: "Swansea SA1",
    warnings: "Met Office warnings",
    alertLead: "Weather alert",
    alert: { rain: "heavy rain forecast today", snow: "heavy snow forecast today", storm: "thunderstorms forecast today", wind: "strong gusts forecast today" },
    alertLink: "Check Met Office warnings",
    notifications: "Notifications",
    nothingNew: "Nothing new.",
    close: "Close",
    dataSaver: "Data Saver",
    on: "ON",
    off: "OFF",
    dark: "Dark Mode",
    light: "Light Mode",
    language: "Language",
    comingSoon: "Coming soon",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    yourBayConnect: "Your BayConnect",
    showLinks: (name) => `${name} links`,
    slogan: "Connect. Celebrate. Empower.",
    addSomething: "Add something",
    addTitle: "Add to BayConnect",
    footerHubs: "Ecosystem Hubs",
    footerUtilities: "Essential Utilities & Guides",
    footerGovernance: "Governance, Legal Hubs & Helpdesk",
    socials: "Social channels",
    installIos: "On iPhone or iPad: tap Share, then Add to Home Screen.",
    installOther: "Open your browser menu and choose Install app or Add to Home Screen.",
    legalNotices: "Legal notices",
    nav: { home: "Home", search: "Search", pass: "Pass", market: "Market", profile: "Profile", checklist: "Checklist", community: "Community", jobs: "Jobs", sections: "App sections" },
  },
  bn: {
    place: "সোয়ানসি SA1",
    warnings: "Met Office সতর্কবার্তা",
    alertLead: "আবহাওয়া সতর্কতা",
    alert: { rain: "আজ ভারী বৃষ্টির পূর্বাভাস আছে", snow: "আজ ভারী তুষারপাতের পূর্বাভাস আছে", storm: "আজ বজ্রঝড়ের পূর্বাভাস আছে", wind: "আজ জোরালো দমকা হাওয়ার পূর্বাভাস আছে" },
    alertLink: "Met Office সতর্কবার্তা দেখুন",
    notifications: "নোটিফিকেশন",
    nothingNew: "নতুন কিছু নেই।",
    close: "বন্ধ করুন",
    dataSaver: "ডেটা সেভার",
    on: "চালু",
    off: "বন্ধ",
    dark: "ডার্ক মোড",
    light: "লাইট মোড",
    language: "ভাষা",
    comingSoon: "শীঘ্রই আসছে",
    openMenu: "মেনু খুলুন",
    closeMenu: "মেনু বন্ধ করুন",
    yourBayConnect: "আপনার BayConnect",
    showLinks: (name) => `${name}: আরও লিংক`,
    slogan: "যুক্ত হোন। উদযাপন করুন। এগিয়ে যান।",
    addSomething: "কিছু যোগ করুন",
    addTitle: "BayConnect-এ যোগ করুন",
    footerHubs: "BayConnect হাবগুলো",
    footerUtilities: "দরকারি টুল ও গাইড",
    footerGovernance: "পরিচালনা, আইনি তথ্য ও হেল্পডেস্ক",
    socials: "সোশ্যাল মিডিয়া",
    installIos: "iPhone বা iPad-এ: Share চাপুন, তারপর Add to Home Screen বেছে নিন।",
    installOther: "ব্রাউজারের মেনু খুলে Install app বা Add to Home Screen বেছে নিন।",
    legalNotices: "আইনি নোটিশ",
    nav: { home: "হোম", search: "খুঁজুন", pass: "পাস", market: "মার্কেট", profile: "প্রোফাইল", checklist: "চেকলিস্ট", community: "কমিউনিটি", jobs: "চাকরি", sections: "অ্যাপের অংশ" },
  },
};

// Bangla for the English labels in lib/hub.ts. Brand names (BayConnect, Privilege Pass, BSD Wales, CIC, NHS) stay in English.
export const BN: Record<string, string> = {
  // The + sheet in the Portal
  "List a Room / Sublet": "রুম বা সাবলেট পোস্ট করুন",
  "Post a Job / Request Guidance": "চাকরি পোস্ট করুন বা পরামর্শ চান",
  "Check Bin Collection Schedule": "বিন সংগ্রহের সময়সূচি দেখুন",
  "Contact WhatsApp Support / Helpdesk": "WhatsApp সহায়তা বা হেল্পডেস্ক",
  // Menu, level 1
  Home: "হোম",
  Services: "সেবাসমূহ",
  Community: "কমিউনিটি",
  About: "আমাদের কথা",
  Support: "সহায়তা",
  // Hubs
  "BSD Wales Directory": "BSD Wales ডিরেক্টরি",
  "Privilege Pass & Deals": "Privilege Pass ও অফার",
  "Community Marketplace": "কমিউনিটি মার্কেটপ্লেস",
  "Housing & Sublet Shield": "বাসা ও Sublet Shield",
  "Jobs, Skills & Career": "চাকরি, দক্ষতা ও ক্যারিয়ার",
  "Travel & Mobility Guide": "যাতায়াত গাইড",
  "Student Portal": "স্টুডেন্ট পোর্টাল",
  "Newcomer Portal": "নতুনদের পোর্টাল",
  "Newcomer & Student Portal": "নতুন আসা ও স্টুডেন্টদের পোর্টাল",
  "Events & Culture": "ইভেন্ট ও সংস্কৃতি",
  "Community Voice & Q&A": "কমিউনিটি ভয়েস ও প্রশ্নোত্তর",
  "Community Care & Support Hub": "কমিউনিটি কেয়ার ও সহায়তা হাব",
  "Resources & Heritage": "রিসোর্স ও ঐতিহ্য",
  "Impact & Volunteer Hub": "ইমপ্যাক্ট ও স্বেচ্ছাসেবক হাব",
  // Menu, level 3
  "Halal Dining": "হালাল রেস্টুরেন্ট",
  Groceries: "মুদি দোকান",
  "Local Trades": "স্থানীয় মিস্ত্রি ও কারিগর",
  "Print Book": "ছাপা বই",
  "Digital Pass": "ডিজিটাল পাস",
  "Local Perks": "স্থানীয় সুবিধা",
  "Wallet Setup": "ওয়ালেট সেটআপ",
  "Buy & Sell": "কেনাবেচা",
  "Free Items": "ফ্রি জিনিস",
  "Lost & Found": "হারানো ও পাওয়া",
  "Anti-Scam Shield": "প্রতারণা থেকে সুরক্ষা",
  "Verified Rooms": "যাচাই করা রুম",
  "Deposit Calculator": "ডিপোজিট হিসাব",
  "Student 20h Safe Jobs": "স্টুডেন্টদের 20 ঘণ্টার নিরাপদ চাকরি",
  "Local Jobs": "স্থানীয় চাকরি",
  "ATS CV Helper": "ATS সিভি সহায়ক",
  ESOL: "ESOL ইংরেজি কোর্স",
  "DVLA Cap Airport Ride": "DVLA সীমার এয়ারপোর্ট রাইড",
  "Swansea Newcomer Settlement Kit (First 7 Days)": "সোয়ানসি নবাগত কিট (প্রথম ৭ দিন)",
  "Gower, Mumbles & Wales Tourism Signposts": "গাওয়ার, মাম্বলস ও ওয়েলস ভ্রমণ",
  "No Visa Required (NVR) Walkthrough & Fees": "NVR আবেদন ও ফি",
  "Airport-to-Region Transit Safety (Dhaka/Sylhet)": "এয়ারপোর্ট থেকে নিরাপদ যাত্রা (ঢাকা/সিলেট)",
  "Download Offline PDF Kit": "অফলাইন PDF কিট ডাউনলোড",
  "Privilege Pass Discounts": "Privilege Pass ছাড়",
  "Halal Dining Directory": "হালাল খাবারের তালিকা",
  "Consular Emergency Hotline": "কনস্যুলার জরুরি হটলাইন",
  "First Bus & Rail": "First Bus ও ট্রেন",
  "University Support": "ইউনিভার্সিটি সহায়তা",
  "Student Housing": "স্টুডেন্টদের বাসা",
  "Student Jobs": "স্টুডেন্টদের চাকরি",
  "Career Support": "ক্যারিয়ার সহায়তা",
  "Travel & Discounts": "যাতায়াত ও ছাড়",
  "Arrival Guide": "পৌঁছানোর পর কী করবেন",
  "GP Registrations": "GP রেজিস্ট্রেশন",
  Banking: "ব্যাংক অ্যাকাউন্ট",
  eVisa: "eVisa",
  "Health & Wellbeing": "স্বাস্থ্য ও মনের যত্ন",
  "NHS & Safety": "NHS ও নিরাপত্তা",
  Housing: "বাসা",
  "Council Services": "কাউন্সিলের সেবা",
  "Community Integration": "কমিউনিটিতে মিশে যাওয়া",
  "Master Calendar & RSVP": "ইভেন্ট ক্যালেন্ডার ও RSVP",
  Festivals: "উৎসব",
  "Drop-In Finder": "ড্রপ-ইন খুঁজুন",
  Mosques: "মসজিদ",
  "Ask Community": "কমিউনিটিকে জিজ্ঞেস করুন",
  "Petitions & Issues": "পিটিশন ও এলাকার সমস্যা",
  "Surveys & Polls": "জরিপ ও ভোট",
  "Confidential Request": "গোপনে সাহায্য চান",
  "Festivity Packs": "উৎসবের উপহার প্যাক",
  "Welsh-Bangla History": "ওয়েলশ-বাংলা ইতিহাস",
  "Support Directory": "সহায়তা ডিরেক্টরি",
  "Task Board": "কাজের বোর্ড",
  "Visa Tracker": "ভিসা ট্র্যাকার",
  "Skill Barter": "দক্ষতা বিনিময়",
  Mission: "আমাদের লক্ষ্য",
  Vision: "আমাদের স্বপ্ন",
  "Strategic Pillars & CIC Roadmap": "মূল স্তম্ভ ও CIC রোডম্যাপ",
  Helpdesk: "হেল্পডেস্ক",
  "Direct Support & Inquiries": "সরাসরি সহায়তা ও জিজ্ঞাসা",
  // Header actions
  Search: "খুঁজুন",
  "Saved Items": "সেভ করা জিনিস",
  "My BayConnect": "আমার BayConnect",
  // + sheet
  "Post Business": "ব্যবসা যোগ করুন",
  "Post Item": "জিনিস পোস্ট করুন",
  "Post Housing": "বাসার বিজ্ঞাপন দিন",
  "Post Job": "চাকরির বিজ্ঞাপন দিন",
  "Request Care / Hadiya": "সাহায্য চান",
  "Submit Story / Blog": "গল্প বা ব্লগ পাঠান",
  "WhatsApp Support": "WhatsApp সহায়তা",
  "Post Vacancy": "চাকরির বিজ্ঞাপন দিন",
  "Ask Community Question": "কমিউনিটিকে প্রশ্ন করুন",
  "Report Lost & Found": "হারানো বা পাওয়া জিনিস জানান",
  "Start Civic Petition": "নাগরিক পিটিশন শুরু করুন",
  "Post Marketplace Item": "মার্কেটপ্লেসে জিনিস দিন",
  "Host an Event": "ইভেন্ট আয়োজন করুন",
  "Offer Ride Share": "রাইড শেয়ার দিন",
  // Footer
  "South Wales' premier community empowerment portal serving Greater Swansea (SA1-SA7), Neath Port Talbot (SA8-SA13) & Carmarthenshire (SA14-SA34).":
    "সাউথ ওয়েলসের কমিউনিটির পাশে থাকার প্রধান অনলাইন প্ল্যাটফর্ম। আমরা কাজ করি গ্রেটার সোয়ানসি (SA1-SA7), নিথ পোর্ট ট্যালবট (SA8-SA13) আর কারমারথেনশায়ার (SA14-SA34) জুড়ে।",
  "Add to Home Screen": "হোম স্ক্রিনে যোগ করুন",
  "Smart Bin Day": "ময়লা নেওয়ার দিন",
  "DVLA Ride Share": "DVLA রাইড শেয়ার",
  "Privilege Pass & Local Deals": "Privilege Pass ও স্থানীয় অফার",
  "30-Day Newcomer Guide": "নতুনদের 30 দিনের গাইড",
  "NVR Helper": "NVR সহায়ক",
  "Print Book Order": "ছাপা বই অর্ডার",
  "CV Builder": "CV তৈরি করুন",
  "Event & Ticketing Terms": "ইভেন্ট ও টিকিটের শর্ত",
  "Event Terms, Ticketing Terms": "ইভেন্টের শর্ত, টিকিটের শর্ত",
  "Community Standards / Moderation Policy": "কমিউনিটির নিয়ম ও মডারেশন নীতি",
  "What you can post and how reports are handled": "কী পোস্ট করা যায় আর রিপোর্ট কীভাবে দেখা হয়",
  "Safeguarding & Volunteer Policy": "সুরক্ষা ও স্বেচ্ছাসেবক নীতি",
  "Safeguarding, Volunteering Rules": "সুরক্ষা, স্বেচ্ছাসেবার নিয়ম",
  "Legal & Privacy Hub": "আইন ও প্রাইভেসি হাব",
  "Terms, GDPR, Cookie Policy, Legal Disclaimer": "শর্তাবলি, GDPR, কুকি নীতি, আইনি সতর্কতা",
  "Community & Platform Terms Hub": "কমিউনিটি ও প্ল্যাটফর্মের শর্তাবলি",
  "Marketplace, Housing, Ride Disclaimers, Privilege Pass": "মার্কেটপ্লেস, বাসা, রাইডের সতর্কতা, Privilege Pass",
  "Governance & Trust Hub": "পরিচালনা ও আস্থা হাব",
  "CIC Roadmap, Merchant Rules, Safeguarding, Volunteering Rules, Dispute Resolution": "CIC রোডম্যাপ, ব্যবসায়ীদের নিয়ম, সুরক্ষা, স্বেচ্ছাসেবার নিয়ম, অভিযোগ নিষ্পত্তি",
  "Contact & Support": "যোগাযোগ ও সহায়তা",
  "Helpdesk, Direct Support & Inquiries": "হেল্পডেস্ক, সরাসরি সহায়তা ও জিজ্ঞাসা",
  // Legal banner
  "Signposting only. We do not give immigration advice (Immigration and Asylum Act 1999, s.82).":
    "আমরা শুধু সঠিক জায়গার খোঁজ দিই, কোনো ইমিগ্রেশন পরামর্শ দিই না (Immigration and Asylum Act 1999, s.82)।",
  "Term-time student work is capped at 20 hours a week.": "টার্ম চলাকালীন স্টুডেন্টরা সপ্তাহে সর্বোচ্চ 20 ঘণ্টা কাজ করতে পারেন।",
  "Verification documents are purged within 24 hours.": "যাচাইয়ের কাগজপত্র 24 ঘণ্টার মধ্যে মুছে ফেলা হয়।",
  "Ride share is fuel cost-sharing only, never a paid service.": "রাইড শেয়ার মানে শুধু তেলের খরচ ভাগ করা, টাকা নিয়ে গাড়ি চালানো নয়।",
  "Community guidelines apply to every post.": "প্রতিটি পোস্টে কমিউনিটির নিয়ম মানতে হবে।",
  "© 2026 BayConnect Ecosystem. All Rights Reserved. | Creative Partner: CREOVA Studio.": "© 2026 BayConnect Ecosystem. সর্বস্বত্ব সংরক্ষিত। | Creative Partner: CREOVA Studio.",
  "A Non-Profit Community Initiative | CIC Incorporation in Progress": "একটি অলাভজনক কমিউনিটি উদ্যোগ | CIC নিবন্ধনের কাজ চলছে",
  // Notification groups
  "Care & SOS": "কেয়ার ও SOS",
  "Jobs & Visas": "চাকরি ও ভিসা",
  "Housing & Market": "বাসা ও মার্কেট",
  "Pass & Deals": "পাস ও অফার",
};

/** A lib/hub.ts label in the chosen language (English when no Bangla exists). */
export const tl = (label: string, lang: Lang): string => (lang === "bn" ? (BN[label] ?? label) : label);
