import Link from "next/link";
import { WELLBEING } from "@/lib/care";
import { publicApiBase } from "@/lib/api";
import { ListeningChat } from "@/components/care/CareExtras";
import { SOS } from "@/lib/hub";
import { CarePage, card, outlineBtn } from "@/components/care/ui";

export const dynamic = "force-dynamic"; // the browser needs the API address of the running deployment
export const metadata = { title: "Mental Wellbeing & Listening Support | BayConnect Care" };

export default function Page() {
  return (
    <CarePage title={WELLBEING.title} lead={WELLBEING.sub}>
      <section aria-labelledby="calls">
        <h2 id="calls" className="font-heading text-xl font-bold text-navy-shell">Free helplines, any time</h2>
        <ul role="list" className="mt-3 grid gap-3 sm:grid-cols-2">
          {SOS.hotlines.map((h) => (
            <li key={h.tel} className={card}>
              <p className="font-semibold">{h.title}</p>
              <p className="mt-1 text-sm text-slate-700">{h.sub}</p>
              <a href={h.tel} className="press mt-3 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-red-700 px-4 font-semibold text-white hover:bg-red-800">{h.cta}</a>
            </li>
          ))}
        </ul>
      </section>
      <ul role="list" className="mt-8 space-y-3">
        <li id="listening" className={`${card} scroll-mt-24`}>
          <h2 className="font-heading text-lg font-bold text-navy-shell">{WELLBEING.cards[0].title}</h2>
          <p className="mt-1 text-slate-700">{WELLBEING.cards[0].line}</p>
          <div className="mt-3"><ListeningChat apiBase={publicApiBase()} /></div>
        </li>
        <li className={card}>
          <h2 className="font-heading text-lg font-bold text-navy-shell">{WELLBEING.cards[2].title}</h2>
          <p className="mt-1 text-slate-700">{WELLBEING.cards[2].line}</p>
          <Link href="/care/warm-hubs" className={`${outlineBtn} mt-3`}>{WELLBEING.cards[2].cta}</Link>
        </li>
      </ul>
    </CarePage>
  );
}
