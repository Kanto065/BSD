import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLink } from "@/components/ArrowLink";
import Crumbs from "@/components/Crumbs";
import { SORT_OPTIONS, countLine, readFilters } from "@/lib/search-filters";
import { ListingGrid } from "@/components/BusinessCard";
import NearMePanel from "@/components/search/NearMePanel";
import { listingsForCategory, publicApiBase, type ApiResult, type Page, type PublicListItem } from "@/lib/api";
import { SITE_URL } from "@/lib/content";
import { getCategories } from "@/lib/taxonomy";

// Rendered on every visit with fresh data from the API, so a listing approved, edited or removed in the admin panel
// shows up straight away (no cached copy on the server or in the browser).
export const dynamic = "force-dynamic";

const findCategory = async (slug: string) => (await getCategories()).find((c) => c.slug === slug);

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const category = await findCategory(slug);
  if (!category) return {};
  const description =
    category.subcategories.length > 0
      ? `${category.name} businesses and services across South West Wales: ${category.subcategories.map((s) => s.name).join(", ")}.`
      : `${category.name} businesses and services across South West Wales.`;
  return {
    title: category.name,
    description,
    alternates: { canonical: `/categories/${category.slug}` },
    openGraph: { title: category.name, description, url: `${SITE_URL}/categories/${category.slug}` },
  };
}

export default async function CategoryDetailPage({ params }: { params: Params }) {
  const { slug } = await params;
  const category = await findCategory(slug);
  if (!category) notFound();

  const listings = await listingsForCategory(category.slug);
  const page = listings.ok ? listings.data.businesses : null;
  const result: ApiResult<Page<PublicListItem>> = page ? { ok: true, data: page } : (listings as ApiResult<Page<PublicListItem>>);

  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
      <Crumbs items={[{ label: "Home", href: "/" }, { label: "Categories", href: "/categories" }, { label: category.name }]} />
      <h1 className="mt-2 flex items-center gap-3 text-3xl font-bold text-brand-navy">
        <category.icon className="h-8 w-8 shrink-0 text-brand-teal" aria-hidden="true" />
        <span>{category.name} in South Wales</span>
      </h1>

      {category.subcategories.length > 0 && (
        <div className="mt-6 flex flex-wrap gap-2">
          {category.subcategories.map((sub) => (
            <Link key={sub.slug} href={`/search?category=${category.slug}&q=${encodeURIComponent(sub.name)}`} className="press inline-flex min-h-12 items-center rounded-full border border-slate-300 px-4 text-sm font-medium text-brand-navy hover:border-brand-blue">
              {sub.name}
            </Link>
          ))}
        </div>
      )}

      <NearMePanel apiBase={publicApiBase()} filters={{ category: category.slug }} />

      <div className="mt-10">
        {page && page.total > 0 && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
            <h2 className="text-lg font-semibold text-brand-navy">{countLine(page.total, readFilters({}))}</h2>
            <nav aria-label="Sort" className="flex flex-wrap gap-x-5 text-sm font-semibold text-brand-blue">
              {SORT_OPTIONS.slice(1).map((s) => (
                <Link key={s.value} href={`/search?category=${category.slug}&sort=${s.value}`} className="inline-flex min-h-12 items-center hover:underline">{s.label}</Link>
              ))}
            </nav>
          </div>
        )}
        <ListingGrid
          result={result}
          empty={<>Listings in this category will appear here once businesses are submitted and approved.</>}
        />
      </div>
      {page && page.total > page.items.length && (
        <div className="mt-6 text-center">
          <ArrowLink href={`/search?category=${category.slug}`} className="justify-center">
            View all {page.total} listings in this category
          </ArrowLink>
        </div>
      )}

      <div className="mt-8 text-center">
        <Link href="/submit" className="inline-block rounded-md bg-green-700 px-6 py-3 font-semibold text-white hover:bg-green-800">
          Submit Your Business
        </Link>
      </div>
    </div>
  );
}
