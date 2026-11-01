import { publicApiBase } from "@/lib/api";
import MyTickets from "@/components/events/MyTickets";

export const dynamic = "force-dynamic";
export const metadata = { title: "My Tickets | BayConnect" };

export default function Page() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
      <h1 className="font-heading text-3xl font-bold tracking-tight text-navy-shell">My Tickets</h1>
      <div className="mt-6"><MyTickets apiBase={publicApiBase()} /></div>
    </main>
  );
}
