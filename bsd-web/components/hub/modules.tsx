import { Award, Backpack, Briefcase, Bus, CalendarDays, CreditCard, HeartHandshake, House, Landmark, MessagesSquare, ShoppingBag, Store, type LucideIcon } from "lucide-react";

// One soft accent per BayConnect module. The colour lives only in the module's icon tile and the thin line on top of its
// card; surfaces stay neutral. Ink shades are 700 on a 100 tile (AA). Class strings are written out in full for Tailwind.
export type ModuleKey = "directory" | "pass" | "market" | "housing" | "jobs" | "travel" | "portal" | "events" | "voice" | "care" | "resources" | "impact";

type Meta = { Icon: LucideIcon; tile: string; line: string; hex: string };

export const MODULES: Record<ModuleKey, Meta> = {
  directory: { Icon: Store, tile: "bg-teal-100 text-teal-700 dark:bg-teal-400/15 dark:text-teal-300", line: "before:bg-teal-400", hex: "#2dd4bf" },
  pass: { Icon: CreditCard, tile: "bg-amber-100 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300", line: "before:bg-amber-400", hex: "#fbbf24" },
  market: { Icon: ShoppingBag, tile: "bg-orange-100 text-orange-700 dark:bg-orange-400/15 dark:text-orange-300", line: "before:bg-orange-400", hex: "#fb923c" },
  housing: { Icon: House, tile: "bg-sky-100 text-sky-700 dark:bg-sky-400/15 dark:text-sky-300", line: "before:bg-sky-400", hex: "#38bdf8" },
  jobs: { Icon: Briefcase, tile: "bg-violet-100 text-violet-700 dark:bg-violet-400/15 dark:text-violet-300", line: "before:bg-violet-400", hex: "#a78bfa" },
  travel: { Icon: Bus, tile: "bg-indigo-100 text-indigo-700 dark:bg-indigo-400/15 dark:text-indigo-300", line: "before:bg-indigo-400", hex: "#818cf8" },
  portal: { Icon: Backpack, tile: "bg-emerald-100 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300", line: "before:bg-emerald-400", hex: "#34d399" },
  events: { Icon: CalendarDays, tile: "bg-pink-100 text-pink-700 dark:bg-pink-400/15 dark:text-pink-300", line: "before:bg-pink-400", hex: "#f472b6" },
  voice: { Icon: MessagesSquare, tile: "bg-cyan-100 text-cyan-700 dark:bg-cyan-400/15 dark:text-cyan-300", line: "before:bg-cyan-400", hex: "#22d3ee" },
  care: { Icon: HeartHandshake, tile: "bg-rose-100 text-rose-700 dark:bg-rose-400/15 dark:text-rose-300", line: "before:bg-rose-400", hex: "#fb7185" },
  resources: { Icon: Landmark, tile: "bg-lime-100 text-lime-800 dark:bg-lime-400/15 dark:text-lime-300", line: "before:bg-lime-400", hex: "#a3e635" },
  impact: { Icon: Award, tile: "bg-yellow-100 text-yellow-800 dark:bg-yellow-400/15 dark:text-yellow-300", line: "before:bg-yellow-400", hex: "#facc15" },
};

/** The module's rounded colour tile with its line icon. */
export function ModuleTile({ m, size = "md" }: { m: ModuleKey; size?: "sm" | "md" }) {
  const { Icon, tile } = MODULES[m];
  const box = size === "sm" ? "size-8 rounded-lg" : "size-11 rounded-xl";
  return (
    <span aria-hidden="true" className={`inline-flex shrink-0 items-center justify-center ${box} ${tile}`}>
      <Icon className={size === "sm" ? "size-4" : "size-5"} strokeWidth={1.75} />
    </span>
  );
}

/** Client copy keeps its emoji in the data; the interface shows it without the leading emoji. */
export const plain = (s: string) => s.replace(/^[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}️‍\s]+/u, "");

/** Short module names for small labels, taken from the client's search tabs and quick chips (lib/hub-home.ts). */
const s = (en: string, bn: string) => ({ en, bn });
export const SHORT: Record<ModuleKey, { en: string; bn: string }> = {
  directory: s("Directory", "ডিরেক্টরি"), pass: s("Pass", "পাস"), market: s("Marketplace", "মার্কেটপ্লেস"), housing: s("Housing", "বাসা"),
  jobs: s("Jobs", "চাকরি"), travel: s("Travel", "ট্রাভেল"), portal: s("Newcomer", "নতুনদের জন্য"), events: s("Events", "ইভেন্ট"),
  voice: s("Community Voice", "Community Voice"), care: s("Community Care", "কমিউনিটি কেয়ার"), resources: s("Resources", "রিসোর্স"), impact: s("Volunteer", "ভলান্টিয়ার"),
};
