import { apiCall } from "@/lib/member-api";
import type { Dict, Lang } from "@/lib/i18n";
import { SITES } from "@/lib/site";

// My BayConnect: the bell, the saved items list, the 6-tab dashboard (/me) and the homepage preview.
// Homepage spec section 4 (tabs) and section 7 (preview), Handoff Package 3.1 (notification groups). API: bsd-api /me.

export const GROUPS = ["CARE_SOS", "JOBS_VISAS", "HOUSING_MARKET", "PASS_DEALS"] as const;
export type Group = (typeof GROUPS)[number];

export type Notification = { id: string; group: Group; title: string; body: string; href: string | null; readAt: string | null; createdAt: string };
export type SavedItem = { module: string; refId: string; title: string; href: string | null; createdAt: string };
export type AreaAlert = { id: string; kind: string; sector: string; text: string; createdAt: string };
export type Posting = { module: "market" | "housing" | "ride"; id: string; refId: string; title: string; status: string; createdAt: string };
export type InboxMessage = { id: string; module: "housing" | "directory" | "market"; refId: string; title: string; kind: string; status: string; replied: boolean; createdAt: string; direction: "sent" | "received" };
export type Application = { id: string; status: string; createdAt: string; jobId: string; title: string; employer: string };
export type Summary = { saved: number; alerts: number; unread: number; applications: number; messages: number; pass: { cardNumber: string; level: number; status: string } | null };
export type Settings = { notifyEmail: Group[]; notifyPush: Group[] };
export type PassView = { name: string; initials: string; cardNumber: string; levelLabel: string; district: string; status: string; badge: "STUDENT" | "MEMBER" };
export type ImpactMe = { joined: boolean; hours: number; tier: string | null; next: { tier: string; remainingHours: number } | null; references: { code: string; tier: string; hours: number; issuedAt: string }[] };

export const getNotifications = (apiBase: string) => apiCall<{ items: Notification[]; unread: number }>(apiBase, "me/notifications");
export const markRead = (apiBase: string, ids?: string[]) => apiCall<{ unread: number }>(apiBase, "me/notifications/read", { body: ids ? { ids } : {} });
export const getSaved = (apiBase: string) => apiCall<{ items: SavedItem[]; alerts: AreaAlert[] }>(apiBase, "me/saved");
export const putSaved = (apiBase: string, item: { module: string; refId: string; title: string; href: string }) => apiCall(apiBase, "me/saved", { method: "PUT", body: item });
export const deleteSaved = (apiBase: string, module: string, refId: string) => apiCall(apiBase, `me/saved/${encodeURIComponent(module)}/${encodeURIComponent(refId)}`, { method: "DELETE" });
export const syncSaved = (apiBase: string, items: { module: string; refId: string; title: string; href: string }[]) => apiCall<{ added: number }>(apiBase, "me/saved/sync", { body: { items } });
export const getPostings = (apiBase: string) => apiCall<{ items: Posting[] }>(apiBase, "me/postings");
export const getInbox = (apiBase: string) => apiCall<{ applications: Application[]; messages: InboxMessage[] }>(apiBase, "me/inbox");
export const getSummary = (apiBase: string) => apiCall<Summary>(apiBase, "me/summary");
export const getSettings = (apiBase: string) => apiCall<Settings>(apiBase, "me/settings");
export const putSettings = (apiBase: string, s: Settings) => apiCall<Settings>(apiBase, "me/settings", { method: "PUT", body: s });
export const getPass = (apiBase: string) => apiCall<PassView>(apiBase, "pass/me");
export const getImpact = (apiBase: string) => apiCall<ImpactMe>(apiBase, "impact/me");

// ---- tabs ----

export const TABS = ["overview", "saved", "posts", "applications", "settings", "impact"] as const;
export type Tab = (typeof TABS)[number];
export const tabFrom = (v: string | string[] | undefined | null): Tab => (TABS.includes(v as Tab) ? (v as Tab) : "overview");
export const tabHref = (tab: Tab) => (tab === "overview" ? "/me" : `/me?tab=${tab}`);

