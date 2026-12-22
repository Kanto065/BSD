"use client";

import { useId, useState } from "react";

/** Small tab set. Arrow keys move between tabs, the panels come ready made from the server. */
export default function Tabs({ label, tabs }: { label: string; tabs: { label: string; panel: React.ReactNode }[] }) {
  const id = useId();
  const [on, setOn] = useState(0);
  return (
    <div>
      <div role="tablist" aria-label={label} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:justify-center sm:px-0">
        {tabs.map((t, i) => (
          <button
            key={t.label}
            type="button"
            role="tab"
            id={`${id}-t${i}`}
            aria-selected={on === i}
            aria-controls={`${id}-p${i}`}
            tabIndex={on === i ? 0 : -1}
            onClick={() => setOn(i)}
            onKeyDown={(e) => {
              const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
              if (!step) return;
              const next = (i + step + tabs.length) % tabs.length;
              setOn(next);
              document.getElementById(`${id}-t${next}`)?.focus();
            }}
            className={`min-h-12 shrink-0 rounded-full px-5 text-sm font-semibold ${on === i ? "bg-brand-navy text-white" : "border border-slate-300 bg-white text-brand-navy hover:border-brand-blue"}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tabs.map((t, i) => (
        <div key={t.label} role="tabpanel" id={`${id}-p${i}`} aria-labelledby={`${id}-t${i}`} hidden={on !== i} className="mt-6">
          {t.panel}
        </div>
      ))}
    </div>
  );
}
