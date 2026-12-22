"use client";

import { Children, useRef, useState } from "react";

/** Cards to swipe through on a phone, with dots that follow along. A normal grid from sm up. */
export default function SnapRow({ children, columns }: { children: React.ReactNode; columns: string }) {
  const items = Children.toArray(children);
  const row = useRef<HTMLUListElement>(null);
  const [at, setAt] = useState(0);
  return (
    <div>
      <ul
        ref={row}
        role="list"
        onScroll={(e) => {
          const el = e.currentTarget;
          const max = el.scrollWidth - el.clientWidth;
          setAt(max > 0 ? Math.round((el.scrollLeft / max) * (items.length - 1)) : 0);
        }}
        className={`-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:overflow-visible sm:px-0 ${columns}`}
      >
        {items.map((c, i) => <li key={i} className="flex w-[85%] shrink-0 snap-center sm:w-auto [&>*]:w-full">{c}</li>)}
      </ul>
      {items.length > 1 && (
        <div aria-hidden="true" className="mt-3 flex justify-center gap-2 sm:hidden">
          {items.map((_, i) => <span key={i} className={`h-2 rounded-full transition-[width] duration-200 ${i === at ? "w-6 bg-brand-blue" : "w-2 bg-slate-300"}`} />)}
        </div>
      )}
    </div>
  );
}
