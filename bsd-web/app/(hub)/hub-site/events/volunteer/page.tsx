import type { Metadata } from "next";
import Link from "next/link";
import VolunteerButtons from "@/components/events/VolunteerButtons";
import VolunteerDesk from "@/components/events/VolunteerDesk";
import { apiGet, publicApiBase } from "@/lib/api";
import { VOLUNTEER, type VolRole } from "@/lib/events";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Event Volunteers | BayConnect Events" };

export default async function Page() {
  const res = await apiGet<{ items: VolRole[] }>("/events/volunteer/roles");
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <Link href="/events" className="inline-flex min-h-12 items-center text-sm font-semibold text-top-bar underline">Back to Events</Link>
      <h1 className="mt-2 font-heading text-3xl font-bold text-navy-shell">{VOLUNTEER.title}</h1>
      <p className="mt-2 mb-6 text-slate-800">{VOLUNTEER.tagline}</p>
      <VolunteerButtons onPage />
      <VolunteerDesk apiBase={publicApiBase()} roles={res.ok ? res.data.items : []} />
    </main>
  );
}
