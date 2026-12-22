import Link from "next/link";

// Small shared pieces for the Care pages. Teal is the care accent (#0D9488); text on white uses the darker teal-800.

export const primaryBtn = "press inline-flex min-h-12 items-center justify-center rounded-full bg-impact-teal px-6 text-base font-semibold text-white hover:bg-teal-800";
export const outlineBtn = "press inline-flex min-h-12 items-center justify-center rounded-full border-2 border-top-bar px-6 text-base font-semibold text-top-bar hover:bg-slate-100";
/** A tappable list row: title, one muted line, chevron. */
export const tile = "press flex min-h-16 items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3";
export const card = "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm";

export function Section({ title, sub, children, tint }: { title: string; sub?: string; children: React.ReactNode; tint?: boolean }) {
  return (
    <section className={tint ? "bg-white" : ""}>
      <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
        <h2 className="font-heading text-2xl font-bold text-navy-shell">{title}</h2>
        {sub && <p className="mt-1 max-w-[65ch] text-slate-700">{sub}</p>}
        <div className="mt-5">{children}</div>
      </div>
    </section>
  );
}

/** A narrow content page: title, optional lead, then the children. */
export function CarePage({ title, lead, children }: { title: string; lead?: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <Link href="/care" className="inline-flex min-h-12 items-center text-sm font-semibold text-top-bar underline underline-offset-2">Community Care & Support Hub</Link>
      <h1 className="mt-1 font-heading text-3xl font-bold tracking-tight text-navy-shell">{title}</h1>
      {lead && <p className="mt-2 text-lg text-slate-700">{lead}</p>}
      <div className="mt-6">{children}</div>
    </main>
  );
}
