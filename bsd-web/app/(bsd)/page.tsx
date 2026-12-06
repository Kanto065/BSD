import { Fragment } from "react";
import Link from "next/link";
import { getSiteConfig } from "@/lib/site-config";
import { sectionText } from "@/lib/sections";
import type { Metadata } from "next";
import { ChevronDown, Check, MapPin, Plus, Search, ShieldCheck, Smartphone, Target } from "lucide-react";
import VerificationBadge from "@/components/VerificationBadge";
import { ArrowLink } from "@/components/ArrowLink";
import BusinessCard from "@/components/BusinessCard";
import { featured } from "@/lib/api";
import { HOME_FAQ, SITE_DESCRIPTION, ZONES } from "@/lib/content";
import ZoneSelect from "@/components/ZoneSelect";
import BlurText from "@/components/rb/BlurText";

// One soft colour per category tile (ink 700 on a 100 tile, AA) and one line per zone card.
const TILE = ["bg-teal-100 text-teal-700", "bg-amber-100 text-amber-700", "bg-rose-100 text-rose-700", "bg-sky-100 text-sky-700", "bg-violet-100 text-violet-700", "bg-orange-100 text-orange-700", "bg-emerald-100 text-emerald-700"];
const ZONE_LINE = ["bg-teal-400", "bg-sky-400", "bg-amber-400"];
import { HOMEPAGE_TILES, getCategories } from "@/lib/taxonomy";

// Rendered on every visit with fresh data from the API, so a listing approved, edited or removed in the admin panel
// shows up straight away (no cached copy on the server or in the browser).
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "BSD – Bangladeshi Business & Service Directory | Swansea Bay & South West Wales",
  description: SITE_DESCRIPTION,
  alternates: { canonical: "/" },
};

const TRUST_TAGS = ["100% Free Public Access", "Community Verified Listings", "Digital & Print Exposure", "UK GDPR Compliant"];

const OWNER_BENEFITS = [
  { icon: Target, title: "Targeted Reach", text: "Reach local customers looking for Bangladeshi businesses." },
  { icon: Smartphone, title: "Digital + Print", text: "Listed on bsd.wales & included in upcoming printed guides." },
  { icon: ShieldCheck, title: "Verified Trust", text: "Build instant credibility with our green verified badge." },
];

type Step = { label: string; href?: string };

// Links follow the Homepage Full Body doc. "View Verified Info" points at the coverage page (the doc's
// /coverage, which redirects to /coverage-area), where the verification summary lives.
const VISITOR_STEPS: Step[] = [
  { label: "Search Category / Zone", href: "/categories" },
  { label: "View Verified Info", href: "/coverage-area" },
  { label: "Connect Directly" },
];

