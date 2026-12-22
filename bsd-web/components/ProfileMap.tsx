"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { MapPin } from "lucide-react";
import { pinsPath, type Pin, type PinCollection } from "@/lib/near-api";

const MapView = dynamic(() => import("@/components/search/MapView"), { ssr: false, loading: () => <p role="status" className="text-sm text-slate-600">Loading map...</p> });

/** The map of one public address. Loaded on a tap, so no map code or tiles are fetched before that. */
export default function ProfileMap({ apiBase, slug, category }: { apiBase: string; slug: string; category: string }) {
  const [pins, setPins] = useState<Pin[] | null>(null);
  const [note, setNote] = useState("");
  if (pins) return <div className="mt-3 [&>div]:h-64 [&>div]:min-h-0"><MapView pins={pins} point={null} /></div>;
  return (
    <>
      <button
        type="button"
        className="press mt-3 inline-flex min-h-12 items-center gap-2 rounded-md border border-slate-300 px-4 text-sm font-semibold text-brand-navy hover:border-brand-blue"
        onClick={() => {
          setNote("Loading map...");
          fetch(`${apiBase}/${pinsPath({ category })}`)
            .then((r) => (r.ok ? (r.json() as Promise<PinCollection>) : Promise.reject(new Error("pins"))))
            .then((d) => {
              const mine = d.features.filter((f) => f.properties.slug === slug);
              if (mine.length) setPins(mine);
              else setNote("This address has no map location yet.");
            })
            .catch(() => setNote("The map could not load. Please try again."));
        }}
      >
        <MapPin className="h-4 w-4" aria-hidden="true" />
        Show map
      </button>
      <p role="status" className="mt-1 text-sm text-slate-600 empty:hidden">{note}</p>
    </>
  );
}
