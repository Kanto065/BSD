"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { MapPin } from "lucide-react";
import type { Pin } from "@/lib/near-api";

const MapView = dynamic(() => import("@/components/search/MapView"), { ssr: false, loading: () => <p role="status" className="text-sm text-slate-600">Loading map...</p> });

/** A map of given pins. `ask` keeps it behind a button, so no map code or tiles load until someone wants them. */
export default function PinsMap({ pins, label, ask = "", linkBase = null }: { pins: Pin[]; label: string; ask?: string; linkBase?: string | null }) {
  const [open, setOpen] = useState(!ask);
  if (!open) return <button type="button" onClick={() => setOpen(true)} className="press inline-flex min-h-12 items-center gap-2 rounded-full border border-slate-300 bg-white px-5 text-sm font-semibold text-bc-shell hover:border-bc-bar"><MapPin className="h-4 w-4" aria-hidden="true" />{ask}</button>;
  return <MapView pins={pins} point={null} label={label} linkBase={linkBase} />;
}
