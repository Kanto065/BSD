import { SOS } from "@/lib/hub";
import type { Dict } from "@/lib/i18n";
import { SITES } from "@/lib/site";

// Emergency SOS in the client's "Dignity-First Single-Tap Care & SOS Routing" layout: three big options, the hotlines
// sit inside them. English comes from the SOS content in lib/hub.ts, Bangla is ours. Numbers and place names stay as is.

type Hotline = { title: string; sub: string; cta: string; tel: string };
type Hub = { name: string; where: string; services: string };
export type SosText = {
  title: string;
  tagline: string;
  dignity: string;
  close: string;
  nhs: { label: string; hotlines: Hotline[] };
  food: { label: string; heading: string; hubs: Hub[]; mapLabel: string; hubsLink: string };
  help: { label: string; hotlines: Hotline[]; requestLink: string };
  careLink: string;
};

const [nhs111, samaritans, police, consulate] = SOS.hotlines;
const bnHot = (h: Hotline, title: string, sub: string, cta: string): Hotline => ({ title, sub, cta, tel: h.tel });

export const SOS_TEXT: Dict<SosText> = {
  en: {
    title: SOS.title,
    tagline: SOS.tagline,
    dignity: SOS.dignity,
    close: "Close",
    nhs: { label: "🏥 Urgent NHS / Medical Signpost", hotlines: [nhs111, police] },
    food: {
      label: "🍲 Emergency Food & Warm Hub Locator",
      heading: SOS.hubsHeading,
      hubs: [...SOS.hubs],
      mapLabel: SOS.mapLabel,
      hubsLink: "See all warm hubs and opening times",
    },
    help: { label: "🤝 Confidential Community Help", hotlines: [samaritans, consulate], requestLink: "Make a confidential request" },
    careLink: "Visit the Community Care & Support Hub",
  },
  bn: {
    title: "জরুরি সংকট ও ওয়ার্ম হাব সহায়তা",
    tagline: "সাউথ ওয়েলস জুড়ে জরুরি হেল্পলাইন, মানসিক স্বাস্থ্য সহায়তা আর উষ্ণ কমিউনিটি জায়গা, সব এক জায়গায়।",
    dignity: "গোপনীয় ও নিরাপদ: BayConnect থেকে হেল্পলাইনে কল করলে আপনার পরিচয় কোথাও রাখা বা জমা হয় না।",
    close: "বন্ধ করুন",
    nhs: {
      label: "🏥 জরুরি NHS / চিকিৎসা সহায়তা",
      hotlines: [
        bnHot(nhs111, "NHS জরুরি চিকিৎসা হেল্পলাইন (111)", "প্রাণঘাতী নয় এমন জরুরি চিকিৎসা পরামর্শ আর NHS Wales-এর সঠিক সেবার খোঁজ।", "NHS 111-এ কল করুন"),
        bnHot(police, "UK পুলিশ, ফায়ার ও জরুরি সেবা (999 / 101)", "সামনে বিপদ থাকলে 999, আর জরুরি নয় এমন বিষয় পুলিশকে জানাতে 101।", "999-এ কল করুন"),
      ],
    },
    food: {
      label: "🍲 জরুরি খাবার ও ওয়ার্ম হাব খুঁজুন",
      heading: "সোয়ানসির কাছাকাছি ওয়ার্ম হাব ও ফুডব্যাংক",
      hubs: [
        { name: SOS.hubs[0].name, where: SOS.hubs[0].where, services: "যে কেউ চলে আসতে পারেন, গরম চা-কফি, বন্ধুসুলভ পরামর্শ আর কমিউনিটির সাহায্য।" },
        { name: SOS.hubs[1].name, where: SOS.hubs[1].where, services: "BAME পরিবার ও তরুণদের পরামর্শ, আইনি সহায়তার খোঁজ আর অ্যাডভোকেসি।" },
        { name: SOS.hubs[2].name, where: SOS.hubs[2].where, services: "স্থানীয় উষ্ণ জায়গা, ফ্রি চা-কফি আর প্রতিবেশীদের সাথে পরিচয়।" },
        { name: SOS.hubs[3].name, where: SOS.hubs[3].where, services: "কমিউনিটি কিচেন (Unit 106), কানেক্ট জোন (Unit 107) আর পপ-আপ সহায়তা (Unit 108)।" },
      ],
      mapLabel: "Google Maps-এ সংকট সহায়তার ম্যাপ খুলুন",
      hubsLink: "সব ওয়ার্ম হাব আর খোলার সময় দেখুন",
    },
    help: {
      label: "🤝 গোপনীয় কমিউনিটি সহায়তা",
      hotlines: [
        bnHot(samaritans, "Samaritans মানসিক সহায়তা (116 123)", "দিনরাত ২৪ ঘণ্টা ফ্রি, গোপনে মন খুলে কথা বলার মানুষ।", "Samaritans-এ কল করুন (116 123)"),
        bnHot(consulate, "বাংলাদেশ হাই কমিশন, লন্ডন (+44 20 7584 0081)", "কনস্যুলার সহায়তা, পাসপোর্ট হারালে, আর প্রবাসীদের জরুরি পরামর্শ।", "কনস্যুলার ডেস্কে কল করুন"),
      ],
      requestLink: "গোপনে সাহায্যের অনুরোধ পাঠান",
    },
    careLink: "কমিউনিটি কেয়ার ও সাপোর্ট হাবে যান",
  },
};

// The /offline page the hub service worker shows when a page is not cached. The headline is the client's wording.
// The Pass lives on card.bsd.wales, which has its own worker (public/sw.js), so it is linked, not cached here.
export const OFFLINE_TEXT: Dict<{ title: string; body: string; saved: string; links: { href: string; label: string }[]; retry: string; sos: string }> = {
  en: {
    title: "You're offline, but your cached Pass, 30-Day Guide & Emergency SOS are still active",
    body: "This page needs a connection. The pages below are saved on this device and open without signal.",
    saved: "Saved on this device",
    links: [
      { href: "/portal/newcomers", label: "30-Day Newcomer Guide" },
      { href: "/portal/checklist", label: "30-Day Arrival Checklist" },
      { href: "/travel/cheat-sheet", label: "Travel Cheat-Sheet" },
      { href: "/travel", label: "First Bus & Rail timetables" },
      { href: SITES.card.origin, label: "Your Privilege Pass" },
    ],
    retry: "Try again",
    sos: "Emergency SOS",
  },
  bn: {
    title: "আপনি এখন অফলাইনে আছেন, তবে আপনার সেভ করা Pass, 30-Day Guide আর Emergency SOS এখনও চালু আছে",
    body: "এই পেজটি খুলতে ইন্টারনেট লাগবে। নিচের পেজগুলো এই ডিভাইসে সেভ করা আছে, নেটওয়ার্ক ছাড়াও খুলবে।",
    saved: "এই ডিভাইসে সেভ করা",
    links: [
      { href: "/portal/newcomers", label: "নতুনদের ৩০ দিনের গাইড" },
      { href: "/portal/checklist", label: "পৌঁছানোর পর ৩০ দিনের চেকলিস্ট" },
      { href: "/travel/cheat-sheet", label: "যাতায়াতের চিট-শিট" },
      { href: "/travel", label: "First Bus ও ট্রেনের টাইমটেবিল" },
      { href: SITES.card.origin, label: "আপনার Privilege Pass" },
    ],
    retry: "আবার চেষ্টা করুন",
    sos: "জরুরি SOS",
  },
};
