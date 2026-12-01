import type { Metadata } from "next";
import { Block, Hero, A, btnOutline, card } from "@/components/hub/ui";
import { TIERS } from "@/lib/hub";
import { t, type Dict } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";

export const metadata: Metadata = { title: "About | BayConnect" };

// About BayConnect: Mission, Vision, Strategic Pillars and the CIC Roadmap (the About menu of the homepage specification).
// Quoted lines come from the client's documents; anything marked CLIENT-REVIEW is our wording and needs sign off.

type Copy = {
  pill: string;
  h1: string;
  sub: string;
  mission: string;
  missionBody: string[];
  vision: string;
  visionBody: string[];
  pillars: string;
  pillarsSub: string;
  pillarList: string[];
  tiersLabel: string;
  tiers: string[];
  roadmap: string;
  roadmapBody: string[];
  roadmapLink: string;
};

const COPY: Dict<Copy> = {
  en: {
    pill: "ABOUT BAYCONNECT",
    h1: "Connect. Celebrate. Empower.",
    sub: "South Wales’ Digital Community Information, Support & Opportunity Ecosystem",
    mission: "Mission",
    missionBody: [
      // Handoff package, Executive Summary.
      "BayConnect is South Wales premier community empowerment portal, integrating 12 core modules into a single, seamless, and legally compliant mobile-first PWA ecosystem.",
      "One Account. One Verification. One Dashboard.",
    ],
    vision: "Vision",
    visionBody: [
      // CLIENT-REVIEW: our English rendering of the Bangla executive summary in the homepage specification.
      "A single, joined-up home for migrants, students, local residents and community organisations across Swansea Bay and South West Wales, where every essential service, local business, home, job and form of community care can be reached from one profile.",
    ],
    pillars: "Strategic Pillars",
    pillarsSub: "The eight pillars of the BayConnect ecosystem.",
    pillarList: ["Information", "Support", "Care", "Opportunities", "Community", "Culture", "Heritage", "Empowerment"],
    tiersLabel: "The 12 hubs sit in four tiers:",
    tiers: [...TIERS],
    roadmap: "CIC Roadmap",
    roadmapBody: [
      "A Non-Profit Community Initiative | CIC Incorporation in Progress",
      // CLIENT-REVIEW: milestones and dates not supplied.
      "BayConnect is being set up as a Community Interest Company so that it stays run for the benefit of the community. Milestones will be published here as they are reached.",
    ],
    roadmapLink: "Read the Governance & Trust Hub",
  },
  bn: {
    pill: "BayConnect সম্পর্কে",
    h1: "যুক্ত হোন। উদযাপন করুন। এগিয়ে যান।",
    sub: "সাউথ ওয়েলসের ডিজিটাল কমিউনিটি তথ্য, সহায়তা ও সুযোগের প্ল্যাটফর্ম",
    mission: "আমাদের লক্ষ্য",
    missionBody: [
      "BayConnect হলো সাউথ ওয়েলসের কমিউনিটির পাশে থাকার প্রধান অনলাইন প্ল্যাটফর্ম। 12টি মূল সেবা এখানে একসাথে, এক অ্যাপে, আইন মেনে আর মোবাইলে সহজে ব্যবহার করার মতো করে সাজানো।",
      "এক অ্যাকাউন্ট। এক যাচাই। এক ড্যাশবোর্ড।",
    ],
    vision: "আমাদের স্বপ্ন",
    visionBody: [
      // Homepage specification, Executive Summary (client's Bangla).
      "BayConnect হলো সাউথ ওয়েলসের (Swansea Bay & South West Wales) অভিবাসী, শিক্ষার্থী, স্থানীয় বাসিন্দা এবং কমিউনিটি অর্গানাইজেশনগুলোর জন্য নির্মিত একটি সমন্বিত Community Information, Support & Opportunity Ecosystem। প্ল্যাটফর্মটির মূল দর্শন হলো—\"One Account, One Verification, One Dashboard\"-এর মাধ্যমে একটি একক প্রোফাইলে সমস্ত জরুরি সেবা, ব্যবসা, হাউজিং, জবস এবং কমিউনিটি কেয়ার প্রদান করা।",
    ],
    pillars: "মূল স্তম্ভ",
    pillarsSub: "BayConnect-এর আটটি মূল স্তম্ভ।",
    pillarList: ["তথ্য", "সহায়তা", "যত্ন", "সুযোগ", "কমিউনিটি", "সংস্কৃতি", "ঐতিহ্য", "ক্ষমতায়ন"],
    tiersLabel: "12টি হাব চারটি ভাগে সাজানো:",
    tiers: ["ব্যবসা ও স্থানীয় অর্থনীতি", "জীবনযাপন, টিকে থাকা ও ক্যারিয়ার", "নাগরিক জীবন, সংস্কৃতি ও কমিউনিটি", "ইমপ্যাক্ট ও পরিচালনা নীতি"],
    roadmap: "CIC রোডম্যাপ",
    roadmapBody: [
      "একটি অলাভজনক কমিউনিটি উদ্যোগ | CIC নিবন্ধনের কাজ চলছে",
      "BayConnect-কে একটি Community Interest Company হিসেবে গড়ে তোলা হচ্ছে, যাতে এটি সবসময় কমিউনিটির কল্যাণেই চলে। প্রতিটি ধাপ পূরণ হলে এখানে জানানো হবে।",
    ],
    roadmapLink: "পরিচালনা ও আস্থা হাব পড়ুন",
  },
};

export default async function Page() {
  const c = t(COPY, await getLang());
  return (
    <main>
      <Hero pill={c.pill} h1={c.h1} sub={c.sub} />
      <Block id="mission" title={c.mission}>
        <div className="max-w-[70ch] space-y-3 text-lg text-slate-800 dark:text-slate-200">
          {c.missionBody.map((p, i) => <p key={p} className={i === 1 ? "font-heading font-bold text-navy-shell dark:text-white" : undefined}>{p}</p>)}
        </div>
      </Block>
      <Block id="vision" title={c.vision}>
        <div className="max-w-[70ch] space-y-3 text-lg text-slate-800 dark:text-slate-200">{c.visionBody.map((p) => <p key={p}>{p}</p>)}</div>
      </Block>
      <Block id="pillars" title={c.pillars} sub={c.pillarsSub}>
        <ul role="list" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {c.pillarList.map((p) => <li key={p} className={`${card} text-center font-heading font-bold text-navy-shell dark:text-white`}>{p}</li>)}
        </ul>
        <p className="mt-6 font-semibold text-slate-800 dark:text-slate-200">{c.tiersLabel}</p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-800 dark:text-slate-200">{c.tiers.map((x) => <li key={x}>{x}</li>)}</ul>
      </Block>
      <Block id="roadmap" title={c.roadmap}>
        <div className="max-w-[70ch] space-y-3 text-slate-800 dark:text-slate-200">{c.roadmapBody.map((p) => <p key={p}>{p}</p>)}</div>
        <A href="/governance#cic" className={`${btnOutline} mt-4`}>{c.roadmapLink}</A>
      </Block>
    </main>
  );
}
