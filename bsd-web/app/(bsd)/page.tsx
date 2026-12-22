import { Fragment } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, BookOpen, Check, ChevronDown, LocateFixed, Plus, Search, ShieldCheck, SlidersHorizontal, Smartphone, Target, Ticket } from "lucide-react";
import ActivityBar from "@/components/ActivityBar";
import { ArrowLink } from "@/components/ArrowLink";
import BusinessCard from "@/components/BusinessCard";
import DistrictMap from "@/components/DistrictMap";
import InstallBanner from "@/components/InstallBanner";
import PassMock from "@/components/PassMock";
import SnapRow from "@/components/SnapRow";
import Tabs from "@/components/Tabs";
import VerificationBadge from "@/components/VerificationBadge";
import ZoneSelect from "@/components/ZoneSelect";
import MarketCard from "@/components/market/ListingCard";
import BlurText from "@/components/rb/BlurText";
import StickySearch from "@/components/search/StickySearch";
import SuggestInput from "@/components/search/SuggestInput";
import { featured, publicApiBase } from "@/lib/api";
import { HOME_FAQ, SITE_DESCRIPTION, ZONES } from "@/lib/content";
import { marketListings, type MarketListItem } from "@/lib/market-api";
import { isVisible, sectionText } from "@/lib/sections";
import { SITES } from "@/lib/site";
import { getSiteConfig } from "@/lib/site-config";
import { HOMEPAGE_TILES, getCategories, listingCount } from "@/lib/taxonomy";

// One soft colour per category tile (ink 700 on a 100 tile, AA) and one line per zone card.
const TILE = ["bg-teal-100 text-teal-700", "bg-amber-100 text-amber-700", "bg-rose-100 text-rose-700", "bg-sky-100 text-sky-700", "bg-violet-100 text-violet-700", "bg-orange-100 text-orange-700", "bg-emerald-100 text-emerald-700"];
const ZONE_LINE = ["bg-teal-400", "bg-sky-400", "bg-amber-400"];

// Rendered on every visit with fresh data from the API, so a listing approved, edited or removed in the admin panel
// shows up straight away (no cached copy on the server or in the browser).
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "BSD – Bangladeshi Business & Service Directory | Swansea Bay & South West Wales",
  description: SITE_DESCRIPTION,
  alternates: { canonical: "/" },
};

// Client wording from the Directory document (sections 2 to 2.11), verbatim.
const HERO = {
  pill: "BSD WALES DIRECTORY",
  title: "Find Trusted Businesses, Services, and Community Organisations Across South Wales.",
  sub: "BSD Wales connects trusted Bangladeshi-owned businesses, professionals, charities, community organisations and local services across Swansea, Neath Port Talbot & Carmarthenshire (SA1–SA34).",
  account: "One Account. One Verification. One Dashboard.",
  accountText: "Access BSD Wales Directory, Privilege Pass, Marketplace, Housing, Jobs, Travel and Community Services through a single BayConnect profile.",
};
const TRUST_TAGS = ["Community Verified", "Free Listings", "Privilege Partner Offers", "GDPR-Friendly Profiles", "South Wales Community Focused"];

// The document's nine search pills. Each group opens the live category closest to it.
const PILLS = [
  { label: "All Listings", href: "/search" },
  { label: "Food & Hospitality", href: "/search?category=restaurants-and-takeaways" },
  { label: "Trades", href: "/search?category=trades-and-contractors" },
  { label: "Professional", href: "/search?category=legal-and-financial" },
  { label: "Health & Care", href: "/search?category=health-and-care" },
  { label: "Education", href: "/search?category=tutors-and-education" },
  { label: "Property", href: "/search?category=property-and-housing-services" },
  { label: "Community & Faith", href: "/search?category=community-and-faith" },
  { label: "Privilege Offers", href: "/search?offer=1" },
];
const SORTS = [
  { label: "Recommended", href: "/search" },
  { label: "Nearest", href: "/search?near=1" },
  { label: "Newest", href: "/search?sort=newest" },
  { label: "Alphabetical", href: "/search?sort=az" },
];

const OWNER_BENEFITS = [
  { icon: Target, title: "Targeted Reach", text: "Reach local customers looking for Bangladeshi businesses in SA1-34." },
  { icon: Smartphone, title: "Digital + Print", text: "Online portal inclusion + Annual Print Edition" },
  { icon: ShieldCheck, title: "Verified Trust", text: "Stand out with official Community Verified badge." },
];

type Step = { label: string; href?: string };

