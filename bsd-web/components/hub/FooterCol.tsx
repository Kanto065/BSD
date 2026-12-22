"use client";
import { useEffect, useRef } from "react";

// A footer column that folds on phones and stays open from md up.
export default function FooterCol({ title, children, tone = "dark" }: { title: string; children: React.ReactNode; tone?: "dark" | "light" }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const sync = () => { if (ref.current) ref.current.open = mq.matches; };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  return (
    <details ref={ref} className={`group border-b md:border-0 ${tone === "dark" ? "border-white/10" : "border-slate-200"}`}>
      <summary className={`flex min-h-12 cursor-pointer list-none items-center justify-between font-heading font-bold md:pointer-events-none md:cursor-default ${tone === "dark" ? "text-sm text-white" : "text-base text-brand-navy"}`}>
        {title}
        <span aria-hidden="true" className="text-lg text-slate-400 group-open:rotate-45 motion-safe:transition-transform md:hidden">+</span>
      </summary>
      {children}
    </details>
  );
}
