import type { Metadata } from "next";
import Link from "next/link";
import { EnergyEstimator } from "@/components/housing/HousingExtras";
import { apiGet } from "@/lib/api";
import type { EpcSettingsView } from "@/lib/housing-tools";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "EPC and Heating Cost Estimator | BayConnect Housing" };

export default async function Page() {
  const s = await apiGet<EpcSettingsView>("/housing/epc-settings");
  return (
    <main className="mx-auto w-full max-w-3xl space-y-4 px-4 py-8 sm:px-6">
      <Link href="/housing" className="inline-flex min-h-12 items-center text-sm font-semibold text-top-bar underline">Back to Housing</Link>
      <h1 className="font-heading text-3xl font-bold text-navy-shell">EPC and Heating Cost Estimator</h1>
      <EnergyEstimator settings={s.ok ? s.data : null} />
    </main>
  );
}
