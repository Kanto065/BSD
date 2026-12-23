"use client";

import { Children, useEffect, useRef, useState } from "react";

/**
 * Horizontal swipe row with dots on a phone, a grid from sm up (`cols` sets its columns). The children are <li> elements.
 * `auto` moves one card on every 5 seconds until the visitor touches or focuses the row, never with reduced motion.
 */
export default function Swipe({ children, cols = "sm:grid-cols-2 lg:grid-cols-4", auto = false }: { children: React.ReactNode; cols?: string; auto?: boolean }) {
  const row = useRef<HTMLUListElement>(null);
  const [at, setAt] = useState(0);
  const n = Children.count(children);
  useEffect(() => {
    const el = row.current;
    if (!auto || n < 2 || !el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => {
      const room = el.scrollWidth - el.clientWidth;
      if (room <= 0) return; // a grid on a wide screen
      el.scrollTo({ left: el.scrollLeft >= room - 4 ? 0 : el.scrollLeft + room / (n - 1), behavior: "smooth" });
    }, 5000);
    const stop = () => clearInterval(t);
    el.addEventListener("pointerdown", stop);
    el.addEventListener("focusin", stop);
    return () => { stop(); el.removeEventListener("pointerdown", stop); el.removeEventListener("focusin", stop); };
  }, [auto, n]);
  return (
    <>
      <ul
        ref={row}
        role="list"
        onScroll={(e) => {
          const el = e.currentTarget;
          const room = el.scrollWidth - el.clientWidth;
          if (room > 0) setAt(Math.round((el.scrollLeft / room) * (n - 1)));
        }}
        className={`-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] *:w-[80%] *:shrink-0 *:snap-start sm:mx-0 sm:grid sm:overflow-visible sm:px-0 sm:*:w-auto ${cols}`}
      >
        {children}
      </ul>
      {n > 1 && (
        <div aria-hidden="true" className="mt-2 flex justify-center gap-1.5 sm:hidden">
          {Array.from({ length: n }, (_, i) => <span key={i} className={`size-2 rounded-full ${i === at ? "bg-top-bar" : "bg-slate-300"}`} />)}
        </div>
      )}
    </>
  );
}
