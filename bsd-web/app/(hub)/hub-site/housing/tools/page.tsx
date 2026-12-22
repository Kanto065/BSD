import type { Metadata } from "next";
import Tools from "@/components/housing/Tools";
import { TOOLS_HEAD, councilTaxRows, housingSettings } from "@/lib/housing-api";
import { DEFAULT_CAP_WEEKS } from "@/lib/housing-tools";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Housing Tools | BayConnect" };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { weekly } = await searchParams;
  const [settings, tax] = await Promise.all([housingSettings(), councilTaxRows()]);
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
      <h1 className="font-heading text-3xl font-bold text-navy-shell">{TOOLS_HEAD.title}</h1>
      <p className="mb-6 mt-2 text-slate-700">{TOOLS_HEAD.tagline}</p>
      <Tools capWeeks={settings.ok ? settings.data.depositCapWeeks : DEFAULT_CAP_WEEKS} taxRows={tax.ok ? tax.data.rows : []} weekly={typeof weekly === "string" ? weekly.slice(0, 10) : ""} />
    </main>
  );
}
