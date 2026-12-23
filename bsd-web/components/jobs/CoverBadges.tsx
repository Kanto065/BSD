import { Check } from "lucide-react";
import { COVER_COPY } from "@/lib/jobs-extras";

/** The compliance strip of Section 2.9. */
export default function CoverBadges() {
  return (
    <ul role="list" className="flex flex-wrap gap-x-5 gap-y-1 text-sm font-semibold text-navy-shell">
      {COVER_COPY.badges.map((b) => <li key={b} className="inline-flex items-center gap-1.5"><Check className="size-4 text-teal-700" aria-hidden="true" />{b}</li>)}
    </ul>
  );
}
