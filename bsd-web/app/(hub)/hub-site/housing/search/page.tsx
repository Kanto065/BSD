import type { Metadata } from "next";
import Link from "next/link";
import SearchForm from "@/components/housing/SearchForm";
import { ListingGrid } from "@/components/housing/ListingCard";
import Pager from "@/components/market/Pager";
import { SEARCH_PILLS, housingList, searchHref } from "@/lib/housing-api";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Search Housing | BayConnect" };

type SP = Record<string, string | string[] | undefined>;
const KEYS = ["q", "zone", "district", "kind", "tenure", "bills", "taxExempt", "verified", "femaleOnly", "accessible", "epc", "minRent", "maxRent", "sort", "view"] as const;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;

export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const f: Record<string, string | undefined> = Object.fromEntries(KEYS.map((k) => [k, one(sp[k])]));
  const page = Math.max(1, Math.min(1000, parseInt(one(sp.page) ?? "1", 10) || 1));
  const { view, ...api } = f;
  const res = await housingList({ ...api, page: String(page) });
  const href = (p: number) => searchHref({ ...f, page: p > 1 ? String(p) : undefined });
  return (
    <main className="mx-auto w-full max-w-5xl space-y-5 px-4 py-8 sm:px-6">
      <h1 className="font-heading text-3xl font-bold text-navy-shell">Search Housing</h1>
      <SearchForm values={f} />
      <ul role="list" className="flex gap-2 overflow-x-auto pb-1">
        {SEARCH_PILLS.map((p) => <li key={p.label}><Link href={searchHref(p.params)} className="inline-flex min-h-12 shrink-0 items-center rounded-full border border-slate-300 bg-white px-4 text-sm font-semibold text-navy-shell">{p.label}</Link></li>)}
      </ul>
      {res.ok ? (
        <>
          <p role="status" className="text-sm font-semibold text-slate-800">{res.data.total} {res.data.total === 1 ? "listing" : "listings"} found</p>
          {res.data.items.length ? <ListingGrid items={res.data.items} list={view === "list"} /> : <p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-slate-700">No listings match. Try fewer filters.</p>}
          <Pager page={res.data.page} pageSize={res.data.pageSize} total={res.data.total} href={href} />
        </>
      ) : <p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-slate-700">Listings could not be loaded. Please try again shortly.</p>}
    </main>
  );
}
