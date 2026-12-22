import type { Metadata } from "next";
import { ChevronRight } from "lucide-react";
import { apiGet } from "@/lib/api";
import { tile } from "@/components/care/ui";
import HeroScene from "@/components/hub/HeroScene";
import { A, Block, btnGhostDark, btnLight } from "@/components/hub/ui";
import OrgCards from "@/components/hub/home/OrgCards";
import { COPY, STATE_LABEL, mapsLink, type DropIn, type Item } from "@/lib/resources";
import { SOS } from "@/lib/hub";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Resources & Heritage | BayConnect", description: COPY.sub };

export default async function Page() {
  const [drop, items] = await Promise.all([apiGet<{ items: DropIn[] }>("/resources/dropins"), apiGet<{ items: Item[] }>("/resources/items")]);
  const sessions: DropIn[] = drop.ok
    ? drop.data.items
    : SOS.hubs.map((h, i) => ({ id: String(i), name: h.name, location: h.where, district: "", weekdayName: null, opensAt: null, closesAt: null, services: h.services, mapUrl: null, state: "TBC" }));
  const all = items.ok ? items.data.items : [];
  const collections = [
    { id: "vault", title: COPY.vaultTitle, items: all.filter((i) => i.kind !== "HERITAGE") },
    { id: "heritage", title: COPY.heritageTitle, items: all.filter((i) => i.kind === "HERITAGE") },
  ];

  return (
    <main>
      <section className="relative isolate overflow-hidden bg-navy-shell text-white">
        <HeroScene mod="resources" />
        <div className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
          <h1 className="max-w-[26ch] font-heading text-3xl font-bold tracking-tight motion-safe:animate-rise sm:text-5xl">{COPY.h1}</h1>
          <div className="mt-6 flex flex-wrap gap-3">
            <A href={sessions.length ? "#dropins" : "#orgs"} className={btnLight}>Find Support</A>
            {collections[0].items.length > 0 && <A href="#vault" className={btnGhostDark}>Browse Downloads</A>}
          </div>
        </div>
      </section>

      {sessions.length > 0 && (
        <Block id="dropins" title={COPY.dropTitle}>
          <ul role="list" className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {sessions.map((s) => (
              <li key={s.id} className="min-w-0">
                <ResourceRow href={s.mapUrl ?? mapsLink(`${s.name} ${s.location} Swansea`)} title={s.name}
                  line={`${s.state === "TBC" ? "" : `${STATE_LABEL[s.state]} · `}${s.weekdayName && s.opensAt && s.closesAt ? `${s.weekdayName}s, ${s.opensAt} to ${s.closesAt} · ` : ""}${s.location}`} />
              </li>
            ))}
          </ul>
        </Block>
      )}

      {collections.map((collection) => collection.items.length > 0 && (
        <Block key={collection.id} id={collection.id} title={collection.title}>
          <ul role="list" className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {collection.items.map((i) => (
              <li key={i.slug} className="min-w-0">
                <ResourceRow href={`/resources/${i.slug}`} title={i.title} line={i.summary} />
              </li>
            ))}
          </ul>
        </Block>
      ))}

      <Block id="orgs" title={COPY.orgTitle} tint>
        <OrgCards drops={sessions} />
      </Block>
    </main>
  );
}

function ResourceRow({ href, title, line }: { href: string; title: string; line?: string }) {
  return (
    <A href={href} className={`${tile} hover:border-impact-teal`}>
      <span className="min-w-0">
        <span className="block break-words font-semibold text-navy-shell">{title}</span>
        {line && <span className="block truncate text-sm text-slate-600">{line}</span>}
      </span>
      <ChevronRight className="size-5 shrink-0 text-slate-400" aria-hidden="true" />
    </A>
  );
}
