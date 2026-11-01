// BayConnect Resources & Heritage (MOD-009): types and the client's wording. CLIENT-REVIEW marks wording that is ours: the
// document gives this hub a list of parts and one sentence, but no page text.

export const COPY = {
  pill: "BAYCONNECT RESOURCES & HERITAGE HUB | SA1–SA34",
  h1: "Resources & Heritage",
  sub: "Welsh-Bangla diaspora history, 50-year struggle stories, Health & Wellbeing Guides resource directories, and community heritage vaults.",
  dropTitle: "Support Drop-In Timetable",
  dropTag: "Local support sessions (SASS, EYST, Manselton Drop-In). Please check with the group before you travel.",
  heritageTitle: "Welsh-Bangla Diaspora Heritage Vault",
  heritageTag: "Oral history, photo galleries and community timelines.",
  vaultTitle: "Offline Cheat-Sheet Vault",
  vaultTag: "1-page downloadable guides you can use without mobile data.",
  orgTitle: "Community Organisations & Support Network",
  orgTag: "Supporting Local Charities, Cultural Hubs, Mental Health Support, NHS Resources, Wellbeing Services & Community Resource Partners.",
} as const;

export const ORG_TABS = [
  { key: "all", label: "All Hubs" }, { key: "youth", label: "Youth & BAME" }, { key: "welfare", label: "Drop-In & Welfare" },
  { key: "faith", label: "Faith & Cultural" }, { key: "books", label: "Volunteer & Books" },
] as const;
export type OrgTab = (typeof ORG_TABS)[number]["key"];

export const ORGS: { name: string; role: string; tab: Exclude<OrgTab, "all">[] }[] = [
  { name: "EYST (Ethnic Youth Support Team)", role: "BAME & Youth Support", tab: ["youth"] },
  { name: "SASS (Swansea Asylum Seekers Support)", role: "Refugee & Asylum Care", tab: ["welfare"] },
  { name: "Manselton Community Drop-In", role: "Local Support & Warm Hub", tab: ["welfare"] },
  { name: "Oxfam Music & Book Shop Swansea", role: "Volunteering Partner", tab: ["books"] },
  { name: "Local Cultural & Faith Centres", role: "Cultural & Spiritual Care", tab: ["faith"] },
];

export type DropIn = { id: string; name: string; location: string; district: string; weekdayName: string | null; opensAt: string | null; closesAt: string | null; services: string; mapUrl: string | null; state: "OPEN_NOW" | "TODAY" | "LATER" | "TBC" };
export type Item = { slug: string; kind: "HERITAGE" | "GUIDE" | "DOWNLOAD"; title: string; summary: string; fileUrl: string | null; downloads: number };
export type ItemFull = Item & { body: string };

export const STATE_LABEL: Record<DropIn["state"], string> = { OPEN_NOW: "Open now", TODAY: "Today, not open now", LATER: "Another day this week", TBC: "Times to be confirmed" };
export const mapsLink = (q: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
