import Link from "next/link";
import Checklist from "@/components/portal/Checklist";
import { publicApiBase } from "@/lib/api";
import { getChecklist } from "@/lib/portal-api";
import { CHECKLIST } from "@/lib/portal";

export const dynamic = "force-dynamic";

export default async function Page() {
  const checklist = await getChecklist();
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <Link href="/portal" className="inline-flex min-h-12 items-center text-sm font-semibold text-top-bar">Back to the portal</Link>
      <h1 className="mt-2 font-heading text-3xl font-bold tracking-tight text-navy-shell">{CHECKLIST.title}</h1>
      <p className="mt-1 text-slate-700">{CHECKLIST.tagline}</p>
      <div className="mt-6">
        <Checklist apiBase={publicApiBase()} items={checklist.ok ? checklist.data.items : []} mode="full" />
      </div>
    </main>
  );
}
