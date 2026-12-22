import Link from "next/link";
import { Clock, Crown, MapPin, MessageCircle, Phone, ShieldCheck } from "lucide-react";
import VerificationBadge from "@/components/VerificationBadge";
import { SaveIcon } from "@/components/BusinessActions";
import { publicApiBase, whatsappLink, type ApiResult, type Page, type PublicListItem } from "@/lib/api";
import { locationView } from "@/lib/business-profile";
import { whatsappInquiryLink } from "@/lib/directory-actions";

export function locationLine(b: Pick<PublicListItem, "postcode" | "postcodeDistrict" | "localities" | "areaLabel">): string {
  // A listing that hides its full address shows only the area (the label already names a single locality).
  if (b.areaLabel) return b.areaLabel;
  const where = b.localities.map((l) => l.name).join(", ");
  const code = b.postcode ?? b.postcodeDistrict;
  return where ? `${code} (${where})` : code;
}

const action = "press flex h-12 w-12 items-center justify-center rounded-full border border-slate-300 text-brand-navy hover:border-brand-blue hover:text-brand-blue";
const tag = "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset";

// `apiBase` is passed by browser components (Near Me). On the server it is read from the environment.
export default function BusinessCard({ business: b, apiBase = publicApiBase() }: { business: PublicListItem; apiBase?: string }) {
  const wa = b.whatsapp ? whatsappLink(b.whatsapp) : null;
  const map = locationView(b).mapUrl;
  return (
    <article className="card-lift flex flex-col rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        {b.logoUrl ? (
          // Owner supplied logo. Plain img on purpose: the host is our own uploads, and it is small.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={b.logoUrl} alt="" loading="lazy" className="h-12 w-12 rounded-md border border-slate-200 object-contain" />
        ) : null}
        <div className={`flex flex-wrap gap-1.5 ${b.logoUrl ? "ml-auto justify-end" : ""}`}>
          <VerificationBadge status={b.verificationStatus} size="sm" />
          {b.offer && <span className={`${tag} bg-amber-100 text-amber-950 ring-amber-700/30`}><Crown className="h-3.5 w-3.5" aria-hidden="true" />Privilege Partner</span>}
          {b.recentlyAdded && <span className={`${tag} bg-slate-100 text-slate-800 ring-slate-500/30`}><Clock className="h-3.5 w-3.5" aria-hidden="true" />Recently Added</span>}
        </div>
      </div>
      <h3 className="mt-3 text-lg font-bold text-brand-navy">
        <Link href={`/businesses/${b.slug}`} className="hover:text-brand-blue hover:underline">
          {b.name}
        </Link>
      </h3>
      <p className="mt-1 text-sm font-medium text-brand-teal-dark">
        {b.category.name}
        {b.subcategory ? ` · ${b.subcategory.name}` : ""}
      </p>
      <p className="mt-2 flex items-start gap-1.5 text-sm text-slate-600">
        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
        {locationLine(b)}
      </p>
      <div className="mt-2 flex-1"><p className="line-clamp-2 text-sm text-slate-600">{b.summary}</p></div>
      <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3">
        {b.phone && <a href={`tel:${b.phone.replace(/\s+/g, "")}`} aria-label={`Call ${b.name}`} className={action}><Phone className="h-5 w-5" aria-hidden="true" /></a>}
        {wa && <a href={whatsappInquiryLink(wa, b.name, b.slug, b.postcodeDistrict)} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp ${b.name}`} className={action}><MessageCircle className="h-5 w-5" aria-hidden="true" /></a>}
        {!b.phone && !wa && (
          <Link href={`/businesses/${b.slug}`} className="press inline-flex min-h-12 items-center gap-2 rounded-full border border-slate-300 px-4 text-sm font-semibold text-brand-navy hover:border-brand-blue">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Secure Message
          </Link>
        )}
        {map && <a href={map} target="_blank" rel="noopener noreferrer" aria-label={`Map for ${b.name}`} className={action}><MapPin className="h-5 w-5" aria-hidden="true" /></a>}
        <SaveIcon slug={b.slug} name={b.name} apiBase={apiBase} className={action} />
        {b.openNow !== undefined && b.openNow !== null && (
          <span className={`ml-auto rounded-full px-2.5 py-0.5 text-xs font-semibold ${b.openNow ? "bg-green-100 text-green-900" : "bg-slate-100 text-slate-800"}`}>{b.openNow ? "Open Now" : "Closed"}</span>
        )}
      </div>
    </article>
  );
}

/**
 * A grid of listings with the three honest states: results, nothing yet, and the API being unavailable.
 * "build" (the API was skipped while the site was building) reads as "nothing yet".
 */
export function ListingGrid({
  result,
  empty,
  columns = "sm:grid-cols-2 lg:grid-cols-3",
}: {
  result: ApiResult<Page<PublicListItem>>;
  empty: React.ReactNode;
  columns?: string;
}) {
  if (!result.ok && result.reason === "unavailable") {
    return (
      <div role="status" className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-slate-500">
        Listings are temporarily unavailable. Please try again in a few minutes.
      </div>
    );
  }
  if (!result.ok || result.data.items.length === 0) {
    return <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-slate-500">{empty}</div>;
  }
  return (
    <div className={`grid gap-4 ${columns}`}>
      {result.data.items.map((b) => (
        <BusinessCard key={b.slug} business={b} />
      ))}
    </div>
  );
}
