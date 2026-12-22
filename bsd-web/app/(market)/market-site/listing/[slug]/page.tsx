import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BadgeCheck, MapPin, ShieldAlert, ShieldCheck } from "lucide-react";
import { MarketFrame } from "@/components/market/MarketFrame";
import FreeGiftBadge from "@/components/market/FreeGiftBadge";
import Gallery from "@/components/market/Gallery";
import ListingActions from "@/components/market/ListingActions";
import ShieldActions from "@/components/shield/ShieldActions";
import PassCodeBox from "@/components/market/PassCodeBox";
import { PRIVACY_MODE_LABEL } from "@/lib/market-home";
import { publicApiBase } from "@/lib/api";
import PinsMap from "@/components/search/PinsMap";
import { mapsHref } from "@/lib/areas";
import { HIDDEN_ADDRESS_NOTICE, PICKUP_LABEL, SAFETY_WARNING, SELLER_LEVEL, listingView, marketListing, marketSpots, whatsappLink } from "@/lib/market-api";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

// The layout already sets noindex. Only the title changes here.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const res = await marketListing((await params).slug);
  return { title: res.ok ? `${res.data.title} | BayConnect Marketplace` : "BayConnect Marketplace" };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const [res, spots] = await Promise.all([marketListing(slug), marketSpots()]);
  if (!res.ok) {
    if (res.reason === "not_found") notFound();
    return (
      <MarketFrame>
        <main className="mx-auto max-w-3xl px-4 py-10"><p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-slate-600">This listing could not be loaded. Please try again shortly.</p></main>
      </MarketFrame>
    );
  }
  const l = res.data;
  const v = listingView(l);
  // Public exchange spots with a place on the map. The block is left out until the team has added some.
  const pins = (spots.ok ? spots.data.spots : []).filter((s) => s.point).map((s) => ({
    geometry: { coordinates: [s.point![1], s.point![0]] as [number, number] },
    properties: { id: s.id, slug: s.id, name: s.name, categoryName: s.address, verificationStatus: "COMMUNITY_VERIFIED" },
  }));

  return (
    <MarketFrame>
      <main className="mx-auto grid max-w-6xl gap-8 px-4 py-8 lg:grid-cols-[3fr_2fr]">
        <div className="min-w-0"><Gallery images={l.images} title={l.title} /></div>
        <div className="space-y-5">
          <div>
            <p className="text-sm font-medium text-slate-600">{l.category.name}</p>
            <h1 className="mt-1 font-heading text-2xl font-bold text-bc-shell sm:text-3xl">{l.title}</h1>
            <p className="mt-3 flex flex-wrap items-center gap-2">
              {v.free ? (
                <FreeGiftBadge large />
              ) : (
                <span className="text-2xl font-bold text-bc-shell">{v.price}</span>
              )}
              {v.showNegotiable && <span className="text-sm text-slate-600">Or nearest offer</span>}
            </p>
            {v.statusNote && <p role="status" className="mt-2 rounded-lg bg-slate-100 px-3 py-2 text-sm font-medium text-slate-800">{v.statusNote}</p>}
          </div>

          <p className="flex items-center gap-1.5 text-sm text-slate-700"><MapPin className="h-4 w-4" aria-hidden="true" />{v.place}</p>
          {v.hiddenNotice && <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700 ring-1 ring-slate-200">{HIDDEN_ADDRESS_NOTICE}</p>}
          {l.spot && <p className="text-sm text-slate-700">Safe meeting spot: <strong>{l.spot.name}</strong>, {l.spot.address}. <a href={mapsHref(`${l.spot.name}, ${l.spot.address}`)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center font-semibold text-bc-bar underline">Open in Maps</a></p>}
          {pins.length > 0 && <PinsMap pins={pins} label="Map of safe exchange spots" ask="Show Safe Exchange Spots" />}

          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            {v.condition && (<><dt className="text-slate-600">Condition</dt><dd className="font-medium">{v.condition}</dd></>)}
            {l.pickupMode && (<><dt className="text-slate-600">Pickup Mode</dt><dd className="font-medium">{PICKUP_LABEL[l.pickupMode]}</dd></>)}
            {v.b2b && (<><dt className="text-slate-600">VAT invoice</dt><dd className="font-medium">{v.b2b.vatInvoice ? "Available" : "Not offered"}</dd></>)}
            {v.b2b?.bulkTerms && (<><dt className="text-slate-600">Bulk terms</dt><dd className="font-medium">{v.b2b.bulkTerms}</dd></>)}
          </dl>

          {l.offerPassDiscount && <PassCodeBox note={l.passDiscountNote} />}

          <section aria-labelledby="desc">
            <h2 id="desc" className="font-heading text-lg font-bold text-bc-shell">Description</h2>
            <p className="mt-1 whitespace-pre-line text-slate-800">{l.description}</p>
          </section>

          <section aria-labelledby="seller" className="rounded-xl border border-slate-200 bg-white p-4">
            <h2 id="seller" className="font-heading text-lg font-bold text-bc-shell">Seller</h2>
            {v.verifiedBusiness ? (
              <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1 text-sm font-medium text-sky-900 ring-1 ring-sky-200">
                <BadgeCheck className="h-4 w-4" aria-hidden="true" />BSD Verified Business: {v.verifiedBusiness.name}
              </p>
            ) : (
              <p className="mt-2 font-semibold text-slate-900">{l.seller?.firstName ?? "Community member"}</p>
            )}
            {l.seller && (
              <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                <dt className="text-slate-600">Verification</dt><dd className="font-medium">{SELLER_LEVEL[l.seller.level]}</dd>
                <dt className="text-slate-600">Member Since</dt><dd className="font-medium">{new Date(l.seller.memberSince).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "Europe/London" })}</dd>
              </dl>
            )}
            {v.secure && (
              <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-sm font-medium text-slate-800 ring-1 ring-slate-300">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />{PRIVACY_MODE_LABEL}
              </p>
            )}
          </section>

          <div id="contact" className="scroll-mt-24 space-y-3">
          {v.secure && l.status !== "SOLD" && <ShieldActions apiBase={publicApiBase()} target="market" slug={l.slug} signInHref="/my-account" messagesHref="/messages" />}
          <ListingActions apiBase={publicApiBase()} id={l.id} slug={l.slug} title={l.title} whatsappHref={whatsappLink(l)} canContact={v.contactOpen} />
          </div>

          <p className="flex gap-2 rounded-xl bg-amber-50 p-4 text-sm text-amber-950 ring-1 ring-amber-200">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            {SAFETY_WARNING}
          </p>
        </div>
      </main>
    </MarketFrame>
  );
}
