import OrganiserVolunteers from "@/components/events/OrganiserVolunteers";
import { publicApiBase } from "@/lib/api";

export const dynamic = "force-dynamic";
export const metadata = { title: "Volunteers | BayConnect Events" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6">
      <h1 className="font-heading text-3xl font-bold tracking-tight text-navy-shell">Event Volunteers</h1>
      <div className="mt-6"><OrganiserVolunteers apiBase={publicApiBase()} eventId={(await params).id} /></div>
    </main>
  );
}