/** Next tab for arrow keys in the tablist (wraps), Home and End jump. */
export function tabKey(current: Tab, key: string): Tab | null {
  const i = TABS.indexOf(current);
  if (key === "ArrowRight") return TABS[(i + 1) % TABS.length]!;
  if (key === "ArrowLeft") return TABS[(i - 1 + TABS.length) % TABS.length]!;
  if (key === "Home") return TABS[0];
  if (key === "End") return TABS[TABS.length - 1]!;
  return null;
}

// ---- links ----

/** Where a saved item opens. Items saved through /me/saved carry their own link, module saves are built here. */
export function savedHref(i: Pick<SavedItem, "module" | "refId" | "href">): string {
  if (i.href) return i.href;
  const r = encodeURIComponent(i.refId);
  switch (i.module) {
    case "market": return `${SITES.market.origin}/listing/${r}`;
    case "housing": return `/housing/listing/${r}`;
    case "jobs": return `/jobs/${r}`;
    case "petition": return `/community-voice/petitions/${r}`;
    case "voice": return `/community-voice/q/${r}`;
    case "directory": return `${SITES.bsd.origin}/businesses/${r}`;
    default: return "/me?tab=saved";
  }
}

/** Where the member manages a posting (edit, mark sold, delete). */
export const postingHref = (p: Pick<Posting, "module">) =>
  p.module === "market" ? `${SITES.market.origin}/my-account` : p.module === "housing" ? "/housing/my" : "/travel/rides/mine";

/** Where the member answers a message. */
export const messageHref = (m: Pick<InboxMessage, "module">) =>
  m.module === "housing" ? "/housing/my" : m.module === "market" ? `${SITES.market.origin}/messages` : `${SITES.bsd.origin}/account/messages`;

/** The bell list, newest first inside each of the four groups, every group present. */
export function groupNotifications(items: Notification[]): { group: Group; items: Notification[] }[] {
  return GROUPS.map((group) => ({ group, items: items.filter((n) => n.group === group) }));
}

/** Badge text: nothing at 0, "9+" above 9. */
export const badgeText = (n: number) => (n <= 0 ? "" : n > 9 ? "9+" : String(n));

// ---- directory saves on this device, moved to the account once signed in ----

/** Turns the old device-only list of business slugs into rows for /me/saved/sync. Titles fall back to the slug. */
export function directoryRows(slugs: string[], titles: Record<string, string> = {}) {
  return slugs.map((slug) => ({ module: "directory", refId: slug, title: titles[slug] ?? slug, href: `${SITES.bsd.origin}/businesses/${slug}` }));
}

// ---- words ----

export const GROUP_LABEL: Dict<Record<Group, string>> = {
  en: { CARE_SOS: "🎁 Care & SOS", JOBS_VISAS: "💼 Jobs & Visas", HOUSING_MARKET: "🏠 Housing & Market", PASS_DEALS: "💳 Pass & Deals" },
  bn: { CARE_SOS: "🎁 কেয়ার ও SOS", JOBS_VISAS: "💼 চাকরি ও ভিসা", HOUSING_MARKET: "🏠 বাসা ও মার্কেট", PASS_DEALS: "💳 পাস ও অফার" },
};

export const BELL: Dict<{ label: string; title: string; signIn: string; signInLink: string; empty: string; markAll: string; close: string; error: string; unread: (n: number) => string }> = {
  en: {
    label: "Notifications", title: "Notifications", signIn: "Sign in to see notifications", signInLink: "Sign in", empty: "Nothing new.", markAll: "Mark all as read",
    close: "Close", error: "Could not load notifications.", unread: (n) => `${n} unread`,
  },
  bn: {
    label: "নোটিফিকেশন", title: "নোটিফিকেশন", signIn: "নোটিফিকেশন দেখতে সাইন ইন করুন", signInLink: "সাইন ইন", empty: "নতুন কিছু নেই।", markAll: "সবগুলো পড়া হয়েছে",
    close: "বন্ধ করুন", error: "নোটিফিকেশন আনা গেল না।", unread: (n) => `${n}টি না-পড়া`,
  },
};

