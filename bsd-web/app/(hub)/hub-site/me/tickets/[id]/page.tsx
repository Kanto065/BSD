import { publicApiBase } from "@/lib/api";
import TicketView from "@/components/events/TicketView";

export const dynamic = "force-dynamic";
export const metadata = { title: "My Ticket | BayConnect" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
      <div><TicketView apiBase={publicApiBase()} id={(await params).id} /></div>
    </main>
  );
}
