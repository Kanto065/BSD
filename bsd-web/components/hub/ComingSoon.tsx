import Link from "next/link";
import { LOCAL_MODULES } from "@/lib/hub";

// Placeholder for a hub module that is not built yet. The legal banner comes from the layout.

export default function ComingSoon({ path, children }: { path: string; children?: React.ReactNode }) {
  const m = LOCAL_MODULES.find((x) => x.href === path)!;
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="motion-safe:animate-rise">
        <p className="inline-flex rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">Coming soon</p>
        <h1 className="mt-4 font-heading text-3xl font-bold tracking-tight text-navy-shell sm:text-4xl">{m.name}</h1>
        <p className="mt-3 max-w-[55ch] text-lg text-slate-700">{m.line}</p>
        <Link href="/" className="press mt-6 inline-flex min-h-12 items-center rounded-full bg-top-bar px-6 text-base font-semibold text-white hover:bg-navy-shell">
          Back to BayConnect home
        </Link>
      </div>
      {children}
    </main>
  );
}
