import Link from "next/link";
import { ArrowRight, BadgeCheck, ImageOff, MapPin, MessageCircle, Phone, Send, ShieldCheck, Ticket, UserCheck } from "lucide-react";
import FreeGiftBadge from "@/components/market/FreeGiftBadge";
import SaveButton from "@/components/market/SaveButton";
import ShimmerImage from "@/components/market/ShimmerImage";
import { districtLabel, mapsHref } from "@/lib/areas";
import { PRIVACY_MODE_LABEL } from "@/lib/market-home";
import { mediaUrl, priceLabel, recentlyAdded, whatsappLink, type MarketListItem } from "@/lib/market-api";

// One product card (Marketplace document section 2.5): 4:3 image, title, price or the gold FREE badge, area, trust
// badges, and the action row. A business shows WhatsApp and Call Seller. A private seller shows the secure message and
// the contact request, never a number. Both of those are finished on the listing page.

const action = "press inline-flex min-h-12 items-center justify-center gap-2 rounded-lg text-sm font-semibold";
const quiet = `${action} border border-slate-300 bg-white text-bc-shell hover:border-bc-bar`;
const badge = "inline-flex items-center gap-1 rounded-full px-2 py-0.5 ring-1";

export default function ListingCard({ item, origin = "", apiBase }: { item: MarketListItem; origin?: string; apiBase?: string }) {
  const href = `${origin}/listing/${item.slug}`;
  const chat = item.isB2B ? whatsappLink(item) : null;
  const spot = item.spot ? `${item.spot.name}, ${item.spot.address}` : `${item.postcode ?? item.postcodeDistrict}, Wales`;
  return (
    <li className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white motion-safe:animate-rise">
      <div className="relative">
        <Link href={href} className="group block">
          <div className="relative aspect-[4/3] bg-slate-100">
            {item.image ? (
              <ShimmerImage src={mediaUrl(item.image.thumbUrl)} width={item.image.width} height={item.image.height} className="relative h-full w-full object-cover" />
            ) : (
              <div aria-hidden="true" className="flex h-full items-center justify-center text-slate-400"><ImageOff className="h-8 w-8" /></div>
            )}
            {recentlyAdded(item) && <span className="absolute left-2 top-2 rounded-full bg-amber-300 px-2 py-1 text-xs font-semibold text-slate-950">Recently Added</span>}
          </div>
          <h3 className="mt-3 line-clamp-2 min-h-10 px-3 text-sm font-semibold leading-5 text-slate-900 group-hover:text-bc-bar">{item.title}</h3>
        </Link>
        {apiBase && <div className="absolute right-2 top-2"><SaveButton apiBase={apiBase} path={`market/saves/${item.id}`} title={item.title} signInHref={`${origin}/my-account`} /></div>}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-3 pt-2">
        <p className="flex flex-wrap items-center gap-2">
          {item.free ? <FreeGiftBadge /> : <span className="text-base font-bold tabular-nums text-bc-shell">{priceLabel(item)}</span>}
          {item.negotiable && !item.free && <span className="text-xs text-slate-600">ONO</span>}
        </p>
        <p className="flex items-center gap-1 text-xs text-slate-600">
          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {item.postcode ?? districtLabel(item.postcodeDistrict)}
        </p>
        <p className="mb-1 flex flex-wrap gap-1.5 text-xs font-medium">
          {!item.isB2B && <span className={`${badge} bg-slate-100 text-slate-800 ring-slate-300`}><ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />{PRIVACY_MODE_LABEL}</span>}
          {item.verifiedBusiness && <span className={`${badge} bg-sky-50 text-sky-900 ring-sky-200`}><BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />BSD Verified Business</span>}
          {item.privilegePartner && <span className={`${badge} bg-teal-50 text-teal-900 ring-teal-200`}><Ticket className="h-3.5 w-3.5" aria-hidden="true" />Privilege Partner</span>}
        </p>
        <div className="mt-auto grid grid-cols-2 gap-2">
          {chat ? (
            <a href={chat} target="_blank" rel="noopener noreferrer" className={`${action} col-span-2 bg-green-700 px-2 text-white hover:bg-green-800`}><MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />Chat on WhatsApp</a>
          ) : (
            <Link href={`${href}#contact`} className={`${action} col-span-2 bg-bc-bar px-2 text-white hover:bg-bc-shell`}><Send className="h-4 w-4 shrink-0" aria-hidden="true" />Send Secure Message</Link>
          )}
          <a href={mapsHref(spot)} target="_blank" rel="noopener noreferrer" aria-label={`${item.isB2B ? "Maps" : "Maps (Meetup Spot)"} for ${item.title}`} className={quiet}><MapPin className="h-4 w-4" aria-hidden="true" />Maps</a>
          {item.contactMode === "PRIVACY_SECURE" ? (
            <Link href={`${href}#contact`} aria-label={`Request Contact Details for ${item.title} (Requires Seller Approval)`} title="Request Contact Details (Requires Seller Approval)" className={quiet}><UserCheck className="h-4 w-4" aria-hidden="true" />Contact</Link>
          ) : (
            <Link href={`${href}#contact`} aria-label={`Call Seller about ${item.title}`} className={quiet}><Phone className="h-4 w-4" aria-hidden="true" />Call</Link>
          )}
        </div>
        <Link href={href} aria-label={`View Full Listing Details: ${item.title}`} className="hidden min-h-12 items-center justify-center gap-1.5 text-sm font-semibold text-bc-bar hover:underline sm:inline-flex">View Full Listing Details<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
      </div>
    </li>
  );
}

export function ListingGrid({ items, apiBase }: { items: MarketListItem[]; apiBase?: string }) {
  return (
    <ul role="list" className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
      {items.map((i) => <ListingCard key={i.slug} item={i} apiBase={apiBase} />)}
    </ul>
  );
}
