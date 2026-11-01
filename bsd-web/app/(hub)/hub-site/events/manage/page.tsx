import { publicApiBase } from "@/lib/api";
import MyEvents from "@/components/events/MyEvents";

export const dynamic = "force-dynamic";
export const metadata = { title: "My Events | BayConnect" };

export default function Page() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
      <h1 className="font-heading text-3xl font-bold tracking-tight text-navy-shell">My Events Dashboard</h1>
      <p className="mb-6 mt-1 text-slate-700">Tickets, attendance and the 1-Sec Web QR Scanner for the events you host.</p>
      <MyEvents apiBase={publicApiBase()} />
    </main>
  );
}