export const TAB_LABEL: Dict<Record<Tab, string>> = {
  en: {
    overview: "Overview & Digital Pass", saved: "Saved Items & Alerts (❤️)", posts: "My Postings & Listings", applications: "Applications & Messages",
    settings: "Account & Postcode Settings", impact: "Impact & Reference Vault",
  },
  bn: {
    overview: "ওভারভিউ ও ডিজিটাল পাস", saved: "সেভ করা আইটেম ও অ্যালার্ট (❤️)", posts: "আমার পোস্ট ও লিস্টিং", applications: "আবেদন ও মেসেজ",
    settings: "অ্যাকাউন্ট ও পোস্টকোড সেটিংস", impact: "ইমপ্যাক্ট ও রেফারেন্স ভল্ট",
  },
};

export const DASH = {
  en: {
    title: "My BayConnect", signIn: "Sign in to open My BayConnect", tabsLabel: "Dashboard sections", choose: "Section", loading: "Loading", error: "Could not load this section.",
    hello: (n: string) => `Hello, ${n}`, area: "Your area", passTitle: "Digital Pass Quick View", passOpen: "Open my Digital Pass", passNone: "You have not claimed your Privilege Pass yet.",
    passClaim: "Get my Privilege Pass", passMember: (s: string) => `Member number ${s}`, ticketsTitle: "My Tickets",
    student: "Student", member: "Member",
    savedEmpty: "Nothing saved yet. Tap Save or ❤️ on a listing, job, business or question to keep it here.", alertsTitle: "Area alerts", alertsEmpty: "No alerts for your area right now.",
    remove: "Remove", removed: "Removed.", postsEmpty: "You have not posted anything yet.", manage: "Edit or delete",
    postMarket: "Marketplace item", postHousing: "Housing listing", postRide: "Ride share",
    appsTitle: "Job applications", appsEmpty: "No job applications yet.", msgsTitle: "Messages", msgsEmpty: "No messages yet.", sent: "Sent", received: "Received", replied: "Replied", open: "Open",
    profileTitle: "Area and postcode", postcode: "Postcode", save: "Save", saving: "Saving...", saved: "Saved.", notifyTitle: "Notification settings",
    notifyNote: "Choose the categories you want to hear about. We store your choice now; email and push alerts will follow it once they are switched on.",
    email: "Email", push: "Push", accountLink: "Name, phone, password and account deletion",
    impactJoin: "You have not joined the Impact & Volunteer Hub yet.", impactOpen: "Open the Impact & Volunteer Hub", hours: "Volunteer hours logged", nextTier: (t: string, h: number) => `${h} more hours to ${t}`,
    refsTitle: "Reference certificates", refsEmpty: "Your official UK reference certificates appear here at 10h, 25h and 50h.", download: "View and download",
  },
  bn: {
    title: "My BayConnect", signIn: "My BayConnect খুলতে সাইন ইন করুন", tabsLabel: "ড্যাশবোর্ডের অংশ", choose: "অংশ বেছে নিন", loading: "লোড হচ্ছে", error: "এই অংশটি আনা গেল না।",
    hello: (n: string) => `স্বাগতম, ${n}`, area: "আপনার এলাকা", passTitle: "ডিজিটাল পাস এক নজরে", passOpen: "আমার ডিজিটাল পাস খুলুন", passNone: "আপনি এখনো Privilege Pass নেননি।",
    passClaim: "Privilege Pass নিন", passMember: (s: string) => `মেম্বার নম্বর ${s}`, ticketsTitle: "আমার টিকিট",
    student: "স্টুডেন্ট", member: "মেম্বার",
    savedEmpty: "এখনো কিছু সেভ করেননি। কোনো লিস্টিং, চাকরি, ব্যবসা বা প্রশ্নে Save বা ❤️ চাপলে এখানে থেকে যাবে।", alertsTitle: "এলাকার অ্যালার্ট", alertsEmpty: "এই মুহূর্তে আপনার এলাকায় কোনো অ্যালার্ট নেই।",
    remove: "সরিয়ে দিন", removed: "সরানো হয়েছে।", postsEmpty: "আপনি এখনো কিছু পোস্ট করেননি।", manage: "এডিট বা ডিলিট",
    postMarket: "মার্কেটপ্লেস আইটেম", postHousing: "বাসার লিস্টিং", postRide: "রাইড শেয়ার",
    appsTitle: "চাকরির আবেদন", appsEmpty: "এখনো কোনো চাকরির আবেদন নেই।", msgsTitle: "মেসেজ", msgsEmpty: "এখনো কোনো মেসেজ নেই।", sent: "পাঠানো", received: "পাওয়া", replied: "উত্তর এসেছে", open: "খুলুন",
    profileTitle: "এলাকা ও পোস্টকোড", postcode: "পোস্টকোড", save: "সেভ করুন", saving: "সেভ হচ্ছে...", saved: "সেভ হয়েছে।", notifyTitle: "নোটিফিকেশন সেটিংস",
    notifyNote: "কোন বিষয়ে খবর পেতে চান বেছে নিন। আপনার পছন্দ এখনই সেভ থাকছে; ইমেইল ও পুশ অ্যালার্ট চালু হলে সেই অনুযায়ীই যাবে।",
    email: "ইমেইল", push: "পুশ", accountLink: "নাম, ফোন, পাসওয়ার্ড ও অ্যাকাউন্ট ডিলিট",
    impactJoin: "আপনি এখনো Impact & Volunteer Hub-এ যোগ দেননি।", impactOpen: "Impact & Volunteer Hub খুলুন", hours: "লগ করা ভলান্টিয়ার ঘণ্টা", nextTier: (t: string, h: number) => `${t} পেতে আর ${h} ঘণ্টা`,
    refsTitle: "রেফারেন্স সার্টিফিকেট", refsEmpty: "১০, ২৫ ও ৫০ ঘণ্টা পূর্ণ হলে আপনার অফিশিয়াল ইউকে রেফারেন্স সার্টিফিকেট এখানে আসবে।", download: "দেখুন ও ডাউনলোড করুন",
  },
} satisfies Dict<Record<string, unknown>>;

