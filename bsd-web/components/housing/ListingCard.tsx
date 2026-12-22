import Link from "next/link";
import { CalendarCheck, ImageOff, MapPin, Send, Video } from "lucide-react";
import SaveButton from "@/components/market/SaveButton";
import { penceToPounds } from "@/lib/housing-tools";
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

const action = "press inline-flex min-h-12 items-center justify-center gap-2 rounded-lg px-3 text-center text-sm font-semibold";

/** The buttons open the listing with that form ready. No phone number is ever on a card. */
export default function ListingCard({ item, list = false, apiBase }: { item: HousingItem; list?: boolean; apiBase?: string }) {
  const href = `/housing/listing/${item.slug}`;
  const tax = item.councilTax;
  return (
    <li className={`relative flex overflow-hidden rounded-xl border border-slate-200 bg-white motion-safe:animate-rise ${list ? "flex-col sm:flex-row" : "flex-col"}`}>
      <Link href={href} tabIndex={-1} aria-hidden="true" className={`relative block bg-slate-100 ${list ? "aspect-[4/3] sm:aspect-auto sm:w-2/5 sm:shrink-0" : "aspect-[4/3]"}`}>
        {item.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={mediaUrl(item.image.thumbUrl)} alt="" loading="lazy" width={item.image.width} height={item.image.height} className="h-full w-full object-cover" />
        ) : (
          <span className="flex h-full min-h-24 items-center justify-center text-slate-400"><ImageOff className="h-8 w-8" /></span>
        )}
        {item.videoUrl && <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-white px-2 py-1 text-xs font-semibold text-navy-shell"><Video className="h-3.5 w-3.5" />Video Walkthrough</span>}
      </Link>
      {apiBase && <div className="absolute right-2 top-2"><SaveButton apiBase={apiBase} path={`housing/saves/${item.id}`} title={item.title} signInHref="/housing/my" /></div>}
      <div className="flex flex-1 flex-col gap-2 p-3">
        <p className="text-xs font-semibold text-amber-800">{KIND_LABEL[item.kind]}</p>
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-slate-900"><Link href={href} className="hover:text-top-bar">{item.title}</Link></h3>
        <p className="flex items-center gap-1 text-xs text-slate-700"><MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />{placeLabel(item)}</p>
        <p className="text-sm font-bold text-navy-shell">{rentLabel(item)}</p>
        <p className="text-xs text-slate-700">{depositLabel(item.depositPence)}</p>
        <UtilityChips l={item} />
        {tax && <p className="text-xs text-slate-700">{tax.authority} Band {tax.band}{tax.monthlyPence !== null && `, about ${penceToPounds(tax.monthlyPence)}/mo`} (area estimate)</p>}
        <Badges badges={item.badges} />
        <div className="mt-auto grid gap-2 pt-1">
          <Link href={`${href}?act=message#contact`} className={`${action} bg-top-bar text-white hover:bg-navy-shell`}><Send className="h-4 w-4 shrink-0" aria-hidden="true" />Send Secure In-App Message</Link>
          <Link href={`${href}?act=viewing#contact`} className={`${action} border border-slate-300 text-navy-shell hover:border-top-bar`}><CalendarCheck className="h-4 w-4 shrink-0" aria-hidden="true" />Schedule Viewing</Link>
        </div>
      </div>
    </li>
  );
}

export function ListingGrid({ items, list = false, apiBase }: { items: HousingItem[]; list?: boolean; apiBase?: string }) {
  return (
    <ul role="list" className={list ? "grid gap-3" : "grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 lg:grid-cols-3 sm:gap-4"}>
      {items.map((i) => <ListingCard key={i.slug} item={i} list={list} apiBase={apiBase} />)}
    </ul>
  );
}
