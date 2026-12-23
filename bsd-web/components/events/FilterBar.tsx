import Link from "next/link";
import { AMENITIES, COPY, filterQuery, type Filters } from "@/lib/events";

// Search, chips and the filters sheet. Plain links and GET forms, so it works without JavaScript and the address always
// shows the current filters. The sheet is a <details> that opens as a bottom sheet on phones.

const chip = (on: boolean) =>
  `press inline-flex min-h-12 items-center rounded-full px-4 text-sm font-semibold ${on ? "bg-top-bar text-white" : "bg-white text-slate-800 ring-1 ring-slate-300 hover:bg-slate-50"}`;

const CHIPS = [
  { key: "week", label: "This Week" },
  { key: "month", label: "This Month" },
  { key: "free", label: "Free Events" },
  { key: "ticketed", label: "Ticketed" },
];

function Hidden({ f, skip }: { f: Filters; skip: string[] }) {
  const pairs: [string, string | undefined][] = [
    ["q", f.q], ["category", f.category], ["chip", f.chip], ["near", f.near], ["amenities", f.amenities?.join(",")], ["view", f.view === "grid" ? undefined : f.view],
  ];
  return <>{pairs.filter(([k, v]) => v && !skip.includes(k)).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}</>;
}

export default function FilterBar({ f }: { f: Filters }) {
  const keep = { ...f, page: 1 };
  const any = f.category || f.chip || f.near || f.q || f.amenities?.length;
  return (
    <div className="space-y-3">
      <form action="/events#feed" method="get" role="search" className="flex gap-2">
        <Hidden f={f} skip={["q"]} />
        <label className="min-w-0 flex-1">
          <span className="sr-only">Search events</span>
          <input name="q" defaultValue={f.q ?? ""} placeholder={COPY.searchPlaceholder} className="min-h-12 w-full rounded-full border border-slate-300 bg-white px-5 text-base" />
        </label>
        <button type="submit" className="press min-h-12 rounded-full bg-navy-shell px-6 text-sm font-semibold text-white">Search</button>
      </form>
      <div className="flex flex-wrap items-center gap-2">
        <details className="relative">
          <summary className={`${chip(!!f.near)} cursor-pointer list-none`}>Near Me{f.near ? `: ${f.near}` : ""}</summary>
          <form action="/events#feed" method="get" className="absolute left-0 z-20 mt-2 flex w-72 gap-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-lg">
            <Hidden f={f} skip={["near"]} />
            <label className="min-w-0 flex-1 text-xs font-semibold text-slate-700">
              Your postcode area, for example SA1
              <input name="near" defaultValue={f.near ?? ""} maxLength={4} pattern="[A-Za-z]{1,2}[0-9][A-Za-z0-9]?" required className="mt-1 min-h-12 w-full rounded-lg border border-slate-300 px-3 text-base uppercase" />
            </label>
            <button type="submit" className="press mt-5 min-h-12 rounded-full bg-top-bar px-4 text-sm font-semibold text-white">Go</button>
          </form>
        </details>
        {CHIPS.map((c) => (
          <Link key={c.key} href={`/events${filterQuery({ ...keep, chip: f.chip === c.key ? undefined : c.key })}#feed`} aria-current={f.chip === c.key ? "true" : undefined} className={chip(f.chip === c.key)}>
            {c.label}
          </Link>
        ))}
        <details>
          <summary className={`${chip(!!f.amenities?.length)} cursor-pointer list-none`}>More Filters</summary>
          <div className="fixed inset-x-0 bottom-0 z-40 max-h-[80dvh] overflow-y-auto rounded-t-3xl border-t border-slate-200 bg-white p-5 shadow-2xl sm:absolute sm:inset-x-auto sm:bottom-auto sm:mt-2 sm:w-96 sm:rounded-2xl sm:border">
            <form action="/events#feed" method="get" className="space-y-4">
              <Hidden f={f} skip={["amenities"]} />
              <p className="font-heading text-base font-bold text-navy-shell">Event Amenities</p>
              <fieldset className="grid grid-cols-2 gap-2">
                <legend className="sr-only">Amenities</legend>
                {AMENITIES.map((a) => (
                  <label key={a.key} className="flex min-h-12 items-center gap-2 rounded-xl border border-slate-200 px-3 text-sm font-medium text-slate-800">
                    <input type="checkbox" name="amenities" value={a.key} defaultChecked={f.amenities?.includes(a.key)} className="h-5 w-5" />
                    {a.label}
                  </label>
                ))}
              </fieldset>
              <div className="flex gap-2">
                <button type="submit" className="press min-h-12 flex-1 rounded-full bg-top-bar px-5 text-sm font-semibold text-white">Show events</button>
                {Boolean(f.amenities?.length) && (
                  <Link href={`/events${filterQuery({ ...keep, amenities: [] })}#feed`} className="press inline-flex min-h-12 items-center rounded-full px-5 text-sm font-semibold text-slate-800 ring-1 ring-slate-300">Clear</Link>
                )}
              </div>
            </form>
          </div>
        </details>
        <span className="flex flex-wrap gap-1 sm:ml-auto" role="group" aria-label="Layout">
          <Link href={`/events${filterQuery({ ...keep, view: "grid" })}#feed`} aria-current={!f.view || f.view === "grid" ? "true" : undefined} className={chip(!f.view || f.view === "grid")}>Grid View</Link>
          <Link href={`/events${filterQuery({ ...keep, view: "list" })}#feed`} aria-current={f.view === "list" ? "true" : undefined} className={chip(f.view === "list")}>List View</Link>
          <Link href={`/events${filterQuery({ ...keep, view: "map" })}#feed`} aria-current={f.view === "map" ? "true" : undefined} className={chip(f.view === "map")}>Map View</Link>
        </span>
      </div>
      {!!any && (
        <Link href={`/events${filterQuery({ view: f.view })}#feed`} className="press inline-flex min-h-12 items-center text-sm font-semibold text-top-bar underline">Clear all</Link>
      )}
    </div>
  );
}
