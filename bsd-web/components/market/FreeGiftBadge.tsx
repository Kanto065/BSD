import { Gift } from "lucide-react";

// The gold and green FREE GIFT badge for giveaways (Master Document v1.1). The colours drift slowly. The motion is
// under motion-safe, so a visitor who asks for reduced motion sees a still badge with the same colours.
export default function FreeGiftBadge({ large = false }: { large?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md bg-gradient-to-r from-amber-300 via-emerald-300 to-amber-300 bg-[length:200%_100%] font-bold text-slate-900 ring-1 ring-amber-500 motion-safe:animate-gift-shift ${large ? "px-3 py-1 text-xl" : "px-2 py-0.5 text-sm"}`}
    >
      <Gift className={large ? "h-5 w-5" : "h-4 w-4"} aria-hidden="true" />
      FREE GIFT
    </span>
  );
}
