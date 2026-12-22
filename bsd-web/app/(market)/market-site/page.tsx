import Link from "next/link";
import { ArrowRight, Check, Gift, GraduationCap, HandHelping, Search, Store, Tag, Wrench } from "lucide-react";
import PassMock from "@/components/PassMock";
import BlurText from "@/components/rb/BlurText";
import StickySearch from "@/components/search/StickySearch";
import { MarketFrame } from "@/components/market/MarketFrame";
import { ListingGrid } from "@/components/market/ListingCard";
import MarketSearchForm from "@/components/market/MarketSearchForm";
import { BuyerDemand, FinalCta, HubLinks, MarketFaq, TrustRibbon, WhyChoose } from "@/components/market/HomeSections";
import { apiGet, publicApiBase } from "@/lib/api";
import { B2B_HUB, CATEGORIES_HEAD, FEATURED_HEAD, HERO_CTAS, HERO_RIBBON, ONE_ACCOUNT, PASS_BENEFITS } from "@/lib/market-home";
import { FALLBACK_CATEGORIES, HERO_SLOGAN, HERO_SUBTITLE, HERO_TITLE, marketCategories, marketListings, searchHref } from "@/lib/market-api";
import { SITES } from "@/lib/site";

// Rendered per request: listings change all the time and the API is never called while building.
export const dynamic = "force-dynamic";

const STUDENT = searchHref({ category: "student-essentials" });
const SERVICES = searchHref({ kind: "SERVICE" });
const PILLS = [
  { label: "All Listings", href: searchHref({}) },
  { label: "Recent Items", href: searchHref({ recent: true, sort: "newest" }) },
  { label: "Give Away (Free)", href: searchHref({ free: true }) },
  { label: "B2B & Commercial", href: searchHref({ b2b: true }) },
  { label: "Wanted / Gigs", href: "/buyer-requests" },
  { label: "Student Essentials", href: STUDENT },
  { label: "Local Service Requests", href: SERVICES },
];
const QUICK = [
  { label: "Buy & Sell", href: searchHref({ kind: "SELL" }), Icon: Tag },
  { label: "Give Away", href: searchHref({ free: true }), Icon: Gift },
  { label: "B2B Equipment", href: searchHref({ category: "b2b-equipment" }), Icon: Store },
  { label: "Buyer Requests", href: "/buyer-requests", Icon: HandHelping },
  { label: "Student Essentials", href: STUDENT, Icon: GraduationCap },
  { label: "Local Service Requests", href: SERVICES, Icon: Wrench },
];
const h2 = "font-heading text-2xl font-bold tracking-tight text-bc-shell";
const solid = "press inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-bc-bar px-6 text-base font-semibold text-white hover:bg-bc-shell";
const outline = "press inline-flex min-h-12 items-center justify-center rounded-full border border-slate-300 bg-white px-6 text-base font-semibold text-bc-shell hover:border-bc-bar";