// Links follow the Homepage Full Body doc. "View Verified Info" points at the coverage page (the doc's
// /coverage, which redirects to /coverage-area), where the verification summary lives.
const VISITOR_STEPS: Step[] = [
  { label: "Search Category/Zone", href: "/categories" },
  { label: "View Verified Info", href: "/coverage-area" },
  { label: "Connect Directly" },
];

const OWNER_STEPS: Step[] = [
  { label: "Submit Details Online", href: "/submit" },
  { label: "Volunteer Audit", href: "/verification-policy" },
  { label: "Verified & Get Listed", href: "/search" },
];

function StepList({ title, steps }: { title: string; steps: Step[] }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_1px_2px_rgba(12,46,66,0.05)]">
      <h3 className="text-sm font-semibold text-brand-teal-dark">{title}</h3>
      <ol className="mt-4 space-y-3">
        {steps.map((s, i) => (
          <li key={s.label} className="flex items-center gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-navy text-sm font-bold text-white">
              {i + 1}
            </span>
            {s.href ? (
              <Link href={s.href} className="font-semibold text-brand-navy hover:text-brand-blue hover:underline">
                {s.label}
              </Link>
            ) : (
              <span className="font-semibold text-brand-navy">{s.label}</span>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

const h2 = "text-2xl font-semibold tracking-tight text-brand-navy sm:text-3xl";
const pill = "press inline-flex min-h-12 shrink-0 items-center rounded-full border border-slate-300 bg-white px-4 text-sm font-semibold text-brand-navy hover:border-brand-blue";

function MarketRow({ items }: { items: MarketListItem[] }) {
  if (!items.length) return <p className="text-center text-slate-600">Nothing here right now.</p>;
  return (
    <ul role="list" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {items.slice(0, 4).map((i) => <MarketCard key={i.slug} item={i} origin={SITES.market.origin} />)}
    </ul>
  );
}

export default async function HomePage() {
  const config = await getSiteConfig();
  const shown = (k: string) => isVisible(config, k) && (k !== "home-market" || isVisible(config, "market"));
  const none = Promise.resolve(null);
  const [featuredResult, categories, recent, free, b2b] = await Promise.all([
    featured(8),
    getCategories(),
    ...(shown("home-market") ? [marketListings({}), marketListings({ free: "true" }), marketListings({ b2b: "true" })] : [none, none, none]),
  ] as const);
  const apiBase = publicApiBase();
  const text = (key: string, field: "title" | "body") => sectionText(config, key, field);
  const head = (key: string) => (
    <div className="mx-auto max-w-3xl text-center">
      <h2 className={h2}>{text(key, "title")}</h2>
      {text(key, "body") && <p className="mt-3 text-slate-600">{text(key, "body")}</p>}
    </div>
  );
  const items = (r: Awaited<ReturnType<typeof marketListings>> | null) => (r?.ok ? r.data.items : []);
  const popular = categories.slice(0, HOMEPAGE_TILES);
  const featuredItems = featuredResult.ok ? featuredResult.data.items : [];

  const blocks: Record<string, React.ReactNode> = {
    "home-categories": (
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        {head("home-categories")}
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7">
          {popular.map((c, i) => (
            <Link
              key={c.slug}
              href={`/categories/${c.slug}`}
              className="card-lift press group flex flex-col items-center rounded-2xl border border-slate-200 bg-white p-4 text-center text-sm font-medium text-brand-navy"
            >
              <span className={`flex size-12 items-center justify-center rounded-xl transition-transform duration-200 ease-out group-hover:-translate-y-0.5 ${TILE[i % TILE.length]}`}>
                <c.icon className="size-6" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <span className="mt-3 block">{c.name}</span>
              {listingCount(c.count) && <span className="mt-1 block text-xs font-normal text-slate-600">{listingCount(c.count)}</span>}
            </Link>
          ))}
        </div>
        <div className="mt-8 text-center">
          <Link href="/categories" className="press inline-flex min-h-12 items-center gap-2 rounded-md border-2 border-brand-blue px-6 font-semibold text-brand-blue hover:bg-brand-blue hover:text-white">
            <Search className="h-4 w-4" aria-hidden="true" />
            View All Categories
          </Link>
        </div>
      </section>
    ),
    "home-pass": (
      <section className="on-dark bg-bc-shell px-4 py-16 text-white sm:px-6">
        <div className="mx-auto grid max-w-5xl items-center gap-10 md:grid-cols-2">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">{text("home-pass", "title")}</h2>
            <p className="mt-3 text-slate-300">{text("home-pass", "body")}</p>
            <a href={SITES.card.origin} className="press mt-6 inline-flex min-h-12 items-center gap-2 rounded-md bg-white px-6 font-semibold text-brand-navy hover:bg-slate-100">
              Claim Your Digital Pass Now
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
          <PassMock className="mx-auto" />
        </div>
      </section>
    ),
    "home-featured": (
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        {head("home-featured")}
        {featuredItems.length > 0 ? (
          <>
            <nav aria-label="Sort listings" className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:justify-center sm:px-0">
              {SORTS.map((s) => <Link key={s.label} href={s.href} className={pill}>{s.label}</Link>)}
            </nav>
            <div className="mt-6">
              <SnapRow columns="sm:grid-cols-2 lg:grid-cols-4">
                {featuredItems.map((b) => <BusinessCard key={b.slug} business={b} />)}
              </SnapRow>
            </div>
            <ArrowLink href="/search" className="mt-6 justify-center">Browse all listings</ArrowLink>
          </>
        ) : (
          <div className="mx-auto mt-8 max-w-2xl rounded-2xl border border-dashed border-slate-300 p-8 text-center">
            <VerificationBadge status="COMMUNITY_VERIFIED" />
            <p className="mt-4 text-slate-600">Businesses appear here once our field volunteers have completed their checks.</p>
            <ArrowLink href="/verification-policy" className="mt-4 justify-center text-sm">How verification works</ArrowLink>
          </div>
        )}
      </section>
    ),
    "home-zones": (
      <section className="bg-slate-50 px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-6xl">
          {head("home-zones")}
          <div className="mt-8 grid items-center gap-8 lg:grid-cols-2">
            <DistrictMap />
            <div className="grid gap-3">
              {ZONES.map((z, i) => (
                <Link key={z.slug} href={`/${z.slug}`} className="card-lift press relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 pl-6">
                  <span aria-hidden="true" className={`absolute inset-y-0 left-0 w-1.5 ${ZONE_LINE[i]}`} />
                  <span className="block font-semibold text-brand-navy">{z.name} ({z.postcodeLabel})</span>
                  <span className="mt-1 block text-sm text-slate-600">{z.keyAreas}</span>
                  <span className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-brand-blue">Browse Zone {z.number}<ArrowRight className="h-4 w-4" aria-hidden="true" /></span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>
    ),
    "home-how": (
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        {head("home-how")}
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <StepList title="For Visitors" steps={VISITOR_STEPS} />
          <StepList title="For Business Owners" steps={OWNER_STEPS} />
        </div>
      </section>
    ),
    "home-market": (
      <section className="bg-slate-50 px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-6xl">
          {head("home-market")}
          <div className="mt-6">
            <Tabs
              label="Marketplace posts"
              tabs={[
                { label: "Recent Items", panel: <MarketRow items={items(recent)} /> },
                { label: "Give Away (Free)", panel: <MarketRow items={items(free)} /> },
                { label: "B2B Equipment", panel: <MarketRow items={items(b2b)} /> },
              ]}
            />
          </div>
          <div className="mt-8 text-center">
            <a href={SITES.market.origin} className="press inline-flex min-h-12 items-center gap-2 rounded-md border-2 border-brand-blue bg-white px-6 font-semibold text-brand-blue hover:bg-brand-blue hover:text-white">
              View on Market
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>
    ),
    "home-owner": (
      <section className="on-dark bg-brand-navy px-4 py-16 text-white sm:px-6">
        <div className="mx-auto max-w-5xl text-center">
          <h2 className="mx-auto max-w-3xl text-2xl font-semibold tracking-tight sm:text-3xl">{text("home-owner", "title")}</h2>
          <p className="mt-3 text-lg text-slate-200">{text("home-owner", "body")}</p>
          <ul role="list" className="mt-8 grid gap-6 text-left md:grid-cols-3">
            {OWNER_BENEFITS.map((b) => (
              <li key={b.title} className="flex gap-3">
                <b.icon className="mt-0.5 h-6 w-6 shrink-0 text-teal-300" aria-hidden="true" />
                <span>
                  <span className="block font-semibold">{b.title}</span>
                  <span className="mt-1 block text-sm text-slate-200">{b.text}</span>
                </span>
              </li>
            ))}
          </ul>
          <Link href="/submit" className="press mt-8 inline-flex min-h-12 items-center gap-2 rounded-md bg-white px-6 font-semibold text-brand-navy hover:bg-slate-100">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Register Your Business Free
          </Link>
        </div>
      </section>
    ),
    "home-faq": (
      <section className="bg-slate-50 px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-3xl">
          {head("home-faq")}
          <div className="mt-8 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
            {HOME_FAQ.map((item) => (
              <details key={item.question} className="group px-5">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 font-semibold text-brand-navy marker:content-none">
                  {item.question}
                  <ChevronDown className="h-5 w-5 shrink-0 text-brand-teal-dark transition-transform duration-200 ease-out group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
                </summary>
                <p className="pb-4 text-slate-600">{item.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    ),
  };

  return (
    <>
      <section className="border-b border-slate-100 bg-white px-4 py-12 text-center sm:px-6 sm:py-16">
        <div className="mx-auto max-w-4xl">
          <p className="inline-flex rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-900">{HERO.pill}</p>
          <BlurText as="h1" text={HERO.title} trigger="load" delay={50} className="mt-4 justify-center text-3xl font-semibold tracking-tight text-brand-navy sm:text-5xl" />
          <p className="mx-auto mt-5 max-w-3xl text-slate-600 sm:text-lg">{HERO.sub}</p>

          <form id="hero-search" action="/search" method="GET" role="search" className="mx-auto mt-8 rounded-2xl border border-slate-200 bg-white p-3 shadow-[0_8px_24px_-12px_rgba(12,46,66,0.25)]">
            <div className="flex flex-col gap-3 md:flex-row">
              <SuggestInput apiBase={apiBase} id="hero-q" label="What service are you looking for?" placeholder="What service are you looking for?" />
              <label htmlFor="hero-zone" className="sr-only">Select Zone</label>
              <ZoneSelect id="hero-zone" name="zone" className="min-h-12 rounded-md border border-slate-300 bg-white px-3 text-base text-slate-900 md:w-56" />
              <button type="submit" className="press inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-brand-blue px-6 text-base font-semibold text-white hover:bg-brand-navy">
                <Search className="h-4 w-4" aria-hidden="true" />
                Search
              </button>
            </div>
            <div className="mt-1 flex justify-center gap-6 text-sm font-semibold text-brand-blue">
              <Link href="/search?near=1" className="inline-flex min-h-12 items-center gap-1.5 hover:underline"><LocateFixed className="h-4 w-4" aria-hidden="true" />Near Me</Link>
              <Link href="/search?filters=1" className="inline-flex min-h-12 items-center gap-1.5 hover:underline"><SlidersHorizontal className="h-4 w-4" aria-hidden="true" />Advanced Filters</Link>
            </div>
          </form>

          <nav aria-label="Search by group" className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:justify-center sm:px-0">
            {PILLS.map((x) => <Link key={x.label} href={x.href} className={pill}>{x.label}</Link>)}
          </nav>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/categories" className="press inline-flex min-h-12 items-center gap-2 rounded-md border border-slate-300 px-5 font-semibold text-brand-navy hover:border-brand-blue"><BookOpen className="h-4 w-4" aria-hidden="true" />Browse Categories</Link>
            <Link href="/submit" className="press inline-flex min-h-12 items-center gap-2 rounded-md border border-slate-300 px-5 font-semibold text-brand-navy hover:border-brand-blue"><Plus className="h-4 w-4" aria-hidden="true" />Add Business Free</Link>
            <a href={SITES.card.origin} className="press inline-flex min-h-12 items-center gap-2 rounded-md border border-slate-300 px-5 font-semibold text-brand-navy hover:border-brand-blue"><Ticket className="h-4 w-4" aria-hidden="true" />Get Privilege Pass</a>
          </div>

          <ul role="list" className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm font-medium text-slate-700">
            {TRUST_TAGS.map((t) => (
              <li key={t} className="inline-flex items-center gap-1.5">
                <Check className="h-4 w-4 text-green-700" aria-hidden="true" />
                {t}
              </li>
            ))}
          </ul>
          <p className="mx-auto mt-6 max-w-2xl text-sm text-slate-600"><strong className="font-semibold text-brand-navy">{HERO.account}</strong> {HERO.accountText}</p>
        </div>
      </section>
      <StickySearch watch="hero-search" />
      <ActivityBar apiBase={apiBase} />
      <InstallBanner text="Add BSD Wales to Home Screen for Offline Access" />

      {config.homeOrder.filter(shown).map((k) => (
        <Fragment key={k}>{blocks[k]}</Fragment>
      ))}
    </>
  );
}
