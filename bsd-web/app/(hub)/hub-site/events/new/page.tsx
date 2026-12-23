import { publicApiBase } from "@/lib/api";
import { voiceThread } from "@/lib/voice-api";
import CreateWizard from "@/components/events/CreateWizard";

export const dynamic = "force-dynamic";
export const metadata = { title: "Host An Event Free | BayConnect" };

// ?idea=<ref> comes from the Voice moderation page: a well supported idea starts the event form.
export default async function Page({ searchParams }: { searchParams: Promise<{ idea?: string }> }) {
  const { idea } = await searchParams;
  const post = idea && /^\d{1,9}$/.test(idea) ? await voiceThread(idea) : null;
  const from = post?.ok && post.data.type === "IDEA" ? { title: post.data.title.slice(0, 120), description: post.data.body.slice(0, 2000) } : undefined;
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
      <h1 className="font-heading text-3xl font-bold tracking-tight text-navy-shell">Create Event</h1>
      <p className="mb-6 mt-1 text-slate-700">4-Step Free Submission Wizard</p>
      <CreateWizard apiBase={publicApiBase()} idea={from} />
    </main>
  );
}
