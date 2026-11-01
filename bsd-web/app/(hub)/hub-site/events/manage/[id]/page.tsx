import { publicApiBase } from "@/lib/api";
import EventScanner from "@/components/events/EventScanner";

export const dynamic = "force-dynamic";
export const metadata = { title: "Check-in | BayConnect Events" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6">
      <h1 className="font-heading text-3xl font-bold tracking-tight text-navy-shell">Ticket & Attendance</h1>
      <div className="mt-6"><EventScanner apiBase={publicApiBase()} eventId={(await params).id} /></div>
    </main>
  );
}
