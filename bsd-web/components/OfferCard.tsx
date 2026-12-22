import { Crown, Ticket } from "lucide-react";
import OfferReport from "@/components/OfferReport";
import { SITES } from "@/lib/site";

// The business's live Privilege Pass offer (Master Document v1.1, Directory 4.D). The one-time code is made on the Pass
// site, because a code needs the member's signed in pass and the phone it is locked to. This page links there rather
// than making a code of its own.

export type Offer = { id: string; title: string; percent: number | null; terms: string; studentOnly?: boolean; studentExtra?: string | null };

export default function OfferCard({ offer, apiBase, slug }: { offer: Offer; apiBase: string; slug: string }) {
  return (
    <section aria-labelledby="offer-h" className="rounded-xl border-2 border-dashed border-amber-400 bg-amber-50 p-5">
      <h2 id="offer-h" className="flex items-center gap-2 text-lg font-semibold text-amber-950">
        <Crown className="h-5 w-5" aria-hidden="true" />
        Exclusive Community Offer
      </h2>
      <p className="mt-2 font-semibold text-slate-900">
        {offer.title}
        {offer.percent !== null && !offer.title.includes(`${offer.percent}%`) ? ` (${offer.percent}% off)` : ""}
      </p>
      {offer.studentOnly && <p className="mt-1 inline-block rounded-full bg-blue-900 px-3 py-1 text-sm font-semibold text-white">Student-Only Tier Deal</p>}
      {offer.studentExtra && <p className="mt-2 text-sm font-semibold text-slate-900">Student Extra: {offer.studentExtra}</p>}
      <p className="mt-1 text-sm text-slate-700">{offer.terms}</p>
      <a
        href={SITES.card.origin}
        className="press mt-4 inline-flex min-h-12 items-center justify-center gap-2 rounded-full border-2 border-dashed border-amber-600 bg-white px-6 text-base font-semibold text-amber-950 hover:bg-amber-100"
      >
        <Ticket className="h-5 w-5" aria-hidden="true" />
        Reveal Privilege Code
      </a>
      <p className="mt-2 text-sm text-slate-700">Opens your free Privilege Pass, where your one-time code and Copy Code button are made for this offer.</p>
      <OfferReport apiBase={apiBase} slug={slug} offerTitle={offer.title} />
    </section>
  );
}
