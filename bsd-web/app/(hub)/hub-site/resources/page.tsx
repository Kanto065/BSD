import type { Metadata } from "next";
import { apiGet, publicApiBase } from "@/lib/api";
import { A, Block, Hero, btnOutline, card } from "@/components/hub/ui";
import DownloadLink from "@/components/hub/DownloadLink";
import { COPY, STATE_LABEL, mapsLink, type DropIn, type Item } from "@/lib/resources";
import OrgCards from "@/components/hub/home/OrgCards";
import { SOS } from "@/lib/hub";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Resources & Heritage | BayConnect", description: COPY.sub };

const stateStyle = { OPEN_NOW: "bg-emerald-100 text-emerald-900", TODAY: "bg-amber-100 text-amber-950", LATER: "bg-slate-200 text-slate-900", TBC: "bg-slate-200 text-slate-900" } as const;
const SECTION_PILLS = [["Heritage Stories", "#heritage"], ["Diaspora Tales", "#heritage"], ["Support Directory", "#orgs"], ["Guides & Media", "#vault"], ["Downloads", "#vault"], ["Read Blog", "#heritage"]] as const;

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const [drop, items] = await Promise.all([apiGet<{ items: DropIn[] }>("/resources/dropins"), apiGet<{ items: Item[] }>("/resources/items")]);
  const apiBase = publicApiBase();
  // If the API is down the fixed list from the SOS content still shows the places, without times.
  const sessions: DropIn[] = drop.ok
    ? drop.data.items
    : SOS.hubs.map((h, i) => ({ id: String(i), name: h.name, location: h.where, district: "", weekdayName: null, opensAt: null, closesAt: null, services: h.services, mapUrl: null, state: "TBC" as const }));
  const all = items.ok ? items.data.items : [];
  const heritage = all.filter((i) => i.kind === "HERITAGE");
  const vault = all.filter((i) => i.kind !== "HERITAGE");

  return (
    <main>
      <Hero mod="resources" pill={COPY.pill} h1={COPY.h1} sub={COPY.sub}>
        <ul role="list" aria-label="Sections" className="mt-5 flex flex-wrap gap-2">
          {SECTION_PILLS.map(([l, h]) => (
            <li key={l}><A href={h} className="press inline-flex min-h-12 items-center rounded-full bg-white/10 px-4 text-sm font-semibold text-white ring-1 ring-white/30">{l}</A></li>
          ))}
        </ul>
      </Hero>

      <Block id="dropins" title={COPY.dropTitle} sub={COPY.dropTag}>
        <ul role="list" className="grid gap-3 sm:grid-cols-2">
          {sessions.map((s) => (
            <li key={s.id} className={card}>
              <h3 className="font-heading text-lg font-bold text-navy-shell">{s.name}</h3>
              <p className="mt-1 text-slate-800">{s.location}{s.district && !s.location.includes(s.district) ? ` (${s.district})` : ""}</p>
              <p className="mt-1 text-slate-700">{s.services}</p>
              <p className="mt-2 text-slate-900">{s.weekdayName && s.opensAt && s.closesAt ? `${s.weekdayName}s, ${s.opensAt} to ${s.closesAt}` : "Opening times to be confirmed"}</p>
              <p className="mt-2"><span className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${stateStyle[s.state]}`}>{STATE_LABEL[s.state]}</span></p>
              <A href={s.mapUrl ?? mapsLink(`${s.name} ${s.location} Swansea`)} className={`${btnOutline} mt-3 text-sm`}>Get Directions</A>
            </li>
          ))}
        </ul>
      </Block>

      <Block id="heritage" title={`${COPY.heritageTitle}`} sub={COPY.heritageTag} tint>
        {heritage.length === 0 ? (
          // CLIENT-REVIEW: no heritage content was supplied yet. Admins add items in the admin screen.
          <p className="text-slate-700">Stories, photographs and timelines are being gathered with the community.</p>
        ) : (
          <ul role="list" className="grid gap-3 sm:grid-cols-2">
            {heritage.map((i) => (
              <li key={i.slug} className={card}>
                <h3 className="font-heading text-lg font-bold text-navy-shell">{i.title}</h3>
                <p className="mt-1 text-slate-700">{i.summary}</p>
                <A href={`/resources/${i.slug}`} className={`${btnOutline} mt-3 text-sm`}>Read</A>
              </li>
            ))}
          </ul>
        )}
      </Block>

      <Block id="vault" title={`${COPY.vaultTitle}`} sub={COPY.vaultTag}>
        {vault.length === 0 ? <p className="text-slate-700">No guides are listed yet.</p> : (
          <ul role="list" className="grid gap-3 sm:grid-cols-2">
            {vault.map((i) => (
              <li key={i.slug} className={card}>
                <h3 className="font-heading text-lg font-bold text-navy-shell">{i.title}</h3>
                <p className="mt-1 text-slate-700">{i.summary}</p>
                <p className="mt-1 text-sm text-slate-700">{i.downloads} {i.downloads === 1 ? "download" : "downloads"}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <A href={`/resources/${i.slug}`} className={`${btnOutline} text-sm`}>Open</A>
                  {i.fileUrl && <DownloadLink apiBase={apiBase} slug={i.slug} href={i.fileUrl} className={`${btnOutline} text-sm`}>Download</DownloadLink>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Block>

      <Block id="orgs" title={COPY.orgTitle} sub={COPY.orgTag} tint>
        <OrgCards drops={sessions} />
        <p className="mt-4 text-sm text-slate-700">Information • Support • Care • Opportunities • Community • Culture • Heritage • Empowerment</p>
      </Block>
    </main>
  );
}