export const STATUS_LABEL: Dict<Record<string, string>> = {
  en: {
    SENT: "Sent", VIEWED: "Viewed", SHORTLISTED: "Shortlisted", REJECTED: "Not taken forward", HIRED: "Hired", PENDING: "Waiting", APPROVED: "Approved", DECLINED: "Declined",
    ACTIVE: "Live", RESERVED: "Reserved", SOLD: "Sold", ARCHIVED: "Archived", LET: "Let", COMPLETED: "Completed", CANCELLED: "Cancelled", HIDDEN: "Hidden",
  },
  bn: {
    SENT: "পাঠানো হয়েছে", VIEWED: "দেখেছে", SHORTLISTED: "শর্টলিস্টেড", REJECTED: "এবার হয়নি", HIRED: "চাকরি হয়েছে", PENDING: "অপেক্ষায়", APPROVED: "অনুমোদিত", DECLINED: "নাকচ",
    ACTIVE: "চালু", RESERVED: "রিজার্ভড", SOLD: "বিক্রি হয়েছে", ARCHIVED: "আর্কাইভ", LET: "ভাড়া হয়ে গেছে", COMPLETED: "সম্পন্ন", CANCELLED: "বাতিল", HIDDEN: "লুকানো",
  },
};
export const statusLabel = (s: string, lang: Lang) => STATUS_LABEL[lang][s] ?? STATUS_LABEL.en[s] ?? s;

export const PREVIEW = {
  en: {
    title: "My BayConnect", saved: "Saved Listings & Bookmarks (❤️)", pass: "Digital Pass Quick View", alerts: "Active Housing & Job Alerts", notes: "Recent Notifications",
    apps: (n: number) => `Applications (${n} Active)`, msgs: (n: number) => `Messages (${n} Unread)`, go: "👤 Go to My BayConnect Dashboard",
    passOn: (s: string) => `Pass ${s}`, passOff: "Not claimed yet",
  },
  bn: {
    title: "My BayConnect", saved: "সেভ করা লিস্টিং ও বুকমার্ক (❤️)", pass: "ডিজিটাল পাস এক নজরে", alerts: "চালু বাসা ও চাকরির অ্যালার্ট", notes: "সাম্প্রতিক নোটিফিকেশন",
    apps: (n: number) => `আবেদন (${n}টি চলমান)`, msgs: (n: number) => `মেসেজ (${n}টি না-পড়া)`, go: "👤 My BayConnect ড্যাশবোর্ডে যান",
    passOn: (s: string) => `পাস ${s}`, passOff: "এখনো নেওয়া হয়নি",
  },
} satisfies Dict<Record<string, unknown>>;
