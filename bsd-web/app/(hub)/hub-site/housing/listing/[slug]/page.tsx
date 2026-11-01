import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MapPin } from "lucide-react";
import Gallery from "@/components/market/Gallery";
import ListingActions from "@/components/housing/ListingActions";
import { Badges, UtilityChips } from "@/components/housing/ListingCard";
import { publicApiBase } from "@/lib/api";
import { KIND_LABEL, depositLabel, housingDetail, placeLabel, rentLabel, termLabel } from "@/lib/housing-api";
import { penceToPounds } from "@/lib/housing-tools";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const res = await housingDetail((await params).slug);
  return { title: res.ok ? `${res.data.title} | Housing | BayConnect` : "Housing | BayConnect" };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const res = await housingDetail(slug);
  if (!res.ok) {
    if (res.reason === "not_found") notFound();
    return <main className="mx-auto max-w-3xl px-4 py-10"><p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-slate-700">This listing could not be loaded. Please try again shortly.</p></main>;
  }
  const l = res.data;
  const dates = [l.availableFrom, l.availableTo].filter(Boolean).map((d) => new Date(d!).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }));
  return (
    <main className="mx-auto grid max-w-6xl gap-8 px-4 py-8 lg:grid-cols-[3fr_2fr]">
      <Gallery images={l.images} title={l.title} />
      <div className="space-y-5">
        <div>
          <p className="text-sm font-semibold text-amber-800">{KIND_LABEL[l.kind]} · {termLabel(l.term)}</p>
          <h1 className="mt-1 font-heading text-2xl font-bold text-navy-shell sm:text-3xl">{l.title}</h1>
          <p className="mt-2 text-2xl font-bold text-navy-shell">{rentLabel(l)}</p>
          <p className="mt-1 text-slate-800">{depositLabel(l.depositPence)}</p>
          <p className="mt-2 flex items-center gap-1 text-slate-800"><MapPin className="h-4 w-4" aria-hidden="true" />{placeLabel(l)}</p>
          {l.hideFullAddress && <p className="mt-1 text-sm text-slate-700">The host has hidden the full address. Only the area is shown.</p>}
          {l.status === "LET" && <p role="status" className="mt-2 rounded-lg bg-slate-100 px-3 py-2 text-sm font-semibold">This property has been let.</p>}
        </div>
        <Badges badges={l.badges} />
        <UtilityChips l={l} />
        <dl className="grid grid-cols-2 gap-3 text-sm">
          {l.bedrooms !== null && <div><dt className="font-semibold">Bedrooms</dt><dd>{l.bedrooms}</dd></div>}
          {dates.length > 0 && <div><dt className="font-semibold">Available</dt><dd>{dates.join(" to ")}</dd></div>}
          {l.epcRating && <div><dt className="font-semibold">Energy rating</dt><dd>EPC {l.epcRating}</dd></div>}
          {l.councilTax && (
            <div className="col-span-2"><dt className="font-semibold">Council tax (area estimate)</dt><dd>{l.councilTax.authority}, Band {l.councilTax.band}{l.councilTax.monthlyPence !== null && ` (about ${penceToPounds(l.councilTax.monthlyPence)} a month)`}{l.councilTaxExempt && ". Students may be exempt."}</dd></div>
          )}
        </dl>
        <section aria-labelledby="d-h"><h2 id="d-h" className="font-heading text-lg font-bold text-navy-shell">About this place</h2><p className="mt-2 whitespace-pre-line text-slate-800">{l.description}</p></section>
        <ListingActions apiBase={publicApiBase()} id={l.id} slug={l.slug} mode={l.contactMode} status={l.status} />
        <p className="text-sm text-slate-700">Check the <Link href="/housing/tools" className="font-semibold underline">rent and deposit tools</Link> and the <Link href="/housing/safety" className="font-semibold underline">Safety Guide</Link> before you pay anything.</p>
      </div>
    </main>
  );
}
