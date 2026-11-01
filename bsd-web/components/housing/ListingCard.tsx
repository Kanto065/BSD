import Link from "next/link";
import { ImageOff, MapPin } from "lucide-react";
import { BADGE_LABEL, BADGE_STYLE, KIND_LABEL, depositLabel, mediaUrl, placeLabel, rentLabel, type HousingItem } from "@/lib/housing-api";

// One housing card. Shows the area only when the owner hides the address, never a phone number.

export function Badges({ badges }: { badges: string[] }) {
  return (
    <p className="flex flex-wrap gap-1.5 text-xs font-medium">
      {badges.map((b) => (
        <span key={b} className={`rounded-full px-2 py-0.5 ring-1 ${BADGE_STYLE[b] ?? "bg-slate-50 text-slate-800 ring-slate-300"}`}>{BADGE_LABEL[b] ?? b}</span>
      ))}
    </p>
  );
}

export function UtilityChips({ l }: { l: Pick<HousingItem, "billsIncluded" | "billsNote" | "councilTaxExempt" | "epcRating" | "femaleOnly" | "accessible"> }) {
  const chip = "rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-800";
  return (
    <p className="flex flex-wrap gap-1.5">
      {l.billsIncluded && <span className={chip}>{l.billsNote ? `Bills: ${l.billsNote}` : "Bills Inc"}</span>}
      {l.councilTaxExempt && <span className={chip}>Tax Exempt</span>}
      {l.epcRating && <span className={chip}>EPC {l.epcRating}</span>}
      {l.femaleOnly && <span className={chip}>Female only</span>}
      {l.accessible && <span className={chip}>Accessible</span>}
    </p>
  );
}

export default function ListingCard({ item, list = false }: { item: HousingItem; list?: boolean }) {
  return (
    <li className="motion-safe:animate-rise">
      <Link
        href={`/housing/listing/${item.slug}`}
        className={`card-lift group flex h-full overflow-hidden rounded-xl border border-slate-200 bg-white ${list ? "flex-row" : "flex-col"}`}
      >
        <div className={`relative bg-slate-100 ${list ? "w-2/5 shrink-0" : "aspect-[4/3]"}`}>
          {item.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={mediaUrl(item.image.thumbUrl)} alt="" loading="lazy" width={item.image.width} height={item.image.height} className="h-full w-full object-cover" />
          ) : (
            <div aria-hidden="true" className="flex h-full min-h-24 items-center justify-center text-slate-400"><ImageOff className="h-8 w-8" /></div>
          )}
        </div>
        <div className="flex flex-1 flex-col gap-2 p-3">
          <p className="text-xs font-semibold text-amber-800">{KIND_LABEL[item.kind]}</p>
          <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-slate-900 group-hover:text-top-bar">{item.title}</h3>
          <p className="flex items-center gap-1 text-xs text-slate-700"><MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />{placeLabel(item)}</p>
          <p className="text-sm font-bold text-navy-shell">{rentLabel(item)}</p>
          <p className="text-xs text-slate-700">{depositLabel(item.depositPence)}</p>
          <UtilityChips l={item} />
          <div className="mt-auto pt-1"><Badges badges={item.badges} /></div>
        </div>
      </Link>
    </li>
  );
}

export function ListingGrid({ items, list = false }: { items: HousingItem[]; list?: boolean }) {
  return (
    <ul role="list" className={list ? "grid gap-3" : "grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 lg:grid-cols-3 sm:gap-4"}>
      {items.map((i) => <ListingCard key={i.slug} item={i} list={list} />)}
    </ul>
  );
}
