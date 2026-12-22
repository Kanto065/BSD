import { formatPence } from "@/lib/pass-client";

// The live activity line of the Directory and the Pass (GET /pass/activity). Every line is a real event of the last 30 days.
export type ActivityItem =
  | { kind: "saving"; shop: string; pence: number; area: string | null }
  | { kind: "offer"; shop: string; title: string; student: boolean }
  | { kind: "listing"; shop: string; area: string };

export function activityText(i: ActivityItem): string {
  if (i.kind === "saving") return `A resident in ${i.area ?? "South Wales"} saved ${formatPence(i.pence)} at ${i.shop}`;
  if (i.kind === "offer") return `New ${i.student ? "Student Deal" : "deal"} at ${i.shop}, ${i.title}`;
  return `${i.shop} joined the directory in ${i.area}`;
}
