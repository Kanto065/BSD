import type { Story } from "@/lib/voice-api";

/** Approved member stories in a row to swipe through. Every one was sent by a member and read by a moderator. */
export default function StoryRow({ items }: { items: Story[] }) {
  if (!items.length) return <p className="text-slate-700">No stories yet. Yours could be the first.</p>;
  return (
    <ul role="list" tabIndex={0} aria-label="Member stories" className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
      {items.map((s) => (
        <li key={s.id} className="w-[82%] shrink-0 snap-start sm:w-80">
          <figure className="flex h-full flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5">
            <blockquote className="text-slate-900">&ldquo;{s.message}&rdquo;</blockquote>
            <figcaption className="mt-3 text-sm font-semibold text-slate-700">Member in {s.sector}</figcaption>
          </figure>
        </li>
      ))}
    </ul>
  );
}
