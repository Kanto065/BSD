import Link from "next/link";
import { zoneOfDistrict } from "@/lib/search-filters";

// SA1 to SA34 as a tile map: each postcode district is one tap target, placed roughly where it is on the real map.
// Column and row of each district. Drawn by hand because the real shapes are far too small to tap around Swansea.
const AT: [string, number, number][] = [
  ["SA19", 5, 1], ["SA20", 6, 1],
  ["SA34", 1, 2], ["SA33", 2, 2], ["SA31", 3, 2], ["SA32", 4, 2], ["SA18", 5, 2], ["SA9", 6, 2],
  ["SA17", 2, 3], ["SA14", 3, 3], ["SA6", 5, 3], ["SA8", 6, 3], ["SA10", 7, 3],
  ["SA16", 2, 4], ["SA15", 3, 4], ["SA4", 4, 4], ["SA5", 5, 4], ["SA7", 6, 4], ["SA11", 7, 4],
  ["SA3", 4, 5], ["SA2", 5, 5], ["SA1", 6, 5], ["SA12", 7, 5],
  ["SA13", 7, 6],
];
const TONE = { 1: "bg-teal-100 text-teal-950 hover:bg-teal-200", 2: "bg-sky-100 text-sky-950 hover:bg-sky-200", 3: "bg-amber-100 text-amber-950 hover:bg-amber-200" };

export default function DistrictMap() {
  return (
    <nav aria-label="Postcode map" className="mx-auto grid w-full max-w-lg grid-cols-7 gap-1">
      {AT.map(([d, col, row]) => (
        <Link key={d} href={`/search?district=${d}`} style={{ gridColumn: col, gridRow: row }} className={`press flex min-h-12 items-center justify-center rounded-lg text-xs font-semibold sm:text-sm tabular-nums ${TONE[zoneOfDistrict(d)!.number]}`}>
          {d}
        </Link>
      ))}
    </nav>
  );
}
