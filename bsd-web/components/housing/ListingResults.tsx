import Link from "next/link";
import { LayoutGrid, List, Map } from "lucide-react";
import { ListingGrid } from "@/components/housing/ListingCard";
import PinsMap from "@/components/search/PinsMap";
import { publicApiBase } from "@/lib/api";
import { districtLabel } from "@/lib/areas";
import { searchHref, type HousingItem } from "@/lib/housing-api";
import { pointFromPostcode, type Pin } from "@/lib/near-api";

const VIEWS = [{ key: "grid", label: "Grid", Icon: LayoutGrid }, { key: "list", label: "List", Icon: List }, { key: "map", label: "Map View", Icon: Map }] as const;

/** One pin per postcode sector, in the middle of the sector. The address of a home is never on the map. */
export function sectorPins(items: Pick<HousingItem, "postcodeDistrict">[]): Pin[] {
  const count = new globalThis.Map<string, number>();
  for (const i of items) count.set(i.postcodeDistrict, (count.get(i.postcodeDistrict) ?? 0) + 1);
  return [...count].flatMap(([d, n]) => {
    const p = pointFromPostcode(d);
    return p ? [{ geometry: { coordinates: [p.lng, p.lat] as [number, number] }, properties: { id: d, slug: d, name: districtLabel(d), categoryName: `${n} ${n === 1 ? "home" : "homes"}`, verificationStatus: "NEWLY_LISTED" } }] : [];
  });
}

/** Grid, List and Map View over the same results. The choice is in the address, so it survives a refresh. */
export default function ListingResults({ items, filters }: { items: HousingItem[]; filters: Record<string, string | undefined> }) {
  const view = VIEWS.find((v) => v.key === filters.view)?.key ?? "grid";
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Layout" className="inline-flex overflow-hidden rounded-lg border border-slate-300 bg-white">
          {VIEWS.map(({ key, label, Icon }) => (
            <Link key={key} href={searchHref({ ...filters, view: key === "grid" ? undefined : key })} aria-current={view === key ? "true" : undefined} className={`inline-flex min-h-12 items-center gap-2 px-3 text-sm font-semibold sm:px-4 ${view === key ? "bg-navy-shell text-white" : "text-navy-shell hover:bg-slate-50"}`}><Icon className="h-4 w-4" aria-hidden="true" />{label}</Link>
          ))}
        </nav>
        <p className="text-sm text-slate-700">Sort By: <span className="font-semibold">{{ rent_asc: "Rent: low to high", rent_desc: "Rent: high to low" }[filters.sort ?? ""] ?? "Newest First"}</span></p>
      </div>
      {view === "map" ? (
        <>
          <PinsMap pins={sectorPins(items)} label="Map of homes by postcode sector" linkBase="/housing/search?district=" />
          <p className="text-sm text-slate-700">Each pin is the middle of a postcode sector, not the address of a home.</p>
        </>
      ) : <ListingGrid items={items} list={view === "list"} apiBase={publicApiBase()} />}
    </div>
  );
}
