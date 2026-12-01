// Rule-based reading of a hub search (typed or spoken). No AI and no outside service: a fixed word list maps Banglish and
// Bangla to the English words the listings use, and picks out a few intents (near me, a postcode, a module, student, free).
// The admin synonym table in the API still runs on whatever words are left, so this list only needs the common cases.

export type Tab = "all" | "directory" | "marketplace" | "housing" | "jobs" | "travel" | "student" | "community" | "pass" | "events" | "newcomer" | "resources";

export type Parsed = { text: string; near: boolean; district: string | null; tab: Tab | null; student: boolean; free: boolean };

// Phrase or word (lowercase) -> English terms. Multi-word keys are matched before single words.
const MAP: Record<string, string> = {
  bari: "room", basha: "room", "বাসা": "room", "বাড়ি": "room", "ঘর": "room", "rum": "room", "bhara": "rent", "ভাড়া": "rent",
  chakri: "job", "চাকরি": "job", kaj: "job", "কাজ": "job",
  khabar: "halal food", "খাবার": "halal food", halal: "halal food", "হালাল": "halal food",
  daktar: "GP", doctor: "GP", "ডাক্তার": "GP",
  masjid: "mosque", mosjid: "mosque", "মসজিদ": "mosque",
  "kom dam": "cheap", "কম দাম": "cheap", sosta: "cheap", "সস্তা": "cheap",
  bazar: "grocery", "বাজার": "grocery", dokan: "shop", "দোকান": "shop",
  "ব্যাংক": "bank", "বাস": "bus", train: "train", "ট্রেন": "train",
};

// Filler words of a spoken or Banglish question ("GP registration kivabe korbo"). They carry no search meaning.
const STOP = new Set([
  "kivabe", "kibhabe", "korbo", "kori", "korte", "ki", "kothay", "kothai", "ache", "achhe", "ami", "amar", "chai", "lagbe", "dorkar", "ekta", "er", "e", "te",
  "কিভাবে", "করবো", "করব", "কি", "কোথায়", "আছে", "আমি", "আমার", "চাই", "লাগবে", "দরকার", "একটা", "এর",
  "how", "do", "i", "to", "the", "a", "an", "in", "for", "of", "where", "is", "can", "find", "me", "my", "near", "nearby", "please", "with",
]);

const NEAR = /\b(near me|nearby|near by|kache|kachhe|kase)\b|কাছে|আশেপাশে/i;
const POSTCODE = /\b(sa\d{1,2})(\s*\d[a-z]{2})?\b/i;
const STUDENT = /\b(student|students|chhatro|chatro|uni|university)\b|ছাত্র|শিক্ষার্থী/i;
const FREE = /\b(free|fri|binamullo)\b|ফ্রি|বিনামূল্যে/i;

// A word that names a module moves the search to that tab. The word stays in the text too, it helps ranking.
const TAB_HINT: [RegExp, Tab][] = [
  [/\b(room|rent|flat|house|housing|sublet)\b/, "housing"],
  [/\b(job|jobs|work|career)\b/, "jobs"],
  [/\b(event|events|festival|mela)\b|মেলা/, "events"],
  [/\b(bus|train|rail|ride|airport|travel)\b/, "travel"],
  [/\b(sell|buy|second hand|marketplace)\b/, "marketplace"],
  [/\b(deal|deals|discount|offer|pass)\b/, "pass"],
];

/** Reads one search line into clean English search text plus intents. Pure, so it runs the same in the browser and on the server. */
export function parseQuery(input: string): Parsed {
  let s = ` ${input.normalize("NFC").toLowerCase().replace(/[?!,.।]/g, " ").replace(/\s+/g, " ").trim()} `;
  const near = NEAR.test(s);
  const pc = POSTCODE.exec(s);
  const district = pc ? pc[1]!.toUpperCase() : null;
  if (pc) s = s.replace(pc[0], " ");
  const student = STUDENT.test(s);
  const free = FREE.test(s);
  s = s.replace(NEAR, " ").replace(FREE, " ");
  // Phrases first, then single words.
  for (const k of Object.keys(MAP).filter((k) => k.includes(" "))) s = s.split(` ${k} `).join(` ${MAP[k]} `);
  const words = s
    .split(" ")
    .filter(Boolean)
    .map((w) => MAP[w] ?? w)
    .filter((w) => !STOP.has(w));
  const text = [...new Set(words.join(" ").split(" "))].join(" ").trim();
  const tab = TAB_HINT.find(([re]) => re.test(text))?.[1] ?? null;
  return { text, near, district, tab, student, free };
}
