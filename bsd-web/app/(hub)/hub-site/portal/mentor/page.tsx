import Link from "next/link";
import ExtraCards from "@/components/portal/ExtraCards";
import RequestWizard from "@/components/portal/RequestWizard";
import { publicApiBase } from "@/lib/api";
import { SUPPORT } from "@/lib/portal";

export const dynamic = "force-dynamic";

export default function Page() {
  return (
    <main className="mx-auto w-full max-w-xl px-4 py-10 sm:px-6">
      <Link href="/portal" className="inline-flex min-h-12 items-center text-sm font-semibold text-top-bar">Back to the portal</Link>
      <h1 className="mt-2 font-heading text-3xl font-bold tracking-tight text-navy-shell">Request a Local Community Mentor</h1>
      <p className="mt-1 text-slate-700">{SUPPORT.tagline}</p>
      <div className="mt-6">
        <RequestWizard apiBase={publicApiBase()} kind="mentor" />
      </div>
      <div className="mt-6">
        <ExtraCards apiBase={publicApiBase()} />
      </div>
    </main>
  );
}
