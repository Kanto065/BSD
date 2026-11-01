import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getGuide } from "@/lib/portal-api";
import { CATEGORY_LABEL } from "@/lib/portal";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await getGuide((await params).slug);
  return r.ok ? { title: r.data.title, description: r.data.summary } : {};
}

// Plain text only: a blank line starts a new paragraph. Nothing from the admin is rendered as HTML.
const Paragraphs = ({ text }: { text: string }) => (
  <>
    {text.split(/\n{2,}/).map((p, i) => (
      <p key={i} className="mt-4 whitespace-pre-line text-lg leading-relaxed text-slate-800">{p}</p>
    ))}
  </>
);

export default async function Page({ params }: Props) {
  const r = await getGuide((await params).slug);
  if (!r.ok) notFound();
  const g = r.data;
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <Link href="/portal" className="inline-flex min-h-12 items-center text-sm font-semibold text-top-bar">Back to the portal</Link>
      <p className="mt-2 text-xs font-semibold text-top-bar">{CATEGORY_LABEL[g.category] ?? g.category}</p>
      <h1 className="mt-1 font-heading text-3xl font-bold tracking-tight text-navy-shell">{g.title}</h1>
      <p className="mt-2 text-lg text-slate-700">{g.summary}</p>
      <Paragraphs text={g.body} />
      {g.bodyBn && (
        <section lang="bn" className="mt-10 border-t border-slate-200 pt-6">
          {g.titleBn && <h2 className="font-heading text-2xl font-bold text-navy-shell">{g.titleBn}</h2>}
          {g.summaryBn && <p className="mt-2 text-lg text-slate-700">{g.summaryBn}</p>}
          <Paragraphs text={g.bodyBn} />
        </section>
      )}
    </main>
  );
}
