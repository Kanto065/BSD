import { SiteShell } from "@/components/SitePlaceholder";
import { SITES } from "@/lib/site";

/** Shell and column for the pass pages. Narrow on purpose, the pass is a phone screen. */
export default function PassPage({ children, label, wide = false }: { children: React.ReactNode; label: string; wide?: boolean }) {
  return (
    <SiteShell site={SITES.card}>
      <main aria-label={label} className={`mx-auto w-full flex-1 px-4 pb-8 pt-2 sm:px-6 ${wide ? "max-w-5xl" : "max-w-md"}`}>
        {children}
      </main>
    </SiteShell>
  );
}
