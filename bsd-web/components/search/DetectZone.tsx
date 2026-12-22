"use client";

import { useState } from "react";
import { LocateFixed } from "lucide-react";
import { nearestDistrict } from "@/lib/near-api";

// Detect My Zone: the browser works out the closest postcode district and fills the filter with it. The position itself
// is never sent or stored. With `field="from"` it fills the hidden Near Me field instead, and the form's miles select applies.
export default function DetectZone({ field: name = "district", label = "Detect My Zone" }: { field?: string; label?: string }) {
  const [note, setNote] = useState("");
  return (
    <div>
      <button
        type="button"
        className="press inline-flex min-h-12 items-center gap-2 rounded-md border border-slate-300 bg-white px-4 text-sm font-semibold text-brand-navy hover:border-brand-blue"
        onClick={(e) => {
          const form = e.currentTarget.form;
          const failed = () => setNote("Location access disabled. Select your postcode zone (e.g. SA1, SA2, SA11)...");
          if (!navigator.geolocation) return failed();
          setNote("Finding your area...");
          navigator.geolocation.getCurrentPosition(
            (p) => {
              const field = form?.elements.namedItem(name);
              if (!(field instanceof HTMLSelectElement || field instanceof HTMLInputElement)) return;
              field.value = nearestDistrict({ lat: p.coords.latitude, lng: p.coords.longitude });
              setNote(`Set to ${field.value}.`);
              form?.requestSubmit();
            },
            failed,
            { enableHighAccuracy: false, timeout: 10000 },
          );
        }}
      >
        <LocateFixed className="h-4 w-4" aria-hidden="true" />
        {label}
      </button>
      <p role="status" className="mt-1 text-sm text-slate-700 empty:hidden">{note}</p>
    </div>
  );
}