export default async function Page() {
  const [cats, latest, pass] = await Promise.all([
    marketCategories(),
    marketListings({ sort: "recommended" }),
    apiGet<{ partners: number }>("/pass/stats", { revalidate: 60 }),
  ]);
  // The grid hides staged categories (the API only returns the live ones). Fall back to the fixed list if the API is down.
  const categories = cats.ok && cats.data.categories.length ? cats.data.categories : FALLBACK_CATEGORIES;
  const items = latest.ok ? latest.data.items.slice(0, 8) : [];
  const partners = pass.ok ? pass.data.partners : 0;
  const apiBase = publicApiBase();

  return (
    <MarketFrame>
      <StickySearch watch="market-q" label="What are you looking for?" />
      <main>
        <section className="on-dark bg-bc-shell px-4 py-10 text-white sm:py-14">
          <div className="mx-auto max-w-4xl text-center">
            <p className="text-sm font-medium text-sky-200">{HERO_SLOGAN}</p>
            <BlurText as="h1" text={HERO_TITLE} trigger="load" delay={50} className="mt-2 justify-center font-heading text-3xl font-bold tracking-tight sm:text-5xl" />
            <p className="mx-auto mt-3 max-w-[56ch] text-slate-200">{HERO_SUBTITLE}</p>
            <div className="mt-6"><MarketSearchForm id="market-q" apiBase={apiBase} categories={categories} /></div>
            <nav aria-label="Listing types" className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:justify-center sm:px-0">
              {PILLS.map((p) => <Link key={p.label} href={p.href} className="press inline-flex min-h-12 shrink-0 items-center rounded-full px-4 text-sm font-semibold text-white ring-1 ring-white/40 hover:bg-white/10">{p.label}</Link>)}
            </nav>
            <div className="mt-5 grid gap-2 sm:flex sm:justify-center sm:gap-3">
              <Link href="/search" className="press inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-white px-6 text-base font-semibold text-bc-shell hover:bg-slate-100"><Search className="h-5 w-5" aria-hidden="true" />{HERO_CTAS.browse}</Link>
              <Link href="/post-listing" className="press inline-flex min-h-12 items-center justify-center rounded-full px-6 text-base font-semibold text-white ring-1 ring-white/60 hover:bg-white/10">{HERO_CTAS.post}</Link>
              <a href={SITES.card.origin} className="press inline-flex min-h-12 items-center justify-center rounded-full px-6 text-base font-semibold text-white underline underline-offset-4 sm:no-underline sm:ring-1 sm:ring-white/60 sm:hover:bg-white/10">{HERO_CTAS.pass}</a>
            </div>
            <ul role="list" className="mt-6 flex gap-x-5 gap-y-2 overflow-x-auto text-sm text-slate-200 sm:flex-wrap sm:justify-center">
              {HERO_RIBBON.map((r) => <li key={r} className="inline-flex shrink-0 items-center gap-1.5"><Check className="h-4 w-4 text-sky-300" aria-hidden="true" />{r}</li>)}
            </ul>
          </div>
        </section>

        <div className="mx-auto max-w-6xl space-y-12 px-4 py-8">
          <div>
            <ul role="list" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {QUICK.map(({ href, label, Icon }) => (
                <li key={label}>
                  <Link href={href} className="card-lift press flex min-h-14 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-bc-shell"><Icon className="h-5 w-5 shrink-0 text-bc-bar" aria-hidden="true" />{label}</Link>
                </li>
              ))}
            </ul>
            <p className="mt-4 max-w-[80ch] text-sm text-slate-600">{ONE_ACCOUNT}</p>
          </div>

          <section aria-labelledby="b2b" className="flex flex-col gap-5 rounded-2xl bg-sky-50 p-6 ring-1 ring-sky-200 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 id="b2b" className={h2}>{B2B_HUB.title}</h2>
              <p className="mt-1 max-w-[50ch] text-slate-700">{B2B_HUB.tagline}</p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row md:shrink-0">
              <Link href={searchHref({ b2b: true })} className={solid}>{B2B_HUB.b2b}</Link>
              <Link href="/search" className={outline}>{B2B_HUB.all}</Link>
            </div>
          </section>

          <section aria-labelledby="cats">
            <h2 id="cats" className={h2}>{CATEGORIES_HEAD.title}</h2>
            <p className="mt-1 text-slate-600">{CATEGORIES_HEAD.tagline}</p>
            <ul role="list" className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {categories.map((c) => (
                <li key={c.slug}>
                  <Link href={searchHref({ category: c.slug })} className="card-lift press flex min-h-14 items-center rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-900">{c.name}</Link>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="latest">
            <div className="flex flex-wrap items-end justify-between gap-x-4">
              <div>
                <h2 id="latest" className={h2}>{FEATURED_HEAD.title}</h2>
                <p className="mt-1 text-slate-600">{FEATURED_HEAD.tagline}</p>
              </div>
              <Link href="/search" className="inline-flex min-h-12 items-center text-sm font-semibold text-bc-bar hover:underline">View all</Link>
            </div>
            {items.length ? (
              <div className="mt-4"><ListingGrid items={items} apiBase={apiBase} /></div>
            ) : (
              <p className="mt-4 rounded-xl border border-dashed border-slate-300 bg-white p-6 text-slate-600">
                {latest.ok ? "No listings yet. Be the first to post one." : "Listings could not be loaded. Please try again shortly."}
              </p>
            )}
          </section>

          <section aria-labelledby="pass" className="on-dark grid items-center gap-8 rounded-2xl bg-bc-shell p-6 text-white sm:p-10 md:grid-cols-2">
            <PassMock className="mx-auto" />
            <div>
              <h2 id="pass" className="font-heading text-2xl font-bold tracking-tight">{PASS_BENEFITS.title}</h2>
              <p className="mt-1 text-slate-200">{PASS_BENEFITS.tagline}</p>
              <ul role="list" className="mt-4 space-y-2">
                {[...PASS_BENEFITS.points, ...(partners ? [`${partners} Verified Merchant ${partners === 1 ? "Partner" : "Partners"}`] : [])].map((p) => (
                  <li key={p} className="flex gap-2"><Check className="mt-0.5 h-5 w-5 shrink-0 text-teal-300" aria-hidden="true" />{p}</li>
                ))}
              </ul>
              <a href={SITES.card.origin} className="press mt-6 inline-flex min-h-12 items-center gap-2 rounded-full bg-white px-6 text-base font-semibold text-bc-shell hover:bg-slate-100">{PASS_BENEFITS.cta}<ArrowRight className="h-5 w-5" aria-hidden="true" /></a>
            </div>
          </section>

          <BuyerDemand />
          <HubLinks />
          <WhyChoose />
          <MarketFaq />
          <TrustRibbon />
          <FinalCta />
        </div>
      </main>
    </MarketFrame>
  );
}