const OWNER_STEPS: Step[] = [
  { label: "Submit Details Online", href: "/submit" },
  { label: "Volunteer Verification", href: "/verification-policy" },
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

export default async function HomePage() {
  const [featuredResult, categories, config] = await Promise.all([featured(8), getCategories(), getSiteConfig()]);
  const text = (key: string, field: "title" | "body") => sectionText(config, key, field);
  const popular = categories.slice(0, HOMEPAGE_TILES);
  const featuredItems = featuredResult.ok ? featuredResult.data.items : [];

  const blocks: Record<string, React.ReactNode> = {
    "home-categories": (
      <>
      {/* 1. Popular categories */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="text-center">
          <h2 className="text-2xl font-semibold tracking-tight text-brand-navy sm:text-3xl">{text("home-categories", "title")}</h2>
          <p className="mt-2 text-slate-600">{text("home-categories", "body")}</p>
        </div>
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
            </Link>
          ))}
        </div>
        <div className="mt-8 text-center">
          <Link
            href="/categories"
            className="press inline-flex items-center gap-2 rounded-md border-2 border-brand-blue px-6 py-3 font-semibold text-brand-blue hover:bg-brand-blue hover:text-white"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            View All 20+ Categories
          </Link>
        </div>
      </section>

      </>
    ),
    "home-zones": (
      <>
      {/* 2. Explore by regional zones */}
      <section className="bg-slate-50 px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="text-center">
            <h2 className="text-2xl font-semibold tracking-tight text-brand-navy sm:text-3xl">{text("home-zones", "title")}</h2>
            <p className="mt-2 text-slate-600">{text("home-zones", "body")}</p>
          </div>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {ZONES.map((z) => (
              <div key={z.slug} className="card-lift relative flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-6">
                <span aria-hidden="true" className={`absolute inset-x-0 top-0 h-1 ${ZONE_LINE[ZONES.indexOf(z) % ZONE_LINE.length]}`} />
                <h3 className="text-lg font-semibold text-brand-navy">
                  Zone {z.number}: {z.name}
                </h3>
                <p className="mt-3 text-sm text-slate-600">
                  <span className="font-semibold text-slate-800">Postcodes:</span> <span className="tabular-nums">{z.postcodeLabel}</span>
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  <span className="font-semibold text-slate-800">Key Areas:</span> {z.keyAreas}
                </p>
                <div className="mt-auto pt-5">
                  <Link
                    href={`/${z.slug}`}
                    className="press inline-flex w-full items-center justify-center rounded-md bg-brand-blue px-4 py-2 text-sm font-semibold text-white hover:bg-brand-navy"
                  >
                    Browse Zone {z.number}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      </>
    ),
    "home-featured": (
      <>
      {/* 3. Featured and verified (Community Verified listings only, empty until there is data) */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="text-center">
          <h2 className="text-2xl font-semibold tracking-tight text-brand-navy sm:text-3xl">{text("home-featured", "title")}</h2>
          {/* CLIENT-REVIEW: client copy, left as written. "{text("home-featured", "body")}"
              sits close to what the Legal Disclaimer disclaims. */}
          <p className="mt-2 text-slate-600">Hand-verified for operational quality & accuracy</p>
        </div>
        {featuredItems.length > 0 ? (
          <>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {featuredItems.map((b) => (
                <BusinessCard key={b.slug} business={b} />
              ))}
            </div>
            <div className="mt-8 flex flex-wrap justify-center gap-x-8 gap-y-2">
              <ArrowLink href="/search">Browse all listings</ArrowLink>
              <ArrowLink href="/verification-policy">How verification works</ArrowLink>
            </div>
          </>
        ) : (
          <div className="mx-auto mt-8 max-w-2xl rounded-xl border border-dashed border-slate-300 p-8 text-center">
            <VerificationBadge status="COMMUNITY_VERIFIED" />
            <p className="mt-4 text-slate-600">
              Businesses appear here once our field volunteers have completed their checks.
            </p>
            <ArrowLink href="/verification-policy" className="mt-4 justify-center text-sm">
              How verification works
            </ArrowLink>
          </div>
        )}
      </section>

      </>
    ),
    "home-owner": (
      <>
      {/* 4. Business owner */}
      <section className="on-dark bg-brand-navy px-4 py-16 text-white sm:px-6">
        <div className="mx-auto max-w-5xl text-center">
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">{text("home-owner", "title")}</h2>
          <p className="mt-2 text-slate-200">
            {text("home-owner", "body")}
          </p>
          <div className="mt-8 grid gap-6 text-left md:grid-cols-3">
            {OWNER_BENEFITS.map((b) => (
              <div key={b.title} className="rounded-2xl bg-white/10 p-6 ring-1 ring-inset ring-white/10">
                <b.icon className="h-7 w-7 text-brand-teal" aria-hidden="true" />
                <h3 className="mt-3 text-lg font-semibold">{b.title}</h3>
                <p className="mt-1 text-sm text-slate-200">{b.text}</p>
              </div>
            ))}
          </div>
          <Link
            href="/submit"
            className="press mt-8 inline-flex items-center gap-2 rounded-md bg-white px-6 py-3 font-semibold text-brand-navy shadow-sm hover:bg-slate-100"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Register Your Business Now (100% Free)
          </Link>
        </div>
      </section>

      </>
    ),
    "home-how": (
      <>
      {/* 5. How it works */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="text-center">
          <h2 className="text-2xl font-semibold tracking-tight text-brand-navy sm:text-3xl">{text("home-how", "title")}</h2>
          <p className="mt-2 text-slate-600">{text("home-how", "body")}</p>
        </div>
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <StepList title="For Visitors" steps={VISITOR_STEPS} />
          <StepList title="For Business Owners" steps={OWNER_STEPS} />
        </div>
      </section>

      </>
    ),
    "home-faq": (
      <>
      {/* 6. FAQ accordion */}
      <section className="bg-slate-50 px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-center text-2xl font-semibold tracking-tight text-brand-navy sm:text-3xl">{text("home-faq", "title")}</h2>
          <div className="mt-8 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(12,46,66,0.05)]">
            {HOME_FAQ.map((item) => (
              <details key={item.question} className="group px-5 py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-brand-navy marker:content-none">
                  {item.question}
                  <ChevronDown className="h-5 w-5 shrink-0 text-brand-teal-dark transition-transform duration-200 ease-out group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
                </summary>
                <p className="mt-3 text-slate-600">{item.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
      </>
    ),
  };

  return (
    <>
      {/* Hero: exact copy per "Exact Copy & Field Specifications" in the Homepage Header doc */}
      <section className="border-b border-slate-100 bg-white px-4 py-14 text-center sm:px-6 sm:py-20">
        <div className="mx-auto max-w-4xl">
          <span className="inline-block rounded-full bg-sky-100 px-4 py-1 text-sm font-semibold text-brand-blue">
            Swansea Bay & South West Wales Edition
          </span>
          <BlurText as="h1" text="Bangladeshi Business & Service Directory" trigger="load" delay={70} className="mt-6 justify-center text-4xl font-semibold tracking-tight text-brand-navy sm:text-5xl" />
          <p className="mx-auto mt-5 max-w-3xl text-lg text-slate-600">
            Connecting trusted local businesses, professionals, and community services across Swansea, Neath Port
            Talbot & Carmarthenshire (Postcodes SA1 to SA34).
          </p>

          <form
            action="/search"
            method="GET"
            role="search"
            className="mx-auto mt-8 flex max-w-4xl flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-[0_8px_24px_-12px_rgba(12,46,66,0.25)] md:flex-row"
          >
            <div className="relative flex-1">
              <label htmlFor="hero-q" className="sr-only">
                What service are you looking for?
              </label>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                id="hero-q"
                type="text"
                name="q"
                placeholder="Search restaurants, solicitors, trades, accountants..."
                className="w-full rounded-md border border-slate-300 py-3 pl-9 pr-3 text-base focus:border-brand-blue md:text-sm focus:outline-none"
              />
            </div>
            <div className="relative md:w-72">
              <label htmlFor="hero-zone" className="sr-only">
                Select Zone
              </label>
              <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <ZoneSelect
                id="hero-zone"
                name="zone"
                className="w-full rounded-md border border-slate-300 bg-white py-3 pl-9 pr-3 text-base focus:border-brand-blue md:text-sm focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="press inline-flex items-center justify-center gap-2 rounded-md bg-brand-blue px-6 py-3 text-sm font-semibold text-white hover:bg-brand-navy"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              Search Directory
            </button>
          </form>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:justify-center sm:gap-4">
            <Link
              href="/categories"
              className="press rounded-md border-2 text-center border-brand-blue px-6 py-3 font-semibold text-brand-blue hover:bg-brand-blue hover:text-white"
            >
              Browse Directory
            </Link>
            <Link
              href="/submit"
              className="press inline-flex items-center justify-center gap-2 rounded-md bg-green-700 px-6 py-3 font-semibold text-white hover:bg-green-800"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Business Free
            </Link>
          </div>

          <ul className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm font-medium text-slate-700">
            {TRUST_TAGS.map((t) => (
              <li key={t} className="inline-flex items-center gap-1.5">
                <Check className="h-4 w-4 text-green-700" aria-hidden="true" />
                {t}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {config.homeOrder.filter((k) => config.sections[k]?.visible !== false).map((k) => (
        <Fragment key={k}>{blocks[k]}</Fragment>
      ))}
    </>
  );
}
