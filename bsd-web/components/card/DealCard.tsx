import { Crown, Flame, MapPin, MessageCircle, Phone, ShieldCheck } from "lucide-react";
import OfferReport from "@/components/OfferReport";
import VerificationBadge from "@/components/VerificationBadge";
import { whatsappLink, type PublicListItem } from "@/lib/api";
import { locationView } from "@/lib/business-profile";
import { REVEAL } from "@/lib/card-labels";
import { whatsappInquiryLink } from "@/lib/directory-actions";
import { DEALS } from "@/lib/pass-doc";
import { SITES } from "@/lib/site";

export type Deal = PublicListItem & { popular?: boolean };

const contact = "press inline-flex min-h-12 flex-1 items-center justify-center gap-1.5 rounded-full border border-slate-300 px-3 text-sm font-semibold text-bc-shell hover:border-teal-700";

/**
 * One partner deal: badges, shop, offer, terms and the ways to get in touch. White on both the light and the dark pages.
 * `reveal` is the code button of a signed in member, visitors get a link to their pass instead.
 */
export default function DealCard({ deal: b, apiBase, reveal }: { deal: Deal; apiBase: string; reveal?: React.ReactNode }) {
  const offer = b.offer;
  if (!offer) return null;
  const page = `${SITES.bsd.origin}/businesses/${b.slug}`;
  const wa = b.whatsapp ? whatsappLink(b.whatsapp) : null;
  const map = locationView(b).mapUrl;
  return (
    <article className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-4 text-slate-900">
      <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-amber-950 ring-1 ring-inset ring-amber-700/30"><Crown className="h-3.5 w-3.5" aria-hidden="true" />Privilege Partner</span>
        {b.verificationStatus === "COMMUNITY_VERIFIED" && <VerificationBadge status={b.verificationStatus} size="sm" />}
        {b.popular && <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-rose-900 ring-1 ring-inset ring-rose-700/30"><Flame className="h-3.5 w-3.5" aria-hidden="true" />{DEALS.popular}</span>}
      </div>
      <div className="mt-3 flex items-center gap-3">
        {b.logoUrl && (
          // Photo addresses are relative to bsd.wales, the only site that serves them.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={new URL(b.logoUrl, SITES.bsd.origin).href} alt="" loading="lazy" className="h-12 w-12 rounded-lg border border-slate-200 object-contain" />
        )}
        <div className="min-w-0">
          <h3 className="font-heading font-semibold"><a href={page} className="hover:underline">{b.name}</a></h3>
          <p className="text-sm text-slate-600">{b.areaLabel ?? b.postcodeDistrict}</p>
        </div>
      </div>
      <p className="mt-3 text-lg font-semibold leading-snug text-teal-800">{offer.title}{offer.percent !== null && !offer.title.includes(`${offer.percent}%`) ? ` (${offer.percent}% off)` : ""}</p>
      {offer.studentOnly && <p className="mt-1 self-start rounded-full bg-blue-900 px-3 py-0.5 text-xs font-semibold text-white">Student-Only Tier Deal</p>}
      {offer.studentExtra && <p className="mt-1 text-sm font-semibold">Student Extra: {offer.studentExtra}</p>}
      <p className="mt-1 flex-1 text-sm text-slate-700">{offer.terms}</p>
      {reveal ?? <a href="/pass" className="press mt-4 inline-flex min-h-12 items-center justify-center rounded-full bg-teal-700 px-5 text-sm font-semibold text-white hover:bg-teal-800">{REVEAL}</a>}
      <div className="mt-3 flex flex-wrap gap-2">
        {b.phone && <a href={`tel:${b.phone.replace(/\s+/g, "")}`} className={contact}><Phone className="h-4 w-4" aria-hidden="true" />Call</a>}
        {wa && <a href={whatsappInquiryLink(wa, b.name, b.slug, b.postcodeDistrict)} target="_blank" rel="noopener noreferrer" className={contact}><MessageCircle className="h-4 w-4" aria-hidden="true" />WhatsApp</a>}
        {!b.phone && !wa && <a href={page} className={contact}><ShieldCheck className="h-4 w-4" aria-hidden="true" />Send Secure Inquiry</a>}
        {map && <a href={map} target="_blank" rel="noopener noreferrer" className={contact}><MapPin className="h-4 w-4" aria-hidden="true" />Maps</a>}
      </div>
      <OfferReport apiBase={apiBase} slug={b.slug} offerTitle={offer.title} idPrefix={b.slug} />
    </article>
  );
}
