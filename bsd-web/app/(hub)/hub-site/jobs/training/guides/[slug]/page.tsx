import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { A, SubPage, btnOutline } from "@/components/hub/ui";
import { JOB_GUIDES } from "@/lib/jobs-guides";

type Props = { params: Promise<{ slug: string }> };
const find = async (p: Props["params"]) => { const { slug } = await p; return JOB_GUIDES.find((g) => g.slug === slug); };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const g = await find(params);
  return g ? { title: `${g.title} | BayConnect Jobs`, description: g.summary } : {};
}

export default async function Page({ params }: Props) {
  const g = await find(params);
  if (!g) notFound();
  return (
    <SubPage back="Skills & Training" backHref="/jobs/training" title={g.title} lead={g.summary}>
      <ol className="space-y-5">
        {g.steps.map((s, i) => (
          <li key={s.title} className="flex gap-4">
            <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-navy-shell font-semibold text-white">{i + 1}</span>
            <div><h2 className="font-heading text-lg font-bold text-navy-shell">{s.title}</h2><p className="mt-1 text-slate-800">{s.text}</p></div>
          </li>
        ))}
      </ol>
      <div className="mt-8 flex flex-wrap gap-3">
        {g.links.map((l) => <A key={l.href} href={l.href} className={btnOutline}>{l.label}</A>)}
        <A href="/community-voice/ask" className={btnOutline}>Ask the community</A>
      </div>
      {g.notice && <p role="note" className="mt-6 text-sm text-slate-700">{g.notice}</p>}
    </SubPage>
  );
}
