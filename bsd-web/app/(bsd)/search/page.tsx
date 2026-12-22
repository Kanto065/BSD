import type { Metadata } from "next";
import Link from "next/link";
import { ChevronDown, ChevronLeft, ChevronRight, Plus, Search } from "lucide-react";
import Crumbs from "@/components/Crumbs";
import { ListingGrid } from "@/components/BusinessCard";
import { publicApiBase, searchListings } from "@/lib/api";
import DetectZone from "@/components/search/DetectZone";
import NearMePanel from "@/components/search/NearMePanel";
import SuggestInput from "@/components/search/SuggestInput";
import { ZONES } from "@/lib/content";
import { LANGUAGE_OPTIONS } from "@/lib/directory-actions";
import { OFFER_OPTIONS, PAYMENT_OPTIONS, SORT_OPTIONS, areaName, broaden, countLine, readFilters, searchHref, type SearchFilters } from "@/lib/search-filters";
import { localitySlug } from "@/lib/slug";
import ZoneSelect from "@/components/ZoneSelect";
import SearchHint from "./SearchHint";
import { getCategories, listingCount, type Taxon } from "@/lib/taxonomy";

export const metadata: Metadata = {
  title: "Search the Directory",
  description: "Search Bangladeshi businesses, professionals and community services across SA1 to SA34 by keyword, zone and category.",
  alternates: { canonical: "/search" },
  // Search result pages are not useful in a search index.
  robots: { index: false, follow: true },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const select = "mt-1 min-h-12 w-full rounded-md border border-slate-300 bg-white px-3 text-base text-slate-900 focus:border-brand-blue focus:outline-none";
const label = "block text-sm font-semibold text-brand-navy";
const chip = (on: boolean) => `press inline-flex min-h-12 shrink-0 items-center rounded-full border px-4 text-sm font-semibold ${on ? "border-brand-navy bg-brand-navy text-white" : "border-slate-300 bg-white text-brand-navy hover:border-brand-blue"}`;

function Pick({ name, text, value, all, options }: { name: string; text: string; value: string; all: string; options: readonly { value: string; label: string }[] }) {
  return (
    <div>
      <label htmlFor={name} className={label}>{text}</label>
      <select id={name} name={name} defaultValue={value} className={select}>
        <option value="">{all}</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}
const same = (list: readonly string[]) => list.map((v) => ({ value: v, label: v }));

// Keyword, zone and category filter the real listings through the public API. The matching categories below are
// a quick way in and come from the static category list. Search text is never stored: the API call is not cached
// and the API strips query strings from its request logs.
export default async function SearchPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const asked = readFilters(sp);
  const categories = await getCategories();
  const category = categories.find((c) => c.slug === asked.category);
  const f: SearchFilters = { ...asked, category: category?.slug ?? "" };
  const { q } = f;
  const pageNumber = Math.min(1000, Math.max(1, Number.parseInt(String(sp.page ?? ""), 10) || 1));
  const needle = q.toLowerCase();

  // Nothing in the chosen area: widen it one step at a time (postcode, zone, everywhere) and say so.
  let used = f;
  let listings = await searchListings(f, pageNumber);
  while (listings.ok && listings.data.total === 0) {
    const wider = broaden(used);
    if (!wider) break;
    used = wider;
    listings = await searchListings(used, 1);
  }
  const pageData = listings.ok ? listings.data : null;
  const pageHref = (n: number) => searchHref(used, n);
  const toggle = (patch: Partial<SearchFilters>) => searchHref({ ...f, ...patch });

  const pool = category ? [category] : categories;
  const matches = needle
    ? pool
        .map((c) => {
          const nameHit = c.name.toLowerCase().includes(needle);
          const subs = c.subcategories.map((s) => s.name).filter((s) => s.toLowerCase().includes(needle));
          return nameHit || subs.length > 0 ? { category: c, subs: nameHit ? [] : subs } : null;
        })
        .filter((m): m is { category: Taxon; subs: string[] } => m !== null)
    : pool.map((c) => ({ category: c, subs: [] as string[] }));

  const hasFilter = Object.entries(f).some(([k, v]) => v && k !== "sort");
  const advanced = Boolean(sp.filters || f.district || f.locality || f.lang || f.payment || f.offer);
  const crumbs = [{ label: "Home", href: "/" }, { label: "Categories", href: "/categories" }, ...(category ? [{ label: category.name, href: `/categories/${category.slug}` }] : []), { label: "Search" }];

  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
      <Crumbs items={crumbs} />
      <h1 className="mt-2 text-3xl font-bold text-brand-navy">Search the Directory</h1>

      <form action="/search" method="GET" role="search" className="mt-6 space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
        <SuggestInput apiBase={publicApiBase()} id="q" label="What service are you looking for?" placeholder="What service are you looking for?" defaultValue={q} />
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="zone" className={label}>Zone</label>
            <ZoneSelect id="zone" name="zone" defaultValue={f.zone} className={select} />
          </div>
          <Pick name="category" text="Category" value={f.category} all="All categories" options={categories.map((c) => ({ value: c.slug, label: c.name }))} />
        </div>
        <details open={advanced} className="group">
          <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 text-sm font-semibold text-brand-blue">
            Advanced Filters
            <ChevronDown className="h-4 w-4 group-open:rotate-180 motion-safe:transition-transform" aria-hidden="true" />
          </summary>
          <div className="grid gap-3 pb-2 sm:grid-cols-2 lg:grid-cols-3">
            <Pick name="district" text="Postcode sector" value={f.district} all="Any postcode" options={same(ZONES.flatMap((z) => z.districts))} />
            <Pick name="locality" text="Area" value={f.locality} all="Any area" options={ZONES.flatMap((z) => z.localities).map((l) => ({ value: localitySlug(l), label: l }))} />
            <Pick name="offer" text="Privilege Pass" value={f.offer} all="With or without an offer" options={OFFER_OPTIONS} />
            <Pick name="lang" text="Language" value={f.lang} all="Any language" options={same(LANGUAGE_OPTIONS)} />
            <Pick name="payment" text="Payment method" value={f.payment} all="Any payment method" options={same(PAYMENT_OPTIONS)} />
            <div className="self-end"><DetectZone /></div>
          </div>
        </details>
        <Pick name="sort" text="Sort" value={f.sort} all={SORT_OPTIONS[0].label} options={SORT_OPTIONS.slice(1)} />
        {f.open && <input type="hidden" name="open" value="1" />}
        {f.verified && <input type="hidden" name="verified" value="1" />}
        <button type="submit" className="press inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-brand-blue px-6 text-base font-semibold text-white hover:bg-brand-navy sm:w-auto">
          <Search className="h-4 w-4" aria-hidden="true" />
          Search Directory
        </button>
      </form>

      <nav aria-label="Quick filters" className="mt-4 flex flex-wrap gap-2">
        <Link href={toggle({ open: f.open ? "" : "1" })} aria-current={f.open ? "true" : undefined} className={chip(!!f.open)}>Open Now</Link>
        <Link href={toggle({ verified: f.verified ? "" : "1" })} aria-current={f.verified ? "true" : undefined} className={chip(!!f.verified)}>Trust Badge</Link>
        <Link href={toggle({ offer: f.offer === "1" ? "" : "1" })} aria-current={f.offer === "1" ? "true" : undefined} className={chip(f.offer === "1")}>Privilege Offers</Link>
      </nav>

      {/* Client only: renders after hydration, so the server HTML (and the copy snapshot) is unchanged. */}
      <NearMePanel apiBase={publicApiBase()} filters={{ q, category: category?.slug, zone: f.zone || undefined, offer: f.offer || undefined }} auto={sp.near === "1"} />

      <section className="mt-10">
        <h2 className="text-lg font-semibold text-brand-navy">{pageData && pageData.total > 0 ? countLine(pageData.total, used) : "Businesses"}</h2>
        {pageData && pageData.total > 0 && used !== f && (
          <p role="status" className="mt-1 text-slate-700">Nothing matches in {areaName(f)} yet, so this shows a wider area.</p>
        )}
        {/* CLIENT-REVIEW: no copy was supplied for the search results page. */}
        {pageData && pageData.total > 0 && <SearchHint expandedFrom={pageData.expandedFrom} />}
        <div className="mt-3">
          <ListingGrid
            result={listings}
            empty={
              <>
                {hasFilter
                  ? "No business listings match your search yet. Try a broader word, or one of the categories below."
                  : "No business listings are available yet. Listings appear here once businesses have been submitted and approved."}
                <div className="mt-4">
                  <Link
                    href="/submit"
                    className="inline-flex min-h-12 items-center gap-2 rounded-md bg-green-700 px-5 text-sm font-semibold text-white hover:bg-green-800"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Add Business Free
                  </Link>
                </div>
              </>
            }
          />
        </div>
        {pageData && pageData.totalPages > 1 && (
          <nav aria-label="Pagination" className="mt-6 flex items-center justify-between text-sm">
            {pageData.page > 1 ? (
              <Link href={pageHref(pageData.page - 1)} className="inline-flex items-center gap-1 font-semibold text-brand-teal-dark hover:underline">
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Previous
              </Link>
            ) : (
              <span />
            )}
            <span className="text-slate-500">
              Page {pageData.page} of {pageData.totalPages}
            </span>
            {pageData.page < pageData.totalPages ? (
              <Link href={pageHref(pageData.page + 1)} className="inline-flex items-center gap-1 font-semibold text-brand-teal-dark hover:underline">
                Next
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : (
              <span />
            )}
          </nav>
        )}
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-semibold text-brand-navy">{needle && matches.length > 0 ? "Matching categories" : "Browse by category"}</h2>
        {matches.length === 0 && <p className="mt-3 text-slate-600">No category is called &quot;{q}&quot;. These are all the categories.</p>}
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(matches.length ? matches : categories.map((c) => ({ category: c, subs: [] as string[] }))).map(({ category: c, subs }) => (
            <Link key={c.slug} href={`/categories/${c.slug}`} className="card-lift rounded-2xl border border-slate-200 p-4">
              <c.icon className="h-6 w-6 text-brand-teal" aria-hidden="true" />
              <span className="mt-2 block font-semibold text-brand-navy">{c.name}</span>
              {listingCount(c.count) && <span className="block text-sm text-slate-600">{listingCount(c.count)}</span>}
              {subs.length > 0 && <span className="mt-1 block text-sm text-slate-600">{subs.join(", ")}</span>}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
