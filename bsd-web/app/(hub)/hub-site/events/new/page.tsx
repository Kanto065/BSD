import { publicApiBase } from "@/lib/api";
import CreateWizard from "@/components/events/CreateWizard";

export const dynamic = "force-dynamic";
export const metadata = { title: "Host An Event Free | BayConnect" };

export default function Page() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
      <h1 className="font-heading text-3xl font-bold tracking-tight text-navy-shell">Create Event</h1>
      <p className="mb-6 mt-1 text-slate-700">4-Step Free Submission Wizard</p>
      <CreateWizard apiBase={publicApiBase()} />
    </main>
  );
}
